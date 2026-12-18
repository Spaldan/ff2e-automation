// (1.2.22) Objet physique qui donne une fiche tant qu'il est équipé.
// PF2e refuse GrantItem sur un objet physique (« parent item must not be physical » : la règle est ignorée). Ce script lit lui-même les
// règles GrantItem des armes, armures, boucliers, équipements, consommables, trésors et contenants d'un personnage : tant que l'objet est
// équipé (porté ou tenu) — et investi s'il doit l'être —, la fiche visée est posée sur le personnage ; dès qu'il ne l'est plus (rangé,
// lâché, désinvesti, supprimé), elle est retirée. Exemple : un cristal porté qui donne une Limit Break.
// (1.2.39) Une matéria sertie (rune de propriété) peut aussi donner une fiche : ses règles viennent de materia-runes.json, pas de la source
// de l'armure. Une même fiche demandée par deux objets (matéria portée ET matéria sertie) n'est posée qu'une fois.
// (1.2.40) Les actions données ont maintenant une fréquence (« once per day »…). Retirer puis remettre l'objet ne rend pas l'utilisation :
// ce qui reste est noté sur le personnage au retrait et repris à la repose ; le repos de la nuit (PF2e) efface cette mémoire.
import { MODULE_ID, error } from "./const.mjs";
import { runeRulesOf, materiaSettled } from "./materia.mjs";

export const PHYSICAL = ["weapon", "armor", "shield", "equipment", "consumable", "treasure", "backpack"];
const PF2E_WARNING = "parent item must not be physical";

/** Règles GrantItem utilisables d'un objet (données sources) : adresse fixe seulement. [{ uuid, predicate }] */
export function grantRules(rules) {
  return (rules ?? [])
    .filter((r) => r?.key === "GrantItem" && typeof r.uuid === "string" && r.uuid.trim() && !r.uuid.includes("{") && r.ignored !== true)
    .map((r) => ({ uuid: r.uuid.trim(), predicate: Array.isArray(r.predicate) ? r.predicate : [] }));
}

/** Toutes les règles GrantItem d'un objet : les siennes et celles de ses matérias serties. */
export function allGrantRules(item, runeRules = runeRulesOf) {
  return [...grantRules(item?._source?.system?.rules), ...grantRules(runeRules(item))];
}

/** Une seule demande par fiche (la première gagne). */
export function uniqueByUuid(wanted) {
  const seen = new Set();
  return wanted.filter((w) => (seen.has(w.uuid) ? false : (seen.add(w.uuid), true)));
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

/** Clé de mémoire d'une fiche donnée : dernier segment de son adresse. */
export const spentKey = (uuid) => String(uuid ?? "").split(".").pop();

/** Utilisations restantes des fiches qu'on retire, si elles sont entamées : [[clé, valeur restante]]. */
export function spentOf(items) {
  const out = [];
  for (const i of items ?? []) {
    const f = i?.system?.frequency;
    const uuid = i?.flags?.[MODULE_ID]?.equipGrant?.uuid;
    if (!uuid || !f || !(Number(f.max) > 0)) continue;
    const value = Number(f.value ?? f.max);
    if (value < Number(f.max)) out.push([spentKey(uuid), Math.max(0, value)]);
  }
  return out;
}

/** Reprend sur la fiche qu'on repose la valeur mémorisée. Rend true si une valeur a été reprise. */
export function applySpent(obj, uuid, spent) {
  const f = obj?.system?.frequency;
  const hit = (spent ?? []).find(([k]) => k === spentKey(uuid));
  if (!f || !hit) return false;
  f.value = Math.min(Number(f.max) || 0, Math.max(0, Number(hit[1]) || 0));
  return true;
}

/** Mémoire après une passe : l'ancienne, plus ce qu'on retire, moins ce qu'on a repris (la dernière valeur d'une clé gagne). */
export function nextSpent(before, leaving, taken) {
  const map = new Map([...(before ?? []), ...(leaving ?? [])]);
  for (const k of taken ?? []) map.delete(k);
  return [...map.entries()];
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
  // les règles des matérias serties doivent être chargées (10 s au plus : sans le système PF2e, elles ne le sont jamais)
  await Promise.race([materiaSettled, new Promise((resolve) => setTimeout(resolve, 10000))]);
  const wanted = [];
  const options = actor.getRollOptions?.() ?? [];
  const Predicate = game.pf2e?.Predicate;
  for (const item of actor.items) {
    if (!PHYSICAL.includes(item.type) || !isActive(item)) continue;
    for (const g of allGrantRules(item)) {
      if (g.predicate.length && Predicate && !new Predicate(g.predicate).test(options)) continue;
      wanted.push({ by: item.id, uuid: g.uuid });
    }
  }
  // une fiche déjà posée garde son objet d'origine tant que celui-ci la demande encore (pas de retrait / repose inutile)
  const owned0 = actor.items.filter((i) => i.flags?.[MODULE_ID]?.equipGrant).map((i) => i.flags[MODULE_ID].equipGrant);
  wanted.sort((a, b) => Number(owned0.some((o) => o.by === b.by && o.uuid === b.uuid)) - Number(owned0.some((o) => o.by === a.by && o.uuid === a.uuid)));
  const unique = uniqueByUuid(wanted);
  wanted.length = 0;
  wanted.push(...unique);
  const owned = actor.items.filter((i) => i.flags?.[MODULE_ID]?.equipGrant).map((i) => ({ id: i.id, ...i.flags[MODULE_ID].equipGrant }));
  const { create, remove } = plan(wanted, owned);
  const before = Array.isArray(actor.flags?.[MODULE_ID]?.equipGrantSpent) ? actor.flags[MODULE_ID].equipGrantSpent : [];
  const leaving = spentOf(remove.map((id) => actor.items.get(id)).filter(Boolean));
  const memory = nextSpent(before, leaving, []);
  const taken = [];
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
    if (applySpent(obj, w.uuid, memory)) taken.push(spentKey(w.uuid));
    data.push(obj);
  }
  if (data.length) await actor.createEmbeddedDocuments("Item", data);
  const after = nextSpent(before, leaving, taken);
  if (JSON.stringify(after) !== JSON.stringify(before)) await actor.setFlag(MODULE_ID, "equipGrantSpent", after);
  return data.length + remove.length;
}

function touchesEquip(changes) {
  const sys = changes?.system ?? {};
  return "equipped" in sys || "rules" in sys || "traits" in sys || "quantity" in sys || "containerId" in sys || "runes" in sys;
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
    if (!allGrantRules(item).length) return;
    syncEquipGrants(item.actor).catch((err) => error("Fiches données par un objet", err));
  });
  Hooks.on("deleteItem", (item, options, userId) => {
    if (!mine(userId) || !item.actor || !PHYSICAL.includes(item.type)) return;
    syncEquipGrants(item.actor).catch((err) => error("Fiches données par un objet", err));
  });
  // repos de la nuit : PF2e recharge les fréquences des fiches présentes ; la mémoire des fiches retirées n'a plus lieu d'être
  Hooks.on("pf2e.restForTheNight", (actor) => {
    if (!actor?.isOwner || !actor.flags?.[MODULE_ID]?.equipGrantSpent?.length) return;
    actor.setFlag(MODULE_ID, "equipGrantSpent", []).catch((err) => error("Fiches données par un objet", err));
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
    if (!actor.items.some((i) => PHYSICAL.includes(i.type) && allGrantRules(i).length) && !actor.items.some((i) => i.flags?.[MODULE_ID]?.equipGrant)) continue;
    syncEquipGrants(actor).catch((err) => error("Fiches données par un objet", err));
  }
}
