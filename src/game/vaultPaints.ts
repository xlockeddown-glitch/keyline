/**
 * 0.1.222 painted vault paints: the six vault paints and prism are the brass-and-enamel vault paintings, one webp per
 * paint and tier (276x288 RGBA, the same canvas and anchor as the stock /sprites/vaults/<tier>.webp). They live on
 * the keyline-packs host and load on demand, sha-pinned and verified like the city overlays (packFetch.ts). Until a
 * sprite arrives, or if it never does, the stock painting stands in; nothing is drawn over either.
 */
import type { PaintId } from "./ingredients.ts";
import { fetchVerified, type PackPin } from "./packFetch.ts";
import type { Tier } from "./types";

export type VaultPaintPin = { url: string; sha256: string; bytes: number };

export const VAULT_PAINT_TIERS: readonly Tier[] = ["white", "blue", "green", "amber", "red", "violet"];

/** Generated from the keyline-packs publish manifest (vault-paints-manifest.json); do not hand-edit. */
export const VAULT_PAINT_PINS: Record<PaintId, Record<Tier, VaultPaintPin>> = {
  "paint-white": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-white.7e984ebefcad8894f32a42ea7cf93a651d78ac74b2bc835acecad2a58b123fe4.webp", sha256: "7e984ebefcad8894f32a42ea7cf93a651d78ac74b2bc835acecad2a58b123fe4", bytes: 15246 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-blue.557cc29efddb0c35c57c5454a9c9c246718c8e6ba784d010e44fa25346ec715d.webp", sha256: "557cc29efddb0c35c57c5454a9c9c246718c8e6ba784d010e44fa25346ec715d", bytes: 14778 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-green.0e54c36a2d77572f784fd3807aba2dca65865f37b20bae5dcc2e6f41f8242d78.webp", sha256: "0e54c36a2d77572f784fd3807aba2dca65865f37b20bae5dcc2e6f41f8242d78", bytes: 14262 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-amber.ee9d44702873d94a824b7ff9184960dc3206ef70cc68ff27b1d738e4fcb2c60c.webp", sha256: "ee9d44702873d94a824b7ff9184960dc3206ef70cc68ff27b1d738e4fcb2c60c", bytes: 15768 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-red.cbdee63df7f2225c78689d10f4d6274a26116762a9317d29a24dd6999dedbc47.webp", sha256: "cbdee63df7f2225c78689d10f4d6274a26116762a9317d29a24dd6999dedbc47", bytes: 14422 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-white-violet.36ae7d925ed2e4ac21cdbcf3cb103f0194d553b610c9af03856276b0e507c471.webp", sha256: "36ae7d925ed2e4ac21cdbcf3cb103f0194d553b610c9af03856276b0e507c471", bytes: 14370 },
  },
  "paint-blue": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-white.aa423ab55d6502348806b48a5a8ae7540929b0ad70642e2ca314269f8724d268.webp", sha256: "aa423ab55d6502348806b48a5a8ae7540929b0ad70642e2ca314269f8724d268", bytes: 15158 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-blue.7757430a276716c52f7fde5f161c354361846e5e613e0ed9a77ecb79c8b08cd6.webp", sha256: "7757430a276716c52f7fde5f161c354361846e5e613e0ed9a77ecb79c8b08cd6", bytes: 13976 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-green.a51e54ce3b103377776d4ed409788810a9c933473caef59ac8a9952adf5cbabc.webp", sha256: "a51e54ce3b103377776d4ed409788810a9c933473caef59ac8a9952adf5cbabc", bytes: 13852 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-amber.f8c845fc905cffd99ce66ba6ead4ecf87b2abfa5008b7173ba4e4405b1434c5c.webp", sha256: "f8c845fc905cffd99ce66ba6ead4ecf87b2abfa5008b7173ba4e4405b1434c5c", bytes: 14540 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-red.52ba4acaf3110df46e5374d1438d0651de4c56219cfda9f536147f93b574334d.webp", sha256: "52ba4acaf3110df46e5374d1438d0651de4c56219cfda9f536147f93b574334d", bytes: 13952 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-blue-violet.470f7b707816487e5cb0ca29a81b022e8a9eae7082f7c5384f0489a61e8d337f.webp", sha256: "470f7b707816487e5cb0ca29a81b022e8a9eae7082f7c5384f0489a61e8d337f", bytes: 13732 },
  },
  "paint-green": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-white.6900211cc4dc4a53b7af2e969337c897ff4f61fed0454730c771bd20c9e268fc.webp", sha256: "6900211cc4dc4a53b7af2e969337c897ff4f61fed0454730c771bd20c9e268fc", bytes: 14186 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-blue.7db60d4bbdd55fc468ebea8a0f87f2ed102fa6fe5a6ad6146cc946c398e42e3a.webp", sha256: "7db60d4bbdd55fc468ebea8a0f87f2ed102fa6fe5a6ad6146cc946c398e42e3a", bytes: 13450 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-green.4519c1db62d131a9b05d4a45690c7254a83dc5ca845f622147e73e2f4a803be3.webp", sha256: "4519c1db62d131a9b05d4a45690c7254a83dc5ca845f622147e73e2f4a803be3", bytes: 15098 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-amber.11da673df9ed9b076b97c1da40828dff9c279a5f2debd5b11ab8857c0910a830.webp", sha256: "11da673df9ed9b076b97c1da40828dff9c279a5f2debd5b11ab8857c0910a830", bytes: 14152 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-red.4c7454f2e6fd07a1c6dcad74a3bd1d2f7a7aa5427c705ad7a746e07d8f4af4bb.webp", sha256: "4c7454f2e6fd07a1c6dcad74a3bd1d2f7a7aa5427c705ad7a746e07d8f4af4bb", bytes: 13012 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-green-violet.5d87fd9c19be1f5825ae93ae4c100f76287ca5eb8e8368c5751d70a083a26e5c.webp", sha256: "5d87fd9c19be1f5825ae93ae4c100f76287ca5eb8e8368c5751d70a083a26e5c", bytes: 13232 },
  },
  "paint-amber": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-white.b99112b1afc9cc782b29c302a11de56c273c6438ae7e176983edf95ad3befb9e.webp", sha256: "b99112b1afc9cc782b29c302a11de56c273c6438ae7e176983edf95ad3befb9e", bytes: 17188 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-blue.950ebed5a9b09befbc594785226a7e74950c0e9e9893dac76f8ec162dd9ea0f3.webp", sha256: "950ebed5a9b09befbc594785226a7e74950c0e9e9893dac76f8ec162dd9ea0f3", bytes: 16408 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-green.8301c4a9b641d390c7f73b5f4dbed06710a90dbbac540f08466a331afd7537b7.webp", sha256: "8301c4a9b641d390c7f73b5f4dbed06710a90dbbac540f08466a331afd7537b7", bytes: 16286 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-amber.b4c2e1a45e73f94ecc06983aff98e1bed7303bb0992dde0eceb3cf01bcdf0729.webp", sha256: "b4c2e1a45e73f94ecc06983aff98e1bed7303bb0992dde0eceb3cf01bcdf0729", bytes: 16774 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-red.ec83a31981b1e4defef9fd1f670c93ada1ea43fb98056202ba17fc375d04ada0.webp", sha256: "ec83a31981b1e4defef9fd1f670c93ada1ea43fb98056202ba17fc375d04ada0", bytes: 16086 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-amber-violet.fc42f2e1c1d40f15498f826a4e0e20deb7862ff8dadcc1a543d760226c6b03e7.webp", sha256: "fc42f2e1c1d40f15498f826a4e0e20deb7862ff8dadcc1a543d760226c6b03e7", bytes: 15862 },
  },
  "paint-red": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-white.b1420f91a3d8bd364e4ac183c19ae58d97f1a47b3ffab166a3c7ed6dd0c6e5ff.webp", sha256: "b1420f91a3d8bd364e4ac183c19ae58d97f1a47b3ffab166a3c7ed6dd0c6e5ff", bytes: 14724 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-blue.4fb8c11005fdde7a92093e6a873c3dcea854b51f16aca68c07683d74649ffe64.webp", sha256: "4fb8c11005fdde7a92093e6a873c3dcea854b51f16aca68c07683d74649ffe64", bytes: 14300 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-green.64d41ba3043c6700322c2742f6bc908ec164754674c5407bebf366cf9badcb14.webp", sha256: "64d41ba3043c6700322c2742f6bc908ec164754674c5407bebf366cf9badcb14", bytes: 14084 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-amber.16df72c398b805b8279348a5f6690b8372f33ac682d71045fd0c1c21d5a41603.webp", sha256: "16df72c398b805b8279348a5f6690b8372f33ac682d71045fd0c1c21d5a41603", bytes: 14892 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-red.0ecf423af8a86cd056c5e5322e2fe699f62aaf7bc893d5e79a0e6fa2f80b5d7a.webp", sha256: "0ecf423af8a86cd056c5e5322e2fe699f62aaf7bc893d5e79a0e6fa2f80b5d7a", bytes: 14354 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-red-violet.52463a2aee8d1039eded5ba76a9809a409479865ab1f47e4b61ce6f8c406b33d.webp", sha256: "52463a2aee8d1039eded5ba76a9809a409479865ab1f47e4b61ce6f8c406b33d", bytes: 13638 },
  },
  "paint-violet": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-white.6cc7408461ce7203c18845b7c40c3286efbf4ba3d73f2dabd36c6c736ab717cc.webp", sha256: "6cc7408461ce7203c18845b7c40c3286efbf4ba3d73f2dabd36c6c736ab717cc", bytes: 15234 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-blue.60dd2740dd61a4dc03699f3ecb84fa59748fa9b590da232beecf02f789a822ca.webp", sha256: "60dd2740dd61a4dc03699f3ecb84fa59748fa9b590da232beecf02f789a822ca", bytes: 14200 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-green.1b22f21f612df1a51bcb6ff407f4909370db475849c8cac02e94989804d534c5.webp", sha256: "1b22f21f612df1a51bcb6ff407f4909370db475849c8cac02e94989804d534c5", bytes: 14224 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-amber.05e09deb7193ebf89618d3138589bb7332933203b471f466961cf1d3768ccff0.webp", sha256: "05e09deb7193ebf89618d3138589bb7332933203b471f466961cf1d3768ccff0", bytes: 14992 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-red.20c9e5f98e8e52d847025155aa0fc39c3862b393fe2521b24f1fc1e9ca1e7691.webp", sha256: "20c9e5f98e8e52d847025155aa0fc39c3862b393fe2521b24f1fc1e9ca1e7691", bytes: 14332 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-violet-violet.cd06f43afe7b261aa4e9af68de7599d98f21bcb025f9f676cd6659204adf6cf9.webp", sha256: "cd06f43afe7b261aa4e9af68de7599d98f21bcb025f9f676cd6659204adf6cf9", bytes: 14068 },
  },
  "paint-prism": {
    white: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-white.5902db05f130776a27a69428b78d27dc09c47b3efdc49855e94f2cfea0227190.webp", sha256: "5902db05f130776a27a69428b78d27dc09c47b3efdc49855e94f2cfea0227190", bytes: 15704 },
    blue: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-blue.68404879e27eb729330b0a87c4b614b1df728c3a4c796894f94470ea3dd40365.webp", sha256: "68404879e27eb729330b0a87c4b614b1df728c3a4c796894f94470ea3dd40365", bytes: 15082 },
    green: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-green.3718c1e6a52a234b73a2424660a654ea45c88bf8a8c43c52775b769a622f1254.webp", sha256: "3718c1e6a52a234b73a2424660a654ea45c88bf8a8c43c52775b769a622f1254", bytes: 15090 },
    amber: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-amber.ba429ee4dea8e1946e3c93183638796d48a74d778d4054382974a382403bdfea.webp", sha256: "ba429ee4dea8e1946e3c93183638796d48a74d778d4054382974a382403bdfea", bytes: 15730 },
    red: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-red.90f63c3ea15b0d164433c91dbcc42e645cc4b15fba8dbd0fe939887307479512.webp", sha256: "90f63c3ea15b0d164433c91dbcc42e645cc4b15fba8dbd0fe939887307479512", bytes: 14828 },
    violet: { url: "https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-paint-prism-violet.4d233275058d5e07ac8d10dd403a4b0ebdb34d2b93bc59350b667930979bbcd0.webp", sha256: "4d233275058d5e07ac8d10dd403a4b0ebdb34d2b93bc59350b667930979bbcd0", bytes: 14570 },
  },
};

