// =====================================================================================
//  Manifestations du Thaumaturge (1.1.38).
//  Les tours de magie astraux (« Empowered - … », « Astral - … ») ont une variante « Manifestation » (flags.ff2e-automation.manifestationOverlays).
//  Quand le joueur choisit cette variante sur la carte du sort, 1 point de focalisation est dépensé ; s'il revient à l'autre variante, le point est rendu.
//  Sans point disponible : un avertissement, la carte reste telle quelle (le MJ tranche).
// =====================================================================================
import { MODULE_ID, warn } from "./const.mjs";

/** Que faire pour ce message ? "pay" | "refund" | null. Pure, testée sans Foundry. */
export function manifestationStep(overlayIds, manifestationIds, paid) {
  if (!Array.isArray(manifestationIds) || !manifestationIds.length) return null;
  const active = (overlayIds ?? []).some((id) => manifestationIds.includes(id));
  if (active && !paid) return "pay";
  if (!active && paid) return "refund";
  return null;
}

async function onUpdateChatMessage(message, changes, options, userId) {
  try {
    if (userId !== game.user.id) return;
    if (!("content" in changes) && !foundry.utils.hasProperty(changes, "flags.pf2e.origin")) return;
    const origin = message.flags?.pf2e?.origin;
    if (origin?.type !== "spell" || !origin.uuid) return;
    const item = fromUuidSync(origin.uuid);
    const actor = item?.actor;
    const ids = item?.flags?.[MODULE_ID]?.manifestationOverlays;
    if (!actor || !ids) return;
    const paid = !!message.flags?.[MODULE_ID]?.manifestPaid;
    const step = manifestationStep(origin.variant?.overlays, ids, paid);
    if (!step) return;
    const focus = actor.system?.resources?.focus;
    if (!focus) return;
    if (step === "pay") {
      if (Number(focus.value ?? 0) < 1) {
        ui.notifications?.warn(`${actor.name}: no Focus Point left to manifest ${item.name}.`);
        return;
      }
      await actor.update({ "system.resources.focus.value": focus.value - 1 });
      await message.setFlag(MODULE_ID, "manifestPaid", true);
      ui.notifications?.info(`${actor.name}: 1 Focus Point spent (Manifestation).`);
    } else {
      await actor.update({ "system.resources.focus.value": Math.min(Number(focus.max ?? 0), Number(focus.value ?? 0) + 1) });
      await message.unsetFlag(MODULE_ID, "manifestPaid");
      ui.notifications?.info(`${actor.name}: Focus Point given back (Manifestation cancelled).`);
    }
  } catch (err) {
    warn("Manifestation", err);
  }
}

export function registerManifestation() {
  Hooks.on("updateChatMessage", onUpdateChatMessage);
}
