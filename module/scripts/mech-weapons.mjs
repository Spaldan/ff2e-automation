// (1.2.31) Slayer–Class (Engineer, Magitek Pilot) : « By spending one hour of work, you can modify and integrate any single melee weapon
// into your mech. While integrated in such a way, this weapon counts as an unarmed strike, and takes the place of either the mech's primary
// or secondary attacks. To integrate a weapon into the magitek's secondary attack, the weapon must have the Agile or Finesse traits. »
// Le bouton @MechWeapons{libellé} (note de Slayer–Class) ouvre une fenêtre : une arme de l'inventaire pour l'attaque principale, une pour
// l'attaque secondaire. Tout l'état est porté par l'ARME elle-même (rien sur le personnage) :
//   - system.category « unarmed » : PF2e la compte alors comme une attaque à mains nues (maîtrise des attaques à mains nues, toujours
//     prête, jamais « trop grande ») ; la catégorie d'origine est gardée dans flags.ff2e-automation.mechIntegrated pour être rendue ;
//   - system.traits.otherTags « mech-integrated » + « mech-integrated-<emplacement> » : lus par les règles de l'effet Piloting Magitek
//     (Intelligence à la place de la Force, Magitek Colossus) et par Slayer–Class (Encombrement 0) ;
//   - une règle RollOption « mech-integrated:<emplacement> » : l'effet Piloting Magitek retire alors la Mech Strike remplacée.
// Les traits, les dégâts et les matérias de l'arme ne sont pas touchés. Recliquer le bouton change ou retire les armes.
import { MODULE_ID, log, error } from "./const.mjs";
import { actorOf } from "./blood-price.mjs";

export const TAG = "mech-integrated";
export const SLOTS = ["primary", "secondary"];
export const FEATURE_SLUG = "slayer-class";
const HANDWRAPS = "handwraps-of-mighty-blows";
const tagOf = (slot) => `${TAG}-${slot}`;
const optionOf = (slot) => `${TAG}:${slot}`;
const isMine = (rule) => rule?.key === "RollOption" && typeof rule.option === "string" && rule.option.startsWith(`${TAG}:`);

/**
 * Vue d'une arme : { id, name, melee, traits (préparés), category, tags, rules (données enregistrées), mark (flags…mechIntegrated) }.
 * Emplacement où elle est intégrée, ou null.
 */
export function slotOf(view) {
  const slot = view?.mark?.slot;
  return SLOTS.includes(slot) && (view.tags ?? []).includes(TAG) ? slot : null;
}

/** Cette arme peut-elle aller à cet emplacement ? (corps à corps ; attaque secondaire : Agile ou Finesse) */
export function canIntegrate(view, slot) {
  if (!view || !SLOTS.includes(slot) || !view.melee) return false;
  if ((view.tags ?? []).includes(HANDWRAPS)) return false;
  if (view.category === "unarmed" && !slotOf(view)) return false;      // une vraie attaque à mains nues n'est pas une arme à intégrer
  if (slot === "secondary") return (view.traits ?? []).includes("agile") || (view.traits ?? []).includes("finesse");
  return true;
}

/** Message d'erreur du choix { primary, secondary } (ids ou ""), ou null s'il est permis. */
export function checkChoice(views, choice) {
  const byId = new Map((views ?? []).map((v) => [v.id, v]));
  const primary = choice?.primary || null;
  const secondary = choice?.secondary || null;
  if (primary && secondary && primary === secondary) return "same";
  if (primary && !canIntegrate(byId.get(primary), "primary")) return "primary";
  if (secondary && !canIntegrate(byId.get(secondary), "secondary")) return "secondary";
  return null;
}

/** Emplacement voulu de chaque arme qui doit changer : [{ id, slot }] (slot null : l'arme sort du mech). */
export function planIntegrate(views, choice) {
  const want = new Map();
  if (choice?.primary) want.set(choice.primary, "primary");
  if (choice?.secondary) want.set(choice.secondary, "secondary");
  const out = [];
  for (const v of views ?? []) {
    const now = slotOf(v);
    const next = want.get(v.id) ?? null;
    // une arme marquée mais sans étiquette (état incomplet) est rendue elle aussi
    if (now !== next || (!next && v.mark)) out.push({ id: v.id, slot: next });
  }
  return out;
}

