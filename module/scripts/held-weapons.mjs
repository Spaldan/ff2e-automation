// (1.2.63) Ce que le personnage tient en main, mis à la disposition des règles des fiches.
//
// Les règles de PF2e savent combien de mains sont libres (« hands-free:N ») mais pas combien d'armes sont tenues, ni si l'une d'elles a un trait
// « de naissance ». Deux règles du Viper en ont besoin :
//   - Envenom Fangs : « If you're wielding two weapons, you can apply one dose of poison to each » — la question « seconde arme ? » ne doit
//     apparaître que s'il y a deux armes en main (avec une seule arme, la fenêtre était vide et la fermer désactivait tout l'effet) ;
//   - Snake Scales : « If any weapon you wield already has the Parry trait, increase the value of the circumstance bonus to AC to +2 » — le don
//     donne lui-même le trait Parry à toutes les armes, il faut donc regarder le trait écrit sur la fiche de l'arme, pas le trait calculé.
//
// Options posées sur le personnage (utilisables dans le prédicat de n'importe quelle règle) :
//   held-weapons:<n>            nombre d'armes tenues en main (0, 1, 2…)
//   held-weapons:two-or-more    au moins deux armes tenues
//   held-weapons:native-parry   une arme tenue a le trait Parry sur sa propre fiche (pas donné par un don)

import { addSyntheticsInjector } from "./mystic.mjs";

/**
 * Ce qu'il faut savoir d'une arme. Pure.
 * @param {object} weapon  objet PF2e (ou objet simple de même forme, pour les tests)
 */
export const heldView = (weapon) => ({
  held: weapon?.system?.equipped?.carryType === "held" && (Number(weapon.system.equipped.handsHeld ?? 0) || 0) >= 1,
  category: weapon?.system?.category ?? null,
  // traits écrits sur la fiche de l'arme : pour une arme à deux formes, ce sont ceux de la forme en main (« Change form » les échange)
  sourceTraits: [...(weapon?._source?.system?.traits?.value ?? weapon?.system?.traits?.value ?? [])],
});

/**
 * Bilan des armes tenues. Pure. Les attaques à mains nues (catégorie « unarmed » : poings, handwraps) ne sont pas des armes tenues.
 * @param {{held: boolean, category: string|null, sourceTraits: string[]}[]} views
 * @returns {{count: number, nativeParry: boolean}}
 */
export function heldWeaponFacts(views) {
  const held = (views ?? []).filter((v) => v?.held && v.category !== "unarmed");
  return { count: held.length, nativeParry: held.some((v) => (v.sourceTraits ?? []).includes("parry")) };
}

/** Options à poser d'après le bilan. Pure. */
export function heldWeaponOptions(facts) {
  const options = [`held-weapons:${facts.count}`];
  if (facts.count >= 2) options.push("held-weapons:two-or-more");
  if (facts.nativeParry) options.push("held-weapons:native-parry");
  return options;
}

/** Pose les options sur le personnage (appelé à chaque préparation de sa fiche, juste après les règles des fiches). */
export function injectHeldWeapons(actor) {
  const all = actor?.flags?.pf2e?.rollOptions?.all;
  if (!all) return false;
  const facts = heldWeaponFacts((actor.itemTypes?.weapon ?? []).map(heldView));
  for (const option of heldWeaponOptions(facts)) all[option] = true;
  return true;
}

export function registerHeldWeapons() {
  addSyntheticsInjector(injectHeldWeapons);
}