export function isVaultPaint(id: string | null | undefined): id is PaintId {
  return typeof id === "string" && Object.prototype.hasOwnProperty.call(VAULT_PAINT_PINS, id);
}

export type VaultPaintEnv = {
  fetchVerified: (pin: PackPin) => Promise<Uint8Array | null>;
  createObjectURL: (blob: Blob) => string;
  /** Clock for the retry cool-down (tests inject one). */
  now: () => number;
};

const defaultEnv = (): VaultPaintEnv => ({ fetchVerified, createObjectURL: (b) => URL.createObjectURL(b), now: Date.now });

/** A failed sprite is asked for again by the next load call this long after the failure (no timers). */
export const VAULT_PAINT_RETRY_MS = 30_000;

/** Verified blob URLs keyed `${paint}/${tier}`. */
const ready = new Map<string, string>();
/** Fetches in flight (a second caller awaits the same one), and when each failed key last failed. */
const busy = new Map<string, Promise<void>>();
const failedAt = new Map<string, number>();
const listeners = new Set<(paint: string) => void>();

/** Called with the paint id whenever one of its sprites becomes ready. Returns the unsubscribe. */
export function subscribeVaultPaints(fn: (paint: string) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** The map rebuilds its pins only for a sprite of the paint it is showing. */
export function shouldRebuildForPaint(loaded: string, worn: string | null | undefined): boolean {
  return loaded === worn;
}

/** The verified sprite's blob URL, or null until it has loaded. */
export function paintedVaultReady(paint: string, tier: Tier): string | null {
  return ready.get(`${paint}/${tier}`) ?? null;
}

/**
 * Fetch the paint's sprites (all six tiers by default) that are not loaded yet, joining any fetch already in flight.
 * A tier that failed less than VAULT_PAINT_RETRY_MS ago is skipped; after that the next call tries it again. Never
 * throws; a failure just leaves that tier on the stock painting. Resolves once every requested tier's fetch (its own
 * or the one it joined) has settled.
 */
export async function loadVaultPaint(paint: string, tiers: readonly Tier[] = VAULT_PAINT_TIERS, env: Partial<VaultPaintEnv> = {}): Promise<void> {
  if (!isVaultPaint(paint)) return;
  const e = { ...defaultEnv(), ...env };
  const jobs = tiers.map((tier) => {
    const key = `${paint}/${tier}`;
    const pin = VAULT_PAINT_PINS[paint][tier];
    if (!pin || ready.has(key)) return;
    const inFlight = busy.get(key);
    if (inFlight) return inFlight;
    const last = failedAt.get(key);
    if (last !== undefined && e.now() - last < VAULT_PAINT_RETRY_MS) return;
    // Started after the busy entry is set, so even a fetch that throws at once leaves no stale entry.
    const job = Promise.resolve().then(async () => {
      try {
        const bytes = await e.fetchVerified({ ...pin, remote: true });
        if (!bytes) {
          failedAt.set(key, e.now());
          return;
        }
        ready.set(key, e.createObjectURL(new Blob([bytes as unknown as BlobPart], { type: "image/webp" })));
        failedAt.delete(key);
      } catch {
        failedAt.set(key, e.now());
        return;
      } finally {
        if (busy.get(key) === job) busy.delete(key);
      }
      for (const fn of [...listeners]) {
        try {
          fn(paint);
        } catch {
          /* a listener's error is its own */
        }
      }
    });
    busy.set(key, job);
    return job;
  });
  await Promise.all(jobs);
}

/** Tests: forget every loaded, in-flight and failed sprite (the blob URLs are revoked). */
export function resetVaultPaints() {
  for (const url of ready.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* not a blob URL */
    }
  }
  ready.clear();
  busy.clear();
  failedAt.clear();
  listeners.clear();
}
