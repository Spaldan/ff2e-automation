// =====================================================================================
//  Dons partagés entre plusieurs classes (1.1.38).
//  Un don commun à plusieurs classes (Reach Spell, Quick Draw…) n'existe qu'en UNE fiche dans le compendium ; elle porte le trait de chaque classe
//  (« flags.ff2e-automation.classTraits ») pour être trouvée par le navigateur de dons de chacune.
//  (1.1.39) Même chose pour les dons d'ascendance partagés (« ancestryTraits » : Natural Ambition, Hyur et Chocokin).
//  Quand le don est posé sur un personnage, seul le trait de SA classe / de SON ascendance reste affiché ; à défaut, celui des classes dont il a la dédicace
//  (« <Classe> Dedication ») ; si rien ne correspond, la fiche garde tous ses traits.
// =====================================================================================
import { MODULE_ID, warn } from "./const.mjs";

const sluggify = (s) => game.pf2e?.system?.sluggify?.(s) ?? String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * Traits à garder pour ce personnage.
 * @param {string[]} traits       traits de la fiche
 * @param {string[]} classTraits  traits de classe de la fiche (drapeau)
 * @param {string|null} classSlug classe du personnage
 * @param {string[]} featSlugs    slugs des dons du personnage (pour les dédicaces)
 * @returns {string[]|null} nouvelle liste, ou null si rien ne change
 */
export function traitsFor(traits, classTraits, classSlug, featSlugs = []) {
  if (!Array.isArray(traits) || !Array.isArray(classTraits) || classTraits.length < 2) return null;
  let keep = classTraits.filter((t) => t === classSlug);
  if (!keep.length) keep = classTraits.filter((t) => featSlugs.includes(`${t}-dedication`));
  if (!keep.length) return null;
  const out = traits.filter((t) => !classTraits.includes(t) || keep.includes(t));
  return out.length === traits.length ? null : out;
}

function onPreCreateItem(item) {
  try {
    if (item.type !== "feat") return;
    const actor = item.parent;
    if (!actor || actor.documentName !== "Actor" || actor.type !== "character") return;
    const flags = item.flags?.[MODULE_ID] ?? {};
    let traits = item._source.system?.traits?.value;
    let changed = false;
    // dons de classe : trait de la classe du personnage, sinon de ses dédicaces
    if (Array.isArray(flags.classTraits)) {
      const classSlug = actor.class?.slug ?? (actor.class?.name ? sluggify(actor.class.name) : null);
      const featSlugs = actor.items.filter((i) => i.type === "feat").map((i) => i.slug ?? sluggify(i.name));
      const out = traitsFor(traits, flags.classTraits, classSlug, featSlugs);
      if (out) { traits = out; changed = true; }
    }
    // (1.1.39) dons d'ascendance : trait de l'ascendance du personnage
    if (Array.isArray(flags.ancestryTraits)) {
      const ancestrySlug = actor.ancestry?.slug ?? (actor.ancestry?.name ? sluggify(actor.ancestry.name) : null);
      const out = traitsFor(traits, flags.ancestryTraits, ancestrySlug, []);
      if (out) { traits = out; changed = true; }
    }
    if (changed) item.updateSource({ "system.traits.value": traits });
  } catch (err) {
    warn("Dons partagés", err);
  }
}

export function registerSharedFeats() {
  Hooks.on("preCreateItem", onPreCreateItem);
}
