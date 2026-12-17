import { MODULE_ID } from "./const.mjs";

/**
 * (1.1.7) Dédicaces multiclasses : entrées d'incantation de l'archétype.
 *  - Emplacements : une entrée « <Classe> Dedication Spells » porte flags.ff2e-automation.archetypeCasting
 *      { kind: "full" | "bounded", cantrips, spontaneous, basic, expert, master, breadth }
 *    (chaque don = un slug, ou { slug, option } : le don ne compte que si l'option de jet est active, ex. paradigme Attack-Witch).
 *    Le module recalcule ses emplacements quand un don est ajouté / retiré et quand le niveau change.
 *      table   : (1.1.40) incantation de classe, emplacements lus dans cfg.table[niveau] (+ bonus, + extra).
 *      full    : Basic = 1er rang au niveau 4, 2e au 6, 3e au 8 ; Expert = 4e au 12, 5e au 14, 6e au 16 ; Master = 7e au 18, 8e au 20 ;
 *                Breadth = +1 emplacement à chaque rang sauf les deux plus hauts.
 *      bounded : Basic = 1er et 2e rang (2e et 3e au niveau 10) ; Expert = + un 3e (deux 4e et un 5e au 14, deux 5e et un 6e au 16) ;
 *                Master = + un 6e (deux 6e et deux 7e au niveau 20).
 *  - Rangement : une entrée qui porte flags.ff2e-automation.fileSpells (UUID de compendium) ou fileOwners (propriétaire des sorts du module)
 *    reçoit automatiquement les sorts correspondants ajoutés à la fiche sans entrée (sorts accordés par les dons).
 */
const FULL = [[1, 4], [2, 6], [3, 8]];
const EXPERT = [[4, 12], [5, 14], [6, 16]];
const MASTER = [[7, 18], [8, 20]];

