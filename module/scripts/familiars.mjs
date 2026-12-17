import { MODULE_ID } from "./const.mjs";

/**
 * (1.1.16) Familiers spécifiques (Eos, Selene, Mogling, Support Pod) : leurs capacités accordées (« Granted Abilities », capacités de familier de PF2e)
 * sont listées dans flags.ff2e-automation.grantedAbilities (UUID). Vu en jeu : le GrantItem de la fiche « <Nom> (Specific Familiar) » ne s'exécute pas quand
 * l'acteur entier est tiré du compendium (ses objets sont créés avec lui) : on ajoute ici celles qui manquent, une seule fois.
 */
export function missingAbilities(actor, uuids) {
  const have = new Set(actor.items.map((i) => i._stats?.compendiumSource ?? i.flags?.core?.sourceId).filter(Boolean));
  const names = new Set(actor.items.map((i) => i.name));
  return uuids.filter((u) => !have.has(u)).filter((u) => !names.has(globalThis.fromUuidSync?.(u)?.name));
}

export function registerFamiliarGrants() {
  Hooks.on("createActor", async (actor, options, userId) => {
    if (userId !== game.user.id || actor.type !== "familiar") return;
    const uuids = actor.flags?.[MODULE_ID]?.grantedAbilities ?? [];
    if (!uuids.length) return;
    const docs = [];
    for (const u of missingAbilities(actor, uuids)) {
      const d = await fromUuid(u);
      if (d) docs.push(foundry.utils.mergeObject(d.toObject(), { "_stats.compendiumSource": u }));
    }
    if (docs.length) await actor.createEmbeddedDocuments("Item", docs);
  });
}
