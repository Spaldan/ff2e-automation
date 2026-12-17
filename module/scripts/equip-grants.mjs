// (1.2.22) Objet physique qui donne une fiche tant qu'il est équipé.
// PF2e refuse GrantItem sur un objet physique (« parent item must not be physical » : la règle est ignorée). Ce script lit lui-même les
// règles GrantItem des armes, armures, boucliers, équipements, consommables, trésors et contenants d'un personnage : tant que l'objet est
// équipé (porté ou tenu) — et investi s'il doit l'être —, la fiche visée est posée sur le personnage ; dès qu'il ne l'est plus (rangé,
// lâché, désinvesti, supprimé), elle est retirée. Exemple : un cristal porté qui donne une Limit Break.
import { MODULE_ID, error } from "./const.mjs";

export const PHYSICAL = ["weapon", "armor", "shield", "equipment", "consumable", "treasure", "backpack"];
const PF2E_WARNING = "parent item must not be physical";

/** Règles GrantItem utilisables d'un objet (données sources) : adresse fixe seulement. [{ uuid, predicate }] */
export function grantRules(rules) {
  return (rules ?? [])
    .filter((r) => r?.key === "GrantItem" && typeof r.uuid === "string" && r.uuid.trim() && !r.uuid.includes("{") && r.ignored !== true)
    .map((r) => ({ uuid: r.uuid.trim(), predicate: Array.isArray(r.predicate) ? r.predicate : [] }));
}

/** L'objet compte-t-il comme équipé ? (porté ou tenu ; investi s'il a le trait invested) */
export function isActive(item) {
  if (!item?.isEquipped) return false;
  const traits = item.system?.traits?.value ?? [];
  if (traits.includes("invested") && item.isInvested === false) return false;
  return true;
}

/** Ce qu'il faut créer et supprimer : wanted = [{ by, uuid }], owned = [{ id, by, uuid }]. */
export function plan(wanted, owned) {
  const key = (x) => `${x.by}|${x.uuid}`;
  const want = new Map(wanted.map((w) => [key(w), w]));
  const have = new Set();
  const remove = [];
  for (const o of owned) {
    if (want.has(key(o)) && !have.has(key(o))) have.add(key(o));
    else remove.push(o.id);
  }
  return { create: [...want.values()].filter((w) => !have.has(key(w))), remove };
}

const queues = new Map();

/** Met les fiches données par les objets équipés de ce personnage en accord avec son équipement (une passe à la fois par personnage). */
export function syncEquipGrants(actor) {
  if (!actor?.isOwner || !actor.items) return Promise.resolve(0);
  const prev = queues.get(actor.id) ?? Promise.resolve();
  const next = prev.catch(() => {}).then(() => sync(actor));
  queues.set(actor.id, next);
  return next;
}

async function sync(actor) {
  const wanted = [];
  const options = actor.getRollOptions?.() ?? [];
  const Predicate = game.pf2e?.Predicate;
  for (const item of actor.items) {
    if (!PHYSICAL.includes(item.type) || !isActive(item)) continue;
    for (const g of grantRules(item._source?.system?.rules)) {
      if (g.predicate.length && Predicate && !new Predicate(g.predicate).test(options)) continue;
      wanted.push({ by: item.id, uuid: g.uuid });
    }
  }
  const owned = actor.items.filter((i) => i.flags?.[MODULE_ID]?.equipGrant).map((i) => ({ id: i.id, ...i.flags[MODULE_ID].equipGrant }));
  const { create, remove } = plan(wanted, owned);
  if (remove.length) await actor.deleteEmbeddedDocuments("Item", remove.filter((id) => actor.items.has(id)));
  const data = [];
  for (const w of create) {
    const source = await fromUuid(w.uuid);
    if (!source || source.documentName !== "Item") {
      ui.notifications.warn(`FF2e : ${actor.items.get(w.by)?.name ?? "objet"} — fiche à donner introuvable (${w.uuid}).`);
      continue;
    }
    const obj = source.toObject();
    delete obj._id;
    obj._stats = { ...(obj._stats ?? {}), compendiumSource: w.uuid };
    foundry.utils.setProperty(obj, `flags.${MODULE_ID}.equipGrant`, { by: w.by, uuid: w.uuid });
    data.push(obj);
  }
  if (data.length) await actor.createEmbeddedDocuments("Item", data);
  return data.length + remove.length;
}

function touchesEquip(changes) {
  const sys = changes?.system ?? {};
  return "equipped" in sys || "rules" in sys || "traits" in sys || "quantity" in sys || "containerId" in sys;
}

/** Dans l'onglet Règles d'un objet physique, l'avertissement de PF2e est remplacé par ce que fait le module. */
function patchWarning(app, html) {
  const item = app?.item ?? app?.document ?? app?.object;
  if (!item || !PHYSICAL.includes(item.type)) return;
  const root = html instanceof HTMLElement ? html : html?.[0];
  if (!root) return;
  for (const el of root.querySelectorAll("*")) {
    if (el.children.length > 1 || !el.textContent || el.textContent.trim() !== PF2E_WARNING) continue;
    el.textContent = "";
    const i = document.createElement("i");
    i.className = "fa-solid fa-link";
    el.append(i, " FF2e Automation : fiche donnée tant que l'objet est équipé (et investi s'il doit l'être).");
    el.classList.add("ff2e-equip-grant-note");
    const box = el.closest(".notification, .warning, li, div") ?? el;
    box.style.background = "rgba(64, 140, 80, 0.25)";
    box.style.borderColor = "#3f8c50";
    box.style.color = "inherit";
  }
}

export function registerEquipGrants() {
  const mine = (userId) => userId === game.user.id;
  Hooks.on("updateItem", (item, changes, options, userId) => {
    if (!mine(userId) || !item.actor || !PHYSICAL.includes(item.type) || !touchesEquip(changes)) return;
    syncEquipGrants(item.actor).catch((err) => error("Fiches données par un objet", err));
  });
  Hooks.on("createItem", (item, options, userId) => {
    if (!mine(userId) || !item.actor || !PHYSICAL.includes(item.type)) return;
    if (!grantRules(item._source?.system?.rules).length) return;
    syncEquipGrants(item.actor).catch((err) => error("Fiches données par un objet", err));
  });
  Hooks.on("deleteItem", (item, options, userId) => {
    if (!mine(userId) || !item.actor || !PHYSICAL.includes(item.type)) return;
    syncEquipGrants(item.actor).catch((err) => error("Fiches données par un objet", err));
  });
  for (const name of ["ItemSheetPF2e", "PhysicalItemSheetPF2e", "EquipmentSheetPF2e", "WeaponSheetPF2e", "ArmorSheetPF2e", "ShieldSheetPF2e", "ConsumableSheetPF2e", "TreasureSheetPF2e", "ContainerSheetPF2e"]) {
    Hooks.on(`render${name}`, (app, html) => {
      try {
        patchWarning(app, html);
      } catch (err) {
        error("Note des objets qui donnent une fiche", err);
      }
    });
  }
}

/** Au démarrage : le MJ actif remet d'accord les personnages (objets équipés avant l'installation de cette version). */
export function syncAllEquipGrants() {
  if (!game.users.activeGM?.isSelf) return;
  for (const actor of game.actors) {
    if (actor.type !== "character") continue;
    if (!actor.items.some((i) => PHYSICAL.includes(i.type) && grantRules(i._source?.system?.rules).length) && !actor.items.some((i) => i.flags?.[MODULE_ID]?.equipGrant)) continue;
    syncEquipGrants(actor).catch((err) => error("Fiches données par un objet", err));
  }
}