/** Emplacements par rang (index 0 = tours de magie) ; `has(spec)` dit si le don (slug ou { slug, option }) est présent. Pure, testée sans Foundry. */
export function computeSlots(level, cfg, has, pick = () => null) {
  const slots = Array(11).fill(0);
  slots[0] = Number(cfg?.cantrips ?? 2);
  for (const [l, n] of cfg?.cantripsBy ?? []) if (level >= l) slots[0] = Number(n);          // (1.1.44) tours de magie qui montent avec le niveau (Red Mage : 1, 2 au niveau 7, 3 au 15)
  if (!cfg) return slots;
  // (1.1.40) incantation de CLASSE : tableau « niveau -> {rang: emplacements} » (Dragoon : Draconic Spells per Day), + cfg.bonus par rang disponible,
  // + cfg.extra [{feat, count, ranks: [[niveau, rang]…]}] (Studious Dragoon : 2 emplacements spéciaux dont le rang monte avec le niveau).
  if (cfg.kind === "table") {
    const row = cfg.table?.[String(level)] ?? {};
    // (1.1.54) le bonus par rang ne vaut pas pour le rang 10 (« you can't use 10th-rank slots with abilities that give you more spell slots »)
    for (const [r, n] of Object.entries(row)) if (Number(n) > 0) slots[Number(r)] = Number(n) + (Number(r) <= 9 ? Number(cfg.bonus ?? 0) : 0);
    const groups = {};
    for (const x of cfg.extra ?? []) {
      if (x.feat && !has(x.feat)) continue;          // sans « feat » : toujours (Broad Crystarium de l'Attack-Witch, écrit dans l'option)
      let count = Number(x.count ?? 0);
      for (const [l, c] of x.countBy ?? []) if (level >= l) count = Number(c);      // (1.1.54) nombre qui monte avec le niveau (Healing Font : 4, 5, 6)
      let rank = 0;
      if (x.highest) {                                // (1.1.54) « at your highest rank of … spell slots » : rang le plus haut du tableau, 9 au plus sauf highestMax
        for (let r = 1; r <= Number(x.highestMax ?? 9); r++) if (Number(row[String(r)] ?? 0) > 0) rank = r;
      } else for (const [l, r] of x.ranks ?? []) if (level >= l) rank = r;
      // (1.1.65) highestAt [[niveau, rang]] : à partir de ce niveau le « rang le plus haut » est celui-ci (Disciple : l'emplacement de rang 10 du Forge
      // Grandmaster vient d'une capacité, pas du tableau ; son texte excepte la forge de « you can't use 10th-rank slots with abilities that give more slots »)
      if (x.highest) for (const [l, r] of x.highestAt ?? []) if (level >= l) rank = r;
      // (1.1.84) rankFrom : le rang est celui que le joueur a choisi (option de jet « <rankFrom>:<rang> », fenêtre ou menu du don) ; il doit être un rang du
      // tableau, 9 au plus ; `group` : les emplacements d'un même groupe sont de rangs différents (Spell Mastery : quatre sorts de rangs différents).
      if (x.rankFrom) {
        const v = Number(pick(x.rankFrom) || 0);
        rank = Number.isInteger(v) && v >= 1 && v <= 9 && Number(row[String(v)] ?? 0) > 0 ? v : 0;
        if (rank && x.group) {
          const used = (groups[x.group] ??= new Set());
          if (used.has(rank)) rank = 0;
          else used.add(rank);
        }
      }
      if (rank) slots[rank] += count;
    }
    // (1.1.56) cfg.bonusBy [{feat, bonus, cantrips}] : la capacité change le nombre d'emplacements de chaque rang (Scarlet Knight : 1 de moins)
    // (1.1.87) Healer, première étape des connexions : `highest` = changement en plus au rang le plus haut du tableau (9 au plus : « 2 fewer spell
    // slots of your highest spell rank other than 10th ») ; `restore` [{feat, ranks: [de, à], plus: {rang: n}}] = dons (Connection Affinity) qui
    // rendent les emplacements de ces rangs, `plus` rend n emplacements perdus de ce rang (« you regain one lost 9th-rank spell slot »).
    for (const b of cfg.bonusBy ?? []) {
      if (!has(b.feat)) continue;
      const restored = new Set();
      const plus = {};
      for (const x of b.restore ?? []) {
        if (!has(x.feat)) continue;
        for (let r = Number(x.ranks?.[0] ?? 1); r <= Number(x.ranks?.[1] ?? 0); r++) restored.add(r);
        for (const [r, n] of Object.entries(x.plus ?? {})) plus[r] = (plus[r] ?? 0) + Number(n);
      }
      let top = 0;
      for (let r = 1; r <= 9; r++) if (Number(row[String(r)] ?? 0) > 0) top = r;
      for (let r = 1; r <= 9; r++) {
        if (!(slots[r] > 0)) continue;
        let d = (restored.has(r) ? 0 : Number(b.bonus ?? 0)) + (r === top ? Number(b.highest ?? 0) : 0);
        if (d < 0) d = Math.min(0, d + Number(plus[r] ?? 0));
        slots[r] = Math.max(0, slots[r] + d);
      }
      slots[0] = Math.max(0, slots[0] + Number(b.cantrips ?? 0));
    }
    // (1.1.84) cfg.trades [{feat, prefix, cantrips}] : échanges de la préparation quotidienne (Constellation Weaving de l'Astrologian). Le menu
    // « <prefix>-<R> » (R de 2 à 9) dit avec quel rang on paie l'emplacement en plus de rang R : deux emplacements d'un même rang, un ou deux rangs plus bas
    // (case sans menu = le rang juste en dessous). Le rang R doit être un rang du tableau. Le menu « cantrips » dit le rang de l'emplacement donné pour
    // deux tours de magie de plus. Un échange que les emplacements restants ne permettent pas est laissé de côté.
    for (const t of cfg.trades ?? []) {
      if (t.feat && !has(t.feat)) continue;
      for (let R = 2; R <= 9; R++) {
        if (!(Number(row[String(R)] ?? 0) > 0)) continue;
        const v = pick(`${t.prefix}-${R}`);
        if (v == null) continue;
        const p = v === "" ? R - 1 : Number(v);
        if (Number.isInteger(p) && p >= 1 && p < R && R - p <= 2 && slots[p] >= 2) {
          slots[p] -= 2;
          slots[R] += 1;
        }
      }
      const c = Number(pick(t.cantrips) || 0);
      if (Number.isInteger(c) && c >= 1 && c <= 9 && slots[c] >= 1) {
        slots[c] -= 1;
        slots[0] += 2;
      }
    }
    return slots;
  }
  const B = has(cfg.basic), E = B && has(cfg.expert), M = E && has(cfg.master);
  if (cfg.kind === "bounded") {
    let s = [];
    if (B) s = level >= 10 ? [2, 3] : [1, 2];
    if (E) s = level >= 16 ? [5, 5, 6] : level >= 14 ? [4, 4, 5] : [2, 3, 3];
    if (M) s = level >= 20 ? [6, 6, 7, 7] : [5, 5, 6, 6];
    for (const r of s) slots[r] += 1;
    return slots;
  }
  const ranks = [];
  const take = (tbl) => { for (const [r, l] of tbl) if (level >= l) ranks.push(r); };
  // (1.1.18) tables propres à un archétype (Seiken Saint : 1er rang dès Perfected Skill I, 2e au niveau 6, 3e au 8…) : cfg.tables {basic, expert, master}
  const T = cfg.tables ?? {};
  if (B) take(T.basic ?? FULL);
  if (E) take(T.expert ?? EXPERT);
  if (M) take(T.master ?? MASTER);
  for (const r of ranks) slots[r] = 1;
  // (1.1.82) Ranger, Mystical Breadth : cfg.breadthFrom = niveau à partir duquel le don compte ; cfg.breadthLow [niveau, rang] = avant ce niveau, un seul
  // emplacement de plus, de ce rang ; cfg.breadthSkip = nombre de rangs les plus hauts laissés de côté (2 par défaut : « other than your two highest »).
  if (ranks.length && has(cfg.breadth) && level >= Number(cfg.breadthFrom ?? 0)) {
    const low = cfg.breadthLow;
    if (low && level < Number(low[0])) slots[Number(low[1])] += 1;
    else {
      const top = [...ranks].sort((a, b) => b - a).slice(0, Number(cfg.breadthSkip ?? 2));
      for (const r of ranks) if (!top.includes(r)) slots[r] += 1;
    }
  }
  return slots;
}

