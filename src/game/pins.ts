import type { Poi, Tier } from "./types";
import { TRIVIA_CATS } from "./triviaMeta.ts";
import { paintedVaultReady } from "./vaultPaints.ts";

/**
 * Street marker markup. The tier class must come from the same field the store checks for
 * "Need a X match": poi.tier.
 */

/** Tier numerals (I-VI), shown beside the tier in cards and sheets. */
export const VK_NUM: Record<Tier, string> = { white: "I", blue: "II", green: "III", amber: "IV", red: "V", violet: "VI" };

/**
 * 0.1.160 painted street vaults: Ryan's approved Gemini plate, cut to one transparent webp per tier
 * (public/sprites/vaults). The painting is finished art, so a painted pin is the wrapper and one <img>: no SVG, no
 * lockbar, no ring and no extra shadow. Cooling and lock-out are a CSS filter on the whole image (styles.css) and
 * the lock-out says so in the title. CSS box, map icon size and the anchor on the shared ground shadow:
 */
export const VAULT_SPRITE = { w: 48, h: 50, anchor: [24, 45] } as const;

/**
 * 0.1.221: the four metal print-shop skins are painted too: the brass-and-enamel chest with the trim repainted in
 * the skin's metal, one webp per skin and tier (public/sprites/vaults/<skin>/<tier>.webp, same canvas and anchor as
 * the stock sprite).
 */
export const PAINTED_VAULT_SKINS = ["copper", "iron", "verdigris", "nickel"] as const;
export type PaintedVaultSkin = (typeof PAINTED_VAULT_SKINS)[number];
const isPaintedVaultSkin = (skin: string | null | undefined): skin is PaintedVaultSkin =>
  (PAINTED_VAULT_SKINS as readonly string[]).includes(skin ?? "");

/**
 * The painted vault for a tier and worn skin, the one source for pins, the vault card and the print shop: a metal
 * skin's own painting; a vault paint's verified sprite once it has loaded (vaultPaints.ts, 0.1.222), the stock
 * painting until then; stock for null, "brass" or any unknown id. Never blank.
 */
export function vaultSpriteSrc(tier: Tier, skin?: string | null): string {
  if (isPaintedVaultSkin(skin)) return `/sprites/vaults/${skin}/${tier}.webp`;
  return (skin ? paintedVaultReady(skin, tier) : null) ?? `/sprites/vaults/${tier}.webp`;
}

export type VaultPinOpts = {
  cooling?: boolean;
  lockout?: boolean;
  /** The worn lantern skin / vault paint id: visibleLantern(wornVault, wardrobe.lantern). */
  skin?: string | null;
};

/**
 * A street vault: the wrapper and one painted <img>, nothing drawn over it. Cooling and lock-out are a CSS filter on
 * the whole image and the lock-out says so in the title.
 */
export function vaultPinHtml(poi: Pick<Poi, "tier">, o: VaultPinOpts = {}) {
  const state = o.lockout ? "locked" : o.cooling ? "cooling" : "open";
  const title = `${VK_NUM[poi.tier]} vault${o.lockout ? " · Locked out after a wrong answer" : o.cooling ? " · cooling" : ""}`;
  return `<div class="vault-pin painted-vault-pin tier-${poi.tier} is-${state}${o.lockout ? " locked-out" : o.cooling ? " cooling" : ""}" title="${title}"><img class="vault-sprite" src="${vaultSpriteSrc(poi.tier, o.skin)}" width="${VAULT_SPRITE.w}" height="${VAULT_SPRITE.h}" alt="" draggable="false" /></div>`;
}

/**
 * 0.1.159 Comet vault: Ryan's approved painted Gemini mock, cut to three transparent sprites (open, cooling,
 * locked). The painting is finished art: nothing is drawn over it (no ring, glyph, lockbar or extra shadow). The
 * root keeps `tier-green` so pinTier and the tier checks read it as a III vault. A wrong-answer lock-out switches to
 * the locked painting and says so in the title; a cleared comet shows the cooling painting until its window ends.
 */
