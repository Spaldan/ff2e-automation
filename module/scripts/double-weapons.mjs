// (1.2.59) Trait « Double » : le rebond d'une Frappe réussie est suivi tout seul.
// (1.2.63) Trait « Twin » : le bonus de la seconde attaque est suivi de la même façon (voir plus bas).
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
 */
export function reboundRules(chain, dbl, tier, dice = 1) {
  if (!chain?.active) return [];
  const master = tier === "master";
  const die = master ? stepUp(dbl.die) : dbl.die;
  const mine = `item:id:${chain.weaponId}`;
  const faces = (d) => Number(String(d ?? "").slice(1)) || 0;
  const rules = [{ key: "RollOption", domain: "all", option: "double-chained", toggleable: true, value: false, label: "Double: this Strike is part of a Chained action" }];
  // « you CAN change the weapon's damage dice » : le dé du trait ne remplace celui de l'arme que s'il est plus gros.
  // (1.2.63) La règle agit au moment du jet de dégâts (DamageAlteration, mode « upgrade » : le plus gros des deux dés) et plus sur la fiche de
  // l'arme (ItemAlteration). Avant, elle ne touchait pas la Frappe de combinaison (seconde rangée), et quand c'était la seconde forme qui
  // venait de toucher (d8), elle abaissait le dé de la forme en main (d12 → d10).
  if (faces(die)) rules.push({ key: "DamageAlteration", selectors: ["strike-damage"], slug: "base", property: "dice-faces", mode: "upgrade", value: faces(die), predicate: [mine] });
  if (dbl.type) {
    // le type de dégâts du trait est un choix du joueur (résistances, faiblesses) : une case sur l'effet
    rules.push({ key: "RollOption", domain: "all", option: "double-type", toggleable: true, value: false, label: `Double: deal ${dbl.type} damage (the Double trait's type)` });
    rules.push({ key: "DamageAlteration", selectors: ["strike-damage"], slug: "base", property: "damage-type", mode: "override", value: dbl.type, predicate: [mine, "double-type"] });
  }
  if (chain.extra) rules.push({ key: "DamageDice", selector: "strike-damage", slug: "double-rebound", label: "Double (higher MAP)", diceNumber: master ? 2 : 1, dieSize: die, predicate: [mine, { not: "double-chained" }] });
  rules.push({ key: "FlatModifier", selector: "strike-damage", slug: "double-chained", label: "Double (Chained)", value: (master ? 3 : 2) * Math.max(1, dice), predicate: [mine, "double-chained"] });
  return rules;
}

// ------------------------------------------------------------------------------------------------ trait Twin
// (1.2.63) « When you attack with a twin weapon, you add a circumstance bonus to the damage roll equal to the weapon's number of damage dice if
// you have previously attacked with a different weapon of the same type this turn. » PF2e propose ce bonus dans la fenêtre de dégâts, décoché :
// le joueur devait le cocher à chaque Frappe. Il est maintenant suivi comme le rebond du trait Double.
// Twinblade Specialist (Viper) : « While wielding a single weapon with the Double trait, each segment of that weapon gains the Twin trait, and
// you treat each section as a different weapon of the same type » : la même arme compte alors comme « une autre arme du même type ».
const TWIN_FLAG = "twinStrikes";

/**
 * Suite du suivi après une attaque avec une arme Twin (touchée ou non). Pure.
 * @param {{attacks: {id: string, type: string}[]}|null} prev  attaques de ce tour avant celle-ci
 * @param {{id: string, type: string, sameCounts: boolean}} strike  `sameCounts` : la même arme compte (Twinblade Specialist + arme Double)
 * @returns {{attacks: {id: string, type: string}[], bonus: boolean}} `bonus` : cette Frappe a le bonus du trait Twin
 */
export function nextTwin(prev, strike) {
  const attacks = [...(prev?.attacks ?? [])];
  const bonus = attacks.some((a) => a.type === strike.type && (a.id !== strike.id || !!strike.sameCounts));
  if (!attacks.some((a) => a.id === strike.id)) attacks.push({ id: strike.id, type: strike.type });
  return { attacks, bonus };
}

/** Règle du bonus Twin pour la Frappe qui vient d'être tentée (bonus de circonstances = nombre de dés de l'arme). Pure. */
export function twinRules(weaponId, dice, bonus) {
  if (!bonus) return [];
  return [{ key: "FlatModifier", selector: "strike-damage", slug: "twin-strikes", label: "Twin (2nd+ attack)", type: "circumstance", value: Math.max(1, Number(dice) || 1), predicate: [`item:id:${weaponId}`] }];
}

/** Type d'arme pour le trait Twin : l'arme de base (deux « shortsword » renommées restent du même type), sinon son nom. */
export const twinType = (weapon) => weapon?.system?.baseItem || weapon?.system?.slug || weapon?.slug || weapon?.name || "";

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