/** (1.1.42) Tableau choisi par une option de jet (Celebrant : Cleric’s / Knight’s Truth) : cfg.tablesBy {from, tables: {valeur: tableau}, cantrips: {valeur: n}}. Pure. */
export function tableFor(cfg, value) {
  if (!cfg?.tablesBy) return cfg;
  const keys = Object.keys(cfg.tablesBy.tables ?? {});
  const k = keys.includes(value) ? value : keys[0];
  return { ...cfg, table: cfg.tablesBy.tables[k], cantrips: cfg.tablesBy.cantrips?.[k] ?? cfg.cantrips };
}

/** Changements à faire sur l'entrée pour avoir ces emplacements (vide si rien ne change). */
export function slotUpdates(entry, want, spontaneous) {
  const upd = {};
  for (let r = 0; r <= 10; r++) {
    const cur = entry?.system?.slots?.[`slot${r}`] ?? {};
    if (Number(cur.max ?? 0) !== want[r]) {
      upd[`system.slots.slot${r}.max`] = want[r];
      if (spontaneous || r === 0 || Number(cur.value ?? 0) > want[r]) upd[`system.slots.slot${r}.value`] = want[r];
    }
  }
  return upd;
}

const featHas = (actor) => (spec) => {
  if (!spec) return false;
  const slug = typeof spec === "string" ? spec : spec.slug;
  const option = typeof spec === "string" ? null : spec.option;
  const sl = (f) => f.slug ?? game?.pf2e?.system?.sluggify?.(f.name) ?? null;     // vu en jeu : f.slug vaut null quand la fiche n'a pas de slug écrit
  if (!actor.itemTypes?.feat?.some((f) => sl(f) === slug)) return false;
  return !option || !!actor.rollOptions?.all?.[option];
};

/**
 * (1.1.43) Attribut clé du personnage pour une entrée « abilityFromKey ». Vu en jeu : tant que le joueur n'a pas choisi son attribut clé, PF2e met « str »
 * même si la classe ne le permet pas (Blue Mage : int / cha) → on prend alors la 1re option permise (system.build.attributes.keyOptions).
 */
