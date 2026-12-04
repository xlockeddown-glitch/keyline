// 0.1.180 (CARD-182): the Philly on-demand city pack. Nothing here touches the network: the pack host is a mock that
// serves the vendored pack bytes (src/game/fixtures/packs), and timers are a fake clock.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fetchVerified, PACK_BACKOFF_MS, PACK_TIMEOUT_MS, setPackEnv, verifyPack } from "./packFetch.ts";
import {
  bootstrapDrive,
  bootstrapStreets,
  cityLoadStatus,
  cityPin,
  loadBakedCity,
  nearest,
  PACK_CITIES,
  PackUnavailableError,
  resetCityLoads,
  retryCityLoad,
  routeOnGraph,
  type CityEntry,
} from "./streets.ts";
import { mountCityOverlay, OVERLAY_CLASS } from "./cityOverlay.ts";
import { CITIES } from "./data.ts";

const root = new URL("../../", import.meta.url);
const read = (rel: string) => new Uint8Array(readFileSync(new URL(rel, root)));
const sha = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const manifestText = readFileSync(new URL("public/streets/v2/manifest.json", root), "utf8");
const manifest = JSON.parse(manifestText) as { v: number; cities: Record<string, CityEntry> };
const philly = manifest.cities.philly!;
const PHILLY_SHA = "d659096900a0265dda7f575b0422366ef6cddbdf0112e0e5b53db6535db7f786";
const OVERLAY_SHA = "55fced49c059347884661061fb5427ae00785bcd2b9091e070f7af86435b1199";
const AUSTIN_OVERLAY_SHA_197 = "3f77b3e6e1684fbbedc8be08e863107b658e966b10e06f168fbf666577bd191e";
const AUSTIN_OVERLAY_BYTES_197 = 239_076;
const AUSTIN_OVERLAY_SHA = "c0ae9f0f4f1e68a27f5f1c66a8df8e536822c57e999eaeed74b743c058e2f4bf";
const AUSTIN_OVERLAY_BYTES = 261_858;
const NOLA_OVERLAY_SHA_197 = "fc23d3d35bccb1076ba74c56d399fa3fb938e1575f722b2554c27222dc344ce1";
const NOLA_OVERLAY_BYTES_197 = 190_378;
const NOLA_OVERLAY_SHA = "1a23efd7eba409bbb34f072968d6c59f1c6e8596d1589577158289ebb3848722";
const NOLA_OVERLAY_BYTES = 254_634;
const BOSTON_OVERLAY_SHA_197 = "c20c243bfac92b48bd0eedadf5c7d9d78b242707495bd71adccb04e1ad52fdc2";
const BOSTON_OVERLAY_BYTES_197 = 261_344;
const BOSTON_OVERLAY_SHA = "eb8ae3ae31441835e05f871e49aef58a2763c63a17796c2f3e0db5ac42738a52";
const BOSTON_OVERLAY_BYTES = 261_394;
const SEATTLE_OVERLAY_SHA = "c6462088519b55cf9f2956a64d4b41229897bce5af02d2210216cda02154bc4a";
const SEATTLE_OVERLAY_BYTES = 259_158;
const SEATTLE_OVERLAY_SHA_196 = "06129459ebcc2c50ace82b5d5b59c020baa671f987e8a1a4824cae96477462f9";
const SEATTLE_OVERLAY_BYTES_196 = 252_738;
const DENVER_OVERLAY_SHA_198 = "bba1c8a640dc514bd3f04033c7fda504727a16d18e77ce1c4c835dbee4698566";
const DENVER_OVERLAY_BYTES_198 = 218_124;
const DENVER_OVERLAY_SHA = "cb351dd3d7267b85a767edb699ffe3a4c0ed68db452493689739bf2cf1bdd64a";
const DENVER_OVERLAY_BYTES = 262_080;
const NASHVILLE_OVERLAY_SHA_199 = "2d00c13cffd0e526b3a3e620955ef9549cdea4553d58f90af48d2946ca8a2912";
const NASHVILLE_OVERLAY_BYTES_199 = 252_980;
const NASHVILLE_OVERLAY_SHA = "42aa37edd5747c449e0e74204953914fd3bc4b5679e25edf3cdf01eb327e99cb";
const NASHVILLE_OVERLAY_BYTES = 258_626;
const CHICAGO_OVERLAY_SHA = "d951a0f973d7cf4d83e8a6c79687d548d62fe166c5e71c703ceaf5f8460cbbfa";
const CHICAGO_OVERLAY_BYTES = 256_942;
const NYC_OVERLAY_SHA = "4fba805229a0f902f961241f0f3d74a659a0f42fdb7a90e1d22523e42cc9b2cc";
const NYC_OVERLAY_BYTES = 256_654;
const SF_OVERLAY_SHA = "38d9298e199a685925c2e848574b913036542ed15221cdc1aa30065f6ce380de";
const SF_OVERLAY_BYTES = 258_370;
const LA_OVERLAY_SHA = "fbd9675599b5ae24f09ed474329e38853736d07641fedb8d867bbbf3988d16bd";
const LA_OVERLAY_BYTES = 258_218;
const LONDON_OVERLAY_SHA = "86d3b19801e92963e49bf3dfd4cf7f72d16aade9455806a4db26460378dedab3";
const LONDON_OVERLAY_BYTES = 255_454;
const TORONTO_OVERLAY_SHA = "62b785da01f89795ac18ea47ccafe7c070750b028c238ff4f3e48badcbd1c693";
const TORONTO_OVERLAY_BYTES = 260_876;
const DETROIT_OVERLAY_SHA = "3c7ee7a09cfb2dc56ac08d2020229e20d038fc862eb3c34c44309b5cafc45416";
const DETROIT_OVERLAY_BYTES = 257_150;
const TUCSON_OVERLAY_SHA = "bc1171573ba518253f98c1742434d211041793189323394f945e1dd9aa7f8a8f";
const TUCSON_OVERLAY_BYTES = 259_504;
const TEMPLE_OVERLAY_SHA = "32bd808dce00d498f17b6f94197bfde5efe40e88dc48ef1da21d5436bcb47989";
const TEMPLE_OVERLAY_BYTES = 243_252;
const HOST = "https://xlockeddown-glitch.github.io/keyline-packs/v2/";
const pack = read(`src/game/fixtures/packs/${philly.file}`);
const phillyPin = cityPin(philly)!;

/** Timers fire only when the work under test is parked on one, earliest first; `now` is the virtual clock. */
function fakeClock() {
  type T = { at: number; fn: () => void; dead: boolean };
  const q: T[] = [];
  const clock = {
    now: 0,
    setTimeout: (fn: () => void, ms: number): unknown => {
      const t = { at: clock.now + ms, fn, dead: false };
      q.push(t);
      return t;
    },
    clearTimeout: (h: unknown) => {
      if (h) (h as T).dead = true;
    },
    async run<R>(p: Promise<R>): Promise<R> {
      let done = false;
      p.then(
        () => (done = true),
        () => (done = true),
      );
      const giveUp = Date.now() + 30_000;
      while (!done && Date.now() < giveUp) {
        await new Promise((r) => setImmediate(r));
        if (done) break;
        const next = q.filter((t) => !t.dead).sort((a, b) => a.at - b.at)[0];
        if (!next) {
          await new Promise((r) => globalThis.setTimeout(r, 1)); // real async work (inflate, a Response body) is still running
          continue;
        }
        next.dead = true;
        clock.now = next.at;
        next.fn();
      }
      assert.ok(done, "the work under test settled");
      return p;
    },
  };
  return clock;
}

function fakeCache() {
  const store = new Map<string, Uint8Array>();
  const cache = {
    store,
    async match(url: string) {
      const b = store.get(url);
      return b ? new Response(b.slice()) : undefined;
    },
    async put(url: string, res: Response) {
      store.set(url, new Uint8Array(await res.arrayBuffer()));
    },
    async delete(req: string | { url: string }) {
      return store.delete(typeof req === "string" ? req : req.url);
    },
    async keys() {
      return [...store.keys()].map((url) => ({ url }));
    },
  };
  return cache;
}

type Call = { url: string; init: RequestInit | undefined; at: number };
type Reply = Uint8Array | "down" | "hang" | "hang-body" | 404;
/** A pack reply resolves in microtasks, so the fake clock never fires the 15 s timer ahead of a good download. */
function packReply(r: Reply): Promise<Response> {
  if (r === "hang") return new Promise<Response>(() => {});
  if (r === "down") return Promise.reject(new TypeError("Failed to fetch"));
  if (r === 404) return Promise.resolve({ status: 404, ok: false, arrayBuffer: async () => new ArrayBuffer(0) } as unknown as Response);
  if (r === "hang-body") return Promise.resolve({ status: 200, ok: true, arrayBuffer: () => new Promise<ArrayBuffer>(() => {}) } as unknown as Response);
  return Promise.resolve({ status: 200, ok: true, arrayBuffer: async () => r.slice().buffer } as unknown as Response);
}

