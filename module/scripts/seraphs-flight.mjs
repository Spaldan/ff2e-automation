import { MODULE_ID } from "./const.mjs";

/**
 * (1.1.7) Limit Break « Seraph’s Flight » : « When you would be affected by a negative condition, automatically counteract the negative
 * condition and reduce the value of Seraph’s Flight by 1. »
 * Quand un état négatif va être ajouté à une créature qui porte l'effet « Effect: Seraph’s Flight (Limit Level N) » avec un compteur > 0,
 * l'état n'est pas créé, le compteur baisse de 1 (l'effet est retiré à 0) et un message le dit dans la discussion.
 */
const NOT_NEGATIVE = new Set([
  "quickened", "concealed", "invisible", "hidden", "undetected", "unnoticed", "observed",
  "friendly", "helpful", "indifferent", "unfriendly", "hostile",
]);

export const isSeraphsFlight = (item) => item?.type === "effect" && (/^effect-seraphs-flight/.test(item.slug ?? "") || /Seraph[’']s Flight/.test(item.name ?? ""));

export function registerSeraphsFlight() {
  Hooks.on("preCreateItem", (item, data, options, userId) => {
    if (userId !== game.user.id || item?.type !== "condition") return;
    const actor = item.parent;
    if (!actor?.itemTypes) return;
    const slug = item.slug ?? data?.system?.slug;
    if (!slug || NOT_NEGATIVE.has(slug)) return;
    const fx = actor.itemTypes.effect.find((e) => isSeraphsFlight(e) && (e.system?.badge?.value ?? 0) > 0);
    if (!fx) return;
    const v = fx.system.badge.value;
    const p = v - 1 <= 0 ? fx.delete() : fx.update({ "system.badge.value": v - 1 });
    Promise.resolve(p).catch((err) => console.error(`${MODULE_ID} | Seraph’s Flight`, err));
    ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<p><strong>Seraph’s Flight</strong> : l'état <strong>${item.name}</strong> est contré automatiquement (Seraph’s Flight ${v} → ${v - 1}${v - 1 <= 0 ? ", effet retiré" : ""}).</p>`,
    });
    return false;
  });
}