export function keyAbility(actor) {
  const key = actor?.system?.details?.keyability?.value ?? null;
  const opts = actor?.system?.build?.attributes?.keyOptions ?? actor?.class?.system?.keyAbility?.value ?? [];
  if (!opts.length || opts.includes(key)) return key;
  return opts[0];
}

/** (1.1.87) Attribut d'incantation retenu : celui lu, sauf s'il n'est pas dans cfg.abilityKeyAllowed (alors cfg.abilityDefault). Pure. */
export function spellAbility(cfg, ab) {
  if (cfg?.abilityFromKey && Array.isArray(cfg.abilityKeyAllowed) && !cfg.abilityKeyAllowed.includes(ab)) return cfg.abilityDefault ?? null;
  return ab;
}

export async function syncArchetypeSlots(actor) {
  for (const entry of actor?.itemTypes?.spellcastingEntry ?? []) {
    const fl = entry.flags?.[MODULE_ID] ?? {};
    const cfg = fl.archetypeCasting ?? (fl.abilityFrom || fl.traditionFrom || fl.abilityFromKey ? { abilityFrom: fl.abilityFrom, traditionFrom: fl.traditionFrom, traditionMap: fl.traditionMap, abilityFromKey: fl.abilityFromKey, abilityKeyAllowed: fl.abilityKeyAllowed, abilityDefault: fl.abilityDefault, focusOnly: true } : null);
    if (!cfg) continue;
    // (1.1.9) attribut / tradition choisis sur la dédicace (Dragoon : Int, Sag ou Cha ; tradition au choix)
    const picked = (prefix) => {
      const o = prefix && Object.keys(actor.rollOptions?.all ?? {}).find((k) => k.startsWith(prefix + ":"));
      return o ? o.slice(prefix.length + 1) : null;
    };
    // (1.1.84) option choisie pour un emplacement (rankFrom, trades) : la valeur après « préfixe: », ou "" quand la case sans menu est cochée
    const pickOpt = (prefix) => picked(prefix) ?? (prefix && actor.rollOptions?.all?.[prefix] ? "" : null);
    const upd = cfg.focusOnly ? {} : slotUpdates(entry, computeSlots(Number(actor.level ?? 0), tableFor(cfg, picked(cfg.tablesBy?.from)), featHas(actor), pickOpt), cfg.spontaneous);
    // (1.1.20) Primal Fist : attribut clé de la classe (Monk) choisi par le joueur
    // (1.1.87) Healer : l'attribut d'incantation suit l'attribut clé seulement s'il est permis (Int, Cha) ; sinon l'attribut par défaut (Constitution
    // de la connexion Majesty : « you can select Constitution as your key attribute », l'incantation reste à la Sagesse)
    const ab = spellAbility(cfg, cfg.abilityFromKey ? keyAbility(actor) : picked(cfg.abilityFrom));
    if (ab && entry.system?.ability?.value !== ab) upd["system.ability.value"] = ab;
    const tr0 = picked(cfg.traditionFrom);
    const tr = tr0 ? (cfg.traditionMap?.[tr0] ?? tr0) : null;
    if (tr && entry.system?.tradition?.value !== tr) upd["system.tradition.value"] = tr;
    if (Object.keys(upd).length) await entry.update(upd);
  }
}

const sourceOf = (item) => item?._stats?.compendiumSource ?? item?.flags?.core?.sourceId ?? null;

/** Entrée qui doit recevoir ce sort (ou null). Pure. */
export function entryForSpell(spell, entries) {
  const src = sourceOf(spell);
  const owner = spell?.flags?.[MODULE_ID]?.owner;
  return entries.find((e) => {
    const f = e.flags?.[MODULE_ID] ?? {};
    return (src && (f.fileSpells ?? []).includes(src)) || (owner && (f.fileOwners ?? []).includes(owner));
  }) ?? null;
}

