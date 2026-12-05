import { test } from "node:test";
import assert from "node:assert/strict";
import { PACK_TIMEOUT_MS, setPackEnv } from "./packFetch.ts";
import { vaultPinHtml, vaultSpriteSrc } from "./pins.ts";
import { VAULT_PAINT_PINS, VAULT_PAINT_RETRY_MS, VAULT_PAINT_TIERS, isVaultPaint, loadVaultPaint, paintedVaultReady, resetVaultPaints, shouldRebuildForPaint, subscribeVaultPaints } from "./vaultPaints.ts";
import type { Tier } from "./types";

const PAINTS = ["paint-white", "paint-blue", "paint-green", "paint-amber", "paint-red", "paint-violet", "paint-prism"] as const;
const TIERS: Tier[] = ["white", "blue", "green", "amber", "red", "violet"];

/**
 * The real fetchVerified with a fake network: each pinned URL answers with bytes of the pinned length, and the
 * digest stub reports the pin's sha256 for exactly those bytes (anything else hashes to zeros). No cache, and the
 * backoff waits run at once while the 15 s timeout never fires. No real network call is made.
 */
function fakeNet(reply: (url: string) => Response | Promise<Response>) {
  const byBytes = new Map<Uint8Array, string>();
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchMock = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    return reply(url);
  }) as typeof fetch;
  setPackEnv({
    fetch: fetchMock,
    openCache: async () => null,
    digest: async (b) => {
      for (const [k, sha] of byBytes) if (k.length === b.length && k.every((x, i) => x === b[i])) return sha;
      return "0".repeat(64);
    },
    setTimeout: (fn, ms) => {
      if (ms < PACK_TIMEOUT_MS) queueMicrotask(fn);
      return 0;
    },
    clearTimeout: () => {},
  });
  const pinned = (url: string) => {
    for (const tiers of Object.values(VAULT_PAINT_PINS)) for (const p of Object.values(tiers)) if (p.url === url) return p;
    return null;
  };
  /** A 200 whose bytes match the pin. */
  const good = (url: string) => {
    const pin = pinned(url)!;
    const bytes = new Uint8Array(pin.bytes);
    bytes.set(new TextEncoder().encode(url.slice(-40)));
    byBytes.set(bytes, pin.sha256);
    return new Response(bytes, { status: 200, headers: { "content-type": "image/webp" } });
  };
  return { calls, good, to: (url: string) => calls.filter((c) => c.url === url).length };
}

function cleanup() {
  setPackEnv(null);
  resetVaultPaints();
}

test("0.1.222 the 42 vault-paint pins: 7 paints x 6 tiers on the keyline-packs host", () => {
  assert.deepEqual(Object.keys(VAULT_PAINT_PINS), [...PAINTS]);
  assert.deepEqual([...VAULT_PAINT_TIERS], TIERS);
  let n = 0;
  const shas = new Set<string>();
  for (const paint of PAINTS) {
    assert.deepEqual(Object.keys(VAULT_PAINT_PINS[paint]), TIERS, paint);
    for (const tier of TIERS) {
      const pin = VAULT_PAINT_PINS[paint][tier];
      assert.match(pin.sha256, /^[0-9a-f]{64}$/, `${paint}/${tier}`);
      assert.equal(pin.url, `https://xlockeddown-glitch.github.io/keyline-packs/v2/vault-${paint}-${tier}.${pin.sha256}.webp`);
      assert.ok(Number.isInteger(pin.bytes) && pin.bytes > 0 && pin.bytes < 30_000, `${paint}/${tier}: ${pin.bytes} B`);
      shas.add(pin.sha256);
      n++;
    }
  }
  assert.equal(n, 42);
  assert.equal(shas.size, 42, "every sprite is its own file");
  for (const p of PAINTS) assert.equal(isVaultPaint(p), true, p);
  for (const id of [null, undefined, "", "brass", "copper", "paint-black", "dye-red", "toString", "__proto__"]) assert.equal(isVaultPaint(id), false, String(id));
});

test("0.1.222 a paint loads through fetchVerified (CORS, no credentials) and the pins swap to the blob URL", async () => {
  const net = fakeNet((url) => net.good(url));
  try {
    let heard = 0;
    const off = subscribeVaultPaints(() => heard++);
    for (const tier of TIERS) assert.equal(vaultSpriteSrc(tier, "paint-violet"), `/sprites/vaults/${tier}.webp`, "stock before load");
    await loadVaultPaint("paint-violet");
    assert.equal(heard, 6, "one notice per sprite");
    assert.equal(net.calls.length, 6);
    for (const c of net.calls) {
      assert.equal(c.init?.mode, "cors");
      assert.equal(c.init?.credentials, "omit");
    }
    for (const tier of TIERS) {
      assert.equal(net.to(VAULT_PAINT_PINS["paint-violet"][tier].url), 1, tier);
      const src = paintedVaultReady("paint-violet", tier);
      assert.ok(src?.startsWith("blob:"), `${tier}: ${src}`);
      assert.equal(vaultSpriteSrc(tier, "paint-violet"), src);
      assert.ok(vaultPinHtml({ tier }, { skin: "paint-violet" }).includes(`src="${src}"`));
      // Other paints stay on stock.
      assert.equal(vaultSpriteSrc(tier, "paint-blue"), `/sprites/vaults/${tier}.webp`);
    }
    // Loaded sprites are not fetched again.
    await loadVaultPaint("paint-violet");
    assert.equal(net.calls.length, 6);
    off();
    await loadVaultPaint("paint-blue", ["amber"]);
    assert.equal(heard, 6, "unsubscribed");
    assert.ok(paintedVaultReady("paint-blue", "amber"));
    assert.equal(paintedVaultReady("paint-blue", "red"), null, "only the asked-for tier");
  } finally {
    cleanup();
  }
});

