// (1.2.56) Armes « combination » à deux formes : UNE seule arme sur la fiche, avec ses deux Frappes.
//
// Demande de l'utilisateur (25/12/2026) : « Toutes les armes de la liste combination ne fonctionnent pas correctement. (Dual spear et three section
// spear qui sont deux entités différentes dans le module par exemple) ». Jusqu'ici le Switch Axe (Axe Form / Sword Form), le Dual Spear
// (Dual Spear / Three-Section Spear) et le Cheese Wire (melee / ranged) étaient deux objets séparés : deux achats, deux jeux de matérias.
//
// PF2e sait déjà porter une seconde forme sur une arme : `system.meleeUsage` (dégâts, groupe, traits). Vu en jeu (PF2e 8.7.1) : cela marche aussi
// pour une arme de corps à corps (Frappe principale + seconde Frappe, mêmes matérias). Deux choses manquaient, ajoutées ici pour les armes qui
// portent le drapeau `forms` = { main, alt, altCategory? } :
//   - la catégorie de la seconde forme quand elle diffère (Dual Spear « martial », Three-Section Spear « advanced ») ;
//   - le nom de chaque forme : sur la Frappe, dans le message du jet, et devant chaque rangée de boutons de la fiche.
// L'identifiant de la Frappe (slug) reste celui de l'arme : c'est par lui que PF2e retrouve la Frappe depuis un message (boutons de dégâts).
//
// (1.2.57) Cause première du « ne fonctionnent pas correctement », vue en jeu : PF2e donne une portée de 10 pieds à toute arme qui porte le trait
// « combination » (`[combination, thrown].some(...) && (system.range ??= 10)`), puis lui retire les traits réservés au corps à corps (reach, disarm,
// trip, shove, grapple, brace). Un Switch Axe ou un Dual Spear devenait donc une arme À DISTANCE : jet à la Dextérité, plus d'allonge ni de disarm.
// Correctif : pour une arme combination SANS portée dans sa fiche (deux formes de corps à corps), le trait est mis de côté pendant la préparation
// de PF2e, puis remis. Les gunblades et le Cheese Wire, qui ont une vraie portée, ne sont pas touchés.

import { MODULE_ID, log, warn } from "./const.mjs";

const formsOf = (item) => item?.flags?.[MODULE_ID]?.forms ?? null;
const sluggify = (s) => globalThis.game?.pf2e?.system?.sluggify?.(s) ?? String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Ce que la seconde forme change sur la copie « usage au corps à corps » fabriquée par PF2e. Pure. */
export function altFormPatch(forms, weapon) {
  if (!forms?.alt) return null;
  return { name: forms.alt, slug: weapon?.system?.slug ?? sluggify(weapon?.name ?? ""), category: forms.altCategory ?? null };
}

function applyAltForm(alt, weapon) {
  const patch = altFormPatch(formsOf(weapon), weapon);
  if (!alt || !patch) return alt;
  if (patch.category) alt.system.category = patch.category;
  alt.system.slug = patch.slug;                       // même identifiant de Frappe que la forme principale
  alt.name = patch.name;
  return alt;
}

/** Vrai pour une arme « combination » dont la fiche n'a pas de portée : PF2e ne doit pas en faire une arme à distance. Pure. */
export function isMeleeCombination(sourceRange, traits) {
  return !sourceRange && Array.isArray(traits) && traits.includes("combination");
}

let patched = false;
let patchedBase = false;
export function registerWeaponForms() {
  const Weapon = CONFIG.PF2E?.Item?.documentClasses?.weapon;
  if (!patchedBase && Weapon?.prototype?.prepareBaseData) {
    const originalBase = Weapon.prototype.prepareBaseData;
    Weapon.prototype.prepareBaseData = function ff2ePrepareBaseData(...args) {
      const traits = this.system?.traits?.value;
      const hide = isMeleeCombination(this._source?.system?.range, traits);
      if (hide) traits.splice(traits.indexOf("combination"), 1);
      try {
        return originalBase.apply(this, args);
      } finally {
        const now = this.system?.traits?.value;
        if (hide && Array.isArray(now) && !now.includes("combination")) {
          now.push("combination");
          now.sort();
        }
      }
    };
    patchedBase = true;
    log("armes combination de corps à corps : elles restent des armes de corps à corps");
  }
  if (!patched && Weapon?.prototype?.toMeleeUsage) {
    const original = Weapon.prototype.toMeleeUsage;
    Weapon.prototype.toMeleeUsage = function ff2eToMeleeUsage(...args) {
      const alt = original.apply(this, args);
      try {
        return applyAltForm(alt, this);
      } catch (e) {
        warn("Seconde forme d'une arme", e);
        return alt;
      }
    };
    patched = true;
    log("armes à deux formes : seconde forme nommée et classée");
  }
  if (!registerWeaponForms.hooked) {
    Hooks.on("renderCharacterSheetPF2e", (sheet, html) => labelForms(sheet.actor, html?.[0] ?? html));
    Hooks.on(`${MODULE_ID}.installed`, () => repairWeaponForms());   // contenu réinstallé : les armes déjà possédées suivent
    registerWeaponForms.hooked = true;
  }
}

/**
 * (1.2.58) Filet de sécurité : les fiches préparées AVANT la pose du correctif (vu en jeu en 1.2.57 : le correctif posé à « setup » arrivait après la
 * première préparation des personnages) sont préparées de nouveau. Une arme combination sans portée qui en a reçu une de PF2e trahit ce cas.
 */