/** (1.1.44) Classe dont il faut créer l'entrée « <Classe> Focus Spells » : sort focalisé du module, sans entrée, dont aucune entrée de la fiche ne veut. Pure. */
export function missingFocusOwners(spells, entries) {
  const out = new Set();
  for (const sp of spells) {
    const owner = sp?.flags?.[MODULE_ID]?.owner;
    const traits = sp?.system?.traits?.value ?? [];
    // (1.1.47) les tours de magie focalisés comptent aussi (Divination de l'Astrologian) ; « classFocus » : sort de classe sans le trait focus (Forbidden Chakra)
    if (!owner || !(traits.includes("focus") || sp?.flags?.[MODULE_ID]?.classFocus)) continue;
    if (entryForSpell(sp, entries)) continue;
    out.add(owner);
  }
  return [...out];
}

let focusIndex = null;
async function classFocusSource(owner) {
  const pack = game.packs.get("world.ff2e-class-features");
  if (!pack) return null;
  focusIndex ??= await pack.getIndex({ fields: ["type", `flags.${MODULE_ID}.origin`, `flags.${MODULE_ID}.fileOwners`] });
  const hit = focusIndex.find((e) => e.type === "spellcastingEntry" && e.flags?.[MODULE_ID]?.origin === "class-focus" && (e.flags[MODULE_ID].fileOwners ?? []).includes(owner));
  const doc = hit ? await pack.getDocument(hit._id) : null;
  if (!doc) return null;
  // (1.1.50) la source est notée : un don qui accorde la même entrée (Domain Initiate du Knight, allowDuplicate false) ne la crée pas une seconde fois
  return foundry.utils.mergeObject(doc.toObject(), { "_stats.compendiumSource": doc.uuid });
}

async function fileSpells(actor) {
  const filing = () => (actor?.itemTypes?.spellcastingEntry ?? []).filter((e) => e.flags?.[MODULE_ID]?.fileSpells || e.flags?.[MODULE_ID]?.fileOwners);
  let entries = filing();
  const unfiled = (actor?.itemTypes?.spell ?? []).filter((sp) => { const loc = sp.system?.location?.value; return !(loc && actor.items.get(loc)); });
  if (!unfiled.length) return;
  // (1.1.44) premier sort focalisé d'une classe : le module ajoute l'entrée « <Classe> Focus Spells » ; (1.1.49) puis range dans la même passe
  if (actor.type === "character") {
    const add = [];
    for (const owner of missingFocusOwners(unfiled, entries)) {
      const src = await classFocusSource(owner);
      if (src) add.push(src);
    }
    if (add.length) {
      await actor.createEmbeddedDocuments("Item", add);
      entries = filing();
    }
  }
  if (!entries.length) return;
  const upd = [];
  for (const sp of unfiled) {
    const en = entryForSpell(sp, entries);
    if (en) upd.push({ _id: sp.id, "system.location.value": en.id });
  }
  if (upd.length) await actor.updateEmbeddedDocuments("Item", upd);
}

/**
 * (1.1.56) Conditions d'un accord. `option` : une option de jet, ou une liste « l'une de » dont chaque élément est une option ou une liste « toutes »
 * (["a", ["b", "c"]] = a, ou bien b et c) ; `unless` : même forme, l'accord tombe si elle est vraie ; `needs` : liste, toutes demandées. Pure.
 */
// (1.1.57) « !option » : l'option ne doit PAS être là
const has1 = (options, o) => (typeof o === "string" && o.startsWith("!") ? !(options?.has?.(o.slice(1)) ?? false) : (options?.has?.(o) ?? false));
const hasAll = (options, x) => (Array.isArray(x) ? x : [x]).every((o) => has1(options, o));
const anyOf = (options, list) => (Array.isArray(list) ? list : [list]).some((alt) => hasAll(options, alt));
export function grantWanted(g, level, options = null) {
  if (!g?.uuid || Number(g.level ?? 1) > level) return false;
  if (g.option && !anyOf(options, g.option)) return false;
  if (g.unless && anyOf(options, g.unless)) return false;
  if (g.needs && !hasAll(options, g.needs)) return false;
  return true;
}
const grantKey = (by, uuid, entry, rank) => `${by}|${uuid}|${entry ?? ""}|${rank ?? ""}`;

