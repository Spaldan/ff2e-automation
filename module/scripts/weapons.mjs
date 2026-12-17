// =====================================================================================
//  Armes : munitions personnalisées (armes à feu avancées, chargeurs spéciaux).
//  Les traits « double-dX », « triple-barrel », les groupes « gun-arm » / « power-weapon » sont déclarés
//  dans module.json (réglages Homebrew de PF2e) ; les règles automatiques sont dans les effets prêts à l'emploi.
// =====================================================================================
import { MODULE_ID, loadData, log, warn } from "./const.mjs";

/** Ajoute les types de munitions FF2e à la configuration PF2e (menu « Type de munition » des armes et des munitions). */
export async function registerAmmoTypes() {
  const types = CONFIG.PF2E?.ammoTypes;
  if (!types) return warn("CONFIG.PF2E.ammoTypes introuvable : types de munitions non ajoutés.");
  let cfg;
  try {
    cfg = await loadData("config");
  } catch (err) {
    return warn("config.json illisible", err);
  }
  let n = 0;
  for (const [slug, a] of Object.entries(cfg.ammoTypes ?? {})) {
    if (types[slug]) continue;
    types[slug] = { parent: null, label: a.label, magazine: a.magazine === false ? false : Number(a.magazine), stackGroup: null, weapon: null };
    n++;
  }
  log(`${n} type(s) de munition ajouté(s)`);
}
