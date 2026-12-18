// =====================================================================================
//  Matérias à la place des runes.
//   1. Les matérias deviennent de vraies « runes de propriété » PF2e : leurs données (niveau, prix, dégâts
//      supplémentaires) sont ajoutées aux tables de runes du système, donc les armes et armures qui les portent
//      calculent prix, niveau et dégâts comme avec une rune normale.
//   2. Dans la fiche d'une arme / armure / bouclier, le menu déroulant des runes n'affiche plus que les matérias.
//   3. Les runes fondamentales (puissance, frappe, résilience, renforcement) sont renommées en matérias
//      (Heaven's Eye, Savage Aim, Battledance, Savage Might, Reinforcing) par les fichiers lang/*.json.
//
//  PF2e n'expose pas ses tables de runes : on récupère les objets d'origine en surveillant Object.values pendant
//  qu'une fiche temporaire (jamais enregistrée) calcule ses données. Si cela échoue, rien n'est cassé : seul le
//  menu reste celui de PF2e et un message l'indique au MJ.
// =====================================================================================
import { MODULE_ID, loadData, log, warn, error } from "./const.mjs";

const SELECTORS = { weapon: "flaming", armor: "fortification" };   // runes PF2e connues, pour reconnaître chaque table
const state = { records: null, slugs: { weapon: new Set(), armor: new Set() }, rules: { weapon: new Map(), armor: new Map() }, ready: false };

// -------------------------------------------------------------------------------------
//  (1.1.122) Effets permanents des matérias serties (remarque du 04/12/2026 : Crown Lance sans résistance à la foudre).
//  Les runes de PF2e ne portent pas de règles : les règles écrites par tools/materia_rules.py (materia-runes.json, champ « rules »)
//  sont ajoutées à celles de l'armure / de l'arme qui porte la rune, au moment où PF2e prépare ses règles. Elles suivent donc les
//  conditions d'un objet de PF2e : armure portée (et investie si elle a des runes fondamentales), arme tenue.
// -------------------------------------------------------------------------------------

/** Règles d'une rune pour un objet donné (jeton {ID} remplacé). Pure, testée sans Foundry. */
export function rulesForRunes(kind, propertySlugs, itemId, rulesMap = state.rules[kind]) {
  const out = [];
  for (const slug of propertySlugs ?? []) {
    const rules = rulesMap?.get(slug);
    if (!rules?.length) continue;
    for (const r of rules) out.push(JSON.parse(JSON.stringify(r).replaceAll("{ID}", itemId ?? "")));
  }
  return out;
}

/** (1.2.39) Règles des matérias serties sur un objet (armure ou arme) : celles que prepareRuleElements lui ajoute. */
export function runeRulesOf(item, rulesByKind = state.rules) {
  const kind = item?.type;
  if (kind !== "armor" && kind !== "weapon") return [];
  return rulesForRunes(kind, item.system?.runes?.property, item.id, rulesByKind[kind]);
}

function patchRuleElements() {
  const classes = CONFIG.PF2E?.Item?.documentClasses ?? {};
  for (const kind of ["armor", "weapon"]) {
    const cls = classes[kind];
    if (!cls?.prototype?.prepareRuleElements || cls.prototype._ff2eMateriaPatched) continue;
    const original = cls.prototype.prepareRuleElements;
    cls.prototype.prepareRuleElements = function (options) {
      let extra = [];
      try {
        // GrantItem : PF2e le refuse sur un objet physique (avertissement à chaque préparation) ; c'est equip-grants.mjs qui le lit (runeRulesOf)
        extra = rulesForRunes(kind, this.system?.runes?.property, this.id).filter((r) => r?.key !== "GrantItem");
      } catch (err) {
        warn("Matérias : règles illisibles", err);
      }
      if (!extra.length) return original.call(this, options);
      const own = this.system.rules;
      this.system.rules = [...own, ...extra];
      try {
        return original.call(this, options);
      } finally {
        this.system.rules = own;      // les données de l'objet ne gardent pas les règles ajoutées (rien n'est enregistré)
      }
    };
    cls.prototype._ff2eMateriaPatched = true;
  }
}

export const materiaDropdownEnabled = () => {
  try {
    return game.settings.get(MODULE_ID, "materiaDropdown");
  } catch (_) {
    return true;
  }
};

/** Récupère les tables de runes de propriété (arme / armure) du système PF2e. */
async function captureRecords() {
  const found = {};
  const original = Object.values;
  Object.values = function (o) {
    try {
      if (o && typeof o === "object" && !Array.isArray(o)) {
        if (!found.weapon && o.flaming?.slug === "flaming" && o.wounding) found.weapon = o;
        else if (!found.armor && o.fortification?.slug === "fortification" && o.shadow) found.armor = o;
      }
    } catch (_) {
      /* on ne gêne jamais le système */
    }
    return original.apply(this, arguments);
  };
  try {
    for (const type of ["weapon", "armor"]) {
      if (found[type]) continue;
      try {
        const item = new CONFIG.Item.documentClass({ name: "ff2e-temporaire", type });
        await item.sheet.getData();
      } catch (err) {
        warn(`Fiche temporaire (${type}) : lecture impossible`, err);
      }
    }
  } finally {
    Object.values = original;
  }
  return found;
}