/**
 * (1.1.48) Objets donnés à partir d'un niveau : une capacité porte flags.ff2e-automation.levelGrants = [{uuid, level}] (sorts accordés par rang d'une
 * connexion, d'un jinx, d'une secte ; rote spells). PF2e n'évalue un GrantItem qu'à la création de la fiche qui le porte : ceux-ci sont ajoutés quand le
 * niveau du personnage atteint celui demandé, et retirés quand la capacité qui les donnait a disparu. Pure.
 * (1.1.56) `dynamic: true` (étincelles du Red Mage, qui changent chaque jour) : l'objet est RETIRÉ dès que ses conditions ne sont plus remplies, et le même
 * sort peut être posé dans deux entrées (`entry` : UUID de compendium de l'entrée de sorts visée ; `rank` : rang auquel le sort est appris ; `name` : nom
 * du document quand il diffère). Les accords sans `dynamic` gardent le comportement d'avant (jamais retirés tant que la capacité est là).
 * (1.2.5) `signature: true` : le sort est emblématique dans son entrée spontanée ; un EFFET peut porter des accords (retirés avec lui).
 */
export function planLevelGrants(items, level, options = null) {
  const fl = (i) => i.flags?.[MODULE_ID] ?? {};
  const have = new Set(items.map(sourceOf).filter(Boolean));
  const live = new Set(items.map((i) => i.id ?? i._id));
  const keyOf = (i) => grantKey(fl(i).lateGrantBy, sourceOf(i), fl(i).lateGrantEntry, fl(i).lateGrantRank);
  const haveDyn = new Set(items.filter((i) => fl(i).lateGrantDyn).map(keyOf));
  const wanted = new Set();
  const toAdd = [];
  for (const it of items) {
    const by = it.id ?? it._id;
    const conds = fl(it).grantConds ?? {};          // (1.1.56) conditions partagées : l'accord dit `when: "<clé>"`
    for (const g0 of fl(it).levelGrants ?? []) {
      const g = g0?.when ? { ...(conds[g0.when] ?? {}), ...g0 } : g0;
      if (g0?.when && !conds[g0.when]) continue;
      if (!grantWanted(g, level, options)) continue;
      if (g.dynamic) {
        const key = grantKey(by, g.uuid, g.entry, g.rank);
        if (wanted.has(key)) continue;
        wanted.add(key);
        if (!haveDyn.has(key)) toAdd.push({ uuid: g.uuid, by, dynamic: true, entry: g.entry ?? null, rank: g.rank ?? null, name: g.name ?? null, ...(g.signature ? { signature: true } : {}) });
        continue;
      }
      if (have.has(g.uuid) || toAdd.some((a) => a.uuid === g.uuid && !a.dynamic)) continue;
      toAdd.push({ uuid: g.uuid, by });
    }
  }
  const toRemove = items.filter((i) => {
    const f = fl(i);
    if (!f.lateGrantBy) return false;
    if (!live.has(f.lateGrantBy)) return true;
    return !!f.lateGrantDyn && !wanted.has(keyOf(i));
  }).map((i) => i.id ?? i._id);
  return { toAdd, toRemove };
}

async function syncLevelGrants(actor) {
  if (actor?.type !== "character") return;
  const plan = planLevelGrants([...actor.items], Number(actor.level ?? 0), new Set(actor.getRollOptions?.(["all"]) ?? []));
  if (plan.toRemove.length) await actor.deleteEmbeddedDocuments("Item", plan.toRemove.filter((id) => actor.items.has(id)));
  const docs = [];
  for (const g of plan.toAdd) {
    // (1.1.56) accord pour une entrée précise : sans cette entrée sur la fiche, on attend la passe suivante
    const entry = g.entry ? (actor.itemTypes?.spellcastingEntry ?? []).find((e) => sourceOf(e) === g.entry) : null;
    if (g.entry && !entry) continue;
    const d = await fromUuid(g.uuid);
    if (!d) continue;
    const data = d.toObject();
    delete data._id;
    data._stats = { ...(data._stats ?? {}), compendiumSource: g.uuid };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.lateGrantBy`, g.by);
    if (g.dynamic) {
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.lateGrantDyn`, true);
      if (g.entry) foundry.utils.setProperty(data, `flags.${MODULE_ID}.lateGrantEntry`, g.entry);
      if (g.rank != null) foundry.utils.setProperty(data, `flags.${MODULE_ID}.lateGrantRank`, g.rank);
      if (g.name) data.name = g.name;
      if (entry && data.type === "spell") {
        foundry.utils.setProperty(data, "system.location.value", entry.id);
        const base = Number(data.system?.level?.value ?? 1);
        const cantrip = (data.system?.traits?.value ?? []).includes("cantrip");
        if (!cantrip && Number(g.rank ?? 0) > base) foundry.utils.setProperty(data, "system.location.heightenedLevel", Number(g.rank));
        // (1.2.5) Scion's Guardian, Flexible Channeling : le sort se lance aussi avec un emplacement de rang plus haut (sort emblématique d'une entrée spontanée)
        if (!cantrip && g.signature) foundry.utils.setProperty(data, "system.location.signature", true);
      }
    }
    docs.push(data);
  }
  if (docs.length) await actor.createEmbeddedDocuments("Item", docs);
}

