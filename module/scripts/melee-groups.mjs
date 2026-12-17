// (1.1.123) Groupe « gun-arm » de l'usage au corps à corps des armes combinées (Revolver / Assault / Legion Gunblade, Punching Pistols).
//
// Question de l'utilisateur (05/12/2026) : « Pourquoi l'attaque en mêlée de la gunarm est seulement experte alors que la distance est
// master ? ». Vu en jeu : la fiche d'arme de PF2e remplit le menu « groupe » de l'usage au corps à corps avec CONFIG.PF2E.meleeWeaponGroups
// seulement (les groupes ajoutés par les réglages Homebrew n'y sont pas). « gun-arm » n'y étant pas, le menu affiche « Axe » et, dès que la
// fiche est enregistrée (rune ajoutée, fermeture…), le groupe devient « axe » : la Frappe au corps à corps ne correspond plus à la maîtrise
// « Gunner Weapons » (groupes firearm / gun-arm / crossbow) et retombe sur « Martial Weapons ».
// Correctif : le groupe est déclaré comme groupe de corps à corps (le menu le garde), et les armes déjà touchées sont réparées au démarrage.

import { log, warn } from "./const.mjs";

/** Groupes FF2e utilisés par l'usage au corps à corps d'une arme combinée du module. */
export const FF2E_MELEE_GROUPS = { "gun-arm": "Gun Arm" };
/** Groupe que le menu de PF2e met à la place (1re option, ordre alphabétique) quand le vrai groupe manque. */
const RESET_VALUE = "axe";

export function registerMeleeGroups() {
  const melee = CONFIG.PF2E?.meleeWeaponGroups;
  if (!melee) return;
  for (const [g, label] of Object.entries(FF2E_MELEE_GROUPS)) {
    if (!melee[g]) melee[g] = CONFIG.PF2E.weaponGroups?.[g] ?? label;
  }
}

/** Groupe attendu pour une arme du monde (compendium d'origine, sinon même nom qu'une arme combinée du module), ou null. */
export function expectedMeleeGroup(weapon, byUuid, byName) {
  const src = weapon?._stats?.compendiumSource ?? weapon?.flags?.core?.sourceId ?? null;
  return (src && byUuid.get(src)) ?? byName.get(weapon?.name) ?? null;
}

/** Faut-il réparer ? Seulement la trace laissée par le menu (« axe » ou vide) : un groupe choisi exprès reste. */
export function needsRepair(current, expected) {
  return !!expected && current !== expected && (!current || current === RESET_VALUE);
}

export async function repairMeleeGroups() {
  if (!game.user?.isGM) return 0;
  const pack = game.packs.get("world.ff2e-equipment");
  if (!pack) return 0;
  const index = await pack.getIndex({ fields: ["system.meleeUsage.group", "type"] });
  const byUuid = new Map(), byName = new Map();
  for (const e of index) {
    const g = e.system?.meleeUsage?.group;
    if (e.type !== "weapon" || !(g in FF2E_MELEE_GROUPS)) continue;
    byUuid.set(e.uuid ?? `Compendium.world.ff2e-equipment.Item.${e._id}`, g);
    byName.set(e.name, g);
  }
  if (!byName.size) return 0;
  const owners = [...game.actors, ...game.scenes.contents.flatMap((s) => s.tokens.contents.filter((t) => !t.actorLink && t.actor).map((t) => t.actor))];
  const target = (item) => {
    if (item?.type !== "weapon" || !item.system?.meleeUsage) return null;
    const want = expectedMeleeGroup(item, byUuid, byName);
    return needsRepair(item._source.system.meleeUsage?.group, want) ? want : null;
  };
  let repaired = 0;
  try {
    for (const item of game.items) {
      const g = target(item);
      if (!g) continue;
      await item.update({ "system.meleeUsage.group": g });
      repaired++;
    }
    for (const actor of owners) {
      const ups = actor.items.map((i) => [i, target(i)]).filter(([, g]) => g).map(([i, g]) => ({ _id: i.id, "system.meleeUsage.group": g }));
      if (!ups.length) continue;
      await actor.updateEmbeddedDocuments("Item", ups);
      repaired += ups.length;
    }
  } catch (err) {
    warn("Groupe gun-arm : réparation incomplète", err);
  }
  if (repaired) log(`Groupe « gun-arm » rendu à l'usage au corps à corps de ${repaired} arme(s)`);
  return repaired;
}
