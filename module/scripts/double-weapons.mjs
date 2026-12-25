// (1.2.59) Trait « Double » : le rebond d'une Frappe réussie est suivi tout seul.
//
// Demande de l'utilisateur (25/12/2026, « Fonctionnement exact du trait Double ») et texte de la classe Viper (« Double Weapons ») :
//   - déclencheur : la Frappe immédiatement précédente du même tour était une réussite avec la même arme (les autres actions ne coupent pas la chaîne) ;
//   - effet : le dé et le type de dégâts de l'arme deviennent ceux du trait Double ;
//   - MAP plus haute que la Frappe précédente : +1 dé du trait (multiplié en critique) ; action « Chained » : +2 dégâts par dé à la place ;
//   - condition : être au moins Trained dans la catégorie d'arme au-dessus de celle de l'arme ;
//   - Master dans cette catégorie : dé du trait +1 cran, +2 dés (ou +3 dégâts par dé en « Chained ») ;
//   - Viper Weapon Expertise (niv. 5) : avec une arme martiale Double, la maîtrise « advanced » vaut la maîtrise « martial » pour ce trait seulement ;
//   - Viper Double Weapons (niv. 1) : une arme versatile compte comme Double (dé de base +1 cran, type du trait versatile) ; une arme combination
//     ou bifurcated aussi (dé de l'autre forme +1 cran, type de l'autre forme).
//
// Fonctionnement : quand un message de Frappe arrive avec son issue (il faut une cible), le poste de son auteur pose, met à jour ou retire l'effet
// « Double Rebound » sur le personnage. Les dégâts d'une Frappe se lancent après son message d'attaque : l'effet décrit donc toujours la Frappe
// qui vient de toucher. Sans cible (issue inconnue), rien n'est suivi : les deux effets manuels « Effect: Double Weapon Rebound » restent disponibles.

import { MODULE_ID, log, warn } from "./const.mjs";

const DIES = ["d4", "d6", "d8", "d10", "d12"];
const CATEGORY_ABOVE = { unarmed: "simple", simple: "martial", martial: "advanced", advanced: "advanced" };
const FLAG = "doubleRebound";

/** Dé un cran au-dessus (d12 reste d12). Pure. */
export function stepUp(die) {
  const i = DIES.indexOf(die);
  return i < 0 ? die : DIES[Math.min(i + 1, DIES.length - 1)];
}

/**
 * Trait Double d'une arme, ou null. Pure.
 * @param {{traits: string[], die: string, type: string, otherForm?: {die: string, type: string}|null, versatile?: string[]}} w
 * @param {{viper?: boolean}} ctx  `viper` : le personnage a « Viper Double Weapons »
 * @returns {{die: string, type: string|null, from: string}|null} type null = le type de l'arme ne change pas
 */
export function doubleOf(w, ctx = {}) {
  const native = (w?.traits ?? []).map((t) => /^double-(d\d+)$/.exec(t)?.[1]).find(Boolean);
  if (native) return { die: native, type: null, from: "trait" };
  if (!ctx.viper) return null;
  const traits = w?.traits ?? [];
  if (w?.otherForm?.die && traits.some((t) => ["combination", "bifurcated", "paired"].includes(t))) return { die: stepUp(w.otherForm.die), type: w.otherForm.type ?? null, from: "form" };
  const versatile = w?.versatile ?? [];
  if (versatile.length) return { die: stepUp(w.die), type: versatile.find((t) => t !== w.type) ?? null, from: "versatile" };
  return null;
}

/** Catégorie d'arme au-dessus (« advanced » n'a rien au-dessus : elle se sert d'elle-même). Pure. */
export const categoryAbove = (category) => CATEGORY_ABOVE[category] ?? "advanced";

/** Palier du trait d'après le rang dans la catégorie au-dessus : null (inactif), "normal" ou "master". Pure. */
export function doubleTier(rank) {
  return rank >= 3 ? "master" : rank >= 1 ? "normal" : null;
}

/**
 * Suite de la chaîne après une Frappe. Pure.
 * @param {{weaponId: string, map: number, hits: number}|null} prev  état avant cette Frappe
 * @param {{weaponId: string, map: number, success: boolean, double: boolean}} strike
 * @returns {{weaponId: string, map: number, hits: number, active: boolean, extra: boolean}|null} null = plus de chaîne
 */
