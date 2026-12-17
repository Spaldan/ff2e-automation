import { MODULE_ID, error } from "./const.mjs";
import { actorOf } from "./blood-price.mjs";

/**
 * (1.2.15) Compteurs en un clic (demande du 13/12/2026, étape 4). Les compteurs de classe sont des « SpecialResource » de PF2e : red mana, kenki,
 * drive charges, cursebound, elemental hearts, vitality network, explosive ordinance, seed cards, beast jugs, versatile vials… Jusqu'ici il
 * fallait retrouver le compteur sur la fiche et taper son nouveau nombre.
 *   1. Bouton dans les textes : `@Counter[<compteur>|<opération>|min:N|max:N]{libellé}` — sur la ligne de coût d'une action, dans une note,
 *      sur la carte de discussion. Opérations : « -2 » dépenser, « +1 » gagner, « =0 » fixer, « -? » / « +? » demander le nombre,
 *      « -(@actor.level + 1) » une formule. Le clic met le compteur à jour, refuse s'il n'y a pas assez (ou si le compteur est au maximum pour
 *      un gain) et laisse une carte avec un bouton « Undo ».
 *   2. Sur la fiche du personnage : un « − » et un « + » de part et d'autre de chaque compteur (Maj + clic : tout en bas / tout en haut).
 * Rien d'autre ne change : c'est le compteur de PF2e, que l'on peut toujours modifier à la main.
 */
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/** « -2 », « +1 », « =0 », « -? », « +? », « -(formule) » → { mode: "spend" | "gain" | "set", amount, ask, formula } ; null si illisible. */
export function parseOp(text) {
  const t = String(text ?? "").trim();
  const m = t.match(/^([+\-=])\s*(.+)$/s);
  if (!m) return null;
  const mode = { "-": "spend", "+": "gain", "=": "set" }[m[1]];
  const rest = m[2].trim();
  if (rest === "?") return mode === "set" ? null : { mode, amount: null, ask: true, formula: null };
  if (/^\d+$/.test(rest)) return { mode, amount: Number(rest), ask: false, formula: null };
  const f = rest.match(/^\((.+)\)$/s);
  if (f) return { mode, amount: null, ask: false, formula: f[1].trim() };
  return null;
}

/** « min:1 », « max:3 » → { min, max } (nombres ou null). */
export function parseOptions(parts) {
  const out = { min: null, max: null };
  for (const p of parts ?? []) {
    const m = String(p).trim().match(/^(min|max):(\d+)$/);
    if (m) out[m[1]] = Number(m[2]);
  }
  return out;
}

/**
 * Nouveau nombre du compteur. `res` = { value, max } ; `n` = le nombre de l'opération (déjà demandé ou calculé).
 * Renvoie { next, delta } ou { error } (texte pour le joueur).
 */
export function plan(op, res, n, label = "the counter") {
  const value = Number(res?.value) || 0;
  const max = Number.isFinite(Number(res?.max)) ? Number(res.max) : Infinity;
  const k = Math.floor(Number(n));
  if (!Number.isFinite(k) || k < 0) return { error: `${label}: that is not a number.` };
  if (op.mode === "set") {
    const next = Math.max(0, Math.min(max, k));
    return { next, delta: next - value };
  }
  if (op.mode === "spend") {
    if (k > value) return { error: `${label}: you have ${value} and need ${k}.` };
    return { next: value - k, delta: -k };
  }
  if (value >= max && k > 0) return { error: `${label} is already at its maximum (${max}).` };
  const next = Math.min(max, value + k);
  return { next, delta: next - value };
}

/** Bornes du nombre à demander pour « -? » / « +? ». */
export function askRange(op, res, opts = {}) {
  const value = Number(res?.value) || 0;
  const max = Number.isFinite(Number(res?.max)) ? Number(res.max) : Infinity;
  const room = op.mode === "spend" ? value : max - value;
  const lo = Math.max(1, opts.min ?? 1);
  const hi = Math.min(room, opts.max ?? Infinity);
  return { lo, hi };
}