const asNumber = (v) => (typeof v === "number" ? v : Number(v) || 0);

function weaponRune(r) {
  const data = { slug: r.slug, name: r.name, level: asNumber(r.level), price: asNumber(r.price), rarity: r.rarity ?? "common", traits: ["magical"] };
  if (r.damage?.additional?.length) {
    data.damage = {
      additional: r.damage.additional.map((d) => ("modifier" in d ? { label: r.name, ...d } : { ...d })),
    };
    if (r.damage.ignore?.length) data.damage.ignoredResistances = r.damage.ignore.map((type) => ({ type, max: Infinity }));
  }
  return data;
}

function armorRune(r) {
  return { slug: r.slug, name: r.name, level: asNumber(r.level), price: asNumber(r.price), rarity: r.rarity ?? "common", traits: ["magical"] };
}

/** Ajoute les matérias aux tables de runes PF2e (modification sur place des objets du système). */
function registerRunes(records, runes) {
  let nw = 0;
  let na = 0;
  for (const r of runes.weapon ?? []) {
    if (records.weapon && !records.weapon[r.slug]) {
      records.weapon[r.slug] = weaponRune(r);
      nw++;
    }
    if (!r.choiceBase) state.slugs.weapon.add(r.slug);     // rune « à choisir » : remplacée dans le menu par ses variantes (une par choix)
    if (r.rules?.length) state.rules.weapon.set(r.slug, r.rules);
  }
  for (const r of runes.armor ?? []) {
    if (records.armor && !records.armor[r.slug]) {
      records.armor[r.slug] = armorRune(r);
      na++;
    }
    if (!r.choiceBase) state.slugs.armor.add(r.slug);
    if (r.rules?.length) state.rules.armor.set(r.slug, r.rules);
  }
  log(`${nw} matérias d'arme et ${na} matérias d'armure ajoutées aux tables de runes`);
}

/** Ne garde, dans les menus de runes d'une fiche, que les matérias (et la valeur actuellement choisie). */
export function filterRuneSelects(app, html) {
  if (!state.ready || !materiaDropdownEnabled()) return;
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element?.[0] ?? app?.element;
  if (!root?.querySelectorAll) return;
  for (const select of root.querySelectorAll("select")) {
    const values = Array.from(select.options, (o) => o.value);
    const kind = values.includes(SELECTORS.weapon) ? "weapon" : values.includes(SELECTORS.armor) ? "armor" : null;
    if (!kind) continue;
    const keep = state.slugs[kind];
    for (const opt of Array.from(select.options)) {
      if (!opt.value || keep.has(opt.value) || opt.selected) continue;
      opt.remove();
    }
  }
}

// (1.2.39) Les règles des matérias serties ne sont connues qu'après setupMateria : ce qui les lit (fiches données par un objet) attend ce signal,
// sinon une action donnée par une matéria sertie serait retirée au démarrage.
let settle;
export const materiaSettled = new Promise((resolve) => (settle = resolve));

export async function setupMateria() {
  try {
    return await setupMateriaInner();
  } finally {
    settle(true);
  }
}

async function setupMateriaInner() {
  let runes;
  try {
    runes = await loadData("materia-runes");
  } catch (err) {
    return error("materia-runes.json illisible", err);
  }
  const records = await captureRecords();
  if (!records.weapon || !records.armor) {
    state.ready = false;
    const msg = "FF2e : impossible d'accéder aux tables de runes de PF2e. Les matérias restent des objets ordinaires (le menu des runes n'est pas modifié).";
    warn(msg, { weapon: !!records.weapon, armor: !!records.armor });
    if (game.user?.isGM) ui.notifications?.warn(msg, { permanent: false });
  }
  state.records = records;
  registerRunes(records, runes);
  try {
    patchRuleElements();
    // les acteurs ont été préparés avant « ready » : on refait ceux qui portent une matéria à effet permanent
    const hasRuleRune = (a) =>
      a?.items?.some((i) => (i.type === "armor" || i.type === "weapon") && (i.system?.runes?.property ?? []).some((s) => state.rules[i.type].has(s)));
    const actors = [...(game.actors ?? []), ...(canvas?.tokens?.placeables ?? []).map((t) => t.actor).filter((a) => a?.isToken)];
    for (const a of actors) if (hasRuleRune(a)) a.reset();
  } catch (err) {
    warn("Matérias : effets permanents non branchés", err);
  }
  state.ready = !!(records.weapon && records.armor);
  const hooks = ["renderPhysicalItemSheetPF2e", "renderWeaponSheetPF2e", "renderArmorSheetPF2e", "renderShieldSheetPF2e"];
  for (const h of hooks) Hooks.on(h, filterRuneSelects);
  return state.ready;
}

/** Pour les tests : l'état interne. */
export const _state = state;
