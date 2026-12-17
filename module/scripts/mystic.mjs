// (1.2.23) Trait d'arme « Mystic » : ses règles viennent du TRAIT lui-même, plus d'une fiche « Mystic Weapons » donnée à tout le monde.
//
//   « This weapon uses magical power to attack, rather than brute strength. You must use your Intelligence modifier instead of your
//     Strength modifier on attack rolls using this weapon. If you have access to spellcasting from a magical tradition, you may instead
//     use the attribute modifier that you use to determine your spell DC or spell attack rolls. Additionally, you may add half the
//     modifier you use to determine your attack roll to the weapon's damage. Finally, the weapon counts as having the Magical tag for
//     overcoming resistance. »
//
// Toute Frappe d'un personnage dont l'arme porte le trait « ff2e-mystic » (posé sur l'arme, ou donné par une capacité : Misted Edge,
// Runic Weapons…) :
//   - attaque : la Force et la Dextérité sont retirées, l'attribut mystique est ajouté ;
//   - dégâts : la Force est retirée, la moitié de l'attribut est ajoutée (l'attribut entier quand une capacité ou l'arme le dit) ;
//   - l'arme compte comme magique.
// Attribut : celui qu'une capacité impose (option « ff2e-mystic-forced:<attribut> » : Lightning Stab = Charisme), sinon celui choisi
// sur la fiche de l'arme, sinon le meilleur de l'Intelligence et des attributs d'incantation du personnage.
// Dégâts entiers : option « ff2e-mystic-full » (toutes les armes mystiques), « ff2e-mystic-full:melee », « :thrown », « :propulsive »
// (seulement ces Frappes), ou réglage de l'arme.
//
// PF2e n'a pas de point d'entrée pour les règles d'un trait : les modificateurs sont ajoutés aux « synthetics » du personnage juste
// après ceux des règles de ses fiches (prepareSynthetics) et avant le calcul de ses Frappes, comme le ferait une règle
// FlatModifier / AdjustModifier / AdjustStrike.
import { MODULE_ID, log, error } from "./const.mjs";

export const MYSTIC_TRAIT = "ff2e-mystic";
export const MYSTIC_OPTION = `item:trait:${MYSTIC_TRAIT}`;
export const ATTRIBUTES = ["str", "dex", "con", "int", "wis", "cha"];
export const LEGACY_SLUG = "mystic-weapons";          // ancienne fiche d'aide (1.1.34 à 1.2.22), retirée des personnages

/** Les Frappes qui ajoutent l'attribut entier aux dégâts (prédicat PF2e). */
export const FULL_PREDICATE = {
  or: [
    "ff2e-mystic-full",
    { and: ["ff2e-mystic-full:melee", "item:melee"] },
    { and: ["ff2e-mystic-full:thrown", "item:thrown"] },
    { and: ["ff2e-mystic-full:propulsive", "item:trait:propulsive"] },
  ],
};

/** Attribut imposé par une capacité, lu dans les options de jet du personnage ; null s'il n'y en a pas. */
export function forcedAttribute(options) {
  const has = typeof options?.has === "function" ? (o) => options.has(o) : (o) => !!options?.[o];
  return ATTRIBUTES.find((a) => has(`ff2e-mystic-forced:${a}`)) ?? null;
}

/** Attributs d'incantation d'un personnage (entrées de sorts avec une tradition ; ni rituels, ni objets). */
export function castingAttributes(entries) {
  const out = [];
  for (const e of entries ?? []) {
    const kind = e?.system?.prepared?.value;
    if (kind === "ritual" || kind === "items") continue;
    const a = e?.system?.ability?.value || e?.attribute;
    if (ATTRIBUTES.includes(a) && !out.includes(a)) out.push(a);
  }
  return out;
}

/**
 * Attribut d'une arme mystique : imposé par une capacité > choisi sur l'arme > le meilleur de l'Intelligence et des attributs
 * d'incantation (à égalité : l'attribut d'incantation).
 */
