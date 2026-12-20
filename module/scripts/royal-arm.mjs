// (1.2.1) Kingsglaive : le Royal Arm et le King's Sigil.
//
// Document : « you can inscribe fundamental and property runes onto [the sigil] as if it were a weapon; all runes on your sigil apply to your Royal Arm
// whenever it is manifested ». Le sigil est une fiche d'arme (seules les armes ont des cases de runes) qui ne donne pas de Frappe ; toute arme marquée
// « royal-arm » (fiches des formes du Royal Arm, Frappe « phantom blade » d'Armiger Unleashed) reprend ses runes le temps de la préparation des données :
// rien n'est enregistré, et un changement de rune sur le sigil vaut aussitôt pour toutes les formes.
//
// Perfect Barrier : « Whenever you spend a Focus Point […] you gain temporary Hit Points equal to your character level until the start of your next turn » :
// quand la réserve de focalisation baisse, l'effet indiqué par la fiche (flags.ff2e-automation.onFocusSpent) est posé sur le personnage.

import { MODULE_ID, warn } from "./const.mjs";

export const ROYAL_TAG = "royal-arm";
/** Frappes de règle (Strike) du Royal Arm : une règle Strike n'admet pas d'étiquette libre, elles sont reconnues par leur slug. */
export const ROYAL_SLUGS = ["phantom-blade"];
export const SIGIL_FLAG = "kingsSigil";

/** Runes du sigil d'une liste d'objets (données d'origine), ou null sans sigil. Pure. */
export function sigilRunes(items) {
  for (const i of items ?? []) {
    if (i?.type !== "weapon" || !i.flags?.[MODULE_ID]?.[SIGIL_FLAG]) continue;
    const r = i._source?.system?.runes ?? i.system?.runes;
    if (!r) return null;
    return { potency: Number(r.potency ?? 0), striking: Number(r.striking ?? 0), property: [...(r.property ?? [])] };
  }
  return null;
}

/** L'arme est-elle une forme du Royal Arm (et pas le sigil lui-même) ? Pure. */
export function isRoyalArm(weapon) {
  const tags = weapon?.system?.traits?.otherTags ?? weapon?._source?.system?.traits?.otherTags ?? [];
  const slug = weapon?.system?.slug ?? weapon?._source?.system?.slug ?? null;
  return ((Array.isArray(tags) && tags.includes(ROYAL_TAG)) || ROYAL_SLUGS.includes(slug)) && !weapon?.flags?.[MODULE_ID]?.[SIGIL_FLAG];
}

/* ------------------------------------------------------------------------------------------------------------------ */
/* (1.2.41) « You are trained in your Royal Arm, and if you have higher proficiency with any martial weapon, you use that  */
/* proficiency instead. » La maîtrise d'un groupe d'armes (Fighter Weapon Mastery : épées…) vaut donc pour le Royal Arm     */
/* quelle que soit sa forme du jour (lance, masse…) : son rang devient le meilleur rang que le personnage a avec une arme   */
/* martiale, toutes maîtrises confondues.                                                                                  */
/* ------------------------------------------------------------------------------------------------------------------ */
export const ROYAL_PROFICIENCY = "royal-arm";

/** Conditions simples d'une définition de maîtrise, hors négations. Pure. */
export function atomsOf(node, out = new Set()) {
  if (typeof node === "string") out.add(node);
  else if (Array.isArray(node)) for (const n of node) atomsOf(n, out);
  else if (node && typeof node === "object") {
    for (const k of ["or", "and"]) if (Array.isArray(node[k])) atomsOf(node[k], out);
  }
  return out;
}

/** Évalue une condition PF2e faite de textes et de { or, and, not, nor, nand }. Toute autre forme est tenue pour vraie. Pure. */
export function holds(node, options) {
  if (typeof node === "string") return options.has(node);
  if (Array.isArray(node)) return node.every((n) => holds(n, options));
  if (node && typeof node === "object") {
    if (Array.isArray(node.or)) return node.or.some((n) => holds(n, options));
    if (Array.isArray(node.and)) return node.and.every((n) => holds(n, options));
    if ("not" in node) return !holds(node.not, options);
    if (Array.isArray(node.nor)) return !node.nor.some((n) => holds(n, options));
    if (Array.isArray(node.nand)) return !node.nand.every((n) => holds(n, options));
  }
  return true;
}

/**
 * Cette maîtrise peut-elle s'appliquer à au moins une arme martiale ? On donne à la définition tout ce qu'elle demande (groupe, mains, trait…)
 * sauf la catégorie, qui est « martial », et les armes nommées (item:base / item:slug), admises seulement si l'arme est martiale. Pure.
 */
export function fitsMartialWeapon(definition, martialBases = new Set()) {
  const options = new Set(["item:type:weapon", "item:category:martial"]);
  for (const a of atomsOf(Array.from(definition ?? []))) {
    if (a.startsWith("item:category:")) continue;
    const named = a.match(/^item:(?:base|slug):(.+)$/);
    if (named && !martialBases.has(named[1])) continue;
    options.add(a);
  }
  return holds(Array.from(definition ?? []), options);
}