/**
 * (1.2.24) Sorts innés d'une dévotion d'Esper : l'entrée porte flags.ff2e-automation.innatePlan = { order: [adresses des sorts, dans l'ordre des dons] }.
 *   « You gain the ability to use ruin once per day as an arcanima innate spell, automatically heightened to a spell rank equal to half your
 *     character level. » / « You gain an additional use per day of your ruin innate spell. » (don suivant) / « … of your ruin and bravery innate
 *     spells. » (troisième don)
 * Rang = moitié du niveau (arrondie vers le bas, jamais sous le rang de base) ; utilisations = 1 + nombre de sorts suivants de la liste que le
 * personnage possède. Renvoie les changements à faire. Pure.
 * spells = [{ id, source, base, heightened, usesMax, usesValue }]
 */
export function innateUpdates(plan, spells, level) {
  const order = plan?.order ?? [];
  const mine = (spells ?? []).filter((sp) => order.includes(sp.source));
  const out = [];
  for (const sp of mine) {
    const at = order.indexOf(sp.source);
    const rank = Math.max(Number(sp.base) || 1, Math.floor((Number(level) || 0) / 2));
    const uses = 1 + mine.filter((o) => order.indexOf(o.source) > at).length;
    const upd = {};
    if (sp.heightened !== rank) upd["system.location.heightenedLevel"] = rank;
    if (sp.usesMax !== uses) {
      upd["system.location.uses.max"] = uses;
      // une utilisation gagnée est disponible tout de suite ; une utilisation perdue ne laisse pas plus que le maximum
      const had = Number.isFinite(sp.usesValue) ? sp.usesValue : (Number.isFinite(sp.usesMax) ? sp.usesMax : 1);
      const before = Number.isFinite(sp.usesMax) ? sp.usesMax : 1;
      upd["system.location.uses.value"] = Math.max(0, Math.min(uses, had + (uses - before)));
    }
    if (Object.keys(upd).length) out.push({ _id: sp.id, ...upd });
  }
  return out;
}

async function syncInnatePlans(actor) {
  if (actor?.type !== "character") return;
  const level = actor.system?.details?.level?.value ?? actor.level ?? 1;
  const upd = [];
  for (const entry of actor.itemTypes?.spellcastingEntry ?? []) {
    const plan = entry.flags?.[MODULE_ID]?.innatePlan;
    if (!plan) continue;
    const spells = (actor.itemTypes?.spell ?? []).filter((sp) => sp.system?.location?.value === entry.id).map((sp) => ({
      id: sp.id,
      source: sourceOf(sp),
      base: sp._source?.system?.level?.value ?? 1,
      heightened: sp._source?.system?.location?.heightenedLevel ?? null,
      usesMax: sp._source?.system?.location?.uses?.max,
      usesValue: sp._source?.system?.location?.uses?.value,
    }));
    upd.push(...innateUpdates(plan, spells, level));
  }
  if (upd.length) await actor.updateEmbeddedDocuments("Item", upd);
}

/**
 * (1.2.29) Entrée de sorts partagée par plusieurs dons (flags.ff2e-automation.dropWhenUnused : « Dragoon Dedication Contract Spells », donnée par chacun
 * des dons de dragonlore). Chaque don la donne en « detach » : la retirer avec le premier don emporterait les sorts des autres. Elle est donc retirée ici,
 * quand elle est vide ET que plus aucune fiche du personnage ne la donne. Renvoie les identifiants à retirer. Pure.
 */
