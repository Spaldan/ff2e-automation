// =====================================================================================
//  (1.2.41) Fiches reprises du système Pathfinder 2e installé.
//  Remarque du 20/12/2026 : « il y a enormement de dons que ff2e a enleve au figther, rajoute les a nouveau ».
//
//  Le module ne contient aucun texte du système PF2e (LICENSE.txt, point 4). Les dons du Fighter de PF2e remis au Fighter de FF2e sont donc
//  livrés sans leur texte ni leurs règles : nom, niveau, traits, coût, prérequis et l'adresse du don dans le système
//  (flags.ff2e-automation.pf2eSource = { uuid, relink }). À l'installation du contenu, le texte et les règles sont copiés depuis le système
//  installé sur le serveur ; « relink » remplace, dans ce texte, les liens vers d'autres dons de PF2e par les fiches FF2e du Fighter.
//  Si le don n'existe plus dans le système (identifiant changé par une mise à jour de PF2e), la fiche garde sa note de renvoi.
// =====================================================================================
import { MODULE_ID, warn } from "./const.mjs";

export const SOURCE_FLAG = "pf2eSource";
const FALLBACK = /\s*<p class="ff2e-note"><strong>Text\.<\/strong>[\s\S]*?<\/p>/;
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** Texte et règles du don du système posés sur la fiche à créer. Pure : `source` est l'objet du don (toObject) ou null. */
export function mergeFromSystem(data, source) {
  const cfg = data?.flags?.[MODULE_ID]?.[SOURCE_FLAG];
  if (!cfg || !source?.system) return data;
  const s = source.system;
  let text = String(s.description?.value ?? "");
  if (!text.trim()) return data;
  for (const [id, uuid] of Object.entries(cfg.relink ?? {})) text = text.split(`Compendium.pf2e.feats-srd.Item.${id}`).join(uuid);
  const own = String(data.system?.description?.value ?? "").replace(FALLBACK, "").trim();
  data.system.description = { ...(data.system.description ?? {}), value: text + (own ? "\n" + own : "") };
  data.system.rules = clone(s.rules ?? []);
  for (const k of ["selfEffect", "frequency", "subfeatures"]) if (s[k] !== undefined && s[k] !== null) data.system[k] = clone(s[k]);
  data.flags[MODULE_ID][SOURCE_FLAG] = { ...cfg, found: true };
  return data;
}

/** Complète la fiche depuis le système installé (sans effet sur les autres fiches). */
export async function fromSystem(data) {
  const cfg = data?.flags?.[MODULE_ID]?.[SOURCE_FLAG];
  if (!cfg?.uuid) return data;
  try {
    const doc = await fromUuid(cfg.uuid);
    if (!doc) warn(`${data.name} : don absent du système PF2e (${cfg.uuid}), la fiche garde sa note de renvoi`);
    return mergeFromSystem(data, doc ? doc.toObject() : null);
  } catch (err) {
    warn(`${data.name} : texte du système PF2e non repris`, err);
    return data;
  }
}