/** Meilleur rang du personnage avec une arme martiale (0 à 4). Pure. */
export function bestMartialRank(attacks, martialBases = new Set()) {
  let best = Number(attacks?.martial?.rank ?? 0) || 0;
  for (const [slug, p] of Object.entries(attacks ?? {})) {
    if (!p || slug === ROYAL_PROFICIENCY) continue;
    const rank = Number(p.rank ?? 0) || 0;
    if (rank <= best) continue;
    if (slug.startsWith("weapon-group-")) best = rank;                                   // maîtrise d'un groupe : ses armes martiales en profitent
    else if (slug.startsWith("weapon-base-")) { if (martialBases.has(slug.slice(12))) best = rank; }
    else if (p.sameAs) { if (p.sameAs === "martial") best = rank; }
    else if (p.definition && fitsMartialWeapon(p.definition, martialBases)) best = rank;  // Fighter Weapon Mastery, Singular Focus, styles…
  }
  return Math.min(4, best);
}

const martialBases = new Set();

/** Armes martiales connues (objets PF2e et FF2e) : sert aux maîtrises d'une arme nommée. */
async function loadMartialBases() {
  for (const id of ["pf2e.equipment-srd", "world.ff2e-equipment"]) {
    const pack = game.packs.get(id);
    if (!pack) continue;
    const index = await pack.getIndex({ fields: ["system.category", "system.baseItem", "system.slug"] });
    for (const e of index) {
      if (e.type !== "weapon" || e.system?.category !== "martial") continue;
      for (const v of [e.system?.baseItem, e.system?.slug]) if (v) martialBases.add(v);
    }
  }
}

function patchRoyalProficiency() {
  const proto = CONFIG.PF2E?.Actor?.documentClasses?.character?.prototype;
  if (!proto || proto.__ff2eRoyalProficiency || typeof proto.prepareMartialProficiencies !== "function") return;
  const original = proto.prepareMartialProficiencies;
  proto.prepareMartialProficiencies = function () {
    try {
      const attacks = this.system?.proficiencies?.attacks;
      const royal = attacks?.[ROYAL_PROFICIENCY];
      if (royal) royal.rank = Math.max(Number(royal.rank ?? 0) || 0, bestMartialRank(attacks, martialBases));
    } catch (err) {
      warn("Royal Arm : maîtrise non reprise", err);
    }
    return original.call(this);
  };
  proto.__ff2eRoyalProficiency = true;
}

/** Le point de focalisation a-t-il été dépensé ? Pure. */
export function focusSpent(before, after) {
  return Number.isFinite(before) && Number.isFinite(after) && after < before;
}

function patchRoyalArms() {
  const proto = CONFIG.PF2E?.Item?.documentClasses?.weapon?.prototype;
  if (!proto || proto.__ff2eRoyalArm) return;
  const original = proto.prepareBaseData;
  proto.prepareBaseData = function () {
    try {
      if (this.actor && isRoyalArm(this)) {
        const runes = sigilRunes(this.actor.items);
        if (runes) this.system.runes = runes;
      }
    } catch (err) {
      warn("Royal Arm : runes du sigil non reprises", err);
    }
    return original.call(this);
  };
  proto.__ff2eRoyalArm = true;
}

export function registerRoyalArm() {
  patchRoyalArms();
  patchRoyalProficiency();
  // les armes martiales nommées sont lues une fois le monde prêt ; les kingsglaives sont alors recalculés
  const afterReady = () => loadMartialBases().then(() => {
    for (const actor of game.actors ?? []) if (actor.type === "character" && actor.system?.proficiencies?.attacks?.[ROYAL_PROFICIENCY]) actor.reset();
  }).catch((err) => warn("Royal Arm : armes martiales non lues", err));
  if (game.ready) afterReady(); else Hooks.once("ready", afterReady);
  Hooks.on("preUpdateActor", (actor, changed, options) => {
    if (changed?.system?.resources?.focus?.value === undefined) return;
    options.ff2eFocusBefore = Number(actor.system?.resources?.focus?.value);
  });
  Hooks.on("updateActor", async (actor, changed, options, userId) => {
    if (userId !== game.userId) return;
    const after = changed?.system?.resources?.focus?.value;
    if (after === undefined || !focusSpent(options?.ff2eFocusBefore, Number(after))) return;
    try {
      for (const item of actor.items) {
        const uuid = item.flags?.[MODULE_ID]?.onFocusSpent;
        if (!uuid) continue;
        const source = await fromUuid(uuid);
        if (!source) continue;
        // l'effet déjà posé (même source, ou même nom : vu en jeu, la source n'est pas notée sur une copie faite par toObject) est remplacé
        const old = actor.items.filter((i) => i.type === "effect" && ((i._stats?.compendiumSource ?? i.flags?.core?.sourceId) === uuid || i.name === source.name)).map((i) => i.id);
        if (old.length) await actor.deleteEmbeddedDocuments("Item", old);
        const data = source.toObject();
        data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
        await actor.createEmbeddedDocuments("Item", [data]);
      }
    } catch (err) {
      warn("Perfect Barrier : effet non posé", err);
    }
  });
}
