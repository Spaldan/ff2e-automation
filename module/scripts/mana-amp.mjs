// (1.2.32) Trait d'arme « ManaAmp » (demande du 16/12/2026, pour faire des bâtons de magie) :
//   « While you hold this weapon in two hands, you add the item bonus of its Heaven's Eye materia to your spell attack rolls and
//     your spell DCs. »
// Heaven's Eye est la matéria qui tient la place de la rune de puissance de PF2e (system.runes.potency : +1 à +4).
// Comme pour le trait Mystic, PF2e n'a pas de point d'entrée pour les règles d'un trait : le bonus est ajouté aux « synthetics » du
// personnage juste après les règles de ses fiches (scripts/mystic.mjs, addSyntheticsInjector), donc avant le calcul de ses
// statistiques d'incantation. Le sélecteur « spell-attack-dc » est le domaine commun aux jets d'attaque de sort et aux DD de sort de
// toutes les entrées de sorts (PF2e, item/spellcasting-entry/document.ts).
import { addSyntheticsInjector } from "./mystic.mjs";

export const MANA_AMP_TRAIT = "mana-amp";
export const MANA_AMP_SELECTOR = "spell-attack-dc";

/**
 * L'arme qui donne le bonus : celle qui porte le trait, est tenue à DEUX mains et a la plus forte matéria Heaven's Eye.
 * Vue d'une arme : { name, traits, handsHeld, potency }. Renvoie { bonus, name } ou null (aucun bonus).
 */
export function manaAmpSource(weapons) {
  let best = null;
  for (const w of weapons ?? []) {
    if (!(w?.traits ?? []).includes(MANA_AMP_TRAIT) || Number(w.handsHeld) !== 2) continue;
    const bonus = Math.floor(Number(w.potency) || 0);
    if (bonus > 0 && (!best || bonus > best.bonus)) best = { bonus, name: w.name ?? "" };
  }
  return best;
}

const viewOf = (w) => ({
  name: w.name,
  traits: [...(w.system?.traits?.value ?? [])],
  handsHeld: w.handsHeld ?? (w.system?.equipped?.carryType === "held" ? (w.system.equipped.handsHeld ?? 1) : 0),
  potency: w.system?.runes?.potency ?? 0,
});

/** Ajoute le bonus d'objet aux jets d'attaque de sort et aux DD de sort du personnage (appelé avant le calcul de ses statistiques). */
export function injectManaAmp(actor) {
  const syn = actor?.synthetics;
  const Modifier = game.pf2e?.Modifier;
  if (!syn?.modifiers || !Modifier) return false;
  const source = manaAmpSource((actor.itemTypes?.weapon ?? []).map(viewOf));
  if (!source) return false;
  const rollOptions = actor.flags?.pf2e?.rollOptions?.all;
  if (rollOptions) rollOptions["mana-amp"] = true;        // pour une règle qui voudrait s'en servir (prédicat « mana-amp »)
  (syn.modifiers[MANA_AMP_SELECTOR] ??= []).push((params = {}) => {
    const modifier = new Modifier({ slug: "mana-amp", label: `ManaAmp (${source.name})`, modifier: source.bonus, type: "item" });
    if (params.test) modifier.test(params.test);
    return modifier;
  });
  return true;
}

export function registerManaAmp() {
  addSyntheticsInjector(injectManaAmp);
}
