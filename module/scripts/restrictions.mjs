// =====================================================================================
//  Sorts réservés à leur classe.
//  Les sorts de classe (marqués « restrictTo » dans les données : sorts AMP de l'Engineer, sorts de focus du Dragoon, du Samurai…) ne peuvent pas être
//  ajoutés à la fiche d'un personnage d'une autre classe :
//    - classe identique -> autorisé ;
//    - sorts AMP de l'Engineer (« restrictStrict ») : la classe seule compte (« uniquement Engineer ») ;
//    - autres sorts de classe : l'archétype « <Classe> Dedication » suffit aussi ;
//    - (1.1.38) « restrictSlugs » : il faut avoir une fiche portant l'un de ces slugs (ordre du Thaumaturge pour ses sorts « Empowered - … ») ;
//    - un sort donné par une règle d'un objet (GrantItem) n'est jamais bloqué ;
//    - réglage du monde « Sorts réservés à leur classe » : Désactivé / Engineer seulement / Toutes les classes (par défaut).
//  Seules les fiches de personnage sont contrôlées (le bestiaire et les PNJ restent libres).
// =====================================================================================
import { MODULE_ID, warn } from "./const.mjs";

export const SETTING = "restrictSpells";
const flagsOf = (doc) => doc?.flags?.[MODULE_ID] ?? {};

/**
 * Le sort peut-il être ajouté à ce personnage ?
 * @param {object[]} items  objets déjà présents sur la fiche (type, name)
 * @param {object} spellFlags drapeaux FF2e du sort ({restrictTo, restrictStrict})
 * @param {string} mode "off" | "engineer" | "all"
 */
export function spellAllowed(items, spellFlags, mode = "all") {
  const cls = spellFlags?.restrictTo;
  if (!cls || mode === "off") return true;
  if (mode === "engineer" && cls !== "Engineer") return true;
  // (1.1.38) sort réservé à ceux qui ont une capacité précise (« Empowered - … » du Thaumaturge : le bon ordre) : restrictSlugs = slugs de fiches
  if (Array.isArray(spellFlags.restrictSlugs) && spellFlags.restrictSlugs.length) {
    const slugOf = (i) => i.slug ?? i.system?.slug ?? String(i.name ?? "").toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return items.some((i) => spellFlags.restrictSlugs.includes(slugOf(i)));
  }
  const has = (type, name) => items.some((i) => i.type === type && i.name === name);
  if (has("class", cls)) return true;
  if (!spellFlags.restrictStrict && has("feat", `${cls} Dedication`)) return true;
  return false;
}

export function blockedMessage(actorName, spellName, spellFlags) {
  const cls = spellFlags.restrictLabel ?? spellFlags.restrictTo;
  return game.i18n.format(spellFlags.restrictStrict ? "FF2e.Restrict.BlockedStrict" : "FF2e.Restrict.Blocked", { actor: actorName, spell: spellName, cls });
}

function onPreCreateItem(item, data) {
  try {
    if (item.type !== "spell") return;
    const actor = item.parent;
    if (!actor || actor.documentName !== "Actor" || actor.type !== "character") return;
    const f = flagsOf(item);
    if (!f.restrictTo) return;
    if (item.flags?.pf2e?.grantedBy || data?.flags?.pf2e?.grantedBy) return;       // donné par une règle : jamais bloqué
    const mode = game.settings.get(MODULE_ID, SETTING);
    const items = [...(actor.items?.contents ?? actor.items ?? [])];
    if (spellAllowed(items, f, mode)) return;
    ui.notifications?.warn(blockedMessage(actor.name, item.name, f));
    return false;
  } catch (err) {
    warn("Restriction des sorts de classe", err);
  }
}

export function registerRestrictionSettings() {
  game.settings.register(MODULE_ID, SETTING, {
    name: "FF2e.Settings.RestrictSpells.Name",
    hint: "FF2e.Settings.RestrictSpells.Hint",
    scope: "world",
    config: true,
    type: String,
    choices: { all: "FF2e.Settings.RestrictSpells.All", engineer: "FF2e.Settings.RestrictSpells.Engineer", off: "FF2e.Settings.RestrictSpells.Off" },
    default: "all",
  });
}

export function registerRestrictionHooks() {
  Hooks.on("preCreateItem", onPreCreateItem);
}