export function nextChain(prev, strike) {
  if (!strike?.success || !strike.double) return null;
  const same = !!prev && prev.weaponId === strike.weaponId;
  return { weaponId: strike.weaponId, map: strike.map, hits: same ? prev.hits + 1 : 1, active: same, extra: same && strike.map > prev.map };
}

/**
 * Règles de l'effet « Double Rebound » pour la Frappe qui vient de toucher. Pure.
 * @param {{weaponId: string, active: boolean, extra: boolean}} chain
 * @param {{die: string, type: string|null}} dbl   trait Double de l'arme
 * @param {"normal"|"master"} tier
 * @param {number} dice  nombre de dés de l'arme (1 + savage aim)
 * @param {string} [weaponDie]  dé de l'arme tel qu'écrit sur sa fiche (« d8 ») ; absent = le dé du trait est toujours posé
 */
export function reboundRules(chain, dbl, tier, dice = 1, weaponDie = null) {
  if (!chain?.active) return [];
  const master = tier === "master";
  const die = master ? stepUp(dbl.die) : dbl.die;
  const mine = `item:id:${chain.weaponId}`;
  const faces = (d) => Number(String(d ?? "").slice(1)) || 0;
  const rules = [{ key: "RollOption", domain: "all", option: "double-chained", toggleable: true, value: false, label: "Double: this Strike is part of a Chained action" }];
  // « you CAN change the weapon's damage dice » : le dé du trait ne remplace celui de l'arme que s'il est plus gros. (1.2.60) Vu en jeu : le mode
  // « upgrade » de PF2e monte le dé d'un cran et refuse une valeur ; la comparaison se fait donc ici, et la règle est un « override ».
  if (faces(die) > faces(weaponDie)) rules.push({ key: "ItemAlteration", itemType: "weapon", property: "damage-dice-faces", mode: "override", value: faces(die), predicate: [mine] });
  if (dbl.type) {
    // le type de dégâts du trait est un choix du joueur (résistances, faiblesses) : une case sur l'effet
    rules.push({ key: "RollOption", domain: "all", option: "double-type", toggleable: true, value: false, label: `Double: deal ${dbl.type} damage (the Double trait's type)` });
    rules.push({ key: "ItemAlteration", itemType: "weapon", property: "damage-type", mode: "override", value: dbl.type, predicate: [mine, "double-type"] });
  }
  if (chain.extra) rules.push({ key: "DamageDice", selector: "strike-damage", slug: "double-rebound", label: "Double (higher MAP)", diceNumber: master ? 2 : 1, dieSize: die, predicate: [mine, { not: "double-chained" }] });
  rules.push({ key: "FlatModifier", selector: "strike-damage", slug: "double-chained", label: "Double (Chained)", value: (master ? 3 : 2) * Math.max(1, dice), predicate: [mine, "double-chained"] });
  return rules;
}

// ------------------------------------------------------------------------------------------------ lecture de la fiche
/** Rang de maîtrise qu'aurait le personnage avec cette arme si elle était de la catégorie `category`. */
export function rankInCategory(actor, weapon, category) {
  const attacks = actor?.system?.proficiencies?.attacks ?? {};
  let rank = Number(attacks[category]?.rank ?? 0) || 0;
  const options = new Set((weapon?.getRollOptions?.("item") ?? []).map((o) => (o.startsWith("item:category:") ? `item:category:${category}` : o)));
  for (const entry of Object.values(attacks)) {
    if (!entry?.definition?.test) continue;
    try {
      if (entry.definition.test(options)) rank = Math.max(rank, Number(entry.rank ?? 0) || 0);
    } catch (e) { /* définition illisible : ignorée */ }
  }
  return rank;
}

const has = (actor, slug) => !!actor?.items?.some((i) => (i.slug ?? i.system?.slug) === slug || i.name?.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === slug);

