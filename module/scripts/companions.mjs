// =====================================================================================
//  Compagnons liés à leur maître (Bêtes du Beastmaster, Avatars du Reaper, carbuncles, chocobos, égis…).
//   - Niveau : le compagnon prend toujours le niveau de son maître. Les règles de ses fiches (rangs de maîtrise des Bêtes,
//     dégâts de spécialisation…) utilisent un prédicat de niveau : elles se mettent donc à jour toutes seules.
//   - Capacités : chaque compagnon a sa PROPRE CLASSE PF2e (compendium « FF2e - Classes / Companions ») : ses capacités (Primal Roar au 7e niveau,
//     Whirlwind Maul au 17e…) et les montées de rang du Beastmaster / du Reaper sont des capacités de classe, ajoutées par PF2e dès que le niveau
//     de la fiche monte (lié à un maître ou non). Une fiche importée depuis une ancienne version (sans classe) reçoit sa classe à la liaison.
//   - Maîtrises : lié à un maître, le compagnon prend les mêmes rangs que lui en Perception, Vigueur, Réflexes, Volonté, attaques à mains nues et
//     défense sans armure (jamais en dessous des rangs de sa propre classe) ; objet « Shared proficiencies (master) » tenu à jour tout seul.
//   - Capacités (ancien mécanisme) : les objets marqués « minLevel » / « abilityKey » des fiches d'avant 1.0.7 sont retirés quand la classe est ajoutée.
//   - PV partagés (au choix à la liaison) : les PV du compagnon SONT ceux de son maître, sans copie ni objet « effet » :
//       * lecture : une fois la fiche du compagnon préparée par PF2e, son `system.attributes.hp` est remplacé par un accesseur qui renvoie
//         les PV du maître (valeur, maximum, temporaires) ; barres de jeton, fiche, boutons de dégâts / soins : tout lit ces PV ;
//       * écriture : tout changement de PV (valeur, temporaires) demandé sur le compagnon est redirigé vers le maître (hook preUpdateActor),
//         puis retiré de la mise à jour du compagnon ;
//       * affichage : quand le maître change, la fiche et les jetons du compagnon sont rafraîchis chez chaque joueur.
//     Aucune classe particulière n'est exigée pour le maître (pas besoin d'être invocateur).
//   - Un seul MJ actif effectue les mises à jour de niveau / capacités qui demandent des droits sur les deux fiches.
//   - (1.1.45) Dons de dressage : un don du maître qui porte « petCopies » voit sa copie « (PET) » posée sur le compagnon lié du bon genre (une Bête pour
//     le Beastmaster), et retirée avec le don. Un don qui porte « focusPoints » ajoute ses points à la réserve de focalisation (tours de magie focalisés).
//   - (1.2.54) Bêtes et Avatars liés (« bonded » : ceux qui partagent les PV de leur maître, à la manière d'un eidolon) — tenu à jour par le même objet
//     « Shared proficiencies (master) » :
//       * DD de classe : rang et attribut clé du maître (Breath Weapon, Call of the Void… : « against your class DC ») ;
//       * langues du maître ; rangs de compétence du maître (jamais en dessous des siens) ;
//       * matérias / runes investies par le maître : bonus d'objet à la CA (battledance de l'armure, ou autre objet investi), aux sauvegardes (savage
//         might), à la Perception et aux compétences ; frappes : matérias des handwraps of mighty blows investis, sinon d'UNE arme tenue qui porte le
//         trait « invested » et qui est investie (« you can Invest a magic weapon … only while you're holding the weapon ») ;
//     et, liés ou non : 2 objets investis au plus (« A Beast can have up to two items invested »), pas d'attaque à mains nues de base (poing).
//   - (1.2.55) une capacité du compagnon peut poser un objet sur la fiche de son maître (`masterGrants` : Choco Magic → « Choco Magic (master) »).
//  Rien n'est modifié tant qu'aucun compagnon n'a été lié (macro « FF2e - Lier un compagnon »), sauf ces deux derniers points.
// =====================================================================================
import { MODULE_ID, log, warn, error } from "./const.mjs";

// (1.1.46) Un objet d'options NEUF à chaque appel : Foundry v14 écrit dans l'objet reçu (parent, pack…). Avec un objet partagé, une création d'objet sur le
// compagnon y laissait « parent = le compagnon », et la mise à jour de niveau suivante était refusée (« Actor is not a valid embedded Document »).
const sync = () => ({ ff2eSync: true });
const EFFECT_FLAG = "sharedHpEffect";   // ancien mécanisme (objet « effet » ajoutant la différence de PV maximum) : nettoyé à la liaison
const flagsOf = (doc) => doc?.flags?.[MODULE_ID] ?? {};
const levelOf = (actor) => Number(actor?.system?.details?.level?.value ?? 0);

// ---------------------------------------------------------------------------------------- fonctions pures (testées sans Foundry)
/** Niveau minimal d'un objet de compagnon (1 si non précisé). */
export const minLevelOf = (item) => Number(flagsOf(item).minLevel ?? 1);

/**
 * Quels objets ajouter / retirer pour que la fiche corresponde à un niveau donné.
 * @param {object[]} sourceItems objets du compendium d'origine (données brutes avec flags)
 * @param {object[]} ownedItems  objets présents sur la fiche (avec `id`, `flags`)
 */
export function planAbilities(sourceItems, ownedItems, level) {
  const have = new Set(ownedItems.map((i) => flagsOf(i).abilityKey).filter(Boolean));
  const toAdd = sourceItems.filter((i) => flagsOf(i).abilityKey && minLevelOf(i) <= level && !have.has(flagsOf(i).abilityKey));
  const toRemove = ownedItems.filter((i) => flagsOf(i).abilityKey && minLevelOf(i) > level).map((i) => i.id ?? i._id);
  return { toAdd, toRemove };
}

// ---------------------------------------------------------------------------------------- (1.1.45) copies « (PET) » des dons du maître
const sourceOf = (i) => i?._stats?.compendiumSource ?? i?.flags?.core?.sourceId ?? null;
/**
 * Dons du maître qui portent `flags.ff2e-automation.petCopies` ([{uuid, kind}]) : leur copie « (PET) » doit se trouver sur le compagnon de ce genre.
 * @returns {{toAdd: string[], toRemove: string[]}} UUID de compendium à ajouter ; identifiants des copies (posées par le module) à retirer
 */
export function planPetCopies(masterItems, companionItems, kind) {
  const want = new Set();
  for (const i of masterItems) for (const c of flagsOf(i).petCopies ?? []) if (c?.uuid && (!c.kind || c.kind === kind)) want.add(c.uuid);
  const have = new Set(companionItems.map(sourceOf).filter(Boolean));
  const toAdd = [...want].filter((u) => !have.has(u));
  const toRemove = companionItems.filter((i) => flagsOf(i).petCopyOf && !want.has(flagsOf(i).petCopyOf)).map((i) => i.id ?? i._id);
  return { toAdd, toRemove };
}

/**
 * (1.1.45) Points de focalisation donnés par un don dont le seul sort est un tour de magie (« You gain a Focus pool with 1 Focus Point » de Beast Boost) :
 * PF2e ne compte que les sorts focalisés qui ne sont pas des tours de magie et retire toute règle sur system.resources.focus.max (vu en jeu).
 */
export function extraFocusPoints(items) {
  let n = 0;
  for (const i of items ?? []) n += Number(flagsOf(i).focusPoints ?? 0) || 0;
  return n;
}
export function focusMaxWith(max, cap, extra) {
  return Math.max(0, Math.min(Number(cap ?? 3) || 3, (Number(max) || 0) + (Number(extra) || 0)));
}

// ---------------------------------------------------------------------------------------- maîtrises partagées avec le maître
export const MIRROR_FLAG = "sharedProficiency";
export const RANK_PATHS = {
  perception: "system.perception.rank",
  fortitude: "system.saves.fortitude.rank",
  reflex: "system.saves.reflex.rank",
  will: "system.saves.will.rank",
  unarmed: "system.proficiencies.attacks.unarmed.rank",
  unarmored: "system.proficiencies.defenses.unarmored.rank",
};
const RANK_LABELS = { 0: "untrained", 1: "trained", 2: "expert", 3: "master", 4: "legendary" };
const clampRank = (v) => Math.max(0, Math.min(4, Math.trunc(Number(v) || 0)));

