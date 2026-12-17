// (1.2.1) Kingsglaive : le Royal Arm et le King's Sigil.
//
// Document : « you can inscribe fundamental and property runes onto [the sigil] as if it were a weapon; all runes on your sigil apply to your Royal Arm
// whenever it is manifested ». Le sigil est une fiche d'arme (seules les armes ont des cases de runes) qui ne donne pas de Frappe ; toute arme marquée
// « royal-arm » (fiches des formes du Royal Arm, Frappe « phantom blade » d'Armiger Unleashed) reprend ses runes le temps de la préparation des données :
// rien n'est enregistré, et un changement de rune sur le sigil vaut aussitôt pour toutes les formes.
//
// Perfect Barrier : « Whenever you spend a Focus Point […] you gain temporary Hit Points equal to your character level until the start of your next turn » :
// quand la réserve de focalisation baisse, l'effet indiqué par la fiche (flags.ff2e-automation.onFocusSpent) est posé sur le personnage.

import { MODULE_ID, warn } from "./const.mjs";

export const ROYAL_TAG = "royal-arm";
/** Frappes de règle (Strike) du Royal Arm : une règle Strike n'admet pas d'étiquette libre, elles sont reconnues par leur slug. */
export const ROYAL_SLUGS = ["phantom-blade"];
export const SIGIL_FLAG = "kingsSigil";

/** Runes du sigil d'une liste d'objets (données d'origine), ou null sans sigil. Pure. */
export function sigilRunes(items) {
  for (const i of items ?? []) {
    if (i?.type !== "weapon" || !i.flags?.[MODULE_ID]?.[SIGIL_FLAG]) continue;
    const r = i._source?.system?.runes ?? i.system?.runes;
    if (!r) return null;
    return { potency: Number(r.potency ?? 0), striking: Number(r.striking ?? 0), property: [...(r.property ?? [])] };
  }
  return null;
}

/** L'arme est-elle une forme du Royal Arm (et pas le sigil lui-même) ? Pure. */
export function isRoyalArm(weapon) {
  const tags = weapon?.system?.traits?.otherTags ?? weapon?._source?.system?.traits?.otherTags ?? [];
  const slug = weapon?.system?.slug ?? weapon?._source?.system?.slug ?? null;
  return ((Array.isArray(tags) && tags.includes(ROYAL_TAG)) || ROYAL_SLUGS.includes(slug)) && !weapon?.flags?.[MODULE_ID]?.[SIGIL_FLAG];
}

/** Le point de focalisation a-t-il été dépensé ? Pure. */
export function focusSpent(before, after) {
  return Number.isFinite(before) && Number.isFinite(after) && after < before;
}

function patchRoyalArms() {
  const proto = CONFIG.PF2E?.Item?.documentClasses?.weapon?.prototype;
  if (!proto || proto.__ff2eRoyalArm) return;
  const original = proto.prepareBaseData;
  proto.prepareBaseData = function () {
    try {
      if (this.actor && isRoyalArm(this)) {
        const runes = sigilRunes(this.actor.items);
        if (runes) this.system.runes = runes;
      }
    } catch (err) {
      warn("Royal Arm : runes du sigil non reprises", err);
    }
    return original.call(this);
  };
  proto.__ff2eRoyalArm = true;
}

export function registerRoyalArm() {
  patchRoyalArms();
  Hooks.on("preUpdateActor", (actor, changed, options) => {
    if (changed?.system?.resources?.focus?.value === undefined) return;
    options.ff2eFocusBefore = Number(actor.system?.resources?.focus?.value);
  });
  Hooks.on("updateActor", async (actor, changed, options, userId) => {
    if (userId !== game.userId) return;
    const after = changed?.system?.resources?.focus?.value;
    if (after === undefined || !focusSpent(options?.ff2eFocusBefore, Number(after))) return;
    try {
      for (const item of actor.items) {
        const uuid = item.flags?.[MODULE_ID]?.onFocusSpent;
        if (!uuid) continue;
        const source = await fromUuid(uuid);
        if (!source) continue;
        // l'effet déjà posé (même source, ou même nom : vu en jeu, la source n'est pas notée sur une copie faite par toObject) est remplacé
        const old = actor.items.filter((i) => i.type === "effect" && ((i._stats?.compendiumSource ?? i.flags?.core?.sourceId) === uuid || i.name === source.name)).map((i) => i.id);
        if (old.length) await actor.deleteEmbeddedDocuments("Item", old);
        const data = source.toObject();
        data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
        await actor.createEmbeddedDocuments("Item", [data]);
      }
    } catch (err) {
      warn("Perfect Barrier : effet non posé", err);
    }
  });
}
