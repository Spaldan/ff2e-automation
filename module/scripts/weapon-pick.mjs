// (1.2.19, refait en 1.2.23) Armes choisies : une fiche peut porter flags.ff2e-automation.weaponPick = { trait, title, hint } ;
// le bouton @WeaponPick{libellé} ouvre une fenêtre où le joueur coche ses armes. Depuis la 1.2.23 le choix pose le VRAI trait sur
// l'arme (visible sur sa fiche, modifiable à la main) : plus de règle cachée dans le don. L'arme cochée garde la marque
// flags.ff2e-automation.pickedTrait pour pouvoir être décochée ; une arme qui porte déjà le trait d'elle-même reste telle quelle.
// Premier usage : Lightning Stab (« As part of your daily preparations, you can select any number of weapons »).
import { MODULE_ID, log, error } from "./const.mjs";
import { actorOf } from "./blood-price.mjs";

/** Ids des armes choisies avec l'ancienne règle (1.2.19 à 1.2.22 : AdjustStrike « item:id:<id> »). */
export function pickedIds(rule) {
  const out = [];
  const walk = (node) => {
    if (typeof node === "string") {
      const m = node.match(/^item:id:(.+)$/);
      if (m && m[1] !== "none") out.push(m[1]);
    } else if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") Object.values(node).forEach(walk);
  };
  walk(rule?.definition ?? []);
  return out;
}

/**
 * État d'une arme pour un trait : « native » (elle le porte d'elle-même), « picked » (cochée dans la fenêtre), « none ».
 * weapon = { traits: [...], picked: <trait marqué ou rien> }
 */
export function pickState(weapon, trait) {
  const has = (weapon?.traits ?? []).includes(trait);
  if (has && weapon?.picked === trait) return "picked";
  return has ? "native" : "none";
}

/**
 * Changements à faire pour que les armes cochées (ids) portent le trait et que les armes décochées le perdent.
 * Une arme « native » n'est jamais touchée. Renvoie [{ id, traits, picked }] (picked : le trait, ou null pour retirer la marque).
 */
export function planPick(weapons, ids, trait) {
  const wanted = new Set(ids ?? []);
  const out = [];
  for (const w of weapons ?? []) {
    const state = pickState(w, trait);
    if (state === "native") continue;
    if (wanted.has(w.id) && state === "none") out.push({ id: w.id, traits: [...(w.traits ?? []), trait], picked: trait });
    else if (!wanted.has(w.id) && state === "picked") out.push({ id: w.id, traits: (w.traits ?? []).filter((t) => t !== trait), picked: null });
  }
  return out;
}

/** Réglage de la fiche ; une ancienne copie du don (sans « trait ») vaut pour le trait Mystic. */
const pickOf = (item) => {
  const pick = item?.flags?.[MODULE_ID]?.weaponPick;
  if (!pick) return null;
  return pick.trait ? pick : pick.slug === "ff2e-picked-weapons" ? { ...pick, trait: "ff2e-mystic" } : null;
};
const viewOf = (w) => ({ id: w.id, traits: [...(w._source?.system?.traits?.value ?? [])], picked: w.flags?.[MODULE_ID]?.pickedTrait ?? null });
const updatesOf = (plan) => plan.map((p) => ({ _id: p.id, "system.traits.value": p.traits, [`flags.${MODULE_ID}.pickedTrait`]: p.picked }));

export async function openWeaponPick(actor, feat) {
  const pick = pickOf(feat);
  if (!actor || !pick?.trait) return false;
  const weapons = actor.itemTypes?.weapon ?? [];
  if (!weapons.length) {
    ui.notifications.warn(`FF2e : ${actor.name} ne possède aucune arme à choisir.`);
    return false;
  }
  const esc = foundry.utils.escapeHTML;
  const traitName = game.i18n.localize(CONFIG.PF2E.weaponTraits?.[pick.trait] ?? pick.trait);
  const rows = weapons.map((w) => {
    const state = pickState(viewOf(w), pick.trait);
    return `<label class="ff2e-pick-row"><input type="checkbox" name="w" value="${w.id}" ${state === "none" ? "" : "checked"} ${state === "native" ? "disabled" : ""}>
    <img src="${esc(w.img)}" width="24" height="24" alt=""> <span>${esc(w.name)}${state === "native" ? ` <em>(already ${esc(traitName)})</em>` : ""}</span></label>`;
  }).join("");
  const ids = await foundry.applications.api.DialogV2.prompt({
    window: { title: `${pick.title ?? feat.name} — ${actor.name}` },
    content: `<p>${esc(pick.hint ?? "")}</p><div class="ff2e-pick-list">${rows}</div>`,
    ok: { label: "Valider", callback: (event, button) => [...button.form.querySelectorAll('input[name="w"]:checked:not(:disabled)')].map((i) => i.value) },
    rejectClose: false,
  });
  if (!Array.isArray(ids)) return false;
  const plan = planPick(weapons.map(viewOf), ids, pick.trait);
  if (plan.length) await actor.updateEmbeddedDocuments("Item", updatesOf(plan));
  const names = weapons.filter((w) => pickState(viewOf(w), pick.trait) !== "none").map((w) => w.name);
  ui.notifications.info(`FF2e : ${pick.title ?? feat.name} — ${traitName} : ${names.length ? names.join(", ") : "aucune arme"}.`);
  return true;
}