/** Rangs de maîtrise (0 à 4) du maître, tels que PF2e les a préparés. */
export function masterRanks(master) {
  const s = master?.system ?? {};
  return {
    perception: clampRank(s.perception?.rank),
    fortitude: clampRank(s.saves?.fortitude?.rank),
    reflex: clampRank(s.saves?.reflex?.rank),
    will: clampRank(s.saves?.will?.rank),
    unarmed: clampRank(s.proficiencies?.attacks?.unarmed?.rank),
    unarmored: clampRank(s.proficiencies?.defenses?.unarmored?.rank),
    skills: Object.fromEntries(SKILLS.map((k) => [k, clampRank(s.skills?.[k]?.rank)])),
  };
}

export const SKILLS = ["acrobatics", "arcana", "athletics", "crafting", "deception", "diplomacy", "intimidation", "medicine", "nature", "occultism",
  "performance", "religion", "society", "stealth", "survival", "thievery"];

/**
 * (1.1.7) Bête de la dédicace Beastmaster (maître avec flags.ff2e.beastDedication, sans la classe Beastmaster) : « trained in unarmed attacks and
 * unarmored defense, and shares your proficiency rank for Perception, saving throws, and skill checks » ; Expert Commands : expert à mains nues
 * (et en défense sans armure si le maître l'est). Renvoie null pour une Bête de Beastmaster de classe.
 */
export function dedicationMode(master) {
  const f = master?.flags?.ff2e ?? {};
  const cls = master?.class?.slug;
  const beast = f.beastDedication && cls !== "beastmaster";
  const avatar = f.avatarDedication && cls !== "reaper";          // (1.1.12) Avatar de la dédicace Reaper : mêmes règles
  if (!beast && !avatar) return null;
  // (1.2.67) initialAbility : le maître a le don Initial Beast Ability (réponse 96 : comme Initial Eidolon Ability de la dédicace Summoner de PF2e)
  return { expertCommands: !!(beast && f.beastExpertCommands), initialAbility: !!(beast && f.beastInitialAbility), kind: beast ? "beast" : "avatar",
    label: beast ? "Beastmaster Dedication" : "Reaper Dedication" };
}

// ---------------------------------------------------------------------------------------- (1.2.66) Avatar de la dédicace Reaper
// La fiche de l'Avatar a sa propre « classe », qui lui donne au fil des niveaux tout ce que reçoit l'Avatar d'un vrai reaper : capacité initiale au
// niveau 1, Tandem Weapon Expertise au 5, Avatar's Strength, Tandem Weapon Specialization et Twin Juggernauts au 7, etc. Reaper Dedication ne donne
// rien de tout cela : « Your Avatar is trained in unarmed attacks and unarmored defense, and shares your proficiency rank for Perception, saving
// throws, and skill checks. » Seuls deux dons de l'archétype rendent une capacité : Initial Avatar Ability (4) — « Your Avatar gains the initial
// ability for an Avatar of its type » — et Advanced Adaptation (12) — « Your Avatar gains the Avatar's Strength ability for its form ».
// Les capacités de classe de l'Avatar que la dédicace ne donne pas sont donc éteintes (mécanisme de PF2e : « suppressedFeatures »).
export const AVATAR_INITIAL = ["shadow strike", "hallowed strikes", "breath weapon"];
export const AVATAR_STRENGTH = ["call of the void", "aethersup", "draconic frenzy"];
const plainName = (name) => String(name ?? "").replace(/[’‘`]/g, "'").trim().toLowerCase();

/** Dons de l'archétype Reaper que le maître possède et qui rendent une capacité à l'Avatar. `items` : objets { type, name }. Pure. */
export function dedicationAvatarFeats(items) {
  const has = (name) => (items ?? []).some((i) => i?.type === "feat" && plainName(i.name) === name);
  return { initial: has("initial avatar ability"), strength: has("advanced adaptation") };
}

/**
 * Ce que la dédicace laisse au compagnon, parmi les capacités de sa propre classe. Pure.
 * - Avatar (Reaper Dedication) : capacité initiale avec Initial Avatar Ability, Avatar's Strength avec Advanced Adaptation.
 * - Bête (Beastmaster Dedication) : « It otherwise gains the statistics listed for a Beast of that type ». Réponse 96 (01/01/2027) : « Fais comme
 *   pour la dedication summoner de pf2 » — l'eidolon d'une Summoner Dedication n'a sa capacité initiale qu'avec le don Initial Eidolon Ability (4).
 *   La Bête n'a donc la sienne (toutes ses capacités de niveau 1) qu'avec le don Initial Beast Ability (4), créé en 1.2.67 (`ded.initialAbility`).
 *   Expert Commands (12) : « If you have weapon specialization, your Beast also gains weapon specialization ».
 * @param {"beast"|"avatar"} kind
 * @param {{type: string, name: string}[]} masterItems
 * @param {{expertCommands?: boolean, initialAbility?: boolean}} [ded]
 */
export function dedicationKeeps(kind, masterItems, ded = null) {
  const has = (type, name) => (masterItems ?? []).some((i) => i?.type === type && plainName(i.name) === name);
  if (kind === "avatar") return { ...dedicationAvatarFeats(masterItems), weaponSpec: false };
  if (kind === "beast") return { initial: !!ded?.initialAbility, strength: false, weaponSpec: !!ded?.expertCommands && has("feat", "weapon specialization") };
  return { initial: false, strength: false, weaponSpec: false };
}

/**
 * Capacités de classe du compagnon à éteindre pour un maître de dédicace. Pure.
 * @param {{uuid: string, name: string, level: number}[]} classEntries  capacités que donne la classe du compagnon (tous niveaux)
 * @param {{initial?: boolean, strength?: boolean, weaponSpec?: boolean}} keeps  ce que la dédicace et ses dons lui laissent
 * @returns {string[]} uuid des capacités éteintes, triés
 */
export function dedicationSuppressed(classEntries, keeps) {
  const kept = (e) => {
    const name = plainName(e.name);
    if (keeps?.initial && (Number(e.level) === 1 || AVATAR_INITIAL.includes(name))) return true;
    if (keeps?.strength && AVATAR_STRENGTH.includes(name) && Number(e.level ?? 7) === 7) return true;
    if (keeps?.weaponSpec && name === "weapon specialization (beast)") return true;
    return false;
  };
  return [...new Set((classEntries ?? []).filter((e) => e?.uuid && !kept(e)).map((e) => e.uuid))].sort();
}

/**
 * « It starts with a +3 in any attribute modifiers listed at +4 for its Avatar array. At 5th level, your Avatar's attribute modifier that was reduced
 * to +3 increases to +4. » Règles qui plafonnent à +3, avant le niveau 5, les attributs écrits à +4 ou plus sur la fiche de l'Avatar. Pure.
 * Un plafond (« downgrade ») et non un retrait : un Avatar déjà mis à +3 à la main n'est pas touché.
 * @param {Record<string, number>} sourceMods  modificateurs écrits sur la fiche de l'Avatar
 * @param {number} masterLevel
 */
export function dedicationAttributeRules(sourceMods, masterLevel, name = "Reaper Dedication") {
  if (!(Number(masterLevel) < 5)) return [];
  return Object.entries(sourceMods ?? {})
    .filter(([, mod]) => Number(mod) >= 4)
    .map(([a]) => ({ key: "ActiveEffectLike", mode: "downgrade", path: `system.abilities.${a}.mod`, value: 3, label: `${name}: +3 until 5th level` }));
}

/** Règles « le compagnon monte au rang du maître » : jamais de baisse (mode upgrade), donc jamais sous les rangs de sa propre classe. */
export function mirrorRules(ranks, ded = null) {
  if (ded) {
    const ov = (path, value, label) => ({ key: "ActiveEffectLike", mode: "override", path, value, priority: 95, label });
    const name = ded.label ?? "Beastmaster Dedication";      // (1.2.66) l'Avatar d'une dédicace Reaper portait le nom de l'autre dédicace
    const out = ["perception", "fortitude", "reflex", "will"].map((k) => ov(RANK_PATHS[k], ranks[k], `Master's ${k} (${RANK_LABELS[ranks[k]]}, ${name})`));
    out.push(ov(RANK_PATHS.unarmed, ded.expertCommands ? 2 : 1, `${name}: unarmed attacks`));
    out.push(ov(RANK_PATHS.unarmored, ded.expertCommands && ranks.unarmored >= 2 ? 2 : 1, `${name}: unarmored defense`));
    for (const k of SKILLS) out.push(ov(`system.skills.${k}.rank`, ranks.skills?.[k] ?? 0, `Master's ${k} (${name})`));
    return out;
  }
  return Object.entries(RANK_PATHS)
    .filter(([k]) => ranks[k] > 0)
    .map(([k, path]) => ({ key: "ActiveEffectLike", mode: "upgrade", path, value: ranks[k], label: `Master's ${k} (${RANK_LABELS[ranks[k]]})` }));
}

