/**
 * Local email/password sign-in (this app's Better Auth DB — not the broker). Server-only; `server.ts` spreads
 * `emailPasswordAuthOptions(...)` into its config and wires `dropUnprovenPassword` into `databaseHooks`.
 *
 * 0.0.84 (Keyline): email + password accounts next to Google / X.
 *   - Sign up with email, password (8–128 chars) and a display name; signed in straight away.
 *   - Forgot password + email confirmation need a mailer (`./mailer.server`): Resend once `RESEND_API_KEY` and
 *     `AUTH_EMAIL_FROM` are set, a console log of the link in dev, and switched off in production until then.
 *   - Rate limits live in Postgres (`rateLimit`, migration 0017, `./rate-limit.server`) so every serverless instance
 *     shares one count; a missing table falls back to per-instance memory instead of breaking sign-in.
 *   - 0.1.191: sign-in also counts per email, so a new IP or a fresh session cannot reset the cap on that account.
 *     The existing per-IP cap still applies (and covers a request with no email). No new table.
 *   - 0.1.192: that cap counts tries before the password is checked, so on its own it let anyone who knows an email
 *     lock the owner out. A device the player already signed in from (signed cookie, `./trusted-device.server`)
 *     skips the per-account cap; strangers, and a new device, are still held to it. A password reset, a password
 *     change, or removing an unconfirmed password retires cookies minted before that moment, so a device that
 *     proved the old password cannot keep skipping the cap.
 *   - Linking: an existing Google / X walker who signs up with the same email is told to sign in with Google / X
 *     (or reset to add a password). A Google or gate sign-in whose email matches an UNCONFIRMED password account
 *     links into it but removes that password — whoever typed it never proved they own the email. An X sign-in
 *     (unverified / synthetic email) is refused instead of linked, so it cannot take the password account over.
 */
import { APIError, createAuthMiddleware } from "better-auth/api";
import { canonicalAuthLink, resetPasswordEmail, verifyEmail, type Mailer } from "./mailer.server.ts";
import { createHash } from "node:crypto";
import type { AuthRateLimitStore } from "./rate-limit.server.ts";
import { DEVICE_COOKIE, DEVICE_RESET_PREFIX, DEVICE_TTL_MS, checkDevice, cookieFrom, deviceIssuedAt, deviceTrusts, mintDevice } from "./trusted-device.server.ts";

export const emailAndPasswordEnabled = true;

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MAX = 40;

/**
 * OAuth providers whose email is proof they own the mailbox.
 * Google verifies the address. The Grok gate puts an email in a signed token only when the platform has one.
 * X is intentionally absent: the broker email is unverified (often a synthetic placeholder). Trusting it would let
 * that sign-in attach to a password account that happens to share the string.
 */
export const EMAIL_PROVING_PROVIDERS = new Set(["grok-google", "grok-gate"]);

/**
 * Origins allowed to call credential endpoints and to receive auth redirects.
 * A public deployed origin does not also trust loopback: a reset `redirectTo` of
 * `http://127.0.0.1:8080/...` would otherwise 302 the reset token onto the victim's machine.
 * Loopback stays trusted when there is no pinned origin (local dev, live preview) or when the
 * pinned origin is itself loopback.
 */
export function trustedOriginsFor(
  explicitBase: string | undefined,
  previewHosts: readonly string[],
  localOrigins: readonly string[],
): string[] {
  if (explicitBase) {
    let host = "";
    try {
      host = new URL(explicitBase).hostname;
    } catch {
      host = "";
    }
    const loopback = host === "localhost" || host === "127.0.0.1" || host === "::1";
    return loopback ? [explicitBase, ...localOrigins] : [explicitBase];
  }
  return [
    ...previewHosts,
    ...previewHosts.flatMap((host) => [`https://${host}`, `http://${host}`]),
    ...localOrigins,
  ];
}

/** Placeholder identities the app mints for sign-ins without a real email (X via the broker, the Grok gate). */
const RESERVED_EMAIL = /\.invalid$/i;

/** Why a sign-up body is refused before Better Auth sees it, or null when fine. */
export function signUpProblem(body: { email?: unknown; name?: unknown } | null | undefined): string | null {
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!email) return "Enter your email.";
  const domain = email.split("@")[1] ?? "";
  if (RESERVED_EMAIL.test(domain)) return "That email can't be used for an account.";
  if (!name) return "Enter a name for the board.";
  if (name.length > NAME_MAX) return `Keep the name under ${NAME_MAX} characters.`;
  return null;
}