export function refreshMeleeCombinations() {
  const stale = (i) => i?.type === "weapon" && isMeleeCombination(i._source?.system?.range, i._source?.system?.traits?.value) && !!i.system?.range;
  let n = 0;
  for (const item of game.items ?? []) if (stale(item)) { item.reset(); n++; }
  for (const actor of game.actors ?? []) {
    if (!actor.items.some(stale)) continue;
    actor.reset();
    for (const app of Object.values(actor.apps ?? {})) app?.render?.(false);
    n++;
  }
  if (n) log(`${n} fiche(s) préparée(s) de nouveau : armes combination de corps à corps`);
  return n;
}

/** Écrit le nom de chaque forme devant sa rangée de boutons (« Axe Form », « Sword Form »). */
export function labelForms(actor, root) {
  if (!actor || !root?.querySelectorAll) return;
  for (const li of root.querySelectorAll("li.strike[data-action-index]")) {
    const action = actor.system?.actions?.[Number(li.dataset.actionIndex)];
    const forms = formsOf(action?.item);
    if (!forms?.alt) continue;
    const mainRow = li.querySelector(":scope > section > .button-group");
    const altRow = li.querySelector(":scope > section > .alt-usage .button-group");
    for (const [row, text] of [[mainRow, forms.main], [altRow, forms.alt]]) {
      if (!row || !text || row.querySelector(":scope > .ff2e-form-label")) continue;
      const span = document.createElement("span");
      span.className = "ff2e-form-label";
      span.textContent = text;
      row.prepend(span);
    }
  }
}

// ------------------------------------------------------------------------------------------------ armes déjà sur les fiches
const PACK = "world.ff2e-equipment";
const sourceOf = (item) => item?._stats?.compendiumSource ?? item?.flags?.core?.sourceId ?? null;

/**
 * Mise à niveau d'une arme déjà possédée, prise dans le compendium avant la 1.2.56. Pure.
 *  - arme devenue « à deux formes » (même fiche d'origine, pas encore de drapeau `forms`) : seconde forme, drapeau, texte, et nouveau nom si le
 *    joueur n'avait pas renommé l'arme (« Axe Form » → « Switch Axe ») ;
 *  - arme de corps à corps dont le rechargement valait « - » (une ligne « Reload / Empty » inutile s'affichait sous la Frappe) : remis à vide.
 * @param {object} own  source de l'objet possédé
 * @param {object} ref  source de la fiche du compendium
 * @returns {object|null} les champs à mettre à jour, ou null
 */
export function weaponUpgrade(own, ref) {
  if (own?.type !== "weapon" || ref?.type !== "weapon") return null;
  const up = {};
  const forms = ref.flags?.[MODULE_ID]?.forms;
  const mine = own.flags?.[MODULE_ID]?.forms;
  if (forms?.alt && !mine) {
    up["system.meleeUsage"] = ref.system.meleeUsage;
    up[`flags.${MODULE_ID}.forms`] = forms;
    up["system.description.value"] = ref.system.description.value;
    if (forms.was && own.name === forms.was) up.name = ref.name;
  } else if (forms?.alt && JSON.stringify(mine) !== JSON.stringify(forms)) {
    up[`flags.${MODULE_ID}.forms`] = forms;           // noms des formes corrigés dans une version suivante
  }
  const ownReload = own.system?.reload?.value ?? null, refReload = ref.system?.reload?.value ?? null;
  if (ownReload === "-" && refReload === null && (own.system?.range ?? null) === null) up["system.reload.value"] = null;
  return Object.keys(up).length ? up : null;
}

/** Au démarrage (MJ) : met à niveau les armes du module déjà présentes sur les fiches et dans l'onglet Objets. */
export async function repairWeaponForms() {
  if (!game.user?.isGM || game.users?.activeGM?.id !== game.user.id) return 0;
  const pack = game.packs.get(PACK);
  if (!pack) return 0;
  const index = await pack.getIndex({ fields: ["type", "system.reload.value", "system.range", `flags.${MODULE_ID}.forms`] });
  const refs = new Map();
  for (const e of index) if (e.type === "weapon") refs.set(e.uuid ?? `Compendium.${PACK}.Item.${e._id}`, e);
  const full = new Map();
  const refFor = async (item) => {
    const uuid = sourceOf(item);
    const e = uuid ? refs.get(uuid) : null;
    if (!e) return null;
    if (!e.flags?.[MODULE_ID]?.forms) return { type: "weapon", system: e.system ?? {}, flags: e.flags ?? {}, name: e.name };
    if (!full.has(uuid)) full.set(uuid, (await pack.getDocument(e._id))?.toObject() ?? null);
    return full.get(uuid);
  };
  const owners = [...game.actors, ...game.scenes.contents.flatMap((s) => s.tokens.contents.filter((t) => !t.actorLink && t.actor).map((t) => t.actor))];
  let n = 0;
  try {
    for (const item of game.items) {
      if (item.type !== "weapon") continue;
      const up = weaponUpgrade(item._source, await refFor(item));
      if (up) { await item.update(up); n++; }
    }
    for (const actor of owners) {
      const ups = [];
      for (const item of actor.items) {
        if (item.type !== "weapon") continue;
        const up = weaponUpgrade(item._source, await refFor(item));
        if (up) ups.push({ _id: item.id, ...up });
      }
      if (ups.length) { await actor.updateEmbeddedDocuments("Item", ups); n += ups.length; }
    }
  } catch (err) {
    warn("Armes à deux formes : mise à niveau incomplète", err);
  }
  if (n) log(`${n} arme(s) déjà sur les fiches mise(s) à niveau (deux formes, rechargement)`);
  return n;
}