export function mysticAttribute({ forced = null, weapon = null, casting = [], mods = {} } = {}) {
  if (ATTRIBUTES.includes(forced)) return forced;
  if (ATTRIBUTES.includes(weapon)) return weapon;
  let best = "int";
  for (const a of casting) {
    if (ATTRIBUTES.includes(a) && (Number(mods[a]) || 0) >= (Number(mods[best]) || 0)) best = a;
  }
  return best;
}

/** Moitié du modificateur (arrondie vers le bas, comme toute moitié de Pathfinder). */
export const halfOf = (mod) => Math.floor((Number(mod) || 0) / 2);

const flagOf = (weapon, key) => weapon?.flags?.[MODULE_ID]?.[key];

/** Le personnage porte-t-il encore l'ancienne fiche d'aide ? (elle fait alors le travail : pas de double compte) */
export function hasLegacyHelper(actor) {
  return !!actor?.items?.some?.((i) => i.type === "feat" && (i.system?.slug === LEGACY_SLUG || i.slug === LEGACY_SLUG) && i.flags?.[MODULE_ID]);
}

function attributeFor(actor, weapon) {
  const mods = {};
  for (const a of ATTRIBUTES) mods[a] = actor.system?.abilities?.[a]?.mod ?? 0;
  const wanted = flagOf(weapon, "mysticAttr");
  return mysticAttribute({
    forced: forcedAttribute(actor.rollOptions?.all ?? {}),
    weapon: ATTRIBUTES.includes(wanted) ? wanted : null,
    casting: castingAttributes(actor.itemTypes?.spellcastingEntry ?? []),
    mods,
  });
}

const label = (attr) => game.i18n.localize(CONFIG.PF2E.abilities?.[attr] ?? attr);
const weaponOf = (params) => params?.resolvables?.weapon ?? params?.injectables?.weapon ?? null;
const push = (record, key, value) => (record[key] ??= []).push(value);

/** Ajoute les règles du trait aux « synthetics » d'un personnage (appelé avant le calcul de ses Frappes). */
export function injectMystic(actor) {
  const syn = actor?.synthetics;
  const Modifier = game.pf2e?.Modifier;
  if (!syn?.modifiers || !syn.modifierAdjustments || !Array.isArray(syn.strikeAdjustments) || !Modifier) return false;
  if (hasLegacyHelper(actor)) return false;
  const isMystic = (options) => [...(options ?? [])].includes(MYSTIC_OPTION);

  // L'arme compte comme magique (PF2e fait de même pour une rune de puissance donnée par une règle).
  syn.strikeAdjustments.push({
    adjustWeapon: (weapon) => {
      const traits = weapon?.system?.traits?.value;
      if (!Array.isArray(traits) || !traits.includes(MYSTIC_TRAIT)) return;
      if (!traits.includes("magical")) traits.push("magical");
    },
  });

  // Attaque : ni Force ni Dextérité, mais l'attribut mystique.
  for (const slug of ["str", "dex"]) push(syn.modifierAdjustments, "strike-attack-roll", { slug, test: isMystic, suppress: true });
  push(syn.modifiers, "strike-attack-roll", (params = {}) => {
    const attr = attributeFor(actor, weaponOf(params));
    const modifier = new Modifier({
      slug: "mystic-attack",
      label: `Mystic (${label(attr)})`,
      modifier: actor.system.abilities[attr].mod,
      type: "ability",
      ability: attr,
      force: true,
      predicate: [MYSTIC_OPTION],
      hideIfDisabled: true,
    });
    if (params.test) modifier.test(params.test);
    return modifier;
  });

  // Dégâts : pas la Force, mais la moitié de l'attribut (l'attribut entier quand une capacité ou l'arme le dit).
  push(syn.modifierAdjustments, "strike-damage", { slug: "str", test: isMystic, suppress: true });
  const alwaysFull = (weapon) => flagOf(weapon, "mysticFull") === true;       // réglage de l'arme : « Full modifier »
  push(syn.modifiers, "strike-damage", (params = {}) => {
    const weapon = weaponOf(params);
    if (alwaysFull(weapon)) return null;
    const attr = attributeFor(actor, weapon);
    const modifier = new Modifier({
      slug: "mystic-damage",
      label: `Mystic (half ${label(attr)})`,
      modifier: halfOf(actor.system.abilities[attr].mod),
      type: "untyped",
      predicate: [MYSTIC_OPTION, { not: FULL_PREDICATE }],
      hideIfDisabled: true,
    });
    if (params.test) modifier.test(params.test);
    return modifier;
  });
  push(syn.modifiers, "strike-damage", (params = {}) => {
    const weapon = weaponOf(params);
    const attr = attributeFor(actor, weapon);
    const modifier = new Modifier({
      slug: "mystic-damage-full",
      label: `Mystic (${label(attr)})`,
      modifier: actor.system.abilities[attr].mod,
      type: "ability",
      ability: attr,
      force: true,
      predicate: alwaysFull(weapon) ? [MYSTIC_OPTION] : [MYSTIC_OPTION, FULL_PREDICATE],
      hideIfDisabled: true,
    });
    if (params.test) modifier.test(params.test);
    return modifier;
  });
  return true;
}