// ---------------------------------------------------------------------------------------- (1.2.54) Bêtes et Avatars : ce que le maître partage
export const BONDED_KINDS = ["beast", "avatar"];
export const isBonded = (actor) => BONDED_KINDS.includes(flagsOf(actor).kind);
const OWNER_CLASS = { beast: "beastmaster", avatar: "reaper" };
export const MASTER_ARMOR_SLUG = "ff2e-master-armor";
const SAVES = ["fortitude", "reflex", "will"];

/** Plus grand bonus d'objet d'une statistique préparée par PF2e (0 s'il n'y en a pas). `skip` : modificateurs à ne pas compter. */
export function itemBonus(statistic, skip = () => false) {
  let best = 0;
  for (const m of statistic?.modifiers ?? []) {
    if (m?.type !== "item" || m.ignored || m.enabled === false || skip(m)) continue;
    const v = Number(m.modifier ?? m.value ?? 0) || 0;
    if (v > best) best = v;
  }
  return best;
}

/**
 * Matérias de frappe que le maître partage : celles de ses handwraps of mighty blows portés et investis ; sinon celles d'UNE arme tenue qui porte le
 * trait « invested » et qui est investie. `weapons` : objets simples { name, otherTags, traits, equipped, invested, held, runes }. Pure.
 */
export function weaponShare(weapons) {
  const list = weapons ?? [];
  const src = list.find((w) => w.otherTags?.includes("handwraps-of-mighty-blows") && w.equipped && w.invested)
    ?? list.find((w) => w.traits?.includes("invested") && w.invested && w.held);
  if (!src) return null;
  const r = src.runes ?? {};
  const out = { name: src.name, potency: Number(r.potency ?? 0) || 0, striking: Number(r.striking ?? 0) || 0, property: [...(r.property ?? [])].filter(Boolean) };
  return out.potency || out.striking || out.property.length ? out : null;
}

/** Tout ce qu'un maître partage avec sa Bête ou son Avatar, lu sur sa fiche préparée (objet simple, comparable et testable). */
export function masterShare(master, kind) {
  const s = master?.system ?? {};
  const dcs = s.proficiencies?.classDCs ?? {};
  const all = Object.values(dcs);
  const dc = dcs[OWNER_CLASS[kind]] ?? all.find((d) => d?.primary) ?? all[0] ?? null;
  const armor = master?.wornArmor ?? null;
  const potency = armor && armor.isInvested !== false ? Number(armor.system?.runes?.potency ?? 0) || 0 : 0;
  const weapons = (master?.itemTypes?.weapon ?? []).map((w) => ({
    name: w.name, otherTags: w.system?.traits?.otherTags ?? [], traits: w.system?.traits?.value ?? [],
    equipped: !!w.isEquipped, invested: w.isInvested === true, held: !!w.isHeld, runes: w.system?.runes ?? {},
  }));
  return {
    classDC: dc ? { rank: clampRank(dc.rank), mod: Number(s.abilities?.[dc.attribute]?.mod ?? 0) || 0, attribute: dc.attribute ?? null } : null,
    languages: [...(s.details?.languages?.value ?? [])],
    item: {
      // l'armure du maître donne son bonus de base + sa matéria : seule la matéria (battledance) est partagée ; les autres objets investis (bracers of armor) comptent en entier
      ac: Math.max(potency, itemBonus(master?.armorClass, (m) => !!armor && (m.label === armor.name || m.slug === armor.slug))),
      perception: itemBonus(master?.perception),
      saves: Object.fromEntries(SAVES.map((k) => [k, itemBonus(master?.saves?.[k])])),
      skills: Object.fromEntries(SKILLS.map((k) => [k, itemBonus(master?.skills?.[k])])),
    },
    weapon: weaponShare(weapons),
  };
}

/** Ce qu'il faut savoir du compagnon pour écrire les règles (lu sur sa fiche préparée). */
export function companionFacts(companion) {
  const dcs = companion?.system?.proficiencies?.classDCs ?? {};
  const slug = companion?.class?.slug ?? Object.keys(dcs)[0] ?? null;
  const attr = dcs[slug]?.attribute ?? null;
  const own = (companion?.armorClass?.modifiers ?? []).find((m) => m?.type === "item" && !m.ignored && m.slug !== MASTER_ARMOR_SLUG);
  return {
    classSlug: slug,
    keyMod: Number(companion?.system?.abilities?.[attr]?.mod ?? 0) || 0,
    acItemSlug: own?.slug ?? null,
    ownLanguages: [...(companion?._source?.system?.details?.languages?.value ?? [])],
  };
}

/** (1.2.75) Nombre de dés de dégâts des attaques à mains nues d'un compagnon, une fois les remplacements appliqués (stades, matéria de frappe du maître). */
export const UNARMED_DICE_PATH = "flags.ff2e.unarmedDice";
export const UNARMED_DICE_PRIORITY = 100;

/**
 * Règles posées sur une Bête ou un Avatar lié, à partir de ce que le maître partage. Pure.
 * @param {object} share  résultat de masterShare
 * @param {object} facts  résultat de companionFacts
 * @param {object} ranks  rangs du maître (masterRanks) ; `skills: true` pour ajouter les rangs de compétence (hors dédicace, qui les pose déjà)
 */
export function sharedRules(share, facts, ranks = null) {
  const out = [];
  const flat = (selector, value, label, slug) => ({ key: "FlatModifier", selector, type: "item", value, label, slug });
  if (share?.classDC && facts?.classSlug) {
    out.push({ key: "ActiveEffectLike", mode: "override", path: `system.proficiencies.classDCs.${facts.classSlug}.rank`, value: share.classDC.rank, label: `Master's class DC (${RANK_LABELS[share.classDC.rank]})` });
    const diff = share.classDC.mod - (facts.keyMod ?? 0);
    if (diff) out.push({ key: "FlatModifier", selector: "class", type: "untyped", value: diff, slug: "ff2e-master-key-attribute", label: "Master's key attribute (instead of the companion's)" });
  }
  for (const lang of share?.languages ?? []) {
    if (!(facts?.ownLanguages ?? []).includes(lang)) out.push({ key: "ActiveEffectLike", mode: "add", path: "system.build.languages.granted", value: { slug: lang, source: "Master" } });
  }
  if (ranks?.skills) {
    for (const k of SKILLS) if (ranks.skills[k] > 0) out.push({ key: "ActiveEffectLike", mode: "upgrade", path: `system.skills.${k}.rank`, value: ranks.skills[k], label: `Master's ${k} (${RANK_LABELS[ranks.skills[k]]})` });
  }
  const it = share?.item ?? {};
  if (it.ac > 0) {
    out.push(facts?.acItemSlug
      ? { key: "AdjustModifier", mode: "add", selector: "ac", slug: facts.acItemSlug, value: it.ac }
      : flat("ac", it.ac, "Master's invested armor materia", MASTER_ARMOR_SLUG));
  }
  if (it.perception > 0) out.push(flat("perception", it.perception, "Master's invested items", "ff2e-master-items"));
  for (const k of SAVES) if (it.saves?.[k] > 0) out.push(flat(k, it.saves[k], "Master's invested items", "ff2e-master-items"));
  for (const k of SKILLS) if (it.skills?.[k] > 0) out.push(flat(k, it.skills[k], "Master's invested items", "ff2e-master-items"));
  const w = share?.weapon;
  if (w) {
    if (w.potency > 0) out.push(flat("unarmed-attack-roll", w.potency, `Master's ${w.name}`, "ff2e-master-weapon"));
    if (w.striking > 0) {
      // (1.2.75) PF2e applique les remplacements du nombre de dés l'un après l'autre (le dernier gagne) : la priorité croît avec le nombre de dés,
      // pour que le plus grand l'emporte sur celui d'un stade (Mature 2, Specialized 3). Le nombre de dés est aussi noté dans
      // flags.ff2e.unarmedDice : « @weapon.system.damage.dice » ne voit pas ces remplacements (Beast Boost, Blood Frenzy : +2 par dé).
      const dice = w.striking + 1;
      out.push({ key: "DamageDice", selector: "strike-damage", override: { diceNumber: dice }, label: `Master's ${w.name}`, slug: "ff2e-master-weapon-dice", priority: UNARMED_DICE_PRIORITY + dice });
      out.push({ key: "ActiveEffectLike", mode: "upgrade", path: UNARMED_DICE_PATH, value: dice });
    }
    for (const rune of w.property) out.push({ key: "AdjustStrike", mode: "add", property: "property-runes", value: rune });
  }
  return out;
}

