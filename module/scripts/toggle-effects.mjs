// (1.2.19) Case qui pose un effet : une fiche peut porter flags.ff2e-automation.toggleEffects = [{ option, uuid }].
// Quand la case « option » de cette fiche passe de décochée à cochée, l'effet « uuid » est posé sur le personnage
// (l'ancien exemplaire est remplacé). Premier usage : la case Conflux des styles du Sword Saint (Duelist : points de vie
// temporaires ; Ironbreaker ; Mystic Ranger) — avant, il fallait glisser l'effet à la main.
import { MODULE_ID, error } from "./const.mjs";

const isOn = (rules, option) => (rules ?? []).some((r) => r?.key === "RollOption" && r.option === option && r.value === true);

/** Effets à poser : cases de « defs » décochées dans oldRules et cochées dans newRules. */
export function togglesTurnedOn(defs, oldRules, newRules) {
  return (defs ?? []).filter((d) => d?.option && d?.uuid && !isOn(oldRules, d.option) && isOn(newRules, d.option)).map((d) => d.uuid);
}

async function putEffect(actor, uuid) {
  const source = await fromUuid(uuid);
  if (!source) return;
  const old = actor.items.filter((i) => i.type === "effect" && ((i._stats?.compendiumSource ?? i.flags?.core?.sourceId) === uuid || i.name === source.name));
  if (old.length) await actor.deleteEmbeddedDocuments("Item", old.map((i) => i.id));
  const data = source.toObject();
  delete data._id;
  data._stats = { ...(data._stats ?? {}), compendiumSource: uuid };
  await actor.createEmbeddedDocuments("Item", [data]);
}

export function registerToggleEffects() {
  Hooks.on("preUpdateItem", (item, changes, options) => {
    const defs = item.flags?.[MODULE_ID]?.toggleEffects;
    const next = changes?.system?.rules;
    if (!defs?.length || !Array.isArray(next) || !item.actor) return;
    const on = togglesTurnedOn(defs, item._source?.system?.rules, next);
    if (on.length) options.ff2eToggleOn = on;
  });
  Hooks.on("updateItem", (item, changes, options, userId) => {
    if (userId !== game.user.id || !options?.ff2eToggleOn?.length || !item.actor) return;
    let enabled = true;
    try {
      enabled = game.settings.get(MODULE_ID, "quickEffects") !== false;
    } catch (err) {
      enabled = true;
    }
    if (!enabled) return;
    (async () => {
      for (const uuid of options.ff2eToggleOn) await putEffect(item.actor, uuid);
    })().catch((err) => error("Effet posé par une case", err));
  });
}
