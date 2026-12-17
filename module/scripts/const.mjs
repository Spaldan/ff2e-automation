export const MODULE_ID = "ff2e-automation";

/** Adresse de base des images de matéria (modifiable dans les réglages du module). */
export const DEFAULT_MATERIA_IMG_BASE = "https://assets.forge-vtt.com/62f6bd723bdaf6241cbb1e7a/worlds/Final%20Fantasy/MISC/Images%20d'items/";

export const log = (...a) => console.log(`${MODULE_ID} |`, ...a);
export const warn = (...a) => console.warn(`${MODULE_ID} |`, ...a);
export const error = (...a) => console.error(`${MODULE_ID} |`, ...a);

/** Charge un fichier JSON du module (données générées). */
export async function loadData(name) {
  const url = foundry.utils.getRoute(`modules/${MODULE_ID}/data/${name}.json`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Fichier introuvable : ${url} (${res.status})`);
  return res.json();
}

export const moduleVersion = () => game.modules.get(MODULE_ID)?.version ?? "0";