/** Texte ajouté à l'objet pour le compagnon d'un maître de dédicace. */
export const DEDICATION_AVATAR_TEXT = "<p><strong>Reaper Dedication.</strong> This Avatar belongs to a character with the Reaper Dedication, not to a reaper: it is trained in unarmed attacks and unarmored defense and uses its master’s ranks in Perception, saving throws and skills. It gains none of the abilities an Avatar receives from the reaper’s class features as it levels (Tandem Weapon Expertise, Tandem Weapon Specialization, Twin Juggernauts…): they are switched off, and PF2e no longer lists them on this sheet. Its initial ability works once its master has the feat Initial Avatar Ability, and its Avatar’s Strength ability once its master has Advanced Adaptation. Before 5th level, the attribute listed at +4 for its array counts as +3.</p>";
export const DEDICATION_BEAST_TEXT = "<p><strong>Beastmaster Dedication.</strong> This Beast belongs to a character with the Beastmaster Dedication, not to a beastmaster: it is trained in unarmed attacks and unarmored defense and uses its master’s ranks in Perception, saving throws and skills. It gains none of the abilities a Beast receives from the beastmaster’s class features as it levels (Tandem Expertise, its 7th- and 17th-level abilities, Twin Juggernauts, Leader of the Pack…): they are switched off, and PF2e no longer lists them on this sheet. Its initial ability works once its master has the feat Initial Beast Ability; until then, a Bird has no fly Speed and a Scalekin no swim Speed. With the feat Expert Commands it becomes an expert in unarmed attacks (and in unarmored defense if its master is) and gains weapon specialization if its master has it. Before 5th level, the attribute listed at +4 for its array counts as +3.</p>";

/**
 * Données de l'objet qui porte les règles ci-dessus.
 * @param {object[]} rules
 * @param {{suppressed?: string[], kind?: string}|null} [dedication]  (1.2.66) Avatar ou Bête d'un maître de dédicace : capacités de classe à éteindre. PF2e
 *   n'écoute « suppressedFeatures » que sur une capacité de classe de niveau 1 : l'objet change alors de catégorie.
 */
export function mirrorItemData(rules, dedication = null) {
  const base = "<p>The companion has the same proficiency rank as its master in Perception, saving throws, unarmed attacks and unarmored defense (never lower than its own class gives). A Beast or an Avatar also has its master’s class DC (rank and key attribute), languages and skill ranks, and the item bonuses of the materia its master has invested: armor (AC, saving throws), other invested items (Perception, skills), and the foundation and property materia of its master’s invested handwraps of mighty blows, or of one held weapon bearing the invested trait. Updated automatically while it is linked to its master.</p>";
  return {
    name: "Shared proficiencies (master)",
    type: "feat",
    img: "systems/pf2e/icons/default-icons/feat.svg",
    system: {
      description: { value: dedication ? base + (dedication.kind === "beast" ? DEDICATION_BEAST_TEXT : DEDICATION_AVATAR_TEXT) : base, gm: "" },
      rules,
      traits: { value: [], rarity: "common", otherTags: [] },
      level: { value: 1 },
      category: dedication ? "classfeature" : "bonus",
      onlyLevel1: false,
      maxTakable: 1,
      actionType: { value: "passive" },
      actions: { value: null },
      prerequisites: { value: [] },
      subfeatures: { suppressedFeatures: [...(dedication?.suppressed ?? [])] },
    },
    flags: { [MODULE_ID]: { [MIRROR_FLAG]: true } },
  };
}

/**
 * Sépare d'une mise à jour d'acteur (déjà « dépliée ») les changements de PV à rediriger vers le maître.
 * Retire `value` et `temp` de `changes` (et les objets devenus vides) ; renvoie `{ value?, temp? }` ou null s'il n'y en avait pas.
 */
export function extractHpChanges(changes) {
  const hp = changes?.system?.attributes?.hp;
  if (!hp || typeof hp !== "object") return null;
  const out = {};
  for (const k of ["value", "temp"]) {
    if (k in hp) {
      out[k] = hp[k];
      delete hp[k];
    }
  }
  if (!Object.keys(out).length) return null;
  if (!Object.keys(hp).length) delete changes.system.attributes.hp;
  if (!Object.keys(changes.system.attributes).length) delete changes.system.attributes;
  if (!Object.keys(changes.system).length) delete changes.system;
  return out;
}

/** Copie des PV du maître telle que la voit le compagnon (jamais l'objet d'origine : personne ne peut le modifier par erreur). */
export const hpSnapshot = (master) => JSON.parse(JSON.stringify(master?.system?.attributes?.hp ?? { value: 0, max: 0, temp: 0 }));

// ---------------------------------------------------------------------------------------- liens maître <-> compagnon
export const isCompanion = (actor) => !!flagsOf(actor).companion;
export const masterOf = (actor) => {
  const id = flagsOf(actor).master;
  return id ? game.actors.get(id) ?? null : null;
};
export const companionsOf = (actor) => (flagsOf(actor).companions ?? []).map((id) => game.actors.get(id)).filter(Boolean);
/** PV partagés : choix fait à la liaison, sinon réglage d'origine de la fiche (Bêtes et Avatars : oui). */
export const sharesHp = (actor) => {
  const f = flagsOf(actor);
  return !!(f.sharedHpLink ?? f.sharedHp);
};

async function sourceActor(actor) {
  const uuid = actor._stats?.compendiumSource ?? actor.flags?.core?.sourceId;
  if (uuid) {
    try {
      const doc = await fromUuid(uuid);
      if (doc) return doc;
    } catch (_) {
      /* on essaie par le nom */
    }
  }
  const pack = game.packs.get("world.ff2e-companions");
  const entry = pack?.index?.find?.((e) => e.name === actor.name);
  return entry ? pack.getDocument(entry._id) : null;
}

async function syncAbilities(companion) {
  const source = await sourceActor(companion);
  if (!source && !companion.items.some((i) => flagsOf(i).abilityKey)) return;
  const sourceItems = source ? source.items.map((i) => (i.toObject ? i.toObject() : i)) : [];
  const plan = planAbilities(sourceItems, companion.items.contents ?? [...companion.items], levelOf(companion));
  if (plan.toRemove.length) await companion.deleteEmbeddedDocuments("Item", plan.toRemove, sync());
  if (plan.toAdd.length) {
    const data = plan.toAdd.map((d) => {
      const copy = foundry.utils.deepClone(d);
      delete copy._id;
      return copy;
    });
    await companion.createEmbeddedDocuments("Item", data, sync());
  }
}