/** The app's origin (manifest + the 15 bundled cities from public/) plus a scriptable pack host. */
function harness(opts: { manifest?: string } = {}) {
  const clock = fakeClock();
  const cache = fakeCache();
  const calls: Call[] = [];
  const remote = new Map<string, Reply | ((n: number) => Reply)>();
  const seen = new Map<string, number>();
  const fetchMock = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push({ url, init, at: clock.now });
    if (url === "/streets/v2/manifest.json") return new Response(opts.manifest ?? manifestText, { status: 200 });
    if (url.startsWith("/streets/v2/")) return packReply(read(`public${url}`));
    if (remote.has(url)) {
      const n = seen.get(url) ?? 0;
      seen.set(url, n + 1);
      const r = remote.get(url)!;
      return packReply(typeof r === "function" ? r(n) : r);
    }
    throw new TypeError(`network down: ${url}`); // server fn, Overpass, OSRM, tiles
  }) as typeof fetch;
  const realFetch = globalThis.fetch;
  globalThis.fetch = fetchMock; // osrmRoute / Overpass / the server fn use the global one
  resetCityLoads();
  setPackEnv({
    fetch: fetchMock,
    openCache: async () => cache as unknown as Cache,
    digest: async (b) => sha(b),
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
  });
  return {
    clock,
    cache,
    calls,
    remote,
    to: (url: string) => calls.filter((c) => c.url === url),
    live: () => calls.filter((c) => !c.url.startsWith("/streets/v2/") && !c.url.startsWith(HOST)),
    done() {
      setPackEnv(null);
      resetCityLoads();
      globalThis.fetch = realFetch;
    },
  };
}

function filesUnder(dir: URL): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...filesUnder(new URL(`${e.name}/`, dir)));
    else out.push(e.name);
  }
  return out;
}