let patched = false;
// (1.2.32) autres traits d'arme qui posent leurs règles au même moment (scripts/mana-amp.mjs)
const extraInjectors = [];
/** Ajoute une fonction (actor) => … appelée, comme injectMystic, juste après les règles des fiches de chaque personnage. */
export function addSyntheticsInjector(fn) {
  if (typeof fn === "function" && !extraInjectors.includes(fn)) extraInjectors.push(fn);
}

/**
 * Branche l'ajout des règles du trait sur le calcul des personnages de PF2e (une seule fois).
 * PF2e rassemble ce que donnent les règles des fiches dans « prepareSynthetics » (appelé par prepareDerivedData, avant le calcul
 * des Frappes) : les règles du trait sont ajoutées juste après, donc après les règles AdjustStrike qui donnent le trait.
 */
export function patchCharacterClass() {
  if (patched) return true;
  const proto = CONFIG.PF2E?.Actor?.documentClasses?.character?.prototype;
  const method = typeof proto?.prepareSynthetics === "function" ? "prepareSynthetics" : typeof proto?.prepareDerivedData === "function" ? "prepareDerivedData" : null;
  if (!method) {
    error("Trait Mystic : classe des personnages de PF2e introuvable, le trait ne sera pas automatisé.");
    return false;
  }
  const original = proto[method];
  const safeInject = (actor) => {
    try {
      injectMystic(actor);
    } catch (err) {
      error("Trait Mystic", err);
    }
    for (const fn of extraInjectors) {
      try {
        fn(actor);
      } catch (err) {
        error("Trait d'arme", err);
      }
    }
  };
  proto[method] = method === "prepareSynthetics"
    ? function ff2ePrepareSynthetics(...args) {
      const result = original.apply(this, args);
      safeInject(this);
      return result;
    }
    : function ff2ePrepareDerivedData(...args) {
      safeInject(this);
      return original.apply(this, args);
    };
  patched = method;
  return true;
}

// ---------------------------------------------------------------------------------------------------------------- fiche de l'arme

const ATTR_CHOICES = [["", "Automatic (Intelligence, or your spellcasting attribute)"], ["int", "Intelligence"], ["wis", "Wisdom"], ["cha", "Charisma"],
  ["str", "Strength"], ["dex", "Dexterity"], ["con", "Constitution"]];

/** Bloc « Mystic » de l'onglet Détails d'une arme qui porte le trait (texte HTML). */
export function mysticFieldset(weapon, editable = true) {
  const attr = ATTRIBUTES.includes(flagOf(weapon, "mysticAttr")) ? flagOf(weapon, "mysticAttr") : "";
  const full = flagOf(weapon, "mysticFull") === true;
  const dis = editable ? "" : " disabled";
  const options = ATTR_CHOICES.map(([v, l]) => `<option value="${v}"${v === attr ? " selected" : ""}>${l}</option>`).join("");
  return `<fieldset class="ff2e-mystic-box">
  <legend>Mystic <span class="ff2e-mystic-by">FF2e Automation</span></legend>
  <div class="form-group"><label>Attribute of the attack roll</label>
    <select data-ff2e-mystic="attr"${dis}>${options}</select></div>
  <div class="form-group"><label>Attribute added to damage</label>
    <select data-ff2e-mystic="full"${dis}><option value="half"${full ? "" : " selected"}>Half the modifier (normal)</option><option value="full"${full ? " selected" : ""}>Full modifier</option></select></div>
  <p class="hint">The mystic trait replaces Strength and Dexterity on the attack roll, and Strength on damage. An ability that names the attribute
  (Lightning Stab: Charisma) takes precedence over this choice.</p>
</fieldset>`;
}