/** Mise à jour à enregistrer sur l'arme pour l'intégrer à un emplacement (slot) ou la rendre telle qu'elle était (slot null). */
export function sourceChange(view, slot) {
  const tags = (view.tags ?? []).filter((t) => t !== TAG && !SLOTS.some((s) => t === tagOf(s)));
  const rules = (view.rules ?? []).filter((r) => !isMine(r));
  // catégorie d'origine : celle notée à la première intégration (l'arme est « unarmed » tant qu'elle est dans le mech)
  const original = view.mark?.category ?? (view.category === "unarmed" ? "martial" : view.category) ?? "martial";
  if (!slot) {
    return { _id: view.id, "system.category": original, "system.traits.otherTags": tags, "system.rules": rules, [`flags.${MODULE_ID}.-=mechIntegrated`]: null };
  }
  return {
    _id: view.id,
    "system.category": "unarmed",
    "system.traits.otherTags": [...tags, TAG, tagOf(slot)],
    "system.rules": [...rules, { key: "RollOption", domain: "all", option: optionOf(slot) }],
    [`flags.${MODULE_ID}.mechIntegrated`]: { slot, category: original },
  };
}

const viewOf = (w) => ({
  id: w.id,
  name: w.name,
  img: w.img,
  melee: !!w.isMelee,
  traits: [...(w.system?.traits?.value ?? [])],
  category: w._source?.system?.category ?? null,
  tags: [...(w._source?.system?.traits?.otherTags ?? [])],
  rules: foundry.utils.deepClone(w._source?.system?.rules ?? []),
  mark: w.flags?.[MODULE_ID]?.mechIntegrated ?? null,
});

const sluggify = (name) => game.pf2e?.system?.sluggify?.(name ?? "") ?? String(name ?? "").toLowerCase();
/** La capacité Slayer–Class (drapeau posé par le module ; ancienne copie : reconnue à son nom). */
export const isSlayerFeature = (item) =>
  !!item && item.type === "feat" && (item.flags?.[MODULE_ID]?.mechWeapons === true || (item.system?.slug ?? sluggify(item.name)) === FEATURE_SLUG);

const ERRORS = {
  same: "la même arme ne peut pas tenir les deux emplacements.",
  primary: "cette arme ne peut pas remplacer l'attaque principale (arme de corps à corps seulement).",
  secondary: "l'attaque secondaire demande une arme de corps à corps Agile ou Finesse.",
};

export async function openMechWeapons(actor) {
  if (!actor) return false;
  const weapons = (actor.itemTypes?.weapon ?? []).filter((w) => !w.parentItem);
  const views = weapons.map(viewOf);
  const esc = foundry.utils.escapeHTML;
  const options = (slot, selected) =>
    views.filter((v) => canIntegrate(v, slot)).map((v) => `<option value="${v.id}" ${v.id === selected ? "selected" : ""}>${esc(v.name)}</option>`).join("");
  if (!views.some((v) => canIntegrate(v, "primary"))) {
    ui.notifications.warn(`FF2e : ${actor.name} n'a aucune arme de corps à corps dans son inventaire à intégrer au mech.`);
    return false;
  }
  let choice = { primary: views.find((v) => slotOf(v) === "primary")?.id ?? "", secondary: views.find((v) => slotOf(v) === "secondary")?.id ?? "" };
  let problem = null;
  for (;;) {
    const answer = await foundry.applications.api.DialogV2.prompt({
      window: { title: `Slayer–Class — ${actor.name}` },
      content: `<p>Choisissez les armes de votre inventaire intégrées au mech. Une arme intégrée compte comme une attaque à mains nues, ne pèse plus rien et garde ses traits.</p>
${problem ? `<p class="ff2e-mech-error"><strong>Choix refusé :</strong> ${esc(ERRORS[problem])}</p>` : ""}
<div class="ff2e-mech-row"><label for="ff2e-mech-primary">Attaque principale</label>
<select id="ff2e-mech-primary" name="primary"><option value="">— Aucune (Mech Strike) —</option>${options("primary", choice.primary)}</select></div>
<div class="ff2e-mech-row"><label for="ff2e-mech-secondary">Attaque secondaire</label>
<select id="ff2e-mech-secondary" name="secondary"><option value="">— Aucune (Mech Strike agile) —</option>${options("secondary", choice.secondary)}</select></div>
<p class="hint">Attaque secondaire : arme Agile ou Finesse seulement. Pour changer plus tard, cliquez de nouveau sur le bouton.</p>`,
      ok: { label: "Valider", callback: (event, button) => ({ primary: button.form.elements.primary?.value ?? "", secondary: button.form.elements.secondary?.value ?? "" }) },
      rejectClose: false,
    });
    if (!answer || typeof answer !== "object") return false;
    choice = answer;
    problem = checkChoice(views, choice);
    if (!problem) break;
  }
  // d'abord les armes qui sortent, puis celles qui entrent (une arme qui change d'emplacement est traitée une seule fois)
  const updates = planIntegrate(views, choice).map((p) => sourceChange(views.find((v) => v.id === p.id), p.slot));
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
  const name = (id) => weapons.find((w) => w.id === id)?.name ?? "Mech Strike";
  ui.notifications.info(`FF2e : Slayer–Class — attaque principale : ${name(choice.primary)} ; attaque secondaire : ${choice.secondary ? name(choice.secondary) : "Mech Strike (agile)"}.`);
  return true;
}

