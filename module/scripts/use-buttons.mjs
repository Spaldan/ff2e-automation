/**
 * (1.0.97) Bouton « Use » sur toutes les actions à coût de la fiche de personnage.
 * PF2e ne l'affiche que pour les actions qui ont un effet (selfEffect) ou une fréquence ; demande de l'utilisateur (24/11/2026) :
 * « ajouter un bouton utiliser si l'action a un coût ». Le bouton reprend celui de PF2e (data-action="use-action" : la fiche publie la carte de l'action).
 */
const GLYPH = { reaction: "R", free: "F" };

function addUseButtons(app, html) {
  const root = html instanceof HTMLElement ? html : html?.[0] ?? app?.element?.[0] ?? app?.element;
  const actor = app?.actor;
  if (!root?.querySelectorAll || !actor) return;
  const label = game.i18n.has("PF2E.Action.Use") ? game.i18n.localize("PF2E.Action.Use") : "Use";
  for (const li of root.querySelectorAll("li.action[data-item-id]")) {
    const group = li.querySelector(".button-group");
    if (!group || group.querySelector('[data-action="use-action"]')) continue;
    const item = actor.items.get(li.dataset.itemId);
    if (!item || !["action", "feat"].includes(item.type)) continue;
    const cost = item.actionCost;
    if (!cost) continue;
    const glyph = cost.type === "action" ? String(cost.value ?? 1) : GLYPH[cost.type];
    if (!glyph) continue;
    group.insertAdjacentHTML(
      "beforeend",
      `<button type="button" class="use-action" data-action="use-action"><span>${label}</span><span class="action-glyph">${glyph}</span></button>`,
    );
  }
}

export function registerUseButtons() {
  Hooks.on("renderCharacterSheetPF2e", addUseButtons);
}