/** (1.1.45) Pose sur le compagnon les copies « (PET) » des dons de son maître, retire celles dont le don a disparu. */
async function syncPetCopies(companion, master) {
  const plan = planPetCopies([...master.items], [...companion.items], flagsOf(companion).kind);
  if (plan.toRemove.length) await companion.deleteEmbeddedDocuments("Item", plan.toRemove, sync());
  for (const uuid of plan.toAdd) {
    const doc = await fromUuid(uuid);
    if (!doc) continue;
    const data = doc.toObject();
    delete data._id;
    data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.petCopyOf`, uuid);
    await companion.createEmbeddedDocuments("Item", [data], sync());   // une à la fois : une copie peut ouvrir une fenêtre de choix
  }
}

// ---------------------------------------------------------------------------------------- (1.2.67) copies « (PET) » d'une capacité initiale
// Trusty Steed (Chocobo) et Amphibious (Scalekin) donnent un don de beastmaster dont la copie « (PET) » est posée d'origine sur la fiche de la Bête.
// Cette copie ne vient pas d'un compendium : « suppressedFeatures » ne peut pas la viser. Mais PF2e éteint avec une capacité les fiches qu'elle
// « accorde » (flags.pf2e.itemGrants, fonction suppressFeats de PF2e 8.7.1) : la copie est donc rattachée à la capacité qui la donne, et s'éteint ou
// se rallume avec elle (Bête d'une Beastmaster Dedication, sans puis avec Initial Beast Ability).
export const PET_GRANTERS = { steed: "trusty steed", amphibious: "amphibious" };
export const PET_GRANT_KEY = "ff2ePetCopy";
/**
 * Rattachements manquants entre une copie « (PET) » d'origine et la capacité de niveau 1 qui la donne. Pure.
 * @param {object[]} items  fiches du compagnon (documents ou données)
 * @returns {object[]} changements à appliquer (vide quand tout est déjà rattaché)
 */
export function planPetGrants(items) {
  const list = [...(items ?? [])];
  const idOf = (i) => i?.id ?? i?._id;
  const out = [];
  for (const pet of list) {
    const f = flagsOf(pet);
    const granter = f.beastAbility && pet.type === "feat" ? PET_GRANTERS[f.copyOf] : null;
    if (!granter) continue;
    const parent = list.find((i) => i !== pet && i.type === "feat" && i.system?.category === "classfeature" && plainName(i.name) === granter);
    if (!parent) continue;
    const pid = idOf(parent);
    const cid = idOf(pet);
    if (!pid || !cid) continue;
    if (pet.flags?.pf2e?.grantedBy?.id !== pid) out.push({ _id: cid, "flags.pf2e.grantedBy": { id: pid, onDelete: "cascade" } });
    if (!Object.values(parent.flags?.pf2e?.itemGrants ?? {}).some((g) => g?.id === cid)) {
      out.push({ _id: pid, [`flags.pf2e.itemGrants.${PET_GRANT_KEY}`]: { id: cid, onDelete: "detach" } });
    }
  }
  return out;
}

async function syncPetGrants(companion) {
  if (!isBonded(companion)) return;
  const updates = planPetGrants([...(companion.items.contents ?? companion.items)]);
  if (updates.length) await companion.updateEmbeddedDocuments("Item", updates, sync());
}

// ---------------------------------------------------------------------------------------- (1.2.70) vol et nage donnés par la capacité de niveau 1
// Réponse 97 (01/01/2027) : « Modèle B tant que le don de dedication n'est pas pris ils n'ont pas de vol ni de nage ». La vitesse de vol de l'Oiseau
// et la vitesse de nage du Scalekin sont écrites dans l'objet « … companion statistics » de leur fiche. Elles dépendent maintenant de la capacité de
// niveau 1 qui les décrit (Soaring Flight, Amphibious) : PF2e pose l'option « feature:<nom> » tant que la capacité est active et ne la pose plus
// quand elle est éteinte (Bête d'une Beastmaster Dedication sans Initial Beast Ability). Vu en jeu : vol 25 → aucun, puis 25 avec le don.
export const SPEED_GATES = {
  fly: { feature: "soaring flight", option: "feature:soaring-flight" },
  swim: { feature: "amphibious", option: "feature:amphibious" },
};
/**
 * Règles de vitesse de l'objet de statistiques d'une Bête à faire dépendre de sa capacité de niveau 1. Pure.
 * Ne touche qu'une règle BaseSpeed sans condition, et seulement si la fiche porte la capacité qui décrit ce déplacement.
 * @param {object[]} items  fiches de la Bête (documents ou données)
 * @returns {object[]} changements à appliquer (vide quand tout est déjà fait ou que la Bête n'est pas concernée)
 */
export function planSpeedGates(items) {
  const list = [...(items ?? [])];
  const hasFeature = (name) => list.some((i) => i.type === "feat" && i.system?.category === "classfeature" && plainName(i.name) === name);
  const out = [];
  for (const stats of list) {
    if (!flagsOf(stats).companionStats) continue;
    const rules = stats._source?.system?.rules ?? stats.system?.rules ?? [];
    let changed = false;
    const next = rules.map((r) => {
      const gate = r?.key === "BaseSpeed" ? SPEED_GATES[r.selector] : null;
      if (!gate || r.predicate?.length || !hasFeature(gate.feature)) return r;
      changed = true;
      return { ...r, predicate: [gate.option] };
    });
    if (changed) out.push({ _id: stats.id ?? stats._id, "system.rules": next });
  }
  return out;
}

async function syncSpeedGates(companion) {
  if (flagsOf(companion).kind !== "beast") return;
  const updates = planSpeedGates([...(companion.items.contents ?? companion.items)]);
  if (updates.length) await companion.updateEmbeddedDocuments("Item", updates, sync());
}

/** (1.2.54) Entrées de sorts innés d'une Bête ou d'un Avatar : elles se rangent sur la fiche du maître (ses sorts utilisent sa maîtrise et son attribut). */
export const MASTER_ENTRY_SLUGS = ["beast-innate-spells-entry", "avatar-innate-spells-entry"];
const slugOf = (i) => i?.system?.slug ?? i?.slug ?? null;

/**
 * Ce qu'il faut déplacer de la fiche du compagnon vers celle du maître : une ligne par entrée de sorts innés restée chez le compagnon. Pure.
 * @returns {{entryId: string, slug: string, source: string|null, masterEntryId: string|null, spellIds: string[]}[]}
 */
export function planSpellMove(companionItems, masterItems) {
  const id = (i) => i.id ?? i._id;
  const out = [];
  for (const entry of companionItems ?? []) {
    if (entry.type !== "spellcastingEntry" || !MASTER_ENTRY_SLUGS.includes(slugOf(entry))) continue;
    const target = (masterItems ?? []).find((i) => i.type === "spellcastingEntry" && slugOf(i) === slugOf(entry));
    out.push({
      entryId: id(entry), slug: slugOf(entry), source: sourceOf(entry), masterEntryId: target ? id(target) : null,
      spellIds: (companionItems ?? []).filter((i) => i.type === "spell" && i.system?.location?.value === id(entry)).map(id),
    });
  }
  return out;
}

/** Déplace vers le maître les sorts innés restés sur la fiche d'une Bête ou d'un Avatar (versions d'avant 1.2.54). Rien n'est retiré tant que la copie n'est pas faite. */
async function moveSpellsToMaster(companion, master) {
  if (!isBonded(companion)) return;
  for (const p of planSpellMove([...companion.items], [...master.items])) {
    let target = p.masterEntryId ? master.items.get(p.masterEntryId) : null;
    if (!target) {
      const doc = p.source ? await fromUuid(p.source) : null;
      // on ne sait pas recréer l'entrée chez le maître, ou le compendium est encore celui d'avant 1.2.54 (pas réinstallé) : tout reste en place
      if (!doc || !flagsOf(doc).onMaster) continue;
      const data = doc.toObject();
      delete data._id;
      data._stats = { ...(data._stats ?? {}), compendiumSource: p.source };
      [target] = await master.createEmbeddedDocuments("Item", [data]);
      if (!target) continue;
    }
    const spells = p.spellIds.map((i) => companion.items.get(i)).filter(Boolean).map((sp) => {
      const data = sp.toObject();
      delete data._id;
      foundry.utils.setProperty(data, "system.location.value", target.id);
      return data;
    });
    if (spells.length) {
      const made = await master.createEmbeddedDocuments("Item", spells);
      if ((made?.length ?? 0) !== spells.length) continue;
    }
    const left = p.spellIds.filter((i) => companion.items.get(i));
    if (left.length) await companion.deleteEmbeddedDocuments("Item", left, sync());
    if (companion.items.get(p.entryId)) await companion.deleteEmbeddedDocuments("Item", [p.entryId], sync());
    ui.notifications?.info(`${companion.name} : ses sorts innés (${spells.length}) sont maintenant sur la fiche de ${master.name}, dans « ${target.name} ».`);
  }
}

/**
 * (1.2.55) Objets qu'une capacité du compagnon pose sur la fiche de son MAÎTRE (drapeau `masterGrants` : liste d'UUID de compendium). Exemple :
 * Choco Magic du chocobo donne « Choco Magic (master) » — la maîtrise des sorts du maître et l'entrée de sorts, puisqu'un chocobo ne parle pas. Pure.
 * @returns {{toAdd: string[], toRemove: string[]}} UUID à poser chez le maître, identifiants des objets du maître à retirer
 */
export function planMasterGrants(companionItems, masterItems, companionId) {
  const id = (i) => i.id ?? i._id;
  const wanted = new Set((companionItems ?? []).flatMap((i) => flagsOf(i).masterGrants ?? []));
  const mine = (masterItems ?? []).filter((i) => flagsOf(i).fromCompanion === companionId);
  const have = new Set(mine.map((i) => flagsOf(i).masterGrantOf));
  return { toAdd: [...wanted].filter((u) => !have.has(u)), toRemove: mine.filter((i) => !wanted.has(flagsOf(i).masterGrantOf)).map(id) };
}

async function syncMasterGrants(companion, master, { unlink = false } = {}) {
  const plan = planMasterGrants(unlink ? [] : [...companion.items], [...master.items], companion.id);
  if (plan.toRemove.length) await master.deleteEmbeddedDocuments("Item", plan.toRemove.filter((i) => master.items.get(i)));
  for (const uuid of plan.toAdd) {
    const doc = await fromUuid(uuid);
    if (!doc) continue;                                // compendium pas encore réinstallé : au prochain passage
    const data = doc.toObject();
    delete data._id;
    data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.fromCompanion`, companion.id);
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.masterGrantOf`, uuid);
    await master.createEmbeddedDocuments("Item", [data]);
  }
}

/**
 * (1.2.55) Précision écrite à côté des langues d'une Bête (« cannot speak », rien pour celles qui parlent) : celle du compendium remplace les deux
 * valeurs que le module a livrées jusqu'ici (vide, « understands only »). Un texte écrit à la main par le MJ n'est jamais remplacé. Pure.
 * @returns {string|null} la nouvelle précision, ou null s'il n'y a rien à changer
 */
export function languageDetailsFix(current, source) {
  if (typeof source !== "string") return null;
  const cur = String(current ?? "").trim().toLowerCase();
  if (cur !== "" && cur !== "understands only") return null;
  return source.trim().toLowerCase() === cur ? null : source;
}

async function syncLanguageDetails(companion) {
  if (flagsOf(companion).kind !== "beast") return;
  const src = await sourceActor(companion);
  const fix = languageDetailsFix(companion._source?.system?.details?.languages?.details, src?._source?.system?.details?.languages?.details);
  if (fix !== null) await companion.update({ "system.details.languages.details": fix }, sync());
}

/** Fait correspondre l'objet « Shared proficiencies (master) » aux rangs actuels du maître (créé, mis à jour ou retiré). */
async function syncSharedProficiencies(companion, master) {
  // (1.1.95) « ownRanks » : le compagnon garde ses propres rangs (robot du Machinist : règles des compagnons animaux, pas les rangs du maître)
  let rules = [];
  let avatarDedication = null;
  if (master && !flagsOf(companion).ownRanks) {
    const ranks = masterRanks(master);
    const ded = dedicationMode(master);
    rules = mirrorRules(ranks, ded);
    // (1.2.54) Bêtes et Avatars : DD de classe, langues, compétences, matérias investies du maître
    if (isBonded(companion)) rules.push(...sharedRules(masterShare(master, flagsOf(companion).kind), companionFacts(companion), ded ? null : ranks));
    // (1.2.66) Avatar d'une Reaper Dedication, Bête d'une Beastmaster Dedication : attribut à +4 plafonné à +3 avant le niveau 5, et capacités
    // de la classe du compagnon éteintes (la dédicace ne les donne pas)
    if (ded?.kind && ded.kind === flagsOf(companion).kind) {
      const mods = Object.fromEntries(Object.entries(companion._source?.system?.abilities ?? {}).map(([a, v]) => [a, Number(v?.mod ?? 0) || 0]));
      rules.push(...dedicationAttributeRules(mods, levelOf(master), ded.label));
      const entries = Object.values(companion.class?.system?.items ?? {}).map((e) => ({ uuid: e?.uuid, name: e?.name, level: e?.level }));
      const items = (master.items?.contents ?? [...(master.items ?? [])]).map((i) => ({ type: i.type, name: i.name }));
      avatarDedication = { kind: ded.kind, suppressed: dedicationSuppressed(entries, dedicationKeeps(ded.kind, items, ded)) };
    }
  }
  const owned = [...(companion.items.filter?.((i) => flagsOf(i)[MIRROR_FLAG]) ?? [])];
  const [first, ...extra] = owned;
  if (extra.length) await companion.deleteEmbeddedDocuments("Item", extra.map((i) => i.id), sync());
  if (!rules.length) {
    if (first) await companion.deleteEmbeddedDocuments("Item", [first.id], sync());
    return;
  }
  const want = mirrorItemData(rules, avatarDedication);
  if (!first) {
    await companion.createEmbeddedDocuments("Item", [want], sync());
    return;
  }
  const upd = {};
  if (JSON.stringify(first.system?.rules ?? []) !== JSON.stringify(rules)) upd["system.rules"] = rules;
  const text = want.system.description.value;       // (1.2.54) le texte de l'objet suit la version du module
  if (first.system?.description?.value !== text) upd["system.description.value"] = text;
  // (1.2.66) catégorie et capacités éteintes (lues sur la fiche telle qu'elle est écrite, pas telle que PF2e la prépare)
  const src = first._source?.system ?? first.system ?? {};
  if (src.category !== want.system.category) upd["system.category"] = want.system.category;
  if (JSON.stringify([...(src.subfeatures?.suppressedFeatures ?? [])].sort()) !== JSON.stringify(want.system.subfeatures.suppressedFeatures)) upd["system.subfeatures.suppressedFeatures"] = want.system.subfeatures.suppressedFeatures;
  if (Object.keys(upd).length) await companion.updateEmbeddedDocuments("Item", [{ _id: first.id, ...upd }], sync());
}

/** Fiche venant d'une version d'avant 1.0.7 (sans classe) : on lui donne sa classe ; PF2e ajoute alors les capacités de classe jusqu'à son niveau. */
export async function ensureCompanionClass(companion) {
  const items = [...(companion.items.contents ?? companion.items)];
  if (items.some((i) => i.type === "class")) return false;
  const source = await sourceActor(companion);
  const srcItems = source ? [...(source.items.contents ?? source.items)].map((i) => (i.toObject ? i.toObject() : foundry.utils.deepClone(i))) : [];
  const cls = srcItems.find((i) => i.type === "class");
  if (!cls) return false;
  const stats = srcItems.filter((i) => flagsOf(i).companionStats);
  // retirés : anciennes capacités (abilityKey) et ancienne fiche de statistiques (ses règles de progression feraient doublon avec les capacités de classe)
  const old = items.filter((i) => flagsOf(i).abilityKey || flagsOf(i).companionStats).map((i) => i.id ?? i._id);
  if (old.length) await companion.deleteEmbeddedDocuments("Item", old, sync());
  const prep = (d) => {
    const c = foundry.utils.deepClone(d);
    delete c._id;
    return c;
  };
  if (stats.length) await companion.createEmbeddedDocuments("Item", stats.map(prep), sync());
  await companion.createEmbeddedDocuments("Item", [prep(cls)], sync());
  return true;
}

/** Supprime l'ancien objet « Shared Hit Points (master) » des versions précédentes du module (il fausserait le maximum de PV). */
async function removeLegacyEffect(companion) {
  const old = companion.items.filter?.((i) => flagsOf(i)[EFFECT_FLAG]) ?? [];
  const ids = (old.map ? old.map((i) => i.id) : []).filter(Boolean);
  if (ids.length) await companion.deleteEmbeddedDocuments("Item", ids, sync());
}

/**
 * (1.2.68) Fait passer l'une après l'autre les tâches qui portent la même clé. Pure (testée sans Foundry).
 * Vu en jeu : le maître change de niveau puis reçoit un don quelques secondes plus tard ; la seconde remise d'aplomb de son compagnon commençait
 * avant la fin de la première, chacune lui donnait son nouveau niveau, et PF2e lui ajoutait deux fois les capacités de classe des niveaux gagnés.
 * @param {Map<string, Promise>} queue  tâches en cours, par clé
 * @param {string} key
 * @param {() => Promise<any>} task
 * @returns {Promise<any>} résultat (ou erreur) de `task`
 */
export function runInTurn(queue, key, task) {
  const prev = queue.get(key) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(task);
  queue.set(key, next);
  next.catch(() => {}).then(() => {
    if (queue.get(key) === next) queue.delete(key);
  });
  return next;
}
const syncQueue = new Map();

/** Remet un compagnon d'aplomb : niveau, capacités, ancien effet de PV retiré, PV partagés réappliqués. Une remise d'aplomb à la fois par compagnon. */
export function syncCompanion(companion) {
  return runInTurn(syncQueue, companion?.id ?? companion?._id ?? "?", () => syncCompanionNow(companion));
}

async function syncCompanionNow(companion) {
  const master = masterOf(companion);
  if (!master) return;
  await ensureCompanionClass(companion);            // avant le changement de niveau : PF2e ajoute les capacités de classe au passage de niveau
  if (levelOf(companion) !== levelOf(master)) await companion.update({ "system.details.level.value": levelOf(master) }, sync());
  await removeLegacyEffect(companion);
  await syncAbilities(companion);
  await syncPetGrants(companion);                   // (1.2.67) avant l'objet miroir : il éteint la capacité initiale et, avec elle, sa copie « (PET) »
  await syncSpeedGates(companion);                  // (1.2.70) vol de l'Oiseau, nage du Scalekin : avec leur capacité de niveau 1
  await syncSharedProficiencies(companion, master);
  await syncPetCopies(companion, master);
  await moveSpellsToMaster(companion, master);
  await syncMasterGrants(companion, master);
  await syncLanguageDetails(companion);
  refreshActor(companion);
}

export async function linkCompanion(master, companion, { sharedHp } = {}) {
  if (!master || !companion || master.id === companion.id) throw new Error("Choisissez deux fiches différentes.");
  await unlinkCompanion(companion, { quiet: true });
  const list = new Set(flagsOf(master).companions ?? []);
  list.add(companion.id);
  await master.setFlag(MODULE_ID, "companions", [...list]);
  await companion.setFlag(MODULE_ID, "master", master.id);
  if (typeof sharedHp === "boolean") await companion.setFlag(MODULE_ID, "sharedHpLink", sharedHp);
  await syncCompanion(companion);
  ui.notifications?.info(`${companion.name} est lié à ${master.name} (niveau ${levelOf(master)}${sharesHp(companion) ? ", PV partagés" : ", PV séparés"}).`);
}

export async function unlinkCompanion(companion, { quiet = false } = {}) {
  const master = masterOf(companion);
  const wasShared = !!master && sharesHp(companion);
  if (master) await master.setFlag(MODULE_ID, "companions", (flagsOf(master).companions ?? []).filter((id) => id !== companion.id));
  if (flagsOf(companion).master) await companion.unsetFlag(MODULE_ID, "master");
  if (flagsOf(companion).sharedHpLink !== undefined) await companion.unsetFlag(MODULE_ID, "sharedHpLink");
  await removeLegacyEffect(companion);
  await syncSharedProficiencies(companion, null);
  if (master) await syncMasterGrants(companion, master, { unlink: true });   // (1.2.55) ce que le compagnon posait sur la fiche du maître
  refreshActor(companion);                           // l'accesseur de PV disparaît : le compagnon retrouve ses propres PV
  if (wasShared) {
    const own = companion.system?.attributes?.hp;
    const keep = Math.min(Number(master.system.attributes.hp.value ?? 0), Number(own?.max ?? Infinity));
    if (own && Number.isFinite(keep) && own.value !== keep) await companion.update({ "system.attributes.hp.value": keep }, sync());
  }
  if (!quiet && master) ui.notifications?.info(`${companion.name} n'est plus lié à ${master.name}.`);
}