/** Slayer–Class quitte la fiche : ses armes intégrées redeviennent des armes ordinaires. */
export async function releaseMechWeapons(actor) {
  const views = (actor?.itemTypes?.weapon ?? []).map(viewOf).filter((v) => slotOf(v) || v.mark);
  if (!views.length) return 0;
  await actor.updateEmbeddedDocuments("Item", views.map((v) => sourceChange(v, null)));
  log(`Slayer–Class retirée de ${actor.name} : ${views.length} arme(s) rendue(s)`);
  return views.length;
}

function onClick(event) {
  const link = event.target?.closest?.("a.ff2e-mech-weapons");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  const { actor } = actorOf(link);
  if (!actor || actor.type !== "character" || !actor.items.some(isSlayerFeature)) {
    ui.notifications.warn("FF2e : ouvrez ce bouton depuis la fiche du personnage qui possède Slayer–Class (ou sélectionnez son jeton).");
    return;
  }
  if (!actor.isOwner) return;
  openMechWeapons(actor).catch((err) => error("Armes intégrées au mech", err));
}

export function registerMechWeaponsEnricher() {
  CONFIG.TextEditor.enrichers.push({
    pattern: /@MechWeapons(?:\[[^\]]*\])?\{([^}]+)\}/g,
    enricher: (match, options) => {
      const a = document.createElement("a");
      a.className = "ff2e-mech-weapons";
      const rel = options?.relativeTo;
      if (rel?.uuid && rel.documentName === "Item") a.dataset.itemUuid = rel.uuid;
      a.innerHTML = '<i class="fa-solid fa-screwdriver-wrench"></i> ';
      a.append(match[1]);
      return a;
    },
  });
}

export function registerMechWeapons() {
  document.addEventListener("click", onClick, true);
  // une arme intégrée donnée à un autre personnage (ou copiée) n'est plus dans le mech : la copie redevient une arme ordinaire
  Hooks.on("createItem", (item, options, userId) => {
    if (userId !== game.user.id || item.type !== "weapon" || !item.flags?.[MODULE_ID]?.mechIntegrated) return;
    const { _id, ...change } = sourceChange(viewOf(item), null);
    item.update(change).catch((err) => error("Armes intégrées au mech", err));
  });
  Hooks.on("deleteItem", (item, options, userId) => {
    if (userId !== game.user.id || !isSlayerFeature(item) || item.actor?.type !== "character") return;
    if (item.actor.items.some((i) => i.id !== item.id && isSlayerFeature(i))) return;
    releaseMechWeapons(item.actor).catch((err) => error("Armes intégrées au mech", err));
  });
}