function onRenderWeaponSheet(app, html) {
  try {
    const root = html instanceof HTMLElement ? html : html?.[0];
    const weapon = app?.item ?? app?.document;
    if (!root || weapon?.type !== "weapon") return;
    root.querySelector(".ff2e-mystic-box")?.remove();
    const traits = weapon._source?.system?.traits?.value ?? [];
    if (!traits.includes(MYSTIC_TRAIT)) return;
    const tab = root.querySelector('.tab[data-tab="details"]');
    if (!tab) return;
    const anchor = tab.querySelector("fieldset.basics");
    const holder = document.createElement("div");
    holder.innerHTML = mysticFieldset(weapon, app.isEditable !== false);
    const box = holder.firstElementChild;
    if (anchor) anchor.after(box);
    else tab.prepend(box);
    box.addEventListener("change", (event) => {
      const select = event.target?.closest?.("select[data-ff2e-mystic]");
      if (!select) return;
      event.stopPropagation();
      const data = select.dataset.ff2eMystic === "attr"
        ? { [`flags.${MODULE_ID}.mysticAttr`]: ATTRIBUTES.includes(select.value) ? select.value : "" }
        : { [`flags.${MODULE_ID}.mysticFull`]: select.value === "full" };
      weapon.update(data).catch((err) => error("Réglage Mystic de l'arme", err));
    });
  } catch (err) {
    error("Fiche d'arme (Mystic)", err);
  }
}

// ---------------------------------------------------------------------------------------------------------------- anciens personnages

/**
 * Retire l'ancienne fiche d'aide « Mystic Weapons » des personnages (meneur seulement). Tant qu'elle est là, c'est elle qui
 * applique le trait (pas de double compte) ; une fois retirée, le trait s'applique tout seul.
 */
export async function removeLegacyHelpers() {
  if (!game.user?.isGM || game.users.activeGM?.id !== game.user.id) return 0;
  let n = 0;
  for (const actor of game.actors ?? []) {
    if (actor.type !== "character") continue;
    const old = actor.items.filter((i) => i.type === "feat" && (i.system?.slug === LEGACY_SLUG || i.slug === LEGACY_SLUG) && i.flags?.[MODULE_ID]);
    try {
      if (old.length) {
        await actor.deleteEmbeddedDocuments("Item", old.map((i) => i.id), { render: false });
        n += 1;
      }
      // la classe et l'ascendance gardaient la trace de la fiche accordée (flags.pf2e.itemGrants.mysticWeapons) : trace retirée
      const stale = actor.items.filter((i) => {
        const grant = i.flags?.pf2e?.itemGrants?.mysticWeapons;
        return grant && !actor.items.get(grant.id);
      });
      if (stale.length) {
        await actor.updateEmbeddedDocuments("Item", stale.map((i) => ({ _id: i.id, "flags.pf2e.itemGrants.-=mysticWeapons": null })), { render: false });
      }
    } catch (err) {
      error(`Ancienne fiche « Mystic Weapons » de ${actor.name}`, err);
    }
  }
  if (n) {
    log(`ancienne fiche « Mystic Weapons » retirée de ${n} personnage(s)`);
    ui.notifications.info(`FF2e Automation : la fiche « Mystic Weapons » a été retirée de ${n} personnage(s). Le trait Mystic des armes s'applique maintenant tout seul.`);
  }
  return n;
}

export function registerMystic() {
  patchCharacterClass();
  Hooks.on("renderWeaponSheetPF2e", onRenderWeaponSheet);
}