export function unusedEntries(items) {
  const list = [...(items ?? [])];
  const granted = new Set();
  for (const it of list) for (const r of it.system?.rules ?? []) if (r?.key === "GrantItem" && typeof r.uuid === "string") granted.add(r.uuid);
  const used = new Set(list.filter((i) => i.type === "spell").map((sp) => sp.system?.location?.value).filter(Boolean));
  return list
    .filter((e) => e.type === "spellcastingEntry" && e.flags?.[MODULE_ID]?.dropWhenUnused && !used.has(e.id ?? e._id) && !granted.has(sourceOf(e)))
    .map((e) => e.id ?? e._id);
}

async function dropUnusedEntries(actor) {
  if (actor?.type !== "character") return;
  const ids = unusedEntries(actor.items).filter((id) => actor.items.has(id));
  if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
}

const timers = new Map();
const running = new Set();
const again = new Set();
/**
 * (1.1.49) Une seule passe à la fois par personnage. Vu en jeu en 1.1.48 : les sorts ajoutés par `levelGrants` relançaient une passe pendant que la première
 * attendait encore, les deux voyaient « pas d'entrée » et créaient chacune « <Classe> Focus Spells ». Une demande arrivée pendant une passe en relance une après.
 */
async function runPass(actor) {
  if (running.has(actor.uuid)) {
    again.add(actor.uuid);
    return;
  }
  running.add(actor.uuid);
  try {
    await syncLevelGrants(actor);
    await syncArchetypeSlots(actor);
    await fileSpells(actor);
    await syncInnatePlans(actor);
    await dropUnusedEntries(actor);
  } catch (err) {
    console.error(`${MODULE_ID} | entrées d'archétype`, err);
  } finally {
    running.delete(actor.uuid);
    if (again.delete(actor.uuid)) schedule(actor);
  }
}
function schedule(actor) {
  if (!actor?.id) return;
  clearTimeout(timers.get(actor.uuid));
  timers.set(actor.uuid, setTimeout(() => {
    timers.delete(actor.uuid);
    runPass(actor);
  }, 250));
}

export function registerArchetypeCasting() {
  const mine = (userId) => userId === game.user.id;
  // (1.2.5) un effet qui porte des accords (flags levelGrants : Scion abrité par le Scion's Guardian) relance la passe quand il est posé ou retiré
  const grants = (item) => item.type === "effect" && Array.isArray(item.flags?.[MODULE_ID]?.levelGrants);
  Hooks.on("createItem", (item, options, userId) => {
    if (mine(userId) && (["feat", "spellcastingEntry", "spell"].includes(item.type) || grants(item)) && item.parent?.itemTypes) schedule(item.parent);
  });
  Hooks.on("deleteItem", (item, options, userId) => {
    if (mine(userId) && (item.type === "feat" || grants(item)) && item.parent?.itemTypes) schedule(item.parent);
  });
  // (1.1.43) l'attribut clé se choisit sur la fiche de CLASSE (system.keyAbility.selected) : l'entrée « abilityFromKey » le suit
  Hooks.on("updateItem", (item, changes, options, userId) => {
    if (!mine(userId) || !item.parent?.itemTypes) return;
    // (1.1.44) un menu (RollOption à sous-options) d'un don change la tradition lue par une entrée (étincelles du Red Mage)
    if ((item.type === "class" && foundry.utils.hasProperty(changes, "system.keyAbility")) || (item.type === "feat" && foundry.utils.hasProperty(changes, "system.rules"))) schedule(item.parent);
    // (1.2.24) une entrée déjà sur la fiche apprend quels sorts elle range (mise à jour des fiches) : les sorts sans entrée y sont rangés
    if (item.type === "spellcastingEntry" && (foundry.utils.hasProperty(changes, `flags.${MODULE_ID}.fileSpells`) || foundry.utils.hasProperty(changes, `flags.${MODULE_ID}.innatePlan`))) schedule(item.parent);
  });
  Hooks.on("updateActor", (actor, changes, options, userId) => {
    if (mine(userId) && (foundry.utils.hasProperty(changes, "system.details.level") || foundry.utils.hasProperty(changes, "system.details.keyability"))) schedule(actor);
  });
}