// ---------------------------------------------------------------------------------------- PV partagés : lecture
/** Remplace les PV de la fiche du compagnon par ceux du maître (accesseur : toujours à jour, jamais une copie figée). */
function bindSharedHp(companion, master) {
  const attrs = companion.system?.attributes;
  if (!attrs) return;
  Object.defineProperty(attrs, "hp", {
    get() {
      return hpSnapshot(master);
    },
    set() {
      /* PF2e réécrit parfois `hp` pendant la préparation : on ignore, les PV viennent du maître */
    },
    enumerable: true,
    configurable: true,
  });
}

/** Recalcule la fiche d'un acteur, la redessine si elle est ouverte et rafraîchit ses jetons (barres de PV). */
function refreshActor(actor) {
  try {
    actor.reset?.();
    if (actor.sheet?.rendered) actor.sheet.render(false);
    for (const t of actor.getActiveTokens?.() ?? []) {
      if (t.renderFlags?.set) t.renderFlags.set({ refreshBars: true });
      else t.drawBars?.();
    }
  } catch (err) {
    warn(`Rafraîchissement de ${actor?.name}`, err);
  }
}

/** (1.2.54) Bête ou Avatar, lié ou non : 2 objets investis au plus, et pas de poing de base quand il a ses propres attaques. */
export function applyBondedLimits(actor) {
  if (!isBonded(actor)) return false;
  const inv = actor.system?.resources?.investiture;
  if (inv) inv.max = 2;
  const actions = actor.system?.actions;
  if (Array.isArray(actions) && actions.length > 1) {
    const i = actions.findIndex((a) => a?.item?.slug === "basic-unarmed" || a?.slug === "basic-unarmed");
    if (i >= 0) actions.splice(i, 1);
  }
  return true;
}