export type CometPinState = "open" | "cooling" | "locked";
export function cometPinState(o: { cooling?: boolean; lockout?: boolean } = {}): CometPinState {
  return o.lockout ? "locked" : o.cooling ? "cooling" : "open";
}
export function cometPinHtml(o: { cooling?: boolean; lockout?: boolean; title?: string } = {}) {
  const state = cometPinState(o);
  const title = (o.title ?? (state === "locked" ? "Comet vault · locked out after a wrong answer" : state === "cooling" ? "Comet vault · cleared, dark until the comet passes" : "Comet vault · open now")).replace(/[<>&"]/g, "");
  return `<div class="vault-pin comet-pin tier-green is-${state}${o.lockout ? " locked-out" : o.cooling ? " cooling" : ""}" title="${title}"><img class="comet-sprite" src="/sprites/comet/${state}.webp" width="48" height="58" alt="" draggable="false" /></div>`;
}

/**
 * 0.1.162 painted shop and sign pins: Ryan's approved Gemini paintings, cut to transparent webps. Each pin is a
 * wrapper plus one <img>, like the Comet pin: nothing is drawn over the painting (no SVG, enamel plate, CSS post,
 * ring or extra shadow). The CSS boxes below are the map sizes; GameMap anchors each foot on the shared shadow.
 */
export const PAINTED_PIN = {
  shop: { src: "/sprites/outfitter.webp", w: 60, h: 56 },
  counter: { src: "/sprites/street-counter.webp", w: 48, h: 60 },
  station: { src: "/sprites/station-sign.webp", w: 44, h: 60 },
  board: { src: "/sprites/notice-sign.webp", w: 44, h: 60 },
} as const;
/** Place names go into a title attribute: drop the characters that could close it. */
const esc = (s: string) => s.replace(/[<>"]/g, "");
const sprite = (k: keyof typeof PAINTED_PIN) =>
  `<img class="${k}-sprite" src="${PAINTED_PIN[k].src}" width="${PAINTED_PIN[k].w}" height="${PAINTED_PIN[k].h}" alt="" draggable="false" />`;

/**
 * Fare desk marker: a station sign, never a lamp. No lantern parts and no tier class, so it
 * can't be mistaken for any tier at a glance. Holding a fare adds `has-fare` and a small "Fare" label under the
 * post, beside the painting, never on it. Cooling dims the whole image (CSS).
 */
export function stationPinHtml(o: { cooling?: boolean; fare?: boolean } = {}) {
  const title = o.fare ? "Station · you hold a fare" : o.cooling ? "Station · the desk is resting" : "Station";
  return `<div class="station-pin painted-station-pin${o.fare ? " has-fare" : ""}${o.cooling ? " cooling" : ""}" title="${title}">${sprite("station")}${o.fare ? `<b class="station-fare">Fare</b>` : ""}</div>`;
}

/** Outfitter: the painted shop front (suit in the window, red and cream awning). */
export function shopPinHtml(name: string) {
  return `<div class="shop-pin painted-shop-pin" title="${esc(name)}">${sprite("shop")}</div>`;
}

/** Street counter: the painted stall with three vault keys on its green sign. Not a lamp. */
export function counterPinHtml(name: string) {
  return `<div class="service-pin counter-pin painted-counter-pin" title="${esc(name)}">${sprite("counter")}</div>`;
}

/** Notice board: the painted oxblood sign with a cream "!". Not a lamp. Unread and errand details stay in the card. */
export function boardPinHtml(name: string) {
  return `<div class="service-pin board-pin painted-board-pin" title="${esc(name)}">${sprite("board")}</div>`;
}

/** Tier class on a marker's root element, or null if it has none. */
export function pinTier(html: string): Tier | null {
  const m = /^<div class="[^"]*\btier-(white|blue|green|amber|red|violet)\b/.exec(html);
  return (m?.[1] as Tier | undefined) ?? null;
}

/**
 * 0.1.110: a placed Hearth vault. 0.1.160: the pin is the approved Hearth painting (hearth.webp), one <img> with
 * nothing drawn over it. The owner's 4 fields moved off the vault into a label under it: the name plate, then the
 * four field names in pick order, each with its field colour dot (name and order mark them, not colour alone).
 * The gems painted on the door are decoration, not the fields. Cooling / lock-out are a filter on the image.
 * Hearth pins are never skinned.
 */
export const HEARTH_SPRITE = { w: 56, h: 61 } as const;
/** Map box: the painting, the name plate and two rows of fields. The anchor is the vault's foot, not the label's. */
export const HEARTH_BOX = { w: 104, h: 104, anchor: [52, 55] } as const;
const hearthImg = `<img class="vault-sprite hearth-sprite" src="/sprites/vaults/hearth.webp" width="${HEARTH_SPRITE.w}" height="${HEARTH_SPRITE.h}" alt="" draggable="false" />`;
const fieldLabel = (c: string) => (TRIVIA_CATS.find((t) => t.id === c)?.label ?? c).replace(/[<>&"]/g, "");

export function hearthPinHtml(name: string, cats: readonly string[], colors: Record<string, string>, o: { cooling?: boolean; lockout?: boolean; polished?: boolean } = {}) {
  const four = cats.slice(0, 4);
  const names = four.map(fieldLabel);
  const fields = four.map((c, i) => `<span class="hp-field" data-field="${c.replace(/[^\w-]/g, "")}"><i class="hp-dot" style="--hf:${colors[c] ?? "#ccc"}"></i>${names[i]}</span>`).join("");
  const safe = name.replace(/[<>&"]/g, "");
  const look = o.lockout ? " locked-out" : `${o.cooling ? " cooling" : ""}${o.polished ? " is-polished" : ""}`;
  const state = o.lockout ? " · Locked out after a wrong answer" : o.cooling ? " · cooling" : "";
  const title = `${safe} · Hearth vault${names.length ? ` · ${names.join(", ")}` : ""}${state}`;
  return `<div class="vault-pin painted-vault-pin tier-red hearth-pin${look}" title="${title}">${hearthImg}<span class="hp-label"><span class="hp-plate">${safe}</span>${fields ? `<span class="hp-fields" aria-label="Fields: ${names.join(", ")}">${fields}</span>` : ""}</span></div>`;
}

/** 0.1.160: the placement preview's vault: the same Hearth painting, no fields yet. */
export function hearthGhostVaultHtml() {
  return `<div class="vault-pin painted-vault-pin tier-red hearth-ghost-vault">${hearthImg}</div>`;
}