test("0.1.222 concurrent loads share one request per sprite", async () => {
  const net = fakeNet((url) => net.good(url));
  try {
    await Promise.all([loadVaultPaint("paint-prism", ["green"]), loadVaultPaint("paint-prism", ["green"]), loadVaultPaint("paint-prism")]);
    assert.equal(net.to(VAULT_PAINT_PINS["paint-prism"].green.url), 1);
    assert.equal(net.calls.length, 6);
  } finally {
    cleanup();
  }
});

test("0.1.222 a failed sprite stays on the stock painting, says nothing and is not fetched again before the cool-down", async () => {
  const red = VAULT_PAINT_PINS["paint-red"];
  // red/red is a 404, red/green is the wrong bytes (fails the pin), red/blue is a network error; the rest are fine.
  const net = fakeNet((url) => {
    if (url === red.red.url) return new Response("nope", { status: 404 });
    if (url === red.green.url) return new Response(new Uint8Array(red.green.bytes), { status: 200 });
    if (url === red.blue.url) throw new TypeError("network down");
    return net.good(url);
  });
  try {
    let heard = 0;
    subscribeVaultPaints(() => heard++);
    await loadVaultPaint("paint-red");
    assert.equal(heard, 3);
    for (const tier of ["red", "green", "blue"] as const) {
      assert.equal(paintedVaultReady("paint-red", tier), null, tier);
      assert.equal(vaultSpriteSrc(tier, "paint-red"), `/sprites/vaults/${tier}.webp`, tier);
      assert.ok(vaultPinHtml({ tier }, { skin: "paint-red" }).includes(`src="/sprites/vaults/${tier}.webp"`));
      assert.equal(net.to(red[tier].url), 3, `${tier}: the three fetchVerified attempts, no more`);
    }
    for (const tier of ["white", "amber", "violet"] as const) assert.ok(paintedVaultReady("paint-red", tier), tier);
    const before = net.calls.length;
    await loadVaultPaint("paint-red");
    await loadVaultPaint("paint-red", ["red"]);
    assert.equal(net.calls.length, before, "failures wait out the cool-down");
    assert.equal(heard, 3);
  } finally {
    cleanup();
  }
});

test("0.1.222 the env can be injected; a throwing fetch or an unknown id never throws", async () => {
  try {
    let created = 0;
    await loadVaultPaint("paint-amber", ["white", "blue"], {
      fetchVerified: async (pin) => {
        assert.equal(pin.remote, true);
        if (pin.url === VAULT_PAINT_PINS["paint-amber"].blue.url) throw new Error("boom");
        return new Uint8Array([1]);
      },
      createObjectURL: (b) => {
        assert.equal(b.type, "image/webp");
        return `blob:fake/${++created}`;
      },
    });
    assert.equal(paintedVaultReady("paint-amber", "white"), "blob:fake/1");
    assert.equal(paintedVaultReady("paint-amber", "blue"), null);
    let asked = 0;
    for (const id of ["brass", "copper", "mystery", ""]) await loadVaultPaint(id, TIERS, { fetchVerified: async () => (asked++, null) });
    assert.equal(asked, 0, "only vault paints fetch");
    // A listener that throws does not stop the load.
    subscribeVaultPaints(() => {
      throw new Error("listener");
    });
    await loadVaultPaint("paint-green", ["green"], { fetchVerified: async () => new Uint8Array([1]), createObjectURL: () => "blob:fake/g" });
    assert.equal(vaultSpriteSrc("green", "paint-green"), "blob:fake/g");
  } finally {
    cleanup();
  }
});

/** An env with a hand-driven clock and a fetch the test settles. */
function manualEnv() {
  let t = 1_000_000;
  const pending: { url: string; settle: (b: Uint8Array | null | Error) => void }[] = [];
  let urls = 0;
  const env = {
    now: () => t,
    fetchVerified: (pin: { url: string }) =>
      new Promise<Uint8Array | null>((resolve, reject) => {
        pending.push({ url: pin.url, settle: (b) => (b instanceof Error ? reject(b) : resolve(b)) });
      }),
    createObjectURL: () => `blob:test/${++urls}`,
  };
  const tick = () => new Promise<void>((r) => setImmediate(r));
  return { env, pending, tick, advance: (ms: number) => (t += ms) };
}

