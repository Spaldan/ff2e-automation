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
// (1.2.59) Bascule de forme : bouton « Change form » sous la Frappe (Interact) — voir swapFormsUpdate. La seconde rangée sert à la règle de
// combinaison de FF2e (Frappe avec l'autre forme juste après une Frappe réussie, sans changer de forme).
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

// ------------------------------------------------------------------------------------------------ (1.2.59) bascule de forme
const SHARED_TRAITS = ["combination", "ff"];          // portés par l'arme, quelle que soit sa forme

/** Vrai pour une arme à deux formes de corps à corps (Switch Axe, Dual Spear) : c'est elle qui se transforme. Pure. */
export function canChangeForm(source) {
  const sys = source?.system ?? {};
  return !!source?.flags?.[MODULE_ID]?.forms?.alt && !!sys.meleeUsage?.damage?.die && !sys.range;
}

/**
 * Transformation de l'arme : la seconde forme devient la forme principale (catégorie, groupe, dé, type de dégâts, traits) et l'ancienne forme
 * principale devient la seconde. Les runes / matérias, le nom et tout le reste de l'objet ne sont pas touchés. Pure. Deux bascules = retour exact.
 * @returns {object|null} les champs à mettre à jour
 */
export function swapFormsUpdate(source) {
  if (!canChangeForm(source)) return null;
  const sys = source.system, mu = sys.meleeUsage, forms = source.flags[MODULE_ID].forms;
  const shared = (sys.traits?.value ?? []).filter((t) => SHARED_TRAITS.includes(t));
  const own = (sys.traits?.value ?? []).filter((t) => !SHARED_TRAITS.includes(t));
  const altCategory = forms.altCategory ?? sys.category;
  return {
    "system.category": altCategory,
    "system.group": mu.group,
    "system.damage.die": mu.damage.die,
    "system.damage.damageType": mu.damage.type,
    "system.traits.value": [...(mu.traits ?? []), ...shared].sort(),
    "system.meleeUsage": { damage: { type: sys.damage.damageType, die: sys.damage.die }, group: sys.group, traits: own, traitToggles: { modular: null, versatile: null } },
    [`flags.${MODULE_ID}.forms`]: { ...forms, main: forms.alt, alt: forms.main, altCategory: sys.category, active: forms.active === "alt" ? "main" : "alt" },
  };
}

/** Bouton « Change form » : transforme l'arme et l'annonce dans le chat. */
export async function changeForm(item) {
  const up = swapFormsUpdate(item?._source);
  if (!up) return false;
  const to = item.flags[MODULE_ID].forms.alt;
  await item.update(up);
  const actor = item.actor;
  const twinblood = !!actor?.items?.some((i) => i.type === "feat" && i.name === "Twinblood");
  const cost = twinblood ? "Interact — free action once per round with Twinblood, otherwise 1 action" : "Interact, 1 action";
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: `<p><strong>${item.name}</strong> changes to its <strong>${to}</strong> (${cost}). Its materia stay on the weapon.</p>` });
  return true;
}

/**
 * Écrit le nom de chaque forme au-dessus de sa rangée de boutons (« Axe Form », « Sword Form »).
 * (1.2.62) Le nom est une ligne à part, placée AVANT la rangée et jamais dedans : la rangée de boutons de PF2e ne passe pas à la ligne, un nom
 * posé dedans sur toute la largeur poussait les boutons de Frappe hors de la fiche.
 */
export function labelForms(actor, root) {
  if (!actor || !root?.querySelectorAll) return;
  for (const li of root.querySelectorAll("li.strike[data-action-index]")) {
    const action = actor.system?.actions?.[Number(li.dataset.actionIndex)];
    const forms = formsOf(action?.item);
    if (!forms?.alt) continue;
    const mainRow = li.querySelector(":scope > section > .button-group");
    const altRow = li.querySelector(":scope > section > .alt-usage .button-group");
    for (const [row, text] of [[mainRow, forms.main], [altRow, forms.alt]]) {
      if (!row || !text) continue;
      row.querySelector(":scope > .ff2e-form-label")?.remove();
      if (row.previousElementSibling?.classList?.contains("ff2e-form-label")) continue;
      const label = document.createElement("div");
      label.className = "ff2e-form-label";
      label.textContent = text;
      row.before(label);
    }
    // (1.2.59) la seconde rangée est la Frappe de combinaison ; le bouton transforme l'arme
    if (altRow && canChangeForm(action.item._source)) {
      altRow.closest(".alt-usage")?.setAttribute("data-tooltip", `Combination: if your last action was a successful Strike with the ${forms.main}, you can Strike with the ${forms.alt} without changing form. Otherwise change form first.`);
      // la rangée des actions de l'arme (Change Grip, Sheathe…), pas celle des munitions
      const aux = li.querySelector(":scope > section > .auxiliary-actions:not(.ammo)") ?? li.querySelector(":scope > section > .auxiliary-actions");
      // (1.2.62) le bouton est long : la rangée passe à la ligne au lieu de dépasser de la fiche
      aux?.classList?.add("ff2e-wrap");
      if (aux && !aux.querySelector(".ff2e-change-form")) {
        const twinblood = !!actor.items?.some((i) => i.type === "feat" && i.name === "Twinblood");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "use-action ff2e-change-form";
        button.dataset.tooltip = twinblood ? "Interact. Twinblood: free action, once per round." : "Interact (1 action).";
        button.innerHTML = `<span>Change form: ${forms.alt}</span><span class="action-glyph">${twinblood ? "F" : "1"}</span>`;
        button.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          changeForm(actor.items.get(action.item.id)).catch((e) => warn("Changement de forme", e));
        });
        aux.prepend(button);
      }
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
 *  - arme de corps à corps dont le rechargement valait « - » (une ligne « Reload / Empty » inutile s'affichait sous la Frappe) : remis à vide ;
 *  - (1.2.61) pièce d'une arme bifurcated : encombrement remis à 0 (il est compté sur la forme assemblée).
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
  }
  const ownReload = own.system?.reload?.value ?? null, refReload = ref.system?.reload?.value ?? null;
  if (ownReload === "-" && refReload === null && (own.system?.range ?? null) === null) up["system.reload.value"] = null;
  // (1.2.61) pièce d'une arme bifurcated (Charge Blade, Bladed Shield, Vega 42s) : son encombrement est compté une seule fois, sur la forme assemblée
  if (ref.flags?.[MODULE_ID]?.bulkOnOtherForm && Number(ref.system?.bulk?.value ?? 0) === 0 && Number(own.system?.bulk?.value ?? 0) !== 0) up["system.bulk.value"] = 0;
  return Object.keys(up).length ? up : null;
}

/** Au démarrage (MJ) : met à niveau les armes du module déjà présentes sur les fiches et dans l'onglet Objets. */
export async function repairWeaponForms() {
  if (!game.user?.isGM || game.users?.activeGM?.id !== game.user.id) return 0;
  const pack = game.packs.get(PACK);
  if (!pack) return 0;
  const index = await pack.getIndex({ fields: ["type", "system.reload.value", "system.range", "system.bulk.value", `flags.${MODULE_ID}.forms`, `flags.${MODULE_ID}.bulkOnOtherForm`] });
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