export function registerCounterEnricher() {
  CONFIG.TextEditor.enrichers.push({
    pattern: /@Counter\[([^\]|]+)\|([^\]|]+)((?:\|[^\]|]+)*)\](?:\{([^}]+)\})?/g,
    enricher: async (match, options) => {
      const op = parseOp(match[2]);
      const a = document.createElement("a");
      a.classList.add("ff2e-counter");
      a.dataset.counter = match[1].trim();
      a.dataset.op = match[2].trim();
      const opts = parseOptions((match[3] ?? "").split("|").filter(Boolean));
      if (opts.min !== null) a.dataset.min = String(opts.min);
      if (opts.max !== null) a.dataset.max = String(opts.max);
      const item = options?.rollData?.item ?? options?.relativeTo;
      if (item?.uuid && item.documentName === "Item") a.dataset.itemUuid = item.uuid;
      a.dataset.tooltip = "Click: the counter of your sheet is updated for you (Undo in the chat)";
      const i = document.createElement("i");
      i.className = `fa-solid ${op?.mode === "gain" ? "fa-circle-plus" : op?.mode === "set" ? "fa-rotate-left" : "fa-circle-minus"}`;
      i.setAttribute("inert", "");
      a.append(i, " ", match[4] ?? `${match[1].trim()} ${match[2].trim()}`);
      return a;
    },
  });
}

async function askAmount(title, text, lo, hi) {
  const data = await foundry.applications.api.DialogV2.wait({
    window: { title },
    classes: ["ff2e-bp-dialog"],
    position: { width: 380 },
    content: `<div class="form-group"><label>${esc(text)} (${lo} to ${hi})</label>
      <div class="form-fields"><input type="number" name="n" min="${lo}" max="${hi}" step="1" value="${lo}" autofocus /></div></div>`,
    rejectClose: false,
    buttons: [
      { action: "ok", label: "OK", icon: "fa-solid fa-check", default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" },
    ],
  });
  if (!data || data === "cancel") return null;
  const n = Math.floor(Number(data.n));
  if (!Number.isFinite(n) || n < lo || n > hi) {
    ui.notifications.warn(`Enter a number from ${lo} to ${hi}.`);
    return null;
  }
  return n;
}

/**
 * Applique une opération à un compteur du personnage et laisse une carte « Undo ».
 * `spec` = { slug, op (texte), min, max } ; renvoie { before, after } ou null.
 */
export async function changeCounter(actor, spec, { item = null, card = true } = {}) {
  if (!actor) return ui.notifications.warn("Select your token (or open your character sheet) first."), null;
  if (!actor.isOwner) return ui.notifications.warn("You do not own this character."), null;
  const op = parseOp(spec.op);
  const res = actor.getResource?.(spec.slug);
  if (!op) return ui.notifications.warn(`Counter button: « ${spec.op} » is not understood.`), null;
  if (!res) return ui.notifications.warn(`${actor.name} has no « ${spec.slug} » counter (it comes with the class feature that gives it).`), null;
  const label = res.label ?? spec.slug;
  let n = op.amount;
  if (op.formula) {
    try {
      n = Math.floor(Number(Roll.safeEval(Roll.replaceFormulaData(op.formula, actor.getRollData()))));
    } catch (err) {
      return ui.notifications.warn(`${label}: the amount « ${op.formula} » could not be worked out.`), null;
    }
  }
  if (op.ask) {
    const { lo, hi } = askRange(op, res, spec);
    if (hi < lo) {
      const why = op.mode === "spend" ? `you have ${res.value} and need at least ${lo}` : `it is already at its maximum (${res.max})`;
      return ui.notifications.warn(`${label}: ${why}.`), null;
    }
    n = lo === hi ? lo : await askAmount(`${label}${item ? ` — ${item.name}` : ""}`, op.mode === "spend" ? `${label} to spend` : `${label} to add`, lo, hi);
    if (n === null) return null;
  }
  const p = plan(op, res, n, label);
  if (p.error) return ui.notifications.warn(p.error), null;
  if (p.delta === 0) return ui.notifications.info(`${label}: already at ${res.value}.`), null;
  const before = Number(res.value) || 0;
  await actor.updateResource(spec.slug, p.next);
  if (card) {
    const what = p.delta < 0 ? `${-p.delta} spent` : `${p.delta} gained`;
    await ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content: `<div class="ff2e-counter-card"><p class="ff2e-counter-title"><i class="fa-solid fa-gauge-high"></i> ${esc(label)}${item ? ` — ${esc(item.name)}` : ""}</p>
        <p>${before} → <strong>${p.next}</strong>${Number.isFinite(Number(res.max)) ? ` / ${res.max}` : ""} (${what})</p>
        <button type="button" data-ff2e-counter="undo"><i class="fa-solid fa-rotate-left"></i> Undo</button></div>`,
      flags: { [MODULE_ID]: { counter: { actorUuid: actor.uuid, slug: spec.slug, label, delta: p.delta, undone: false } } },
    });
  }
  return { before, after: p.next };
}