test("0.1.223 listeners get the paint id; the map rebuilds only for the worn paint", async () => {
  try {
    const heard: string[] = [];
    subscribeVaultPaints((paint) => heard.push(paint));
    const ok = { fetchVerified: async () => new Uint8Array([1]), createObjectURL: () => "blob:test/x" };
    await loadVaultPaint("paint-white", ["amber"], ok);
    await loadVaultPaint("paint-violet", ["red", "blue"], ok);
    assert.deepEqual(heard, ["paint-white", "paint-violet", "paint-violet"]);
    assert.equal(shouldRebuildForPaint("paint-violet", "paint-violet"), true);
    // The print shop's swatch loads paint-white while brass (or a metal, or another paint) is worn.
    for (const worn of [null, undefined, "brass", "copper", "paint-violet"]) assert.equal(shouldRebuildForPaint("paint-white", worn), false, String(worn));
  } finally {
    cleanup();
  }
});

test("0.1.223 a failed sprite is not refetched before the cool-down, then retries and lands", async () => {
  const m = manualEnv();
  try {
    let heard = 0;
    subscribeVaultPaints(() => heard++);
    const first = loadVaultPaint("paint-blue", ["green"], m.env);
    await m.tick();
    assert.equal(m.pending.length, 1);
    m.pending[0]!.settle(new Error("network down"));
    await first;
    assert.equal(paintedVaultReady("paint-blue", "green"), null);
    m.advance(VAULT_PAINT_RETRY_MS - 1);
    await loadVaultPaint("paint-blue", ["green"], m.env);
    assert.equal(m.pending.length, 1, "no refetch inside the cool-down");
    assert.equal(vaultSpriteSrc("green", "paint-blue"), "/sprites/vaults/green.webp");
    m.advance(1);
    const retry = loadVaultPaint("paint-blue", ["green"], m.env);
    await m.tick();
    assert.equal(m.pending.length, 2, "the next call after the cool-down retries");
    m.pending[1]!.settle(new Uint8Array([1]));
    await retry;
    assert.equal(paintedVaultReady("paint-blue", "green"), "blob:test/1");
    assert.equal(vaultSpriteSrc("green", "paint-blue"), "blob:test/1");
    assert.equal(heard, 1, "only the success is announced");
  } finally {
    cleanup();
  }
});

test("0.1.223 a second caller on an in-flight sprite resolves only after that fetch settles", async () => {
  const m = manualEnv();
  try {
    let firstDone = false;
    let secondDone = false;
    const first = loadVaultPaint("paint-amber", ["violet"], m.env).then(() => (firstDone = true));
    await m.tick();
    const second = loadVaultPaint("paint-amber", ["violet"], m.env).then(() => (secondDone = true));
    await m.tick();
    assert.equal(m.pending.length, 1, "one request");
    assert.equal(secondDone, false, "the second caller waits for the shared fetch");
    assert.equal(firstDone, false);
    m.pending[0]!.settle(new Uint8Array([1]));
    await Promise.all([first, second]);
    assert.equal(secondDone, true);
    assert.equal(paintedVaultReady("paint-amber", "violet"), "blob:test/1");
  } finally {
    cleanup();
  }
});

test("0.1.223 a digest-less fetch (fetchVerified null) stays on the stock painting", async () => {
  try {
    let heard = 0;
    subscribeVaultPaints(() => heard++);
    let made = 0;
    await loadVaultPaint("paint-prism", TIERS, { fetchVerified: async () => null, createObjectURL: () => `blob:test/${++made}` });
    assert.equal(made, 0);
    assert.equal(heard, 0);
    for (const tier of TIERS) {
      assert.equal(paintedVaultReady("paint-prism", tier), null, tier);
      assert.equal(vaultSpriteSrc(tier, "paint-prism"), `/sprites/vaults/${tier}.webp`, tier);
    }
  } finally {
    cleanup();
  }
});

test("0.1.223 resetVaultPaints revokes every blob URL and forgets the sprites", async () => {
  const real = URL.revokeObjectURL;
  const revoked: string[] = [];
  URL.revokeObjectURL = (url: string) => void revoked.push(url);
  try {
    let n = 0;
    await loadVaultPaint("paint-red", ["white", "blue"], { fetchVerified: async () => new Uint8Array([1]), createObjectURL: () => `blob:test/r${++n}` });
    resetVaultPaints();
    assert.deepEqual(revoked.sort(), ["blob:test/r1", "blob:test/r2"]);
    assert.equal(paintedVaultReady("paint-red", "white"), null);
    assert.equal(vaultSpriteSrc("blue", "paint-red"), "/sprites/vaults/blue.webp");
  } finally {
    URL.revokeObjectURL = real;
    cleanup();
  }
});