function afterPrepare(actor) {
  applyBondedLimits(actor);
  if (!game?.ready) return;                          // pendant le chargement du monde : tout est repris au « ready »
  const f = flagsOf(actor);
  const master = f.master ? game.actors.get(f.master) : null;
  if (master && master.id !== actor.id && sharesHp(actor)) bindSharedHp(actor, master);
  for (const c of companionsOf(actor)) if (sharesHp(c) && c.id !== actor.id) refreshActor(c);   // le maître a changé : ses compagnons se redessinent
}

let patched = false;
/** Branche notre étape après la préparation des fiches de personnage PF2e (sans dépendre de libWrapper). */
export function patchActorPreparation() {
  const proto = globalThis.CONFIG?.PF2E?.Actor?.documentClasses?.character?.prototype;
  if (!proto || patched || typeof proto.prepareData !== "function") return false;
  const original = proto.prepareData;
  proto.prepareData = function ff2ePrepareData(...args) {
    const result = original.apply(this, args);
    try {
      const focus = this.system?.resources?.focus;
      const extra = focus ? extraFocusPoints(this.items) : 0;
      if (extra > 0) {
        focus.max = focusMaxWith(focus.max, focus.cap, extra);
        // PF2e a déjà borné la valeur préparée au maximum d'avant (0 sans sort focalisé) : on repart de la valeur enregistrée
        focus.value = Math.max(0, Math.min(Number(this._source?.system?.resources?.focus?.value ?? focus.value) || 0, focus.max));
      }
      afterPrepare(this);
    } catch (err) {
      warn("Préparation d'un compagnon", err);
    }
    return result;
  };
  patched = true;
  return true;
}