test("manifest: one field shape for all 16 cities; local pins match public/streets/v2; the Philly pin matches the vendored pack; no Philly file in public/", () => {
  const ids = Object.keys(manifest.cities);
  assert.equal(ids.length, 16);
  assert.deepEqual([...ids].sort(), Object.keys(CITIES).sort());
  const shape = ["file", "snapshot", "bytes", "gz", "sha256", "origin", "url", "overlay"];
  const onDisk = readdirSync(new URL("public/streets/v2/", root)).filter((f) => f.endsWith(".json.gz"));
  for (const id of ids) {
    const e = manifest.cities[id]!;
    assert.deepEqual(Object.keys(e), shape, `${id} field shape`);
    assert.match(e.sha256, /^[0-9a-f]{64}$/, `${id} sha256`);
    assert.ok(Number.isInteger(e.gz) && Number.isInteger(e.bytes), `${id} sizes`);
    if (id === "philly") continue;
    assert.equal(e.origin, "local", `${id} is bundled`);
    assert.equal(e.url, `/streets/v2/${e.file}`);
    if (id === "austin" || id === "nola" || id === "boston" || id === "seattle" || id === "denver" || id === "nashville" || id === "chicago" || id === "nyc" || id === "sf" || id === "la" || id === "london" || id === "toronto" || id === "detroit" || id === "tucson" || id === "temple") assert.ok(e.overlay, `${id} pins an overlay: its graph stays bundled, the painted layer is on the pack host`);
    else assert.equal(e.overlay, null, `${id} has no overlay`);
    const bytes = read(`public/streets/v2/${e.file}`);
    assert.equal(bytes.length, e.gz, `${id} gz length`);
    assert.equal(sha(bytes), e.sha256, `${id} sha256 of the file on disk`);
  }
  assert.equal(onDisk.length, 15, "15 bundled city files, nothing stale");
  assert.deepEqual(ids.filter((id) => manifest.cities[id]!.origin === "remote"), [...PACK_CITIES], "PACK_CITIES is the manifest's remote set");

  assert.equal(philly.origin, "remote");
  assert.equal(philly.file, `philly.${PHILLY_SHA}.json.gz`);
  assert.equal(philly.url, `${HOST}philly.${PHILLY_SHA}.json.gz`);
  assert.equal(philly.sha256, PHILLY_SHA);
  assert.equal(philly.gz, 389_472);
  assert.equal(pack.length, philly.gz, "vendored pack length is the pin");
  assert.equal(sha(pack), philly.sha256, "vendored pack sha256 is the pin");
  assert.deepEqual(philly.overlay, {
    url: `${HOST}philly-overlay.${OVERLAY_SHA}.webp`,
    sha256: OVERLAY_SHA,
    bytes: 259_144,
    w: 2222,
    h: 2280,
    bounds: { nw: [39.97751, -75.198], ne: [39.97751, -75.13056], se: [39.92448, -75.13056], sw: [39.92448, -75.198] },
  });

  const stray = filesUnder(new URL("public/", root)).filter((f) => /^philly.*\.json\.gz$/.test(f) || f.startsWith("philly-overlay") || f.startsWith("austin-overlay") || f.startsWith("nola-overlay") || f.startsWith("boston-overlay") || f.startsWith("seattle-overlay") || f.startsWith("denver-overlay") || f.startsWith("nashville-overlay") || f.startsWith("chicago-overlay") || f.startsWith("nyc-overlay") || f.startsWith("sf-overlay") || f.startsWith("la-overlay") || f.startsWith("london-overlay") || f.startsWith("toronto-overlay") || f.startsWith("detroit-overlay") || f.startsWith("tucson-overlay") || f.startsWith("temple-overlay"));
  assert.deepEqual(stray, [], "no philly*.json.gz and no philly-/austin-/nola-/boston-/seattle-/denver-/nashville-/chicago-/nyc-/sf-/la-/london-/toronto-/detroit-/tucson-/temple-overlay* anywhere under public/");

  // 0.1.189: Austin keeps its bundled graph (origin local); only the painted overlay is remote.
  const austin = manifest.cities.austin!;
  assert.equal(austin.origin, "local");
  assert.equal(austin.url, `/streets/v2/${austin.file}`);
  assert.deepEqual(austin.overlay, {
    url: `${HOST}austin-overlay.${AUSTIN_OVERLAY_SHA}.webp`,
    sha256: AUSTIN_OVERLAY_SHA,
    bytes: AUSTIN_OVERLAY_BYTES,
    w: 1838,
    h: 3794,
    bounds: { nw: [30.32908, -97.78296], ne: [30.32908, -97.71664], se: [30.21082, -97.71664], sw: [30.21082, -97.78296] },
  });
  assert.ok(austin.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Austin too");

  // 0.1.194: New Orleans keeps its bundled graph (origin local); only the painted overlay is remote.
  const nola = manifest.cities.nola!;
  assert.equal(nola.origin, "local");
  assert.equal(nola.url, `/streets/v2/${nola.file}`);
  assert.deepEqual(nola.overlay, {
    url: `${HOST}nola-overlay.${NOLA_OVERLAY_SHA}.webp`,
    sha256: NOLA_OVERLAY_SHA,
    bytes: NOLA_OVERLAY_BYTES,
    w: 2801,
    h: 3054,
    bounds: { nw: [29.9775, -90.09363], ne: [29.9775, -90.03353], se: [29.92072, -90.03353], sw: [29.92072, -90.09363] },
  });
  assert.ok(nola.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for New Orleans too");

  // 0.1.195: Boston keeps its bundled graph (origin local); only the painted overlay is remote.
  const boston = manifest.cities.boston!;
  assert.equal(boston.origin, "local");
  assert.equal(boston.url, `/streets/v2/${boston.file}`);
  assert.deepEqual(boston.overlay, {
    url: `${HOST}boston-overlay.${BOSTON_OVERLAY_SHA}.webp`,
    sha256: BOSTON_OVERLAY_SHA,
    bytes: BOSTON_OVERLAY_BYTES,
    w: 2420,
    h: 1861,
    bounds: { nw: [42.38518, -71.12784], ne: [42.38518, -71.03094], se: [42.33012, -71.03094], sw: [42.33012, -71.12784] },
  });
  assert.ok(boston.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Boston too");

  // 0.1.196: Seattle keeps its bundled graph (origin local); only the painted overlay is remote.
  const seattle = manifest.cities.seattle!;
  assert.equal(seattle.origin, "local");
  assert.equal(seattle.url, `/streets/v2/${seattle.file}`);
  assert.deepEqual(seattle.overlay, {
    url: `${HOST}seattle-overlay.${SEATTLE_OVERLAY_SHA}.webp`,
    sha256: SEATTLE_OVERLAY_SHA,
    bytes: SEATTLE_OVERLAY_BYTES,
    w: 2181,
    h: 2647,
    bounds: { nw: [47.63744, -122.37189], ne: [47.63744, -122.30572], se: [47.58328, -122.30572], sw: [47.58328, -122.37189] },
  });
  assert.ok(seattle.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Seattle too");

  // 0.1.198: Denver keeps its bundled graph (origin local); only the painted overlay is remote.
  const denver = manifest.cities.denver!;
  assert.equal(denver.origin, "local");
  assert.equal(denver.url, `/streets/v2/${denver.file}`);
  assert.deepEqual(denver.overlay, {
    url: `${HOST}denver-overlay.${DENVER_OVERLAY_SHA}.webp`,
    sha256: DENVER_OVERLAY_SHA,
    bytes: DENVER_OVERLAY_BYTES,
    w: 2432,
    h: 1914,
    bounds: { nw: [39.76855, -105.02973], ne: [39.76855, -104.95594], se: [39.7239, -104.95594], sw: [39.7239, -105.02973] },
  });
  assert.ok(denver.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Denver too");

  // 0.1.199: Nashville keeps its bundled graph (origin local); only the painted overlay is remote.
  const nashville = manifest.cities.nashville!;
  assert.equal(nashville.origin, "local");
  assert.equal(nashville.url, `/streets/v2/${nashville.file}`);
  assert.deepEqual(nashville.overlay, {
    url: `${HOST}nashville-overlay.${NASHVILLE_OVERLAY_SHA}.webp`,
    sha256: NASHVILLE_OVERLAY_SHA,
    bytes: NASHVILLE_OVERLAY_BYTES,
    w: 2737,
    h: 2577,
    bounds: { nw: [36.18158, -86.81392], ne: [36.18158, -86.75518], se: [36.13693, -86.75518], sw: [36.13693, -86.81392] },
  });
  assert.ok(nashville.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Nashville too");

  // 0.1.209: Chicago keeps its bundled graph (origin local); only the painted overlay is remote.
  const chicago = manifest.cities.chicago!;
  assert.equal(chicago.origin, "local");
  assert.equal(chicago.url, `/streets/v2/${chicago.file}`);
  assert.deepEqual(chicago.overlay, {
    url: `${HOST}chicago-overlay.${CHICAGO_OVERLAY_SHA}.webp`,
    sha256: CHICAGO_OVERLAY_SHA,
    bytes: CHICAGO_OVERLAY_BYTES,
    w: 956,
    h: 1925,
    bounds: { nw: [41.95648, -87.68816], ne: [41.95648, -87.57214], se: [41.78252, -87.57214], sw: [41.78252, -87.68816] },
  });
  assert.ok(chicago.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Chicago too");

  // 0.1.210: New York keeps its bundled graph (origin local); only the painted overlay is remote.
  const nyc = manifest.cities.nyc!;
  assert.equal(nyc.origin, "local");
  assert.equal(nyc.url, `/streets/v2/${nyc.file}`);
  assert.deepEqual(nyc.overlay, {
    url: `${HOST}nyc-overlay.${NYC_OVERLAY_SHA}.webp`,
    sha256: NYC_OVERLAY_SHA,
    bytes: NYC_OVERLAY_BYTES,
    w: 1329,
    h: 2092,
    bounds: { nw: [40.79143, -74.02767], ne: [40.79143, -73.94701], se: [40.69522, -73.94701], sw: [40.69522, -74.02767] },
  });
  assert.ok(nyc.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for New York too");

  // 0.1.212: San Francisco keeps its bundled graph (origin local); only the painted overlay is remote.
  const sf = manifest.cities.sf!;
  assert.equal(sf.origin, "local");
  assert.equal(sf.url, `/streets/v2/${sf.file}`);
  assert.deepEqual(sf.overlay, {
    url: `${HOST}sf-overlay.${SF_OVERLAY_SHA}.webp`,
    sha256: SF_OVERLAY_SHA,
    bytes: SF_OVERLAY_BYTES,
    w: 1989,
    h: 1753,
    bounds: { nw: [37.81704, -122.48053], ne: [37.81704, -122.37901], se: [37.74632, -122.37901], sw: [37.74632, -122.48053] },
  });
  assert.ok(sf.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for San Francisco too");

  // 0.1.213: Los Angeles keeps its bundled graph (origin local); only the painted overlay is remote.
  const la = manifest.cities.la!;
  assert.equal(la.origin, "local");
  assert.equal(la.url, `/streets/v2/${la.file}`);
  assert.deepEqual(la.overlay, {
    url: `${HOST}la-overlay.${LA_OVERLAY_SHA}.webp`,
    sha256: LA_OVERLAY_SHA,
    bytes: LA_OVERLAY_BYTES,
    w: 2655,
    h: 2413,
    bounds: { nw: [34.12746, -118.37046], ne: [34.12746, -118.20932], se: [34.00612, -118.20932], sw: [34.00612, -118.37046] },
  });
  assert.ok(la.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Los Angeles too");

  // 0.1.214: London keeps its bundled graph (origin local); only the painted overlay is remote.
  const london = manifest.cities.london!;
  assert.equal(london.origin, "local");
  assert.equal(london.url, `/streets/v2/${london.file}`);
  assert.deepEqual(london.overlay, {
    url: `${HOST}london-overlay.${LONDON_OVERLAY_SHA}.webp`,
    sha256: LONDON_OVERLAY_SHA,
    bytes: LONDON_OVERLAY_BYTES,
    w: 1551,
    h: 965,
    bounds: { nw: [51.54008, -0.1919], ne: [51.54008, -0.05881], se: [51.48852, -0.05881], sw: [51.48852, -0.1919] },
  });
  assert.ok(london.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for London too");

  // 0.1.215: Toronto keeps its bundled graph (origin local); only the painted overlay is remote.
  const toronto = manifest.cities.toronto!;
  assert.equal(toronto.origin, "local");
  assert.equal(toronto.url, `/streets/v2/${toronto.file}`);
  assert.deepEqual(toronto.overlay, {
    url: `${HOST}toronto-overlay.${TORONTO_OVERLAY_SHA}.webp`,
    sha256: TORONTO_OVERLAY_SHA,
    bytes: TORONTO_OVERLAY_BYTES,
    w: 2104,
    h: 1262,
    bounds: { nw: [43.68608, -79.47488], ne: [43.68608, -79.34716], se: [43.63068, -79.34716], sw: [43.63068, -79.47488] },
  });
  assert.ok(toronto.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Toronto too");

  // 0.1.216: Detroit keeps its bundled graph (origin local); only the painted overlay is remote.
  const detroit = manifest.cities.detroit!;
  assert.equal(detroit.origin, "local");
  assert.equal(detroit.url, `/streets/v2/${detroit.file}`);
  assert.deepEqual(detroit.overlay, {
    url: `${HOST}detroit-overlay.${DETROIT_OVERLAY_SHA}.webp`,
    sha256: DETROIT_OVERLAY_SHA,
    bytes: DETROIT_OVERLAY_BYTES,
    w: 1451,
    h: 980,
    bounds: { nw: [42.37758, -83.09944], ne: [42.37758, -82.97486], se: [42.31542, -82.97486], sw: [42.31542, -83.09944] },
  });
  assert.ok(detroit.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Detroit too");

  // 0.1.217: Tucson keeps its bundled graph (origin local); only the painted overlay is remote.
  const tucson = manifest.cities.tucson!;
  assert.equal(tucson.origin, "local");
  assert.equal(tucson.url, `/streets/v2/${tucson.file}`);
  assert.deepEqual(tucson.overlay, {
    url: `${HOST}tucson-overlay.${TUCSON_OVERLAY_SHA}.webp`,
    sha256: TUCSON_OVERLAY_SHA,
    bytes: TUCSON_OVERLAY_BYTES,
    w: 2193,
    h: 2486,
    bounds: { nw: [32.24374, -111.01704], ne: [32.24374, -110.85875], se: [32.09187, -110.85875], sw: [32.09187, -111.01704] },
  });
  assert.ok(tucson.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Tucson too");

  // 0.1.218: Temple keeps its bundled graph (origin local); only the painted overlay is remote.
  const temple = manifest.cities.temple!;
  assert.equal(temple.origin, "local");
  assert.equal(temple.url, `/streets/v2/${temple.file}`);
  assert.deepEqual(temple.overlay, {
    url: `${HOST}temple-overlay.${TEMPLE_OVERLAY_SHA}.webp`,
    sha256: TEMPLE_OVERLAY_SHA,
    bytes: TEMPLE_OVERLAY_BYTES,
    w: 2638,
    h: 2014,
    bounds: { nw: [31.15975, -97.50294], ne: [31.15975, -97.31252], se: [31.03531, -97.31252], sw: [31.03531, -97.50294] },
  });
  assert.ok(temple.overlay!.bytes <= 262_144, "the pack overlay cap (256 KiB) holds for Temple too");
});

test("the pack fetch is a simple CORS GET: mode cors, credentials omit, no headers; a bundled city stays a plain same-origin GET", async () => {
  const h = harness();
  try {
    h.remote.set(phillyPin.url, pack);
    const bytes = await h.clock.run(fetchVerified(phillyPin));
    assert.equal(sha(bytes!), PHILLY_SHA);
    const [call] = h.to(phillyPin.url);
    assert.equal(h.to(phillyPin.url).length, 1);
    assert.equal(call!.init?.mode, "cors");
    assert.equal(call!.init?.credentials, "omit");
    assert.equal("headers" in call!.init!, false, "no custom headers (no preflight)");
    assert.equal(call!.init?.method ?? "GET", "GET");
    assert.deepEqual(Object.keys(call!.init!).sort(), ["credentials", "mode", "signal"]);
    assert.ok(call!.init?.signal instanceof AbortSignal, "the attempt can be timed out");

    const temple = cityPin(manifest.cities.temple)!;
    assert.ok(await h.clock.run(fetchVerified(temple)));
    assert.deepEqual(Object.keys(h.to(temple.url)[0]!.init!), ["signal"]);
  } finally {
    h.done();
  }
});

test("sha256 or length mismatch is rejected and not cached", async () => {
  for (const kind of ["sha256", "length", "longer"] as const) {
    const h = harness();
    try {
      const bad = kind === "sha256" ? pack.slice() : kind === "length" ? pack.slice(0, pack.length - 1) : new Uint8Array([...pack, 0]);
      if (kind === "sha256") bad[1000] = bad[1000]! ^ 0xff; // same length, one byte off
      h.remote.set(phillyPin.url, bad);
      const got = await h.clock.run(fetchVerified(phillyPin));
      assert.equal(got, null, `${kind}: rejected`);
      assert.equal(h.to(phillyPin.url).length, 3, `${kind}: each mismatch is a failed attempt`);
      assert.equal(h.cache.store.size, 0, `${kind}: never cached`);
      // And through the loader: never inflated or used.
      assert.equal(await h.clock.run(loadBakedCity("philly")), null);
      assert.equal(cityLoadStatus("philly"), "failed");
      assert.equal(h.cache.store.has(phillyPin.url), false);
    } finally {
      h.done();
    }
  }
});

test("hashed URL change is fetched, old cache is not reused", async () => {
  const h = harness();
  try {
    // A previous publish's pack sits in the cache under its own hashed URL (and the pre-0.1.180 bundled Philly file).
    const oldUrl = `${HOST}philly.${"0".repeat(64)}.json.gz`;
    const oldBundled = "/streets/v2/philly.950f3989dd.json.gz";
    const oldBytes = new TextEncoder().encode("an older philly pack");
    h.cache.store.set(oldUrl, oldBytes);
    h.cache.store.set(oldBundled, oldBytes);
    h.cache.store.set(`${HOST}philly-overlay.${OVERLAY_SHA}.webp`, new Uint8Array([1])); // another stem: kept
    h.remote.set(phillyPin.url, pack);
    const got = await h.clock.run(fetchVerified(phillyPin));
    assert.equal(sha(got!), PHILLY_SHA, "the new hashed URL's bytes");
    assert.equal(h.to(phillyPin.url).length, 1, "the new hashed URL is fetched");
    assert.equal(h.to(oldUrl).length, 0);
    assert.equal(h.cache.store.has(oldUrl), false, "the older pack is dropped");
    assert.equal(h.cache.store.has(oldBundled), false, "so is the old bundled file");
    assert.equal(sha(h.cache.store.get(phillyPin.url)!), PHILLY_SHA, "the new one is cached");
    assert.ok(h.cache.store.has(`${HOST}philly-overlay.${OVERLAY_SHA}.webp`), "the overlay is its own file family");

    // Host down and only an older pack cached: it is not used.
    const h2 = harness();
    try {
      h2.cache.store.set(oldUrl, oldBytes);
      h2.remote.set(phillyPin.url, "down");
      assert.equal(await h2.clock.run(fetchVerified(phillyPin)), null);
    } finally {
      h2.done();
    }
  } finally {
    h.done();
  }
});

test("a tampered cache entry is discarded and refetched", async () => {
  const h = harness();
  try {
    const bad = pack.slice();
    bad[bad.length - 9] = bad[bad.length - 9]! ^ 0x01;
    h.cache.store.set(phillyPin.url, bad);
    h.remote.set(phillyPin.url, pack);
    const got = await h.clock.run(fetchVerified(phillyPin));
    assert.equal(sha(got!), PHILLY_SHA, "the bytes used are the refetched, verified ones");
    assert.equal(h.to(phillyPin.url).length, 1, "refetched");
    assert.equal(sha(h.cache.store.get(phillyPin.url)!), PHILLY_SHA, "the cache holds the good copy again");

    // Tampered (truncated this time) and the host is down: the entry is deleted and nothing is used.
    const h2 = harness();
    try {
      h2.cache.store.set(phillyPin.url, pack.slice(0, 1000));
      h2.remote.set(phillyPin.url, "down");
      assert.equal(await h2.clock.run(fetchVerified(phillyPin)), null);
      assert.equal(h2.cache.store.has(phillyPin.url), false, "discarded");
      assert.equal(h2.to(phillyPin.url).length, 3);
    } finally {
      h2.done();
    }
  } finally {
    h.done();
  }
});

test("Philly pack host down on first arrival shows retry notice and leaves other cities playable", async () => {
  const h = harness();
  try {
    h.remote.set(phillyPin.url, "down");
    const c = CITIES.philly;
    const at = c.start ?? c.spawn;
    await assert.rejects(h.clock.run(bootstrapStreets("philly", at.lat, at.lng, c.pois)), PackUnavailableError);
    assert.equal(cityLoadStatus("philly"), "failed", "the status the notice shows on");
    assert.deepEqual(h.to(phillyPin.url).map((x) => x.at), [0, 1000, 5000], "three attempts: at once, +1 s, +4 s");
    assert.equal(h.clock.now, 5000, "no infinite spinner: it gives up after the third attempt");
    // No streets from anywhere else while failed: the drive graph is empty and nothing asked Overpass / OSRM.
    const dg = await h.clock.run(bootstrapDrive(at.lat, at.lng, c.pois, undefined, "philly"));
    assert.equal(dg.segs.length, 0, "no roads off the pack");
    assert.equal(h.to(phillyPin.url).length, 3, "the drive setup reuses the failed load, no second round");
    assert.deepEqual(h.live(), [], "no live Overpass, server fetch or OSRM for Philly while failed");

    // Other cities are unaffected: bundled, verified, playable.
    for (const id of ["temple", "nashville"] as const) {
      const o = CITIES[id];
      const g = await h.clock.run(bootstrapStreets(id, o.spawn.lat, o.spawn.lng, o.pois));
      assert.ok(g.segs.length > 1000, `${id} walks`);
      assert.equal(cityLoadStatus(id), "ok");
      assert.ok(nearest(g, o.spawn.lat, o.spawn.lng, 90), `${id} spawn snaps`);
      const d = await h.clock.run(bootstrapDrive(o.spawn.lat, o.spawn.lng, o.pois, undefined, id));
      assert.ok(d.segs.length > 1000, `${id} drives`);
    }
    assert.equal(cityLoadStatus("philly"), "failed", "still failed until a retry");

    // Retry with the host back: three fresh attempts allowed, the first lands, the city bootstraps normally.
    h.remote.set(phillyPin.url, pack);
    const before = h.to(phillyPin.url).length;
    const baked = await h.clock.run(retryCityLoad("philly"));
    assert.ok(baked, "retry loads the pack");
    assert.equal(cityLoadStatus("philly"), "ok");
    assert.equal(h.to(phillyPin.url).length, before + 1);
    const g = await h.clock.run(bootstrapStreets("philly", at.lat, at.lng, c.pois));
    assert.ok(g.segs.length > 1000);
    assert.equal(h.to(phillyPin.url).length, before + 1, "one download per session");
    assert.deepEqual(h.live(), []);
  } finally {
    h.done();
  }

  // The notice itself: Philly-only copy, a Retry button, stable selectors, and the map holds still while it shows.
  const map = readFileSync(new URL("src/components/keyline/GameMap.tsx", root), "utf8");
  assert.match(map, /data-testid="pack-notice"/);
  assert.match(map, /data-testid="pack-retry" onClick=\{retryStreets\}/);
  assert.match(map, /Philadelphia streets couldn't load\. You can retry, or play in another city\./);
  assert.equal(map.match(/if \(err instanceof PackUnavailableError\) packFailed\(\);/g)?.length, 2, "first arrival and Retry both land on the notice");
  assert.match(map, /if \(packDown\.current\) return; \/\/ 0\.1\.180/);
});

test("a retry that fails again gets three more attempts and stays failed", async () => {
  const h = harness();
  try {
    h.remote.set(phillyPin.url, 404);
    assert.equal(await h.clock.run(loadBakedCity("philly")), null);
    assert.equal(await h.clock.run(loadBakedCity("philly")), null);
    assert.equal(h.to(phillyPin.url).length, 3, "a failed load is held, not refetched on every call");
    assert.equal(await h.clock.run(retryCityLoad("philly")), null);
    assert.equal(h.to(phillyPin.url).length, 6, "retry() = three attempts again");
    assert.equal(cityLoadStatus("philly"), "failed");
  } finally {
    h.done();
  }
});

test("cached verified pack is used when the host is down after a prior success", async () => {
  const h = harness();
  try {
    h.remote.set(phillyPin.url, pack);
    assert.ok(await h.clock.run(loadBakedCity("philly")), "first visit, host up");
    assert.equal(sha(h.cache.store.get(phillyPin.url)!), PHILLY_SHA);
    const fetched = h.to(phillyPin.url).length;

    resetCityLoads(); // a new session
    h.remote.set(phillyPin.url, "down");
    const c = CITIES.philly;
    const at = c.start ?? c.spawn;
    const g = await h.clock.run(bootstrapStreets("philly", at.lat, at.lng, c.pois));
    assert.ok(g.segs.length > 1000, "the cached pack is the walk graph");
    assert.equal(cityLoadStatus("philly"), "ok", "no notice");
    assert.equal(h.to(phillyPin.url).length, fetched, "the down host is never asked");
    assert.equal(h.clock.now, 0, "and nothing waits on a backoff");
    assert.deepEqual(h.live(), []);
  } finally {
    h.done();
  }
});

test("a fetch that exceeds the 15 s timeout is a failed attempt and is retried or, after 3 failures, shows the notice", async () => {
  assert.equal(PACK_TIMEOUT_MS, 15_000);
  assert.deepEqual([...PACK_BACKOFF_MS], [0, 1000, 4000]);
  // Retried: the first attempt hangs, the second lands.
  const h = harness();
  try {
    h.remote.set(phillyPin.url, (n) => (n === 0 ? "hang" : pack));
    const got = await h.clock.run(fetchVerified(phillyPin));
    assert.equal(sha(got!), PHILLY_SHA);
    assert.deepEqual(h.to(phillyPin.url).map((x) => x.at), [0, 16_000], "15 s timeout, then the 1 s backoff");
    assert.equal(h.to(phillyPin.url)[0]!.init!.signal!.aborted, true, "the hung request is aborted");
    assert.equal(h.to(phillyPin.url)[1]!.init!.signal!.aborted, false);
  } finally {
    h.done();
  }
  // Headers in time but the body never finishes: the timeout runs until the body is fully read.
  const hb = harness();
  try {
    hb.remote.set(phillyPin.url, (n) => (n < 2 ? "hang-body" : pack));
    assert.ok(await hb.clock.run(fetchVerified(phillyPin)));
    assert.deepEqual(hb.to(phillyPin.url).map((x) => x.at), [0, 16_000, 35_000]);
  } finally {
    hb.done();
  }
  // Three timeouts: failed, and Philly's status is what puts the notice up.
  const h3 = harness();
  try {
    h3.remote.set(phillyPin.url, "hang");
    const c = CITIES.philly;
    await assert.rejects(h3.clock.run(bootstrapStreets("philly", c.spawn.lat, c.spawn.lng, c.pois)), PackUnavailableError);
    assert.deepEqual(h3.to(phillyPin.url).map((x) => x.at), [0, 16_000, 35_000]);
    assert.equal(h3.clock.now, 50_000, "15 + 1 + 15 + 4 + 15 s, then it stops");
    assert.equal(cityLoadStatus("philly"), "failed");
    assert.equal(h3.cache.store.has(phillyPin.url), false);
    assert.deepEqual(h3.live(), []);
  } finally {
    h3.done();
  }
});

test("a city whose manifest entry has overlay: null mounts nothing and downloads nothing", async () => {
  // 0.1.218: Temple was the last overlay-less city, so the skip-list loop in the next test no longer
  // reaches the null path; pin it here on a clone with Temple's overlay cleared.
  const man = JSON.parse(manifestText) as typeof manifest;
  const url = man.cities.temple!.overlay!.url;
  (man.cities.temple as { overlay: unknown }).overlay = null;
  const h = harness({ manifest: JSON.stringify(man) });
  const made: unknown[] = [];
  const L = {
    imageOverlay() {
      made.push(1);
      return { addTo: () => ({}), remove: () => ({}) };
    },
  };
  try {
    assert.equal(await h.clock.run(mountCityOverlay(L, { id: "map" }, "temple")), null);
    assert.equal(made.length, 0, "no layer for a null overlay");
    assert.equal(h.to(url).length, 0, "and no download");
  } finally {
    h.done();
  }
});

test("overlay renders only in Philly, Austin, New Orleans, Boston, Seattle, Denver, Nashville, Chicago, New York, San Francisco, Los Angeles, London, Toronto, Detroit, Tucson and Temple", async () => {
  // The real overlay bytes live on the pack host only; a stand-in file pinned the same way exercises the path.
  const art = new TextEncoder().encode("RIFF....WEBPVP8L stand-in overlay bytes");
  const man = JSON.parse(manifestText) as typeof manifest;
  const o = man.cities.philly!.overlay!;
  o.sha256 = sha(art);
  o.bytes = art.length;
  const oa = man.cities.austin!.overlay!; // 0.1.189
  oa.sha256 = sha(art);
  oa.bytes = art.length;
  const on = man.cities.nola!.overlay!; // 0.1.194
  on.sha256 = sha(art);
  on.bytes = art.length;
  const ob = man.cities.boston!.overlay!; // 0.1.195
  ob.sha256 = sha(art);
  ob.bytes = art.length;
  const os = man.cities.seattle!.overlay!; // 0.1.196
  os.sha256 = sha(art);
  os.bytes = art.length;
  const od = man.cities.denver!.overlay!; // 0.1.198
  od.sha256 = sha(art);
  od.bytes = art.length;
  const onash = man.cities.nashville!.overlay!; // 0.1.199
  onash.sha256 = sha(art);
  onash.bytes = art.length;
  const ochi = man.cities.chicago!.overlay!; // 0.1.209
  ochi.sha256 = sha(art);
  ochi.bytes = art.length;
  const onyc = man.cities.nyc!.overlay!; // 0.1.210
  onyc.sha256 = sha(art);
  onyc.bytes = art.length;
  const osf = man.cities.sf!.overlay!; // 0.1.212
  osf.sha256 = sha(art);
  osf.bytes = art.length;
  const ola = man.cities.la!.overlay!; // 0.1.213
  ola.sha256 = sha(art);
  ola.bytes = art.length;
  const olon = man.cities.london!.overlay!; // 0.1.214
  olon.sha256 = sha(art);
  olon.bytes = art.length;
  const otor = man.cities.toronto!.overlay!; // 0.1.215
  otor.sha256 = sha(art);
  otor.bytes = art.length;
  const odet = man.cities.detroit!.overlay!; // 0.1.216
  odet.sha256 = sha(art);
  odet.bytes = art.length;
  const otuc = man.cities.tucson!.overlay!; // 0.1.217
  otuc.sha256 = sha(art);
  otuc.bytes = art.length;
  const otem = man.cities.temple!.overlay!; // 0.1.218
  otem.sha256 = sha(art);
  otem.bytes = art.length;
  const h = harness({ manifest: JSON.stringify(man) });
  const made: { url: string; bounds: unknown; options: Record<string, unknown>; on: unknown; removed: boolean }[] = [];
  const L = {
    imageOverlay(url: string, bounds: [[number, number], [number, number]], options: Record<string, unknown>) {
      const layer = { url, bounds, options, on: null as unknown, removed: false };
      made.push(layer);
      return { addTo: (m: never) => ((layer.on = m), layer), remove: () => ((layer.removed = true), layer) };
    },
  };
  const map = { id: "map" };
  try {
    h.remote.set(o.url, art);
    for (const id of Object.keys(CITIES)) {
      if (id === "philly" || id === "austin" || id === "nola" || id === "boston" || id === "seattle" || id === "denver" || id === "nashville" || id === "chicago" || id === "nyc" || id === "sf" || id === "la" || id === "london" || id === "toronto" || id === "detroit" || id === "tucson" || id === "temple") continue;
      assert.equal(await h.clock.run(mountCityOverlay(L, map, id)), null, `${id}: no overlay`);
    }
    assert.equal(made.length, 0, "no other city creates an overlay");
    assert.equal(h.to(o.url).length, 0, "or downloads one");
    assert.equal(h.to(oa.url).length, 0);
    assert.equal(h.to(on.url).length, 0);
    assert.equal(h.to(ob.url).length, 0);
    assert.equal(h.to(os.url).length, 0);
    assert.equal(h.to(od.url).length, 0);
    assert.equal(h.to(onash.url).length, 0);
    assert.equal(h.to(ochi.url).length, 0);
    assert.equal(h.to(onyc.url).length, 0);
    assert.equal(h.to(osf.url).length, 0);
    assert.equal(h.to(ola.url).length, 0);
    assert.equal(h.to(olon.url).length, 0);
    assert.equal(h.to(otor.url).length, 0);
    assert.equal(h.to(odet.url).length, 0);
    assert.equal(h.to(otuc.url).length, 0);
    assert.equal(h.to(otem.url).length, 0);

    // 0.1.218: Temple (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(otem.url, art);
    const dropTemple = await h.clock.run(mountCityOverlay(L, map, "temple"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[31.03531, -97.50294], [31.15975, -97.31252]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropTemple!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.217: Tucson (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(otuc.url, art);
    const dropTucson = await h.clock.run(mountCityOverlay(L, map, "tucson"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[32.09187, -111.01704], [32.24374, -110.85875]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropTucson!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.216: Detroit (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(odet.url, art);
    const dropDetroit = await h.clock.run(mountCityOverlay(L, map, "detroit"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[42.31542, -83.09944], [42.37758, -82.97486]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropDetroit!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.215: Toronto (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(otor.url, art);
    const dropToronto = await h.clock.run(mountCityOverlay(L, map, "toronto"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[43.63068, -79.47488], [43.68608, -79.34716]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropToronto!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.214: London (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(olon.url, art);
    const dropLondon = await h.clock.run(mountCityOverlay(L, map, "london"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[51.48852, -0.1919], [51.54008, -0.05881]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropLondon!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.213: Los Angeles (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(ola.url, art);
    const dropLa = await h.clock.run(mountCityOverlay(L, map, "la"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[34.00612, -118.37046], [34.12746, -118.20932]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropLa!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.212: San Francisco (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(osf.url, art);
    const dropSf = await h.clock.run(mountCityOverlay(L, map, "sf"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[37.74632, -122.48053], [37.81704, -122.37901]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropSf!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.210: New York (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(onyc.url, art);
    const dropNyc = await h.clock.run(mountCityOverlay(L, map, "nyc"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[40.69522, -74.02767], [40.79143, -73.94701]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropNyc!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.209: Chicago (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(ochi.url, art);
    const dropChi = await h.clock.run(mountCityOverlay(L, map, "chicago"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[41.78252, -87.68816], [41.95648, -87.57214]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropChi!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.199: Nashville (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(onash.url, art);
    const dropNash = await h.clock.run(mountCityOverlay(L, map, "nashville"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[36.13693, -86.81392], [36.18158, -86.75518]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropNash!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.198: Denver (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(od.url, art);
    const dropD = await h.clock.run(mountCityOverlay(L, map, "denver"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[39.7239, -105.02973], [39.76855, -104.95594]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropD!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.196: Seattle (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(os.url, art);
    const dropS = await h.clock.run(mountCityOverlay(L, map, "seattle"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[47.58328, -122.37189], [47.63744, -122.30572]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropS!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.195: Boston (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(ob.url, art);
    const dropB = await h.clock.run(mountCityOverlay(L, map, "boston"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[42.33012, -71.12784], [42.38518, -71.03094]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropB!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.194: New Orleans (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(on.url, art);
    const dropN = await h.clock.run(mountCityOverlay(L, map, "nola"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[29.92072, -90.09363], [29.9775, -90.03353]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropN!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    // 0.1.189: Austin (bundled graph, remote overlay) mounts its own, over its own box.
    h.remote.set(oa.url, art);
    const dropA = await h.clock.run(mountCityOverlay(L, map, "austin"));
    assert.equal(made.length, 1);
    assert.deepEqual(made[0]!.bounds, [[30.21082, -97.78296], [30.32908, -97.71664]]);
    assert.deepEqual(made[0]!.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    dropA!();
    assert.equal(made[0]!.removed, true);
    made.length = 0;

    const drop = await h.clock.run(mountCityOverlay(L, map, "philly"));
    assert.equal(made.length, 1);
    const layer = made[0]!;
    assert.match(layer.url, /^blob:/, "a blob URL from the verified bytes, never the host URL");
    assert.deepEqual(layer.bounds, [[39.92448, -75.198], [39.97751, -75.13056]], "[[sw],[ne]] from the manifest pin");
    assert.deepEqual(layer.options, { interactive: false, className: "city-overlay", opacity: 0.9, zIndex: -1 });
    assert.equal(layer.on, map);
    const call = h.to(o.url)[0]!;
    assert.equal(call.init?.mode, "cors");
    assert.equal(call.init?.credentials, "omit");
    assert.equal("headers" in call.init!, false);
    assert.equal(sha(h.cache.store.get(o.url)!), o.sha256, "cached once verified");
    drop!();
    assert.equal(layer.removed, true, "removed on leaving Philly");

    // Tampered overlay or a dead host: no layer, no throw (it never blocks play; only the street pack has a notice).
    const bad = art.slice();
    bad[3] = bad[3]! ^ 0xff;
    for (const reply of [bad, "down", "hang"] as const) {
      const h2 = harness({ manifest: JSON.stringify(man) });
      try {
        h2.remote.set(o.url, reply);
        assert.equal(await h2.clock.run(mountCityOverlay(L, map, "philly")), null);
        assert.equal(h2.cache.store.has(o.url), false);
      } finally {
        h2.done();
      }
    }
    assert.equal(made.length, 1);
  } finally {
    h.done();
  }

  // In the map: mounted beside the tile layer, on its own class, and that class carries no CSS filter.
  const src = readFileSync(new URL("src/components/keyline/GameMap.tsx", root), "utf8");
  assert.match(src, /mountCityOverlay\(L, map, id, /);
  assert.equal(src.match(/paintOverlay\(L, (map|m), city\.id\)/g)?.length, 2, "at map setup, and again when a Retry brings the host back");
  assert.match(src, /overlayDrop\.current\?\.\(\);/, "removed with the map on leaving the city");
  assert.equal(OVERLAY_CLASS, "city-overlay");
  assert.notEqual(OVERLAY_CLASS, "atlas-tiles");
  const css = readFileSync(new URL("src/styles.css", root), "utf8");
  assert.equal(/city-overlay[^{}]*\{[^}]*filter/.test(css), false, "the tile filter (and every skin's) is on .atlas-tiles only");
  assert.equal(/leaflet-overlay-pane[^{}]*\{[^}]*filter/.test(css), false);
});

test("all 16 cities load through the verified loader (Philly from the vendored pack bytes) and still snap and route", async () => {
  const h = harness();
  try {
    h.remote.set(phillyPin.url, pack);
    for (const id of Object.keys(CITIES) as (keyof typeof CITIES)[]) {
      const c = CITIES[id];
      const at = c.start ?? c.spawn;
      const g = await h.clock.run(bootstrapStreets(id, at.lat, at.lng, c.pois));
      assert.equal(cityLoadStatus(id), "ok", id);
      assert.ok(g.baked, `${id} is the baked graph`);
      const snap = nearest(g, at.lat, at.lng, 90);
      assert.ok(snap && snap.dist <= 90, `${id} start snaps to the walk`);
    }
    assert.equal(h.to(phillyPin.url).length, 1);
    assert.deepEqual(h.live(), [], "no live street fetch in any baked city");
    const c = CITIES.philly;
    const g = await h.clock.run(bootstrapStreets("philly", c.start!.lat, c.start!.lng, c.pois));
    const hall = c.pois.find((p) => p.id === "phl-cityhall")!;
    const path = routeOnGraph(g, c.start!, hall);
    assert.ok(path && path.length > 10, "6th and Chestnut walks to City Hall on the pack's graph");
  } finally {
    h.done();
  }
});

test("a bundled city served already decoded (Content-Encoding: gzip) passes on the manifest's string length; a remote pack never does", async () => {
  const { gunzipSync } = await import("node:zlib");
  const man = JSON.parse(readFileSync("public/streets/v2/manifest.json", "utf8")) as { cities: Record<string, { file: string; bytes: number; gz: number; sha256: string; url: string; origin: string }> };
  const digest = async (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
  const env = { digest } as unknown as Parameters<typeof verifyPack>[2];
  for (const id of ["austin", "tucson", "nyc"]) {
    const e = man.cities[id]!;
    const decoded = new Uint8Array(gunzipSync(readFileSync(`public/streets/v2/${e.file}`)));
    const pin = { url: e.url, sha256: e.sha256, bytes: e.gz, remote: false, decodedBytes: e.bytes };
    assert.equal(await verifyPack(decoded, pin, env), true, `${id} decoded body accepted`);
    assert.equal(await verifyPack(decoded.subarray(0, decoded.length - 1), pin, env), false, `${id} short decoded body rejected`);
    assert.equal(await verifyPack(decoded, { ...pin, remote: true }, env), false, `${id} remote never accepts a decoded body`);
  }
});

test("0.1.189: the changelog line, and Austin's overlay pin still holds", () => {
  // 0.1.190: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.189: Austin city map — [^\n]*\(k1189a\)\.\n/);
  // Austin's graph is still the bundled file and still pinned; only the overlay changed.
  assert.equal(manifest.cities.austin!.file, "austin.ff665e2015.json.gz");
  assert.equal(manifest.cities.austin!.origin, "local");
});

test("0.1.194: the changelog line, and New Orleans' graph is still bundled", () => {
  // 0.1.204: the painted overlay pin moved; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.194: New Orleans city map — [^\n]*\(k1194a\)\.\n/);
  assert.equal(manifest.cities.nola!.file, "nola.028a3776a2.json.gz");
  assert.equal(manifest.cities.nola!.origin, "local");
  assert.notEqual(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA_197);
  assert.notEqual(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES_197);
});

test("0.1.195: the changelog line, and Boston's graph is still bundled", () => {
  // 0.1.205: the painted overlay pin moved; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.195: Boston city map — [^\n]*\(k1195a\)\.\n/);
  assert.equal(manifest.cities.boston!.file, "boston.ee65ed59d9.json.gz");
  assert.equal(manifest.cities.boston!.origin, "local");
  assert.notEqual(manifest.cities.boston!.overlay!.sha256, BOSTON_OVERLAY_SHA_197);
  assert.notEqual(manifest.cities.boston!.overlay!.bytes, BOSTON_OVERLAY_BYTES_197);
});

test("0.1.196: the changelog line still holds, and Seattle's graph is still bundled", () => {
  // 0.1.202: the painted overlay pin moved; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.196: Seattle city map — [^\n]*\(k1196a\)\.\n/);
  assert.equal(manifest.cities.seattle!.file, "seattle.fe65f44198.json.gz");
  assert.equal(manifest.cities.seattle!.origin, "local");
  assert.notEqual(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA_196);
  assert.notEqual(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES_196);
});

test("0.1.197: the changelog line, and the Philly-style graphs still hold", () => {
  // 0.1.205: Boston's painted overlay pin moved; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.197: Philly-style redo of the Austin, New Orleans and Boston city maps — [^\n]*\(k1197a\)\.\n/);
  assert.notEqual(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA_197);
  assert.notEqual(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES_197);
  assert.notEqual(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA_197);
  assert.notEqual(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES_197);
  assert.notEqual(manifest.cities.boston!.overlay!.sha256, BOSTON_OVERLAY_SHA_197);
  assert.notEqual(manifest.cities.boston!.overlay!.bytes, BOSTON_OVERLAY_BYTES_197);
});

test("0.1.200: the changelog line still holds", () => {
  // 0.1.201: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.200: weekly trivia 2026-11-27 — [^\n]*\(k1200a\)\.\n/);
});

test("0.1.201: the changelog line, and the Gemini-painted Philly pin still holds", () => {
  // 0.1.202: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.201: Gemini-painted Philly overlay — [^\n]*\(k1201a\)\.\n/);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
  assert.equal(manifest.cities.philly!.overlay!.w, 2222);
  assert.equal(manifest.cities.philly!.overlay!.h, 2280);
  assert.ok(manifest.cities.philly!.overlay!.bytes <= 262_144);
});

test("0.1.202: the changelog line, and the Gemini-painted Seattle pin still holds", () => {
  // 0.1.203: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.202: Gemini-painted Seattle overlay — [^\n]*\(k1202a\)\.\n/);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.seattle!.overlay!.w, 2181);
  assert.equal(manifest.cities.seattle!.overlay!.h, 2647);
  assert.ok(manifest.cities.seattle!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
  assert.equal(manifest.cities.denver!.file, "denver.1adef533df.json.gz");
  assert.equal(manifest.cities.denver!.origin, "local");
  assert.notEqual(manifest.cities.denver!.overlay!.sha256, DENVER_OVERLAY_SHA_198);
  assert.notEqual(manifest.cities.denver!.overlay!.bytes, DENVER_OVERLAY_BYTES_198);
  assert.ok(manifest.cities.denver!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.nashville!.file, "nashville.7eccff252a.json.gz");
  assert.equal(manifest.cities.nashville!.origin, "local");
  assert.equal(manifest.cities.nashville!.overlay!.sha256, NASHVILLE_OVERLAY_SHA);
  assert.equal(manifest.cities.nashville!.overlay!.bytes, NASHVILLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.nashville!.overlay!.w, 2737);
  assert.equal(manifest.cities.nashville!.overlay!.h, 2577);
  assert.ok(manifest.cities.nashville!.overlay!.bytes <= 262_144);
});

test("0.1.203: the changelog line, and the Gemini-painted Austin pin still holds", () => {
  // 0.1.204: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.203: Gemini-painted Austin overlay — [^\n]*\(k1203a\)\.\n/);
  assert.equal(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA);
  assert.equal(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES);
  assert.equal(manifest.cities.austin!.overlay!.w, 1838);
  assert.equal(manifest.cities.austin!.overlay!.h, 3794);
  assert.ok(manifest.cities.austin!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
});

test("0.1.204: the changelog line, and the Gemini-painted New Orleans pin still holds", () => {
  // 0.1.205: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.204: Gemini-painted New Orleans overlay — [^\n]*\(k1204a\)\.\n/);
  assert.equal(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA);
  assert.equal(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES);
  assert.equal(manifest.cities.nola!.overlay!.w, 2801);
  assert.equal(manifest.cities.nola!.overlay!.h, 3054);
  assert.ok(manifest.cities.nola!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA);
  assert.equal(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
});

test("0.1.205: the changelog line, and the Gemini-painted Boston pin still holds", () => {
  // 0.1.206: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.205: Gemini-painted Boston overlay — [^\n]*\(k1205a\)\.\n/);
  assert.equal(manifest.cities.boston!.overlay!.sha256, BOSTON_OVERLAY_SHA);
  assert.equal(manifest.cities.boston!.overlay!.bytes, BOSTON_OVERLAY_BYTES);
  assert.equal(manifest.cities.boston!.overlay!.w, 2420);
  assert.equal(manifest.cities.boston!.overlay!.h, 1861);
  assert.ok(manifest.cities.boston!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA);
  assert.equal(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES);
  assert.equal(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA);
  assert.equal(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
});

test("0.1.206: the changelog line, and the Gemini-painted Denver pin still holds", () => {
  // 0.1.207: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.206: Gemini-painted Denver overlay — [^\n]*\(k1206a\)\.\n/);
  assert.equal(manifest.cities.denver!.overlay!.sha256, DENVER_OVERLAY_SHA);
  assert.equal(manifest.cities.denver!.overlay!.bytes, DENVER_OVERLAY_BYTES);
  assert.equal(manifest.cities.denver!.overlay!.w, 2432);
  assert.equal(manifest.cities.denver!.overlay!.h, 1914);
  assert.ok(manifest.cities.denver!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.boston!.overlay!.sha256, BOSTON_OVERLAY_SHA);
  assert.equal(manifest.cities.boston!.overlay!.bytes, BOSTON_OVERLAY_BYTES);
  assert.equal(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA);
  assert.equal(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES);
  assert.equal(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA);
  assert.equal(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
});

test("0.1.207: the changelog line still holds", () => {
  // 0.1.208: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.207: picture-clue lamps — [^\n]*\(k1207a\)\.\n/);
});

test("0.1.208: the changelog line still holds", () => {
  // 0.1.209: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.208: Gemini-painted Nashville overlay — [^\n]*\(k1208a\)\.\n/);
});

test("0.1.209: the changelog line still holds", () => {
  // 0.1.210: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.209: Gemini-painted Chicago overlay — [^\n]*\(k1209a\)\.\n/);
});

test("0.1.210: the changelog line still holds, and New York is the Gemini-painted pin", () => {
  // 0.1.211: the live version moved on; the current-version pins live in the newest slice's test.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.210: Gemini-painted New York overlay — [^\n]*\(k1210a\)\.\n/);
  assert.equal(manifest.cities.nyc!.overlay!.sha256, NYC_OVERLAY_SHA);
  assert.equal(manifest.cities.nyc!.overlay!.bytes, NYC_OVERLAY_BYTES);
  assert.equal(manifest.cities.nyc!.overlay!.w, 1329);
  assert.equal(manifest.cities.nyc!.overlay!.h, 2092);
  assert.ok(manifest.cities.nyc!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.chicago!.overlay!.sha256, CHICAGO_OVERLAY_SHA);
  assert.equal(manifest.cities.chicago!.overlay!.bytes, CHICAGO_OVERLAY_BYTES);
  assert.equal(manifest.cities.chicago!.overlay!.w, 956);
  assert.equal(manifest.cities.chicago!.overlay!.h, 1925);
  assert.ok(manifest.cities.chicago!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.nashville!.overlay!.sha256, NASHVILLE_OVERLAY_SHA);
  assert.equal(manifest.cities.nashville!.overlay!.bytes, NASHVILLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.nashville!.overlay!.w, 2737);
  assert.equal(manifest.cities.nashville!.overlay!.h, 2577);
  assert.ok(manifest.cities.nashville!.overlay!.bytes <= 262_144);
  assert.notEqual(manifest.cities.nashville!.overlay!.sha256, NASHVILLE_OVERLAY_SHA_199);
  assert.notEqual(manifest.cities.nashville!.overlay!.bytes, NASHVILLE_OVERLAY_BYTES_199);
  assert.equal(manifest.cities.denver!.overlay!.sha256, DENVER_OVERLAY_SHA);
  assert.equal(manifest.cities.denver!.overlay!.bytes, DENVER_OVERLAY_BYTES);
  assert.equal(manifest.cities.boston!.overlay!.sha256, BOSTON_OVERLAY_SHA);
  assert.equal(manifest.cities.boston!.overlay!.bytes, BOSTON_OVERLAY_BYTES);
  assert.equal(manifest.cities.nola!.overlay!.sha256, NOLA_OVERLAY_SHA);
  assert.equal(manifest.cities.nola!.overlay!.bytes, NOLA_OVERLAY_BYTES);
  assert.equal(manifest.cities.austin!.overlay!.sha256, AUSTIN_OVERLAY_SHA);
  assert.equal(manifest.cities.austin!.overlay!.bytes, AUSTIN_OVERLAY_BYTES);
  assert.equal(manifest.cities.seattle!.overlay!.sha256, SEATTLE_OVERLAY_SHA);
  assert.equal(manifest.cities.seattle!.overlay!.bytes, SEATTLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.philly!.overlay!.sha256, OVERLAY_SHA);
  assert.equal(manifest.cities.philly!.overlay!.bytes, 259_144);
});

test("0.1.212: San Francisco is the Gemini-painted pin with the redone Oracle Park", () => {
  // 0.1.213: the changelog moved on; the 0.1.212 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.212: Gemini-painted San Francisco overlay — [^\n]*\(k1212a\)\.\n/);
  assert.equal(manifest.cities.sf!.overlay!.sha256, SF_OVERLAY_SHA);
  assert.equal(manifest.cities.sf!.overlay!.bytes, SF_OVERLAY_BYTES);
  assert.equal(manifest.cities.sf!.overlay!.w, 1989);
  assert.equal(manifest.cities.sf!.overlay!.h, 1753);
  assert.ok(manifest.cities.sf!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.nyc!.overlay!.sha256, NYC_OVERLAY_SHA);
  assert.equal(manifest.cities.nyc!.overlay!.bytes, NYC_OVERLAY_BYTES);
});

test("0.1.213: Los Angeles is the Gemini-painted pin with the grafted stadium bowls", () => {
  // 0.1.214: the changelog moved on; the 0.1.213 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.213: Gemini-painted Los Angeles overlay — [^\n]*\(k1213a\)\.\n/);
  assert.equal(manifest.cities.la!.overlay!.sha256, LA_OVERLAY_SHA);
  assert.equal(manifest.cities.la!.overlay!.bytes, LA_OVERLAY_BYTES);
  assert.equal(manifest.cities.la!.overlay!.w, 2655);
  assert.equal(manifest.cities.la!.overlay!.h, 2413);
  assert.ok(manifest.cities.la!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.sf!.overlay!.sha256, SF_OVERLAY_SHA);
  assert.equal(manifest.cities.sf!.overlay!.bytes, SF_OVERLAY_BYTES);
});

test("0.1.214: London is the Gemini-painted pin with the grafted Lord's", () => {
  // 0.1.215: the changelog moved on; the 0.1.214 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.214: Gemini-painted London overlay — [^\n]*\(k1214a\)\.\n/);
  assert.equal(manifest.cities.london!.overlay!.sha256, LONDON_OVERLAY_SHA);
  assert.equal(manifest.cities.london!.overlay!.bytes, LONDON_OVERLAY_BYTES);
  assert.equal(manifest.cities.london!.overlay!.w, 1551);
  assert.equal(manifest.cities.london!.overlay!.h, 965);
  assert.ok(manifest.cities.london!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.la!.overlay!.sha256, LA_OVERLAY_SHA);
  assert.equal(manifest.cities.la!.overlay!.bytes, LA_OVERLAY_BYTES);
});

test("0.1.215: Toronto is the Gemini-painted pin with the grafted BMO Field", () => {
  // 0.1.216: the changelog moved on; the 0.1.215 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.215: Gemini-painted Toronto overlay — [^\n]*\(k1215a\)\.\n/);
  assert.equal(manifest.cities.toronto!.overlay!.sha256, TORONTO_OVERLAY_SHA);
  assert.equal(manifest.cities.toronto!.overlay!.bytes, TORONTO_OVERLAY_BYTES);
  assert.equal(manifest.cities.toronto!.overlay!.w, 2104);
  assert.equal(manifest.cities.toronto!.overlay!.h, 1262);
  assert.ok(manifest.cities.toronto!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.london!.overlay!.sha256, LONDON_OVERLAY_SHA);
  assert.equal(manifest.cities.london!.overlay!.bytes, LONDON_OVERLAY_BYTES);
});

test("0.1.216: Detroit is the Gemini-painted pin with the grafted Comerica Park", () => {
  // 0.1.217: the changelog moved on; the 0.1.216 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.216: Gemini-painted Detroit overlay — [^\n]*\(k1216a\)\.\n/);
  assert.equal(manifest.cities.detroit!.overlay!.sha256, DETROIT_OVERLAY_SHA);
  assert.equal(manifest.cities.detroit!.overlay!.bytes, DETROIT_OVERLAY_BYTES);
  assert.equal(manifest.cities.detroit!.overlay!.w, 1451);
  assert.equal(manifest.cities.detroit!.overlay!.h, 980);
  assert.ok(manifest.cities.detroit!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.toronto!.overlay!.sha256, TORONTO_OVERLAY_SHA);
  assert.equal(manifest.cities.toronto!.overlay!.bytes, TORONTO_OVERLAY_BYTES);
});

test("0.1.217: Tucson is the Gemini-painted pin with the grafted Arizona Stadium and Kino North", () => {
  // 0.1.218: the changelog moved on; the 0.1.217 line still holds but is no longer the last one.
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.217: Gemini-painted Tucson overlay — [^\n]*\(k1217a\)\.\n/);
  assert.equal(manifest.cities.tucson!.overlay!.sha256, TUCSON_OVERLAY_SHA);
  assert.equal(manifest.cities.tucson!.overlay!.bytes, TUCSON_OVERLAY_BYTES);
  assert.equal(manifest.cities.tucson!.overlay!.w, 2193);
  assert.equal(manifest.cities.tucson!.overlay!.h, 2486);
  assert.ok(manifest.cities.tucson!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.detroit!.overlay!.sha256, DETROIT_OVERLAY_SHA);
  assert.equal(manifest.cities.detroit!.overlay!.bytes, DETROIT_OVERLAY_BYTES);
});

test("0.1.218: Temple is the Gemini-painted pin with the grafted Wildcat and Crusader stadiums", () => {
  const v = readFileSync(new URL("src/version.ts", root), "utf8");
  assert.match(v, /\n\/\/ 0\.1\.218: Gemini-painted Temple overlay — [^\n]*\(k1218a\)\.\n$/);
  assert.equal(manifest.cities.temple!.overlay!.sha256, TEMPLE_OVERLAY_SHA);
  assert.equal(manifest.cities.temple!.overlay!.bytes, TEMPLE_OVERLAY_BYTES);
  assert.equal(manifest.cities.temple!.overlay!.w, 2638);
  assert.equal(manifest.cities.temple!.overlay!.h, 2014);
  assert.ok(manifest.cities.temple!.overlay!.bytes <= 262_144);
  assert.equal(manifest.cities.tucson!.overlay!.sha256, TUCSON_OVERLAY_SHA);
  assert.equal(manifest.cities.tucson!.overlay!.bytes, TUCSON_OVERLAY_BYTES);
});