export async function undoCounter(message) {
  const s = message.flags?.[MODULE_ID]?.counter;
  if (!s || s.undone) return;
  const actor = await fromUuid(s.actorUuid);
  if (!actor?.isOwner) return ui.notifications.warn("You do not own this character.");
  const res = actor.getResource?.(s.slug);
  if (res) {
    const max = Number.isFinite(Number(res.max)) ? Number(res.max) : Infinity;
    await actor.updateResource(s.slug, Math.max(0, Math.min(max, (Number(res.value) || 0) - s.delta)));
  }
  await message.update({ [`flags.${MODULE_ID}.counter.undone`]: true });
}

/** « − » et « + » autour de chaque compteur de la fiche (`li.special-resource input[data-resource]`). Renvoie le nombre de compteurs équipés. */
export function addSheetButtons(root, onClick) {
  let n = 0;
  for (const input of root?.querySelectorAll?.("li.special-resource input[data-resource]") ?? []) {
    const li = input.closest("li.special-resource");
    if (!li || li.dataset.ff2eButtons) continue;
    li.dataset.ff2eButtons = "1";
    const make = (delta, sign, tip) => {
      const a = document.createElement("a");
      a.className = "ff2e-res-btn";
      a.dataset.delta = String(delta);
      a.dataset.tooltip = tip;
      a.textContent = sign;
      a.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        onClick(input.dataset.resource, delta, event.shiftKey);
      });
      return a;
    };
    input.before(make(-1, "−", "Lower by 1 (Shift: down to 0)"));
    input.after(make(1, "+", "Raise by 1 (Shift: up to the maximum)"));
    n += 1;
  }
  return n;
}

export function registerCounters() {
  document.addEventListener("click", (event) => {
    const link = event.target?.closest?.("a.ff2e-counter");
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    const { actor, item } = actorOf(link);
    const spec = { slug: link.dataset.counter, op: link.dataset.op, min: link.dataset.min ? Number(link.dataset.min) : null, max: link.dataset.max ? Number(link.dataset.max) : null };
    changeCounter(actor, spec, { item }).catch((err) => error("Compteur", err));
  });

  Hooks.on("renderChatMessageHTML", (message, html) => {
    const s = message.flags?.[MODULE_ID]?.counter;
    if (!s) return;
    const button = html.querySelector?.("button[data-ff2e-counter='undo']");
    if (!button) return;
    if (s.undone) {
      const note = document.createElement("p");
      note.className = "ff2e-counter-undone";
      note.innerHTML = "<strong>Undone</strong>: the counter is back where it was.";
      button.replaceWith(note);
      html.querySelector(".ff2e-counter-card")?.classList.add("undone");
      return;
    }
    const actor = fromUuidSync(s.actorUuid);
    if (!actor?.isOwner) return button.remove();
    button.addEventListener("click", (event) => {
      event.preventDefault();
      button.disabled = true;
      undoCounter(message).catch((err) => error("Compteur (undo)", err));
    });
  });

  const onRender = (app, html) => {
    try {
      const actor = app?.actor ?? app?.document;
      if (!actor?.isOwner || actor.type !== "character") return;
      const root = html?.[0] ?? html ?? app.element?.[0] ?? app.element;
      addSheetButtons(root, (slug, delta, all) => {
        const res = actor.getResource?.(slug);
        if (!res) return;
        const max = Number.isFinite(Number(res.max)) ? Number(res.max) : Infinity;
        const value = Number(res.value) || 0;
        const next = all ? (delta < 0 ? 0 : (Number.isFinite(max) ? max : value)) : Math.max(0, Math.min(max, value + delta));
        if (next !== value) actor.updateResource(slug, next).catch((err) => error("Compteur (fiche)", err));
      });
    } catch (err) {
      error("Compteurs de la fiche", err);
    }
  };
  Hooks.on("renderCharacterSheetPF2e", onRender);
  Hooks.on("renderActorSheet", onRender);
}