function onClick(event) {
  const link = event.target?.closest?.("a.ff2e-weapon-pick");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  const { actor, item } = actorOf(link);
  const feat = pickOf(item) ? item : actor?.items?.find((i) => pickOf(i));
  if (!actor || !feat) {
    ui.notifications.warn("FF2e : ouvrez ce bouton depuis la fiche du personnage qui possède ce don (ou sélectionnez son jeton).");
    return;
  }
  if (!actor.isOwner) return;
  openWeaponPick(actor, feat).catch((err) => error("Choix des armes", err));
}

export function registerWeaponPickEnricher() {
  CONFIG.TextEditor.enrichers.push({
    pattern: /@WeaponPick(?:\[[^\]]*\])?\{([^}]+)\}/g,
    enricher: (match, options) => {
      const a = document.createElement("a");
      a.className = "ff2e-weapon-pick";
      const rel = options?.relativeTo;
      if (rel?.uuid && rel.documentName === "Item") a.dataset.itemUuid = rel.uuid;
      a.innerHTML = '<i class="fa-solid fa-hand-sparkles"></i> ';
      a.append(match[1]);
      return a;
    },
  });
}

/**
 * Anciennes copies du don (1.2.19 à 1.2.22) : les armes cochées étaient notées dans une règle du don. Elles reçoivent le vrai
 * trait (meneur seulement, une fois : la règle est ensuite vidée).
 */
export async function migrateOldPicks() {
  if (!game.user?.isGM || game.users.activeGM?.id !== game.user.id) return 0;
  let n = 0;
  for (const actor of game.actors ?? []) {
    if (actor.type !== "character") continue;
    for (const feat of actor.items) {
      const rules = feat._source?.system?.rules ?? [];
      const old = rules.find((r) => r?.key === "AdjustStrike" && r.slug === "ff2e-picked-weapons");
      const ids = pickedIds(old);
      if (!old || !ids.length) continue;
      try {
        const trait = old.value;
        const weapons = (actor.itemTypes?.weapon ?? []).filter((w) => ids.includes(w.id)).map(viewOf);
        const plan = planPick(weapons, ids, trait);
        if (plan.length) await actor.updateEmbeddedDocuments("Item", updatesOf(plan), { render: false });
        await feat.update({ "system.rules": rules.map((r) => (r === old ? { ...r, definition: [{ or: ["item:id:none"] }] } : r)) }, { render: false });
        n += plan.length;
      } catch (err) {
        error(`Armes choisies de ${actor.name}`, err);
      }
    }
  }
  if (n) log(`armes choisies (ancienne règle) : trait posé sur ${n} arme(s)`);
  return n;
}

export function registerWeaponPick() {
  document.addEventListener("click", onClick, true);
  // le don vient d'être pris : proposer le choix tout de suite
  Hooks.on("createItem", (item, options, userId) => {
    if (userId !== game.user.id || !pickOf(item) || item.actor?.type !== "character") return;
    if (!(item.actor.itemTypes?.weapon ?? []).length) return;
    openWeaponPick(item.actor, item).catch((err) => error("Choix des armes", err));
  });
  // préparations quotidiennes (« Rest for the night » de PF2e) : rappel avec le bouton
  Hooks.on("pf2e.restForTheNight", (actor) => {
    const feat = actor?.items?.find((i) => pickOf(i));
    if (!feat || !actor.isOwner) return;
    const pick = pickOf(feat);
    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      whisper: [game.user.id],
      content: `<p><strong>${foundry.utils.escapeHTML(pick.title ?? feat.name)}</strong> — daily preparations: @WeaponPick{Choose your weapons}</p>`,
    }).catch((err) => error("Rappel des préparations", err));
  });
}