/** Per-IP limits (Better Auth keys by IP + path). `false` = don't count it (session reads would cost a DB write). */
export const AUTH_RATE_LIMIT = {
  window: 60,
  max: 100,
  customRules: {
    "/get-session": false as const,
    "/sign-in/email": { window: 60, max: 5 },
    "/sign-up/email": { window: 600, max: 5 },
    "/request-password-reset": { window: 3600, max: 3 },
    "/reset-password": { window: 600, max: 5 },
    "/send-verification-email": { window: 3600, max: 3 },
  },
};

/** Same window and max as the per-IP `/sign-in/email` rule. */
export const SIGN_IN_ACCOUNT_RULE = AUTH_RATE_LIMIT.customRules["/sign-in/email"];

/**
 * Rate-limit key for one email on `/sign-in/email`. The email is folded (case, spaces) and hashed, so the key is a
 * fixed length whatever is typed and the table never holds an address (a made-up one included). Not an email: not keyed.
 */
export function accountSignInKey(email: string): string | null {
  const e = email.trim().toLowerCase();
  if (!e || !e.includes("@")) return null;
  return `acct|/sign-in/email|${createHash("sha256").update(e).digest("hex").slice(0, 32)}`;
}

/** Count a sign-in try against the email's own cap. A missing or empty email is not counted (the IP cap still applies). */
export async function consumeSignInAccountLimit(
  store: AuthRateLimitStore,
  email: unknown,
): Promise<{ allowed: boolean; retryAfter: number | null }> {
  if (typeof email !== "string") return { allowed: true, retryAfter: null };
  const key = accountSignInKey(email);
  if (!key) return { allowed: true, retryAfter: null };
  return store.consume(key, SIGN_IN_ACCOUNT_RULE);
}

export function emailPasswordAuthOptions(mailer: Mailer | null, opts?: { signInLimit?: AuthRateLimitStore }) {
  return {
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      autoSignIn: true,
      // Never block sign-in on a confirmation email while email may not be set up.
      requireEmailVerification: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: 3600,
      // Sessions die on reset. The trusted-device cookie is not a session: retire it too, or a browser that
      // signed in with the old password keeps skipping the per-account cap from any IP for the cookie's 90 days.
      onPasswordReset: async ({ user }: { user: { id: string } }) => {
        await forgetTrustedDevices(opts?.signInLimit, user.id);
      },
      ...(mailer
        ? {
            sendResetPassword: async (
              { user, url }: { user: { email: string; name: string }; url: string },
              request?: Request,
            ) => {
              await mailer.send(
                resetPasswordEmail(user.email, user.name, canonicalAuthLink(url, process.env, request, mailer.kind === "resend")),
              );
            },
          }
        : {}),
    },
    ...(mailer
      ? {
          emailVerification: {
            sendOnSignUp: true,
            autoSignInAfterVerification: true,
            expiresIn: 60 * 60 * 24,
            sendVerificationEmail: async (
              { user, url }: { user: { email: string; name: string }; url: string },
              request?: Request,
            ) => {
              await mailer.send(
                verifyEmail(user.email, user.name, canonicalAuthLink(url, process.env, request, mailer.kind === "resend")),
              );
            },
          },
        }
      : {}),
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-in/email" && opts?.signInLimit) {
          const email = (ctx.body as { email?: unknown } | null | undefined)?.email;
          const r = await consumeSignInAccountLimit(opts.signInLimit, email);
          if (!r.allowed && !(await knownDevice(ctx, email, opts.signInLimit))) {
            throw new APIError("TOO_MANY_REQUESTS", { message: "Too many tries. Wait a minute and try again.", code: "TOO_MANY_REQUESTS" });
          }
        }
        if (ctx.path !== "/sign-up/email") return;
        const problem = signUpProblem(ctx.body as { email?: unknown; name?: unknown });
        if (problem) throw new APIError("BAD_REQUEST", { message: problem, code: "SIGN_UP_REFUSED" });
      }),
      // After a successful email sign-in or sign-up, remember this device for this account (and refresh it).
      // A successful POST /change-password retires cookies minted under the previous secret.
      // /set-password is not an HTTP route in better-auth 1.6.30: setPassword is server-only and has no path,
      // so this does not run for auth.api.setPassword. The path check stays in case that endpoint gains a path.
      after: createAuthMiddleware(async (ctx) => {
        if (opts?.signInLimit && (ctx.path === "/change-password" || ctx.path === "/set-password")) {
          const bag = ctx.context as { returned?: unknown; session?: { user?: { id?: string } } };
          const id = bag.session?.user?.id;
          if (id && bag.returned != null && !(bag.returned instanceof APIError)) await forgetTrustedDevices(opts.signInLimit, id);
        }
        if (ctx.path !== "/sign-in/email" && ctx.path !== "/sign-up/email") return;
        const id = ctx.context.newSession?.user?.id;
        if (!id) return;
        ctx.setCookie(DEVICE_COOKIE, mintDevice(ctx.context.secret, id), {
          httpOnly: true,
          secure: true,
          sameSite: "lax",
          path: "/",
          maxAge: Math.floor(DEVICE_TTL_MS / 1000),
        });
      }),
    },
  };
}

