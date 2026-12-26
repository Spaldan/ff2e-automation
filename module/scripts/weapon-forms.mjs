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
  // (1.2.65) La seconde forme ne doit jamais porter le nom de l'arme : PF2e retrouve une Frappe par ce nom, et une Dual Spear transformée (forme
  // en main : Three-Section Spear ; seconde forme : « Dual Spear », le nom de l'objet) lançait sa seconde rangée avec les chiffres de la première.
  const taken = [weapon?.name, weapon?._source?.name].filter(Boolean);
  const name = taken.includes(forms.alt) ? `${forms.alt} (other form)` : forms.alt;
  return { name, slug: weapon?.system?.slug ?? sluggify(weapon?.name ?? ""), category: forms.altCategory ?? null };
}

function applyAltForm(alt, weapon) {
  const patch = altFormPatch(formsOf(weapon), weapon);
  if (!alt || !patch) return alt;
  if (patch.category) alt.system.category = patch.category;
  alt.system.slug = patch.slug;                       // même identifiant de Frappe que la forme principale
  alt.name = patch.name;
  // (1.2.64) Avec une cible, PF2e recalcule la Frappe sur une copie du personnage et la retrouve par le nom de l'arme, son identifiant et
  // « corps à corps ou non ». Deux formes de corps à corps portaient le même nom d'origine : la seconde rangée lançait alors l'attaque de la
  // forme en main (vu en jeu : Three-Section Spear à +13 au lieu de +1). Le nom d'origine de la copie est donc celui de la seconde forme.
  if (alt._source) alt._source.name = patch.name;
  return alt;
}

/**
 * (1.2.64) Laquelle des formes d'une arme a fait ce jet ? Pure. PF2e distingue les usages d'une arme par « corps à corps » ou « à distance » ;
 * quand les deux formes sont au corps à corps, le bouton de dégâts du message d'attaque retrouvait toujours la forme en main. Les options du jet
 * décrivent l'arme qui a frappé (catégorie, groupe, dé, type de dégâts) : la forme qui leur ressemble le plus est la bonne ; égalité = la première.
 * @param {string[]} options  options du jet (message.flags.pf2e.context.options)
 * @param {{category: string, group: string, faces: number, type: string}[]} usages  la forme en main d'abord
 */
export function usageFromOptions(options, usages) {
  const set = new Set(options ?? []);
  let best = null, bestScore = -1;
  for (const u of usages ?? []) {
    const score = (set.has(`item:category:${u.category}`) ? 1 : 0) + (set.has(`item:group:${u.group}`) ? 1 : 0)
      + (set.has(`item:damage:die:faces:${u.faces}`) ? 1 : 0) + (set.has(`item:damage:type:${u.type}`) ? 1 : 0);
    if (score > bestScore) { best = u; bestScore = score; }
  }
  return best;
}

const usageView = (strike) => ({
  strike, category: strike.item?.system?.category, group: strike.item?.system?.group,
  faces: Number(String(strike.item?.system?.damage?.die ?? "").slice(1)) || 0, type: strike.item?.system?.damage?.damageType,
});

/** La Frappe d'un message, corrigée pour une arme à deux formes de corps à corps. */
function formOfMessage(message, found) {
  if (found?.type !== "strike") return found;
  const root = message.speakerActor?.system?.actions?.find((a) => a.item?.id === found.item?.id && a.slug === found.slug) ?? found;
  if (!formsOf(root.item)?.alt) return found;
  const alts = (root.altUsages ?? []).filter((u) => u?.type === "strike" && u.item?.isMelee === root.item?.isMelee);
  if (!alts.length) return found;
  return usageFromOptions(message.flags?.pf2e?.context?.options, [usageView(root), ...alts.map(usageView)])?.strike ?? found;
}