/** Après le chargement : tous les compagnons à PV partagés prennent leurs PV de leur maître. */
export function reapplyAll() {
  for (const a of game.actors) if (flagsOf(a).master && sharesHp(a)) refreshActor(a);
}

/** (1.2.54) À l'ouverture du monde, le MJ actif remet à jour chaque compagnon lié (ce que le maître partage a pu changer avec la version du module). */
export async function resyncAllAtReady() {
  if (game.users?.activeGM?.id !== game.user?.id) return;
  for (const a of game.actors) {
    if (!flagsOf(a).master || !masterOf(a)) continue;
    try {
      await syncCompanion(a);
    } catch (e) {
      warn(`Compagnon ${a.name}`, e);
    }
  }
}

// ---------------------------------------------------------------------------------------- PV partagés : écriture
/** Un changement de PV demandé sur le compagnon part sur la fiche du maître (puis disparaît de la mise à jour du compagnon). */
function onPreUpdateActor(actor, changes, options) {
  if (options?.ff2eSync) return;
  const f = flagsOf(actor);
  if (!f.master || !sharesHp(actor)) return;
  const master = masterOf(actor);
  if (!master || master.id === actor.id) return;
  if (!changes?.system?.attributes?.hp) return;
  if (!master.testUserPermission?.(game.user, "OWNER")) {
    warn(`Vous n'avez pas les droits sur ${master.name} : les PV de ${actor.name} n'ont pas pu être transmis à son maître.`);
    return;
  }
  const hp = extractHpChanges(changes);
  if (!hp) return;
  const data = {};
  for (const [k, v] of Object.entries(hp)) data[`system.attributes.hp.${k}`] = v;
  master.update(data, { ff2eSync: true }).catch((e) => warn("PV partagés", e));
}

// ---------------------------------------------------------------------------------------- hooks
const activeGM = () => !!game.user.isGM && game.users.activeGM?.id === game.user.id;

function onUpdateActor(actor, changed, options) {
  if (options?.ff2eSync) return;
  const sy = changed?.system;
  if (sy?.details || sy?.abilities || sy?.perception || sy?.saves || sy?.proficiencies || sy?.skills || sy?.build) scheduleResync(actor);
}

const timers = new Map();
/** Après un changement du maître (niveau, objets, caractéristiques) : un seul MJ resynchronise ses compagnons, avec un petit délai. */
function scheduleResync(master) {
  if (!activeGM() || !companionsOf(master).length) return;
  clearTimeout(timers.get(master.id));
  timers.set(
    master.id,
    setTimeout(async () => {
      timers.delete(master.id);
      for (const c of companionsOf(master)) {
        try {
          await syncCompanion(c);
        } catch (err) {
          warn(`Synchronisation de ${c.name}`, err);
        }
      }
    }, 400),
  );
}

function onItemChange(item, options) {
  if (options?.ff2eSync) return;
  const actor = item.parent;
  if (actor?.documentName === "Actor" && flagsOf(actor).companions?.length) scheduleResync(actor);
}

function onCreateActor(actor, options, userId) {
  if (game.user.id !== userId || !isCompanion(actor) || masterOf(actor)) return;
  // un compagnon fraîchement importé et pas encore lié : il reste au niveau 1, donc sans capacités de niveau supérieur
  syncAbilities(actor).catch((e) => warn("Capacités de compagnon", e));
}

export function registerCompanionHooks() {
  patchActorPreparation();
  Hooks.on("preUpdateActor", onPreUpdateActor);
  Hooks.on("updateActor", onUpdateActor);
  for (const h of ["createItem", "updateItem", "deleteItem"]) Hooks.on(h, onItemChange);
  Hooks.on("createActor", onCreateActor);
  reapplyAll();
  resyncAllAtReady();
  Hooks.on(`${MODULE_ID}.installed`, () => resyncAllAtReady());
  log("compagnons : liaison maître / compagnon active");
}

// ---------------------------------------------------------------------------------------- fenêtre « Lier un compagnon »
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const options = (actors, selected) => actors.map((a) => `<option value="${a.id}"${a.id === selected ? " selected" : ""}>${esc(a.name)}</option>`).join("");

export async function openCompanionLinker() {
  const chars = game.actors.filter((a) => a.type === "character" && a.isOwner).sort((a, b) => a.name.localeCompare(b.name));
  const comps = chars.filter(isCompanion);
  const masters = chars.filter((a) => !isCompanion(a));
  if (!comps.length || !masters.length) {
    ui.notifications?.warn("Il faut au moins un personnage et un compagnon (glissez d'abord un compagnon du compendium « FF2e - Companions » dans les Acteurs).");
    return null;
  }
  const selectedComp = canvas?.tokens?.controlled?.map((t) => t.actor).find((a) => a && isCompanion(a))?.id ?? comps[0].id;
  const content = `<form class="ff2e-linker">
    <div class="form-group"><label>Maître</label><select name="master">${options(masters, masterOf(game.actors.get(selectedComp))?.id)}</select></div>
    <div class="form-group"><label>Compagnon</label><select name="companion">${options(comps, selectedComp)}</select></div>
    <div class="form-group"><label>PV partagés</label><input type="checkbox" name="sharedHp" checked />
      <p class="hint">Le compagnon utilise les PV de son maître (maximum, PV actuels, temporaires) : les dégâts et soins reçus par l'un sont reçus par l'autre. Décochez pour garder des PV séparés.</p></div>
    <p class="notes">Le compagnon prend aussi le niveau de son maître, gagne ses capacités de classe au fil des niveaux et prend les mêmes rangs de maîtrise que lui (Perception, jets de sauvegarde, attaques à mains nues, défense sans armure). Aucune classe particulière n'est exigée pour le maître.</p>
    <p class="notes">Une Bête ou un Avatar prend en plus de son maître : son DD de classe (rang et attribut clé), ses langues, ses rangs de compétence, et les bonus de ses matérias investies (armure, objets, handwraps ou une arme tenue portant le trait « invested »).</p>
  </form>`;
  const DV2 = foundry.applications?.api?.DialogV2;
  let result = null;
  const read = (form) => ({ master: form.elements.master.value, companion: form.elements.companion.value, sharedHp: !!form.elements.sharedHp?.checked });
  if (DV2) {
    result = await DV2.wait({
      window: { title: "FF2e - Lier un compagnon" },
      content,
      rejectClose: false,
      modal: true,
      buttons: [
        { action: "link", label: "Lier", default: true, callback: (_ev, button) => ({ action: "link", ...read(button.form) }) },
        { action: "unlink", label: "Délier le compagnon", callback: (_ev, button) => ({ action: "unlink", ...read(button.form) }) },
        { action: "close", label: "Fermer" },
      ],
    });
  } else {
    result = await new Promise((resolve) => {
      new Dialog({
        title: "FF2e - Lier un compagnon",
        content,
        buttons: {
          link: { label: "Lier", callback: (html) => resolve({ action: "link", ...read(html[0].querySelector("form")) }) },
          unlink: { label: "Délier le compagnon", callback: (html) => resolve({ action: "unlink", ...read(html[0].querySelector("form")) }) },
          close: { label: "Fermer", callback: () => resolve(null) },
        },
        default: "link",
        close: () => resolve(null),
      }).render(true);
    });
  }
  if (!result || typeof result !== "object") return null;
  const master = game.actors.get(result.master);
  const companion = game.actors.get(result.companion);
  try {
    if (result.action === "link") await linkCompanion(master, companion, { sharedHp: result.sharedHp });
    else if (result.action === "unlink") await unlinkCompanion(companion);
  } catch (err) {
    error("Lien maître / compagnon", err);
    ui.notifications?.error(String(err.message ?? err));
  }
  return result;
}
