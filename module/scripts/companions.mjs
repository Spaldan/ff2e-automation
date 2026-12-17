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
//  Rien n'est modifié tant qu'aucun compagnon n'a été lié (macro « FF2e - Lier un compagnon »).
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
  return { expertCommands: !!(beast && f.beastExpertCommands) };
}

/** Règles « le compagnon monte au rang du maître » : jamais de baisse (mode upgrade), donc jamais sous les rangs de sa propre classe. */
export function mirrorRules(ranks, ded = null) {
  if (ded) {
    const ov = (path, value, label) => ({ key: "ActiveEffectLike", mode: "override", path, value, priority: 95, label });
    const out = ["perception", "fortitude", "reflex", "will"].map((k) => ov(RANK_PATHS[k], ranks[k], `Master's ${k} (${RANK_LABELS[ranks[k]]}, Beastmaster Dedication)`));
    out.push(ov(RANK_PATHS.unarmed, ded.expertCommands ? 2 : 1, "Beastmaster Dedication: unarmed attacks"));
    out.push(ov(RANK_PATHS.unarmored, ded.expertCommands && ranks.unarmored >= 2 ? 2 : 1, "Beastmaster Dedication: unarmored defense"));
    for (const k of SKILLS) out.push(ov(`system.skills.${k}.rank`, ranks.skills?.[k] ?? 0, `Master's ${k} (Beastmaster Dedication)`));
    return out;
  }
  return Object.entries(RANK_PATHS)
    .filter(([k]) => ranks[k] > 0)
    .map(([k, path]) => ({ key: "ActiveEffectLike", mode: "upgrade", path, value: ranks[k], label: `Master's ${k} (${RANK_LABELS[ranks[k]]})` }));
}

/** Données de l'objet qui porte les règles ci-dessus. */
export function mirrorItemData(rules) {
  return {
    name: "Shared proficiencies (master)",
    type: "feat",
    img: "systems/pf2e/icons/default-icons/feat.svg",
    system: {
      description: { value: "<p>The companion has the same proficiency rank as its master in Perception, saving throws, unarmed attacks and unarmored defense (never lower than its own class gives). Updated automatically while it is linked to its master.</p>", gm: "" },
      rules,
      traits: { value: [], rarity: "common", otherTags: [] },
      level: { value: 1 },
      category: "bonus",
      onlyLevel1: false,
      maxTakable: 1,
      actionType: { value: "passive" },
      actions: { value: null },
      prerequisites: { value: [] },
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

/** Fait correspondre l'objet « Shared proficiencies (master) » aux rangs actuels du maître (créé, mis à jour ou retiré). */
async function syncSharedProficiencies(companion, master) {
  // (1.1.95) « ownRanks » : le compagnon garde ses propres rangs (robot du Machinist : règles des compagnons animaux, pas les rangs du maître)
  const rules = master && !flagsOf(companion).ownRanks ? mirrorRules(masterRanks(master), dedicationMode(master)) : [];
  const owned = [...(companion.items.filter?.((i) => flagsOf(i)[MIRROR_FLAG]) ?? [])];
  const [first, ...extra] = owned;
  if (extra.length) await companion.deleteEmbeddedDocuments("Item", extra.map((i) => i.id), sync());
  if (!rules.length) {
    if (first) await companion.deleteEmbeddedDocuments("Item", [first.id], sync());
    return;
  }
  if (!first) {
    await companion.createEmbeddedDocuments("Item", [mirrorItemData(rules)], sync());
    return;
  }
  const old = first.system?.rules ?? [];
  if (JSON.stringify(old) !== JSON.stringify(rules)) await companion.updateEmbeddedDocuments("Item", [{ _id: first.id, "system.rules": rules }], sync());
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

/** Remet un compagnon d'aplomb : niveau, capacités, ancien effet de PV retiré, PV partagés réappliqués. */
export async function syncCompanion(companion) {
  const master = masterOf(companion);
  if (!master) return;
  await ensureCompanionClass(companion);            // avant le changement de niveau : PF2e ajoute les capacités de classe au passage de niveau
  if (levelOf(companion) !== levelOf(master)) await companion.update({ "system.details.level.value": levelOf(master) }, sync());
  await removeLegacyEffect(companion);
  await syncAbilities(companion);
  await syncSharedProficiencies(companion, master);
  await syncPetCopies(companion, master);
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

function afterPrepare(actor) {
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
  if (sy?.details?.level || sy?.abilities || sy?.perception || sy?.saves || sy?.proficiencies) scheduleResync(actor);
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
