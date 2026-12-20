// =====================================================================================
//  (1.2.41) Auras hostiles à jet de sauvegarde : Bane, Malediction.
//  Remarque du 20/12/2026 : « Le sort Malediction (Et probablement Bane) Ne pose pas d'aura sur celui qui l'utilise. »
//
//  PF2e pose l'effet d'une aura sur chaque créature qui y entre, sans jet de sauvegarde. Les effets marqués flags.ff2e-automation.auraSave
//  ({ save, traits }) font donc leur jet dès qu'une aura les pose : contre le DD du sort qui porte l'aura (effet glissé depuis la carte du sort),
//  sinon contre le meilleur DD de classe ou de sort du lanceur. Échec : l'effet garde sa pénalité. Réussite : l'effet reste, sans règle et renommé
//  « saved » — tant qu'il est là, PF2e ne le repose pas et la créature ne relance pas.
//  « …increase the emanation's radius and force enemies in the area that weren't yet affected to attempt another saving throw » : quand le compteur
//  de l'effet porteur (flags.ff2e-automation.auraResave) monte, les effets « saved » de cette aura sont retirés ; PF2e les repose, d'où un nouveau jet.
//  Un effet glissé à la main (sans flags.pf2e.aura) ne lance rien.
// =====================================================================================
import { MODULE_ID, warn } from "./const.mjs";

export const SAVE_FLAG = "auraSave";
export const SAVED_FLAG = "auraSaved";
export const RESAVE_FLAG = "auraResave";
export const SAVED_SUFFIX = " — saved";

/** Le jet est-il réussi (réussite ou réussite critique) ? Pure. */
export function isSaved(degree) {
  return Number.isInteger(degree) && degree >= 2;
}

/** Nom de l'effet d'une créature qui a réussi son jet. Pure. */
export function savedName(name) {
  const s = String(name ?? "");
  return s.endsWith(SAVED_SUFFIX) ? s : s + SAVED_SUFFIX;
}

/** DD du jet : celui du sort qui porte l'aura s'il est connu, sinon le meilleur DD de classe ou de sort du lanceur. Pure. */
export function pickDC(spellDC, classOrSpellDC) {
  for (const v of [spellDC, classOrSpellDC]) if (Number.isFinite(Number(v)) && Number(v) > 0) return Number(v);
  return null;
}

/** L'effet doit-il faire son jet ? (posé par une aura, marqué, pas encore jugé). Pure. */
export function needsSave(flags) {
  const mine = flags?.[MODULE_ID] ?? {};
  return !!mine[SAVE_FLAG]?.save && !!flags?.pf2e?.aura?.origin && mine[SAVED_FLAG] === undefined;
}

/** Effets « saved » d'une aura à retirer quand elle grandit : ids parmi les effets d'un acteur. Pure. */
export function savedToRemove(effects, originUuid, slugs) {
  return (effects ?? []).filter((e) => e?.flags?.[MODULE_ID]?.[SAVED_FLAG] === true && e.flags?.pf2e?.aura?.origin === originUuid
    && slugs.includes(e.flags.pf2e.aura.slug)).map((e) => e.id ?? e._id);
}

/** Slugs des auras portées par un effet. Pure. */
export function auraSlugs(rules) {
  return (rules ?? []).filter((r) => r?.key === "Aura" && r.slug).map((r) => r.slug);
}

async function dcOf(origin, slug) {
  let spellDC = null;
  try {
    const carrier = origin.itemTypes?.effect?.find((e) => auraSlugs(e.system?.rules).includes(slug));
    const uuid = carrier?.system?.context?.origin?.item;
    const spell = uuid ? await fromUuid(uuid) : null;
    spellDC = spell?.spellcasting?.statistic?.dc?.value ?? null;
  } catch (err) {
    warn("Aura : DD du sort non lu", err);
  }
  if (!spellDC) {
    // effet posé sans la carte du sort : le meilleur DD de sort du lanceur, avant son DD de classe
    const dcs = (origin.spellcasting?.contents ?? []).map((e) => Number(e?.statistic?.dc?.value)).filter((v) => Number.isFinite(v) && v > 0);
    if (dcs.length) spellDC = Math.max(...dcs);
  }
  return pickDC(spellDC, origin.system?.attributes?.classOrSpellDC?.value);
}

async function onCreateItem(item, options, userId) {
  try {
    if (userId !== game.userId || item.type !== "effect" || !item.actor || !needsSave(item.flags)) return;
    const cfg = item.flags[MODULE_ID][SAVE_FLAG];
    const aura = item.flags.pf2e.aura;
    const origin = await fromUuid(aura.origin);
    if (!origin) return;
    const dc = await dcOf(origin, aura.slug);
    const statistic = item.actor.saves?.[cfg.save] ?? item.actor.getStatistic?.(cfg.save);
    if (!dc || !statistic) return;
    const roll = await statistic.roll({ dc: { value: dc }, origin, traits: cfg.traits ?? [], extraRollOptions: [`aura:${aura.slug}`], skipDialog: true,
      label: `${item.name.replace(/^Effect: /, "")} — ${statistic.label ?? cfg.save}` });
    const degree = roll?.degreeOfSuccess ?? roll?.options?.degreeOfSuccess;
    if (!Number.isInteger(degree) || !item.actor.items.has(item.id)) return;
    if (isSaved(degree)) await item.update({ name: savedName(item.name), "system.rules": [], [`flags.${MODULE_ID}.${SAVED_FLAG}`]: true });
    else await item.update({ [`flags.${MODULE_ID}.${SAVED_FLAG}`]: false });
  } catch (err) {
    warn("Aura : jet de sauvegarde non fait", err);
  }
}

const lastBadge = new Map();

async function onUpdateItem(item, changes) {
  try {
    const value = changes?.system?.badge?.value;
    if (value === undefined || item.type !== "effect" || !item.actor || !item.flags?.[MODULE_ID]?.[RESAVE_FLAG]) return;
    const before = lastBadge.get(item.uuid);
    lastBadge.set(item.uuid, Number(value));
    if (game.user !== game.users.activeGM) return;                    // le MJ actif seul retire les effets des autres créatures
    if (before !== undefined && Number(value) <= before) return;       // l'aura n'a pas grandi
    const slugs = auraSlugs(item.system?.rules);
    const scene = canvas?.scene;
    if (!slugs.length || !scene) return;
    for (const token of scene.tokens) {
      const actor = token.actor;
      const ids = savedToRemove(actor?.itemTypes?.effect, item.actor.uuid, slugs);
      if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
    }
    scene.checkAuras?.();
  } catch (err) {
    warn("Aura : nouveaux jets non demandés", err);
  }
}

export function registerAuraSaves() {
  Hooks.on("createItem", (item, options, userId) => {
    if (item?.type === "effect" && item.flags?.[MODULE_ID]?.[RESAVE_FLAG]) lastBadge.set(item.uuid, Number(item.system?.badge?.value ?? 1));
    onCreateItem(item, options, userId);
  });
  Hooks.on("updateItem", onUpdateItem);
}
