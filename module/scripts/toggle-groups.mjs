import { MODULE_ID, error } from "./const.mjs";

/**
 * (1.2.13) Onglet Actions plus clair (demande du 13/12/2026). La liste des cases à cocher de PF2e est une suite plate, dans l'ordre des
 * fiches, où chaque libellé répète le nom de sa capacité (« Blood Strike: … », « Blood Strike: … »). À l'affichage de la fiche :
 *   - les cases sont triées par nom de capacité ;
 *   - une capacité qui a plusieurs cases reçoit une ligne de titre (son nom, le nombre de cases cochées) et ses cases, en retrait,
 *     perdent le nom répété (le libellé complet reste en infobulle) ;
 *   - un clic sur le titre replie / déplie ses cases (retenu sur ce poste, par personnage).
 * Rien n'est changé dans les données : seules les lignes de la liste sont déplacées (les cases gardent leurs écouteurs de PF2e).
 * Réglage du poste « groupToggles » (activé par défaut).
 */

const clean = (name) => String(name ?? "").replace(/^\[[A-Z]{2}\] /, "").trim();
const bare = (name) => clean(name).replace(/^(Effect|Stance|Nindo|Harbored Scion): /, "").trim();

/** Libellé sans le nom de la capacité au début (« Blood Strike: this Strike » -> « This Strike ») ; null si le libellé ne commence pas par ce nom. */
export function shortLabel(label, itemName) {
  const text = String(label ?? "").trim();
  const names = [clean(itemName), bare(itemName), bare(itemName).replace(/\s*\([^)]*\)$/, "")].filter((n, i, a) => n && a.indexOf(n) === i);
  for (const n of names) {
    if (text.length <= n.length || text.slice(0, n.length).toLowerCase() !== n.toLowerCase()) continue;
    const rest = text.slice(n.length);
    const m = rest.match(/^\s*[:—–-]\s*(.+)$/s);
    if (m) return m[1].charAt(0).toUpperCase() + m[1].slice(1);
    if (/^\s*\(.+\)$/s.test(rest)) return rest.trim().replace(/^\((.+)\)$/s, "$1").replace(/^./, (c) => c.toUpperCase());
  }
  return null;
}

const key = (actorId) => `${MODULE_ID}.toggles.${actorId}`;
function folded(actorId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(key(actorId)) ?? "[]"));
  } catch (err) {
    return new Set();
  }
}
function remember(actorId, set) {
  try {
    localStorage.setItem(key(actorId), JSON.stringify([...set]));
  } catch (err) {
    /* stockage indisponible : l'état n'est pas retenu */
  }
}

/**
 * (1.2.73) Menus qui vont ensemble bien qu'ils viennent de fiches différentes : ils partagent un titre et gardent un ordre fixé.
 * Retour d'un joueur (01/01/2027) : les trois runes du Rune Fencer viennent de Harbor Rune (Primary rune), Duplus (Second rune) et Triplus
 * (Third rune) ; triées par nom de capacité, elles sortaient séparées et dans le désordre (Second, Primary, …, Third).
 * Clé = option de jet du menu (attribut data-option de sa ligne).
 */
export const TOGGLE_GROUPS = {
  "rune-fencer-primary-rune": { group: "Harbored runes", order: 1 },
  "rune-fencer-second-rune": { group: "Harbored runes", order: 2 },
  "rune-fencer-third-rune": { group: "Harbored runes", order: 3 },
};
const optionOf = (li) => li.dataset?.option ?? li.querySelector?.("[data-option]")?.dataset?.option ?? "";

/** Regroupe les cases d'une liste `ul.option-toggles`. `nameOf(itemId)` donne le nom de la fiche. */
export function groupList(ul, nameOf, actorId = "") {
  if (!ul || ul.dataset.ff2eGrouped) return 0;
  const lis = [...ul.children].filter((li) => li.matches?.("li[data-item-id]"));
  if (lis.length < 2) return 0;
  ul.dataset.ff2eGrouped = "1";
  const groups = new Map();
  for (const li of lis) {
    const shared = TOGGLE_GROUPS[optionOf(li)];
    const id = shared ? `group:${shared.group}` : li.dataset.itemId;
    if (!groups.has(id)) {
      groups.set(id, { id, name: shared ? shared.group : clean(nameOf(id)) || li.querySelector("span")?.textContent?.trim() || "", lis: [], order: new Map() });
    }
    groups.get(id).lis.push(li);
    if (shared) groups.get(id).order.set(li, shared.order);
  }
  for (const g of groups.values()) if (g.order.size) g.lis.sort((a, b) => (g.order.get(a) ?? 99) - (g.order.get(b) ?? 99));
  const closed = folded(actorId);
  const sorted = [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  let heads = 0;
  for (const g of sorted) {
    if (g.lis.length === 1) {
      ul.append(g.lis[0]);
      continue;
    }
    heads += 1;
    const isClosed = closed.has(g.id);
    // les menus sans case (toujours actifs) portent une case cachée et désactivée : elle ne compte pas
    const boxes = g.lis.map((li) => li.querySelector("input[type=checkbox]:not(.hidden):not([disabled])")).filter(Boolean);
    const ticked = boxes.filter((b) => b.checked).length;
    const head = document.createElement("li");
    head.className = "ff2e-toggle-head" + (isClosed ? " ff2e-closed" : "");
    head.dataset.group = g.id;
    const caret = document.createElement("i");
    caret.className = "fa-solid fa-caret-down";
    const title = document.createElement("span");
    title.textContent = g.name;
    const count = document.createElement("small");
    count.textContent = `${ticked}/${boxes.length}`;
    if (ticked) count.classList.add("ff2e-on");
    head.append(caret, title);
    if (boxes.length) head.append(count);
    head.addEventListener("click", () => {
      const now = folded(actorId);
      const shut = !head.classList.contains("ff2e-closed");
      head.classList.toggle("ff2e-closed", shut);
      for (const li of g.lis) li.classList.toggle("ff2e-hidden", shut);
      if (shut) now.add(g.id);
      else now.delete(g.id);
      remember(actorId, now);
    });
    ul.append(head);
    for (const li of g.lis) {
      const span = li.querySelector("label > span");
      const short = span ? shortLabel(span.textContent, g.name) : null;
      if (span && short) {
        li.dataset.tooltip = span.textContent.trim();
        span.textContent = short;
      }
      li.classList.add("ff2e-toggle-item");
      li.classList.toggle("ff2e-hidden", isClosed);
      ul.append(li);
    }
  }
  return heads;
}

function onRender(app, html) {
  try {
    if (game.settings.get(MODULE_ID, "groupToggles") === false) return;
    const actor = app?.actor ?? app?.object;
    if (!actor?.items) return;
    const root = html?.[0] ?? html;
    for (const ul of root?.querySelectorAll?.("ul.option-toggles") ?? []) groupList(ul, (id) => actor.items.get(id)?.name, actor.id);
  } catch (err) {
    error("Cases regroupées", err);
  }
}

export function registerToggleGroupsSettings() {
  game.settings.register(MODULE_ID, "groupToggles", {
    name: "FF2e.Settings.GroupToggles.Name",
    hint: "FF2e.Settings.GroupToggles.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
  });
}

export function registerToggleGroups() {
  Hooks.on("renderActorSheet", onRender);
  Hooks.on("renderCharacterSheetPF2e", onRender);
}