/** Trait Twin : note l'attaque et pose le bonus de la Frappe en cours (l'issue ne compte pas : « previously attacked »). */
async function trackTwin(actor, weapon) {
  const old = actor.itemTypes?.effect?.filter((e) => e.flags?.[MODULE_ID]?.[TWIN_FLAG]) ?? [];
  // la seconde forme d'une arme (copie fabriquée par PF2e) ne reçoit pas les traits donnés par un don : on regarde aussi l'arme elle-même
  const twin = [weapon, actor.items.get(weapon.id)].some((w) => (w?.system?.traits?.value ?? []).includes("twin"));
  if (!twin) return;                                                       // une attaque avec une autre arme ne coupe rien
  const viper = !!actor?.rollOptions?.all?.["class:viper"] || has(actor, "viper-double-weapons");
  const sameCounts = !!actor?.rollOptions?.all?.["twinblade-toggle-active"] && !!doubleOf(weaponInfo(weapon), { viper });
  // (1.2.65) le type est celui de l'objet lui-même : la seconde forme (copie) n'a pas les mêmes champs, et son type différait de celui de la forme
  // en main — vu en jeu : la Frappe de combinaison d'un Twinblade Specialist n'avait pas le bonus
  const state = nextTwin(old[0]?.flags?.[MODULE_ID]?.[TWIN_FLAG] ?? null, { id: weapon.id, type: twinType(actor.items.get(weapon.id) ?? weapon), sameCounts });
  const dice = Number(weapon.system?.damage?.dice ?? 1) || 1;
  const text = state.bonus
    ? `<p>You already attacked this turn with ${sameCounts ? "the other end of" : "another weapon of the same type as"} <strong>${weapon.name}</strong>: this Strike gains the Twin trait's bonus (+${dice} circumstance bonus to damage, one per weapon damage die).</p>`
    : `<p>You attacked with <strong>${weapon.name}</strong> (Twin trait). Your next Strike this turn with ${sameCounts ? "it" : "another weapon of the same type"} gains a circumstance bonus to damage equal to the weapon's number of damage dice.</p>`;
  const data = {
    name: `Effect: Twin (${(actor.items.get(weapon.id) ?? weapon).name})`,   // le nom de l'objet, pas celui de la forme qui vient de frapper
    img: weapon.img,
    system: { description: { value: text }, rules: twinRules(weapon.id, dice, state.bonus), tokenIcon: { show: state.bonus } },
    flags: { [MODULE_ID]: { [TWIN_FLAG]: { attacks: state.attacks } } },
  };
  const keep = old.find((e) => actor.items.get(e.id));
  const extra = old.filter((e) => e !== keep && actor.items.get(e.id)).map((e) => e.id);
  if (extra.length) await actor.deleteEmbeddedDocuments("Item", extra);
  if (keep) await keep.update({ name: data.name, img: data.img, "system.description.value": text, "system.rules": data.system.rules, "system.tokenIcon.show": state.bonus, [`flags.${MODULE_ID}.${TWIN_FLAG}`]: { attacks: state.attacks } });
  else await actor.createEmbeddedDocuments("Item", [{ type: "effect", ...data, system: { ...data.system, level: { value: 1 }, duration: { value: 0, unit: "rounds", expiry: "turn-end", sustained: false } } }]);
}

async function onStrikeMessage(message) {
  if (!message?.isAuthor) return;
  const ctx = message.flags?.pf2e?.context;
  if (ctx?.type !== "attack-roll") return;                                 // pas une attaque
  const actor = message.actor;
  if (!actor?.isOfType?.("character")) return;
  const strike = message._strike;
  const weapon = strike?.item;
  if (!weapon?.isOfType?.("weapon")) return;
  try {
    await trackTwin(actor, weapon);
  } catch (e) {
    warn("Trait Twin", e);
  }
  if (!ctx.outcome) return;                                                // pas de cible : issue inconnue, le rebond du trait Double n'est pas suivi
  const old = effectsOf(actor);
  const prev = old[0]?.flags?.[MODULE_ID]?.[FLAG] ?? null;
  const dbl = doubleFor(actor, weapon);
  const success = ["success", "criticalSuccess"].includes(ctx.outcome);
  const chain = nextChain(prev, { weaponId: weapon.id, map: Number(ctx.mapIncreases ?? 0) || 0, success, double: !!dbl });
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map((e) => e.id).filter((id) => actor.items.get(id)));
  if (!chain) return;
  const die = dbl.tier === "master" ? stepUp(dbl.die) : dbl.die;
  const rules = reboundRules(chain, dbl, dbl.tier, Number(weapon.system?.damage?.dice ?? 1) || 1);
  const text = chain.active
    ? `<p>Your previous Strike this turn hit with <strong>${weapon.name}</strong>: this Strike can use the Double trait (${die}${dbl.type ? ", " + dbl.type + " with the toggle on this effect" : ""}${chain.extra ? `, plus ${dbl.tier === "master" ? "two extra dice" : "one extra die"} for the higher multiple attack penalty` : ""}). For a Chained action, tick the toggle on this effect.</p>`
    : `<p>You hit with <strong>${weapon.name}</strong>. If your next Strike this turn hits with the same weapon, it can use the Double trait (${die}). A miss, or a Strike with another weapon, ends this.</p>`;
  await actor.createEmbeddedDocuments("Item", [{
    type: "effect",
    name: `Effect: Double Rebound (${(actor.items.get(weapon.id) ?? weapon).name})`,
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
  log("traits Double et Twin : suivis d'une Frappe à l'autre");
}