/** Tout ce qu'il faut savoir d'une arme (ou de sa seconde forme) pour le trait Double. */
export function weaponInfo(weapon) {
  const s = weapon?.system ?? {};
  const traits = s.traits?.value ?? [];
  let other = weapon?.flags?.[MODULE_ID]?.otherForm ?? null;
  if (!other && weapon?.altUsageType === "melee" && weapon.comboSibling) other = { die: weapon.comboSibling.system?.damage?.die, type: weapon.comboSibling.system?.damage?.damageType };
  if (!other && s.meleeUsage?.damage?.die) other = { die: s.meleeUsage.damage.die, type: s.meleeUsage.damage.type };
  // une seconde forme n'a plus le trait combination dans sa copie : elle reste une arme combination
  const allTraits = weapon?.comboSibling && !traits.includes("combination") ? [...traits, "combination"] : traits;
  return {
    traits: allTraits, die: s.damage?.die, type: s.damage?.damageType, otherForm: other,
    versatile: traits.map((t) => /^versatile-(\w+)$/.exec(t)?.[1]).filter(Boolean).map((t) => ({ b: "bludgeoning", p: "piercing", s: "slashing" })[t] ?? t),
  };
}

/** Trait Double et palier d'un personnage avec une arme, ou null si le trait ne s'active pas. */
export function doubleFor(actor, weapon) {
  const viper = !!actor?.rollOptions?.all?.["class:viper"] || has(actor, "viper-double-weapons");
  const dbl = doubleOf(weaponInfo(weapon), { viper });
  if (!dbl) return null;
  const category = weapon.system?.category ?? "simple";
  let rank = rankInCategory(actor, weapon, categoryAbove(category));
  if (category === "martial" && has(actor, "viper-weapon-expertise")) rank = Math.max(rank, rankInCategory(actor, weapon, "martial"));
  const tier = doubleTier(rank);
  return tier ? { ...dbl, tier } : null;
}

// ------------------------------------------------------------------------------------------------ suivi des Frappes
const effectsOf = (actor) => actor.itemTypes?.effect?.filter((e) => e.flags?.[MODULE_ID]?.[FLAG]) ?? [];

async function onStrikeMessage(message) {
  if (!message?.isAuthor) return;
  const ctx = message.flags?.pf2e?.context;
  if (ctx?.type !== "attack-roll" || !ctx.outcome) return;                 // pas une attaque, ou pas de cible : issue inconnue
  const actor = message.actor;
  if (!actor?.isOfType?.("character")) return;
  const strike = message._strike;
  const weapon = strike?.item;
  if (!weapon?.isOfType?.("weapon")) return;
  const old = effectsOf(actor);
  const prev = old[0]?.flags?.[MODULE_ID]?.[FLAG] ?? null;
  const dbl = doubleFor(actor, weapon);
  const success = ["success", "criticalSuccess"].includes(ctx.outcome);
  const chain = nextChain(prev, { weaponId: weapon.id, map: Number(ctx.mapIncreases ?? 0) || 0, success, double: !!dbl });
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map((e) => e.id).filter((id) => actor.items.get(id)));
  if (!chain) return;
  const die = dbl.tier === "master" ? stepUp(dbl.die) : dbl.die;
  const rules = reboundRules(chain, dbl, dbl.tier, Number(weapon.system?.damage?.dice ?? 1) || 1, weapon._source?.system?.damage?.die ?? weapon.system?.damage?.die ?? null);
  const text = chain.active
    ? `<p>Your previous Strike this turn hit with <strong>${weapon.name}</strong>: this Strike can use the Double trait (${die}${dbl.type ? ", " + dbl.type + " with the toggle on this effect" : ""}${chain.extra ? `, plus ${dbl.tier === "master" ? "two extra dice" : "one extra die"} for the higher multiple attack penalty` : ""}). For a Chained action, tick the toggle on this effect.</p>`
    : `<p>You hit with <strong>${weapon.name}</strong>. If your next Strike this turn hits with the same weapon, it can use the Double trait (${die}). A miss, or a Strike with another weapon, ends this.</p>`;
  await actor.createEmbeddedDocuments("Item", [{
    type: "effect",
    name: `Effect: Double Rebound (${weapon.name})`,
    img: weapon.img,
    system: {
      description: { value: text },
      rules,
      level: { value: 1 },
      duration: { value: 0, unit: "rounds", expiry: "turn-end", sustained: false },
      tokenIcon: { show: true },
    },
    flags: { [MODULE_ID]: { [FLAG]: { weaponId: chain.weaponId, map: chain.map, hits: chain.hits } } },
  }]);
}

let registered = false;
export function registerDoubleWeapons() {
  if (registered) return;
  registered = true;
  Hooks.on("createChatMessage", (message) => {
    onStrikeMessage(message).catch((e) => warn("Trait Double", e));
  });
  log("trait Double : rebond suivi d'une Frappe à l'autre");
}