let patchedMessage = false;
/** (1.2.64) Le bouton de dégâts d'un message d'attaque retrouve la bonne forme de l'arme. */
function patchMessageAttack() {
  if (patchedMessage) return true;
  let holder = CONFIG.ChatMessage?.documentClass?.prototype ?? null;
  let desc = null;
  while (holder && !(desc = Object.getOwnPropertyDescriptor(holder, "_attack"))) holder = Object.getPrototypeOf(holder);
  if (!holder || typeof desc?.get !== "function") return false;
  Object.defineProperty(holder, "_attack", {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      const found = desc.get.call(this);
      try {
        return formOfMessage(this, found);
      } catch (e) {
        return found;
      }
    },
  });
  patchedMessage = true;
  log("armes à deux formes : le message d'attaque retrouve la forme qui a frappé");
  return true;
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
  try {
    patchMessageAttack();
  } catch (e) {
    warn("Armes à deux formes : message d'attaque", e);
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

/**
 * (1.2.63) Coût du changement de forme. Pure.
 * Twinblood : « Frequency once per round — Interact to change the form of your Combination or Bifurcated weapon » (action libre).
 * @param {{has: boolean, uses: number, inCombat: boolean}} twinblood  `uses` : utilisations restantes de Twinblood ce round
 * @returns {{free: boolean, spend: boolean, glyph: string, text: string, said: string}} `spend` : décompter une utilisation de Twinblood ;
 *   `text` : bulle du bouton (avant le clic) ; `said` : ce que dit le message du chat (après le clic)
 */
export function formChangeCost(twinblood) {
  if (!twinblood?.has) return { free: false, spend: false, glyph: "1", text: "Interact, 1 action", said: "Interact, 1 action" };
  const free = "Interact — free action with Twinblood (once per round)";
  // hors combat, il n'y a pas de round : rien n'est décompté
  if (!twinblood.inCombat) return { free: true, spend: false, glyph: "F", text: free, said: free };
  if (twinblood.uses > 0) return { free: true, spend: true, glyph: "F", text: free, said: "Interact — free action with Twinblood, now used for this round" };
  const used = "Interact, 1 action — Twinblood was already used this round";
  return { free: false, spend: false, glyph: "1", text: used, said: used };
}

/** État de Twinblood sur la fiche (PF2e remet les fréquences « par round » au début du tour du personnage). */
export function twinbloodOf(actor) {
  const feat = actor?.items?.find((i) => i.type === "feat" && i.name === "Twinblood") ?? null;
  const frequency = feat?.system?.frequency ?? null;
  const combat = globalThis.game?.combat ?? null;
  const inCombat = !!combat?.started && !!combat.combatants?.some((c) => c.actor?.id === actor?.id);
  return { feat, has: !!feat, uses: frequency ? Number(frequency.value ?? frequency.max ?? 1) || 0 : 1, inCombat };
}

/** Bouton « Change form » : transforme l'arme, décompte Twinblood et l'annonce dans le chat. */
export async function changeForm(item) {
  const up = swapFormsUpdate(item?._source);
  if (!up) return false;
  const to = item.flags[MODULE_ID].forms.alt;
  const actor = item.actor;
  const twinblood = twinbloodOf(actor);
  const cost = formChangeCost(twinblood);
  await item.update(up);
  if (cost.spend && twinblood.feat?.system?.frequency) await twinblood.feat.update({ "system.frequency.value": Math.max(0, twinblood.uses - 1) });
  await ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: `<p><strong>${item.name}</strong> changes to its <strong>${to}</strong> (${cost.said}). Its materia stay on the weapon.</p>` });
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
        const cost = formChangeCost(twinbloodOf(actor));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "use-action ff2e-change-form";
        button.dataset.tooltip = `${cost.text}.`;
        button.innerHTML = `<span>Change form: ${forms.alt}</span><span class="action-glyph">${cost.glyph}</span>`;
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

/**
 * (1.2.63) Anciennes « secondes formes » restées sur une fiche. Avant la 1.2.56, la seconde forme d'une arme était un objet à part (« Sword Form »,
 * « Three-Section Spear », « Cheese Wire (melee) ») ; ces fiches n'existent plus dans le compendium et l'arme à deux formes les remplace. Pure.
 * Un objet n'est proposé que si : il vient du compendium du module et sa fiche d'origine n'existe plus ; il porte le nom d'une forme d'une arme à
 * deux formes que le même personnage possède ; il ne porte aucune rune ou matéria (sinon il est signalé dans `keep`, jamais retiré).
 * @param {{id: string, name: string, fromPack: boolean, exists: boolean, forms: {main: string, alt: string}|null, runes: number}[]} weapons
 * @returns {{remove: {id: string, name: string, merged: string}[], keep: {id: string, name: string, merged: string}[]}}
 */
