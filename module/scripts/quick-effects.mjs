import { MODULE_ID, error } from "./const.mjs";

/**
 * (1.2.12) Moins de clics (demande du 13/12/2026 : « rendre cela plus accessible et simple à utiliser […] tout en général »).
 *
 * 1. Effet d'une action posé dès « Use ». PF2e publie la carte de l'action avec un bouton « Apply Effect » (302 actions du module) :
 *    le module clique ce bouton pour celui qui a utilisé l'action (même traitement que PF2e : c'est son bouton).
 * 2. Une seule posture à la fois : poser un effet « Stance: … » (nom, ou slug « stance-… ») retire les autres postures du personnage
 *    (PF2e ne le fait pas : vu en jeu). Exception : le don Fuse Stance du Monk (deux postures fusionnées).
 * 3. Cases « pour ce jet » décochées seules. Les fiches dont la note disait « untick it after… » portent
 *    flags.ff2e-automation.autoUntick = [{ option, slugs, on: "damage" | "check", miss? }] (tools/less_clicks.py) :
 *    quand un jet du personnage a utilisé un des modificateurs (slugs) de la case, elle est décochée ; « miss » : aussi après
 *    une attaque ratée de cette Frappe (la case valait « pour cette Frappe »).
 * Réglage du monde « quickEffects » (activé par défaut) pour revenir au fonctionnement de PF2e.
 */

const on = () => {
  try {
    return game.settings.get(MODULE_ID, "quickEffects") !== false;
  } catch (err) {
    return true;
  }
};

/* ---------------------------------- 1. « Apply Effect » ---------------------------------- */

const pending = new Set();

function clickApply(id, tries = 0) {
  if (!pending.has(id)) return;
  const sel = `[data-message-id="${id}"] button[data-action="applyEffect"]`;
  const button = document.querySelector(`.chat-log ${sel}`) ?? document.querySelector(sel);
  if (button && !button.disabled) {
    pending.delete(id);
    button.click();
    return;
  }
  if (tries < 12) setTimeout(() => clickApply(id, tries + 1), 250);
  else pending.delete(id);
}

/* ---------------------------------- 2. Une posture à la fois ---------------------------------- */

export const isStance = (item) => item?.type === "effect" && (/^stance-/.test(item.slug ?? item.system?.slug ?? "") || /^Stance: /.test(item.name ?? ""));

async function singleStance(item) {
  const actor = item.actor;
  if (!actor || actor.rollOptions?.all?.["feat:fuse-stance"]) return;
  const others = actor.itemTypes.effect.filter((e) => e.id !== item.id && isStance(e)).map((e) => e.id);
  if (others.length) await actor.deleteEmbeddedDocuments("Item", others);
}

/* ---------------------------------- 3. Cases décochées seules ---------------------------------- */

/** Cases à décocher après ce message : [{ item, option }] (fonction pure, testée hors de Foundry). */
export function togglesToClear(actor, message) {
  const flags = message.flags?.pf2e ?? {};
  const ctx = flags.context ?? {};
  const isDamage = !!message.isDamageRoll;
  const isCheck = !isDamage && !!ctx.type && ctx.type !== "damage-roll" && ctx.type !== "self-effect" && Array.isArray(flags.modifiers);
  if (!isDamage && !isCheck) return [];
  const used = new Set();
  for (const m of flags.modifiers ?? []) if (m?.slug && m.enabled !== false && !m.ignored) used.add(m.slug);
  for (const d of flags.dice ?? []) if (d?.slug && d.enabled !== false && !d.ignored) used.add(d.slug);
  const options = new Set(ctx.options ?? []);
  const missed = isCheck && ctx.type === "attack-roll" && ["failure", "criticalFailure"].includes(ctx.outcome);
  const out = [];
  for (const item of actor.items ?? []) {
    for (const t of item.flags?.[MODULE_ID]?.autoUntick ?? []) {
      if (!actor.rollOptions?.all?.[t.option]) continue;
      const hit = (t.slugs ?? []).some((s) => used.has(s));
      const byRoll = (t.on === "damage" ? isDamage : isCheck) && hit;
      const byMiss = !!t.miss && missed && options.has(t.option);
      if (byRoll || byMiss) out.push({ item, option: t.option });
    }
  }
  return out;
}

async function clearToggles(message) {
  const actor = message.actor;
  if (!actor?.isOwner) return;
  for (const { item, option } of togglesToClear(actor, message)) {
    await actor.toggleRollOption("all", option, item.id, false);
  }
}

/** Bénéfice « une fois par tour » : la case décochée après son jet est recochée au début du tour du personnage. */
async function retick(combatant) {
  const actor = combatant?.actor;
  if (!actor) return;
  for (const item of actor.items) {
    for (const t of item.flags?.[MODULE_ID]?.autoUntick ?? []) {
      if (t.turn && !actor.rollOptions?.all?.[t.option]) await actor.toggleRollOption("all", t.option, item.id, true);
    }
  }
}

/* ---------------------------------- Branchements ---------------------------------- */

export function registerQuickEffectsSettings() {
  game.settings.register(MODULE_ID, "quickEffects", {
    name: "FF2e.Settings.QuickEffects.Name",
    hint: "FF2e.Settings.QuickEffects.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
}

export function registerQuickEffects() {
  Hooks.on("createChatMessage", (message, options, userId) => {
    if (userId !== game.user.id || !on()) return;
    if (message.flags?.pf2e?.context?.type === "self-effect") {
      if (message.item?.flags?.[MODULE_ID]?.manualEffect) return;          // effet posé seulement dans un cas précis : le bouton reste
      pending.add(message.id);
      setTimeout(() => clickApply(message.id), 150);
      return;
    }
    clearToggles(message).catch((err) => error("Cases décochées seules", err));
  });
  Hooks.on("pf2e.startTurn", (combatant) => {
    if (!on()) return;
    retick(combatant).catch((err) => error("Cases recochées au début du tour", err));
  });
  Hooks.on("createItem", (item, options, userId) => {
    if (userId !== game.user.id || !on() || !isStance(item)) return;
    singleStance(item).catch((err) => error("Une posture à la fois", err));
  });
}