type HookCtx = {
  headers?: Headers;
  context: { secret: string; internalAdapter: { findUserByEmail(email: string): Promise<{ user: { id: string } } | null> } };
};

/** Retire trusted-device cookies for this account. A missing store (tests with no limiter) is a no-op. */
export async function forgetTrustedDevices(store: AuthRateLimitStore | undefined, userId: string, now = Date.now()): Promise<void> {
  if (!store || !userId) return;
  await store.set(`${DEVICE_RESET_PREFIX}${userId}`, { count: 1, lastRequest: now });
}

/** True when the request carries this account's trusted-device cookie. Only read once the cap has been spent. */
async function knownDevice(ctx: HookCtx, email: unknown, store?: AuthRateLimitStore): Promise<boolean> {
  if (typeof email !== "string") return false;
  const token = cookieFrom(ctx.headers?.get("cookie"), DEVICE_COOKIE);
  if (!token) return false;
  try {
    const found = await ctx.context.internalAdapter.findUserByEmail(email.trim().toLowerCase());
    if (!found || !checkDevice(ctx.context.secret, token, found.user.id)) return false;
    const reset = store ? await store.get(`${DEVICE_RESET_PREFIX}${found.user.id}`) : null;
    return deviceTrusts(deviceIssuedAt(token, found.user.id), reset ? Number(reset.lastRequest) : null);
  } catch {
    return false;
  }
}

type AccountRow = { id: string; providerId: string; userId: string };
type GuardAdapter = {
  findUserById(id: string): Promise<{ emailVerified: boolean } | null>;
  findAccounts(userId: string): Promise<AccountRow[]>;
  deleteAccount(id: string): Promise<unknown>;
  deleteUserSessions(userId: string): Promise<unknown>;
};

/**
 * `databaseHooks.account.create.before`, before a Google / X / Grok identity is stored on a user.
 *
 * A password account is proof of nothing until the mailbox is confirmed. A provider that *has* proved the
 * mailbox (Google, the gate) may take the row: the password and its sessions are deleted so a squatter who
 * pre-registered the address is locked out. A provider that has not proved it (X) must not attach at all —
 * linking would hand the squatter, or anyone who can present that unverified string, the real account, and
 * deleting the password would lock the owner out.
 */
export async function dropUnprovenPassword(
  account: { providerId: string; userId: string },
  adapter: GuardAdapter | undefined,
  store?: AuthRateLimitStore,
): Promise<{ removed: number }> {
  if (!adapter || account.providerId === "credential" || !account.userId) return { removed: 0 };
  const user = await adapter.findUserById(account.userId);
  if (!user) return { removed: 0 };
  const creds = (await adapter.findAccounts(account.userId)).filter((a) => a.providerId === "credential");
  if (!creds.length) return { removed: 0 };
  if (!EMAIL_PROVING_PROVIDERS.has(account.providerId)) {
    console.log(`[auth] refused unproven link provider=${account.providerId} user=${account.userId}`);
    throw new APIError("UNAUTHORIZED", {
      message: "This sign-in can't be linked to that email account.",
      code: "ACCOUNT_NOT_LINKED",
    });
  }
  if (user.emailVerified) return { removed: 0 };
  for (const c of creds) await adapter.deleteAccount(c.id);
  await adapter.deleteUserSessions(account.userId);
  // The squatter's browser still holds the trusted-device cookie from the sign-up. It must not skip the cap
  // on the account the proving sign-in just took.
  await forgetTrustedDevices(store, account.userId);
  console.log(`[auth] removed unconfirmed password on link provider=${account.providerId} user=${account.userId}`);
  return { removed: creds.length };
}