export function obsoleteFormItems(weapons) {
  const merged = (weapons ?? []).filter((w) => w?.forms?.alt);
  const out = { remove: [], keep: [] };
  for (const w of weapons ?? []) {
    if (!w || w.forms || !w.fromPack || w.exists) continue;
    const owner = merged.find((m) => [m.forms.main, m.forms.alt].includes(w.name));
    if (!owner) continue;
    (w.runes > 0 ? out.keep : out.remove).push({ id: w.id, name: w.name, merged: owner.name });
  }
  return out;
}

const runeCount = (item) => {
  const r = item?.system?.runes ?? {};
  return (Number(r.potency) || 0) + (Number(r.striking) || 0) + (Array.isArray(r.property) ? r.property.filter(Boolean).length : 0);
};

/** Propose au MJ de retirer les anciennes secondes formes ; rien n'est retiré sans son accord. */
async function offerObsoleteForms(owners, refs) {
  const found = [];
  for (const actor of owners) {
    const views = actor.items.filter((i) => i.type === "weapon").map((i) => {
      const source = sourceOf(i);
      return { id: i.id, name: i.name, fromPack: !!source?.startsWith(`Compendium.${PACK}.`), exists: !!source && refs.has(source), forms: formsOf(i), runes: runeCount(i) };
    });
    const res = obsoleteFormItems(views);
    if (res.remove.length || res.keep.length) found.push({ actor, ...res });
  }
  const toRemove = found.filter((f) => f.remove.length);
  for (const f of found) for (const k of f.keep) log(`${f.actor.name} : « ${k.name} » (ancienne seconde forme de ${k.merged}) porte des runes ou matérias — laissé en place`);
  if (!toRemove.length) return 0;
  const esc = foundry.utils.escapeHTML;
  const rows = toRemove.map((f) => `<li><strong>${esc(f.actor.name)}</strong> : ${f.remove.map((r) => `${esc(r.name)} <em>(fait maintenant partie de ${esc(r.merged)})</em>`).join(", ")}</li>`).join("");
  const kept = found.flatMap((f) => f.keep.map((k) => `<li><strong>${esc(f.actor.name)}</strong> : ${esc(k.name)}</li>`)).join("");
  const yes = await foundry.applications.api.DialogV2.confirm({
    window: { title: "FF2e Automation — Anciennes secondes formes" },
    position: { width: 520 },
    content: `<p style="margin-top:0;">Ces objets sont d'anciennes « secondes formes » : depuis la version 1.2.56, l'arme à deux formes les contient déjà (seconde rangée de boutons et bouton « Change form »). Ils ne portent ni rune ni matéria.</p>
      <ul style="margin:0 0 8px 18px;">${rows}</ul>
      ${kept ? `<p>Laissés en place parce qu'ils portent des runes ou des matérias (à déplacer à la main avant de les supprimer) :</p><ul style="margin:0 0 8px 18px;">${kept}</ul>` : ""}
      <p>Les retirer des fiches ?</p>`,
    yes: { label: "Retirer", default: false },
    no: { label: "Plus tard", default: true },
    rejectClose: false,
    modal: true,
  });
  if (!yes) return 0;
  let n = 0;
  for (const f of toRemove) {
    const ids = f.remove.map((r) => r.id).filter((id) => f.actor.items.get(id));
    if (!ids.length) continue;
    await f.actor.deleteEmbeddedDocuments("Item", ids);
    n += ids.length;
    log(`${f.actor.name} : ${ids.length} ancienne(s) seconde(s) forme(s) retirée(s)`);
  }
  if (n) ui.notifications.info(`FF2e : ${n} ancienne(s) seconde(s) forme(s) retirée(s) des fiches.`);
  return n;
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
  // (1.2.63) anciennes secondes formes : proposé au MJ, jamais retiré sans son accord ; sans attendre la réponse (le démarrage continue)
  offerObsoleteForms(owners, refs).catch((err) => warn("Armes à deux formes : anciennes secondes formes", err));
  return n;
}
