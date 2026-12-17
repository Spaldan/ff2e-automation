import { MODULE_ID, error } from "./const.mjs";

/**
 * (1.2.8) Warmage — prix du sang en un clic, et saignement de Blood Weapon sans jet de récupération.
 *
 * 1. Bouton « @BloodPrice[<id>]{libellé} » dans les fiches (remplace l'ancien bouton de dégâts + la saisie à la main du compteur) :
 *    le prix est calculé (dés selon le niveau, coût fixe, ou fenêtre quand le prix est au choix), les points de vie sont retirés,
 *    le compteur « Blood Price paid » et le nombre de dés payés sont notés, et une carte dans la discussion dit ce qui se déclenche
 *    pour ce personnage (Dark / Scarlet Delirium — effets posés —, Blackblood du sentiment, Focused Repayment…). La carte a un bouton « Undo »
 *    (document : « you can choose whether to pay that price when you know the result »).
 *    Document (Key Terms) : les points de vie sacrifiés ne sont pas des dégâts (ni résistance ni immunité) : mise à jour directe.
 * 2. Effets qui portent flags.ff2e-automation.turnBleed (« Stance: Blood Weapon ») : à la fin de chaque tour du porteur, le
 *    saignement est appliqué tout seul, sans l'état « dégâts persistants » de PF2e — donc sans jet de récupération. Retirer l'effet
 *    (quitter la posture) arrête le saignement (document : « When you Dismiss this stance […] the persistent bleed damage
 *    immediately ends. You can choose to forgo saving against this persistent damage. »).
 */

const lvl = (a) => Number(a.level ?? a.system?.details?.level?.value) || 1;
const con = (a) => Number(a.system?.abilities?.con?.mod) || 0;
const half = (a) => Math.max(1, Math.floor(lvl(a) / 2));
const steps = (a, ...levels) => levels.filter((l) => lvl(a) >= l).length;
const every4 = (a) => 1 + Math.floor((lvl(a) - 1) / 4);
const opt = (a, o) => !!a.rollOptions?.all?.[o];
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

/**
 * Les prix du document du Warmage, par identifiant. Champs (fonctions du personnage) :
 *   dice / maxDice : nombre de dés (fixe, ou au choix entre dice et maxDice) ; die : faces (6 par défaut)
 *   flat / maxFlat : coût fixe, ou au choix de 1 à maxFlat ; unit : libellé de la valeur demandée ; mult : prix = valeur × mult
 *   choices(a)     : autres prix possibles (boutons radio) ; twice(a) : libellé d'une case « doubler »
 *   after(c)       : ligne(s) ajoutée(s) à la carte ; damaging : le prix paie une capacité qui inflige des dégâts
 */
export const PRICES = {
  "blood-strike": { name: "Blood Strike", dice: every4, damaging: true },
  "blood-panic": { name: "Blood Panic", dice: () => 1, maxDice: every4,
    after: (c) => [`Blood Panic: +${c.dice} status bonus to the target’s next initiative roll (set the counter of Effect: Blood Panic to ${c.dice}).`] },
  "blood-aegis": { name: "Blood Aegis", maxFlat: (a) => 2 * lvl(a),
    after: (c) => [`Blood Aegis: the triggering creature gains ${c.paid} temporary Hit Points (1 minute).`] },
  "blood-vigil": { name: "Blood Vigil", maxFlat: (a) => Math.max(3, lvl(a)),
    after: (c) => [`Blood Vigil: range ${5 * c.paid} feet.`] },
  "blood-pain": { name: "Blood Pain", dice: () => 1, maxDice: every4, damaging: true,
    after: (c) => [`Blood Pain: on a hit, the target takes @Damage[${c.dice}d8[mental]]{${c.dice}d8 mental damage} plus @Damage[${c.paid}[e-shadow]]{${c.paid} shadow damage}.`] },
  "blood-strength": { name: "Blood Strength", dice: (a) => 1 + steps(a, 9, 16),
    choices: (a) => {
      const scarlet = lvl(a) >= 9 && (opt(a, "ff2e-warmage-sentiment:sentiment-of-pride") || opt(a, "scarlet-wanderer:sentiment-of-pride"));
      if (!scarlet) return [];
      const [p1, p2, p3] = lvl(a) >= 16 ? [9, 12, 15] : [6, 8, 10];
      return [
        { flat: p1, label: `Scarlet Price: set price of ${p1}` },
        { flat: p2, label: `Scarlet Price: ${p2} (+10-foot status bonus to your Speeds)`, after: "Blood Strength: +10-foot status bonus to your Speeds until the end of your next turn (tick it in the menu of Effect: Blood Strength)." },
        { flat: p3, label: `Scarlet Price: ${p3} (bonus +3, +20-foot status bonus to your Speeds)`, after: "Blood Strength: the status bonus is +3 and your Speeds gain a +20-foot status bonus until the end of your next turn." },
      ];
    },
    twice: (a) => (opt(a, "feat:blood-rush") ? "Blood Rush: double the Blood Price (Blood Strength becomes a free action)" : null) },
  "blood-vengeance": { name: "Blood Vengeance", dice: (a) => 1 + steps(a, 5, 9, 12, 16, 19), damaging: true },
  "bloody-relief": { name: "Bloody Relief", dice: () => 1, maxDice: lvl,
    after: (c) => [`Bloody Relief: the target recovers @Damage[(${c.dice}d6 + ${c.paid})[healing]]{${c.dice}d6 + ${c.paid} Hit Points}.`] },
  "dark-arts": { name: "Dark Arts", flat: half },
  "dark-pariah": { name: "Dark Pariah", dice: () => 1, maxDice: (a) => 1 + Math.floor(lvl(a) / 6),
    after: (c) => [`Dark Pariah: no status penalty and a +${c.dice} status bonus to this Diplomacy check.`] },
  "dark-passenger": { name: "Dark Passenger", dice: (a) => 2 + Math.floor(Math.max(lvl(a) - 4, 0) / 2), damaging: true },
  "dark-missionary": { name: "Dark Missionary", dice: () => 1, maxDice: (a) => Math.max(1, Math.ceil(lvl(a) / 2)), unit: "Number of d6 (up to the rank of the spell)",
    after: (c) => [`Dark Missionary: the initial radius of Dark Force is ${5 * c.paid} feet (5 feet times the Blood Price paid).`] },
  "dark-seal": { name: "Dark Seal", dice: () => 1, maxDice: lvl, damaging: true },
  "weight-of-sin": { name: "Weight of Sin", dice: () => 2, damaging: true },
  scourge: { name: "Scourge", flat: half, damaging: true },
  "push-through": { name: "Push Through", dice: () => 1, maxDice: half,
    after: (c) => [`Push Through: +${c.dice} status bonus to the triggering check.`] },
  "sworn-shield": { name: "Sworn Shield", maxFlat: (a) => Math.max(1, Number(a.system?.attributes?.hp?.max) || 1), unit: "Hit Points (up to the Hit Points you would recover)",
    after: (c) => [`Sworn Shield: your ward recovers @Damage[${c.paid}[healing]]{${c.paid} Hit Points}.`] },
  "ebony-slash": { name: "Ebony Slash", dice: () => 2, damaging: true },
  "blood-blitz": { name: "Blood Blitz", flat: (a) => 2 * lvl(a), damaging: true },
  "living-shadow": { name: "Living Shadow", flat: (a) => 2 * lvl(a) },
  "life-shaver": { name: "Life Shaver", flat: half, damaging: true },
  "soul-eater": { name: "Soul Eater", flat: lvl, damaging: true },
  "brooding-gaze": { name: "Brooding Gaze", flat: half, damaging: true,
    choices: (a) => (opt(a, "feat:brooding-prowess") ? [{ flat: lvl(a), label: `Brooding Prowess: your full level (${lvl(a)}) — the cone becomes 45 feet` }] : []) },
  "improved-darkside-strength": { name: "Improved Darkside Strength", flat: (a) => Math.max(0, con(a)), damaging: true },
  "undead-rebirth": { name: "Undead Rebirth", dice: () => 1, maxDice: () => 30, die: () => 8, unit: "Level of the creature (1d8 per level)" },
  "dark-mysticism": { name: "Dark Mysticism", maxFlat: () => 10, mult: 2, unit: "Rank of the spell (the price is double the rank)", damaging: true },
  any: { name: "Blood Price", maxFlat: (a) => Math.max(1, Number(a.system?.attributes?.hp?.value) || 1), unit: "Hit Points" },
  dice: { name: "Blood Price", dice: () => 1, maxDice: () => 30 },
};

/** Lit un identifiant : entrée de la table, ou prix écrit en clair (« 3d6 », « 12 »). */
export function priceOf(id) {
  const key = String(id ?? "").trim();
  if (PRICES[key]) return { id: key, ...PRICES[key] };
  let m = key.match(/^(\d+)d(\d+)$/);
  if (m) return { id: key, name: "Blood Price", dice: () => Number(m[1]), die: () => Number(m[2]) };
  m = key.match(/^(\d+)$/);
  if (m) return { id: key, name: "Blood Price", flat: () => Number(m[1]) };
  return null;
}

/* -------------------------------------------- */
/*  Bouton dans les textes                      */
/* -------------------------------------------- */

export function registerBloodPriceEnricher() {
  CONFIG.TextEditor.enrichers.push({
    pattern: /@BloodPrice\[([^\]]+)\](?:\{([^}]+)\})?/g,
    enricher: async (match, options) => {
      const a = document.createElement("a");
      a.classList.add("ff2e-blood-price");
      a.dataset.price = match[1].trim();
      const item = options?.rollData?.item ?? options?.relativeTo;
      if (item?.uuid && item.documentName === "Item") a.dataset.itemUuid = item.uuid;
      a.dataset.tooltip = "Blood Price: click to pay it (Hit Points and counter are updated for you)";
      const i = document.createElement("i");
      i.className = "fa-solid fa-droplet";
      i.setAttribute("inert", "");
      a.append(i, " ", match[2] ?? priceOf(match[1])?.name ?? "Blood Price");
      return a;
    },
  });
}

export function actorOf(link) {
  const item = link.dataset.itemUuid ? fromUuidSync(link.dataset.itemUuid) : null;
  if (item?.actor) return { actor: item.actor, item };
  const li = link.closest("[data-message-id]");
  const msg = li ? game.messages.get(li.dataset.messageId) : null;
  const fromMsg = msg?.actor ?? (msg?.speaker ? ChatMessage.getSpeakerActor(msg.speaker) : null);
  if (fromMsg) return { actor: fromMsg, item: msg?.item ?? null };
  const app = link.closest(".application, .app");
  const inst = app ? foundry.applications.instances.get(app.id) ?? Object.values(ui.windows ?? {}).find((w) => w.id === app.id) : null;
  const doc = inst?.document ?? inst?.actor ?? inst?.object ?? null;
  if (doc?.documentName === "Actor") return { actor: doc, item: null };
  if (doc?.actor) return { actor: doc.actor, item: doc };
  const actor = canvas?.tokens?.controlled?.[0]?.actor ?? game.user.character ?? null;
  return { actor, item };
}

/* -------------------------------------------- */
/*  Choix (seulement quand le prix est variable) */
/* -------------------------------------------- */

async function askPrice(actor, price) {
  const dice = price.dice ? Math.max(0, Math.floor(price.dice(actor))) : 0;
  const maxDice = price.maxDice ? Math.max(dice, Math.floor(price.maxDice(actor))) : dice;
  const die = price.die ? price.die(actor) : opt(actor, "blood-and-darkness-d8") ? 8 : 6;
  const flat = price.flat ? Math.max(0, Math.floor(price.flat(actor))) : null;
  const maxFlat = price.maxFlat ? Math.max(1, Math.floor(price.maxFlat(actor))) : null;
  const mult = price.mult ?? 1;
  const choices = price.choices ? price.choices(actor) : [];
  const twice = price.twice ? price.twice(actor) : null;
  const variableDice = maxDice > dice;
  const base = { dice, die, flat, mult, twice: false, after: [] };
  if (!variableDice && maxFlat === null && !choices.length && !twice) return base;

  const rows = [];
  if (variableDice) {
    rows.push(`<div class="form-group"><label>${esc(price.unit ?? `Number of d${die} (${dice} to ${maxDice})`)}</label>
      <div class="form-fields"><input type="number" name="n" min="${dice}" max="${maxDice}" step="1" value="${dice}" autofocus /></div></div>`);
  } else if (maxFlat !== null) {
    rows.push(`<div class="form-group"><label>${esc(price.unit ?? "Hit Points")} (1 to ${maxFlat})</label>
      <div class="form-fields"><input type="number" name="n" min="1" max="${maxFlat}" step="1" value="" placeholder="1 – ${maxFlat}" autofocus /></div></div>`);
  }
  if (choices.length) {
    const first = dice ? `Roll ${dice}d${die}` : `${flat} Hit Points`;
    const radio = (v, label, checked) => `<label class="ff2e-bp-choice"><input type="radio" name="choice" value="${v}" ${checked ? "checked" : ""} /> ${esc(label)}</label>`;
    rows.push(`<div class="ff2e-bp-choices">${radio(-1, first, true)}${choices.map((c, i) => radio(i, c.label, false)).join("")}</div>`);
  }
  if (twice) rows.push(`<label class="ff2e-bp-choice"><input type="checkbox" name="twice" /> ${esc(twice)}</label>`);

  const data = await foundry.applications.api.DialogV2.wait({
    window: { title: `Blood Price — ${price.name}` },
    classes: ["ff2e-bp-dialog"],
    position: { width: 420 },
    content: rows.join(""),
    rejectClose: false,
    buttons: [
      { action: "pay", label: "Pay the Blood Price", icon: "fa-solid fa-droplet", default: true, callback: (event, button) => new foundry.applications.ux.FormDataExtended(button.form).object },
      { action: "cancel", label: "Cancel", icon: "fa-solid fa-xmark" },
    ],
  });
  if (!data || data === "cancel") return null;

  const out = { ...base, twice: !!data.twice };
  const picked = choices[Number(data.choice)];
  if (picked) {
    out.dice = 0;
    out.flat = picked.flat;
    if (picked.after) out.after.push(picked.after);
    return out;
  }
  if (variableDice || maxFlat !== null) {
    const n = Math.floor(Number(data.n));
    const [lo, hi] = variableDice ? [dice, maxDice] : [1, maxFlat];
    if (!Number.isFinite(n) || n < lo || n > hi) {
      ui.notifications.warn(`Blood Price — ${price.name}: enter a number from ${lo} to ${hi}.`);
      return null;
    }
    if (variableDice) out.dice = n;
    else out.flat = n * mult;
  }
  return out;
}

/* -------------------------------------------- */
/*  Paiement                                    */
/* -------------------------------------------- */

const SENTIMENTS = ["anger", "anxiety", "devotion", "grief", "pain", "pride", "vengeance"];
const EMANATION = "@Template[type:emanation|distance:15]{15-foot emanation}";

/** Ce que le document attache au paiement d'un prix, pour ce personnage. */
function triggers(actor, c) {
  const lines = [];
  const L = lvl(actor);
  const atLeastHalf = 2 * c.paid >= L;
  if (opt(actor, "feature:blackblood") && L >= 12 && c.paid > 0) {
    const s = SENTIMENTS.find((x) => opt(actor, `ff2e-warmage-sentiment:sentiment-of-${x}`));
    const dc = Number(actor.system?.attributes?.classDC?.value) || 0;
    const will = dc ? `@Check[will|dc:${dc}|basic]{basic Will save against your class DC}` : "basic Will save against your class DC";
    const bb = {
      anger: () => `all enemies within a ${EMANATION} take @Damage[${Math.floor(c.paid / 2)}[e-shadow]]{${Math.floor(c.paid / 2)} shadow damage}.`,
      anxiety: () => `enemies in a ${EMANATION} suffer a –1 status penalty to their Will saves and to Perception checks.`,
      devotion: () => (atLeastHalf ? `all enemies in a ${EMANATION} take a –1 status penalty to attack rolls against creatures other than you.` : null),
      grief: () => `each ally affected by this ability gains ${c.paid} temporary Hit Points until the start of your next turn (not you).`,
      pain: () => `you can force one creature within 30 feet of you to take @Damage[${c.paid}[mental]]{${c.paid} mental damage}, with a ${will}.`,
      pride: () => (atLeastHalf ? `all allies in a ${EMANATION} gain a +10-foot status bonus to their movement speeds until the end of their next turn.` : null),
      vengeance: () => (atLeastHalf ? `all allies in a ${EMANATION} with an enemy within their melee reach can spend a reaction to Strike that enemy, with a penalty of ${Math.max(0, L - Math.floor(c.paid / 2))}.` : null),
    }[s]?.();
    if (bb) lines.push(`<strong>Blackblood</strong>: ${bb}`);
  }
  if (c.damaging && c.paid > 0) {
    const d8 = c.die === 8 && opt(actor, "feat:blood-and-darkness");
    if (opt(actor, "feat:blood-and-darkness") && c.dice > 0) lines.push(`<strong>Blood and Darkness</strong>: +${(d8 ? 4 : 2) * c.dice} damage with this ability (${d8 ? 4 : 2} per die).`);
    if (opt(actor, "feat:eventide") && c.dice > 0) lines.push(`<strong>Eventide</strong>: +${2 * c.dice} damage (2 per die).`);
    if (opt(actor, "feat:eventide") && c.dice === 0 && atLeastHalf) lines.push("<strong>Eventide</strong>: +10 to the damage roll (flat cost of at least half your level).");
  }
  const repay = actor.itemTypes?.spell?.find((s) => (s.slug ?? game.pf2e.system.sluggify(s.name)) === "focused-repayment");
  if (repay && c.paid > 0 && (Number(actor.system?.resources?.focus?.value) || 0) > 0) {
    const n = Math.min(c.paid, 2 * L + con(actor));
    lines.push(`<strong>Focused Repayment</strong> (reaction, 1 Focus Point): you recover @Damage[${n}[healing]]{${n} Hit Points}.`);
  }
  return lines;
}

/**
 * Paie un prix du sang. `spec` : identifiant de PRICES, « NdM » ou un nombre.
 * Renvoie le message créé (ou null si le joueur annule).
 */
export async function payBloodPrice(actor, spec = "any", { item = null } = {}) {
  if (!actor) {
    ui.notifications.warn("Blood Price: open this ability from your character sheet, or select your token first.");
    return null;
  }
  if (!actor.isOwner) {
    ui.notifications.warn(`Blood Price: you do not own ${actor.name}.`);
    return null;
  }
  const price = priceOf(spec);
  if (!price) {
    ui.notifications.error(`Blood Price: unknown price « ${spec} ».`);
    return null;
  }
  if (price.name === "Blood Price" && item?.name) price.name = item.name;
  const pick = await askPrice(actor, price);
  if (!pick) return null;

  // 1. Le prix
  let rolled = null;
  let total = pick.flat ?? 0;
  if (pick.dice > 0) {
    rolled = await new Roll(`${pick.dice}d${pick.die}`).evaluate();
    try {
      await game.dice3d?.showForRoll?.(rolled, game.user, true);
    } catch (err) {
      /* Dice So Nice absent ou occupé : le résultat est écrit sur la carte */
    }
    total = rolled.total;
  }
  const detail = [];
  if (rolled) detail.push(`${pick.dice}d${pick.die} (${rolled.dice.flatMap((d) => d.results.map((r) => r.result)).join(", ")}) = <strong>${total}</strong>`);
  else detail.push(`<strong>${total}</strong> Hit Points`);
  if (pick.twice) {
    total *= 2;
    detail.push(`doubled: <strong>${total}</strong>`);
  }
  const sacrifice = actor.itemTypes.effect.find((e) => e.flags?.[MODULE_ID]?.bloodSacrifice);
  const mode = opt(actor, "blood-sacrifice:double") ? "double" : opt(actor, "blood-sacrifice:lower") ? "lower" : null;
  if (sacrifice && mode === "double") {
    total *= 2;
    detail.push(`Blood Sacrifice (double): <strong>${total}</strong>`);
  } else if (sacrifice && mode === "lower") {
    total = Math.max(0, total - Math.max(0, con(actor)));
    detail.push(`Blood Sacrifice (–${Math.max(0, con(actor))}): <strong>${total}</strong>`);
  }

  // 2. Peut-elle le payer ?
  const hp = actor.system.attributes.hp;
  if (total >= hp.value && total > 0) {
    const ok = await foundry.applications.api.DialogV2.confirm({
      window: { title: `Blood Price — ${price.name}` },
      content: `<p>This Blood Price is <strong>${total}</strong> and you have <strong>${hp.value}</strong> Hit Points: paying it brings you to 0 Hit Points.</p><p>Pay it anyway?</p>`,
      rejectClose: false,
    });
    if (!ok) {
      return ChatMessage.create({
        speaker: ChatMessage.getSpeaker({ actor }),
        content: `<div class="ff2e-bp-card"><p class="ff2e-bp-title"><i class="fa-solid fa-droplet"></i> Blood Price — ${esc(price.name)}</p><p>${detail.join(" · ")}</p><p><strong>Not paid</strong>: the action is lost with no effect.</p></div>`,
      });
    }
  }

  // 3. Points de vie, compteur, dés payés
  const before = { hp: hp.value, counter: actor.getResource?.("blood-price")?.value ?? null, dice: actor.flags?.ff2e?.bloodPriceDice ?? 0 };
  const paid = Math.min(total, hp.value);
  const ctx = { paid: total, dice: pick.dice > 0 ? pick.dice : 0, die: pick.die, damaging: !!price.damaging };
  await actor.update({ "system.attributes.hp.value": hp.value - paid, "flags.ff2e.bloodPriceDice": ctx.dice });
  if (before.counter !== null) await actor.updateResource("blood-price", total);

  // 4. Ce qui se déclenche
  const lines = [];
  const state = { actorUuid: actor.uuid, paid, before, created: [], removed: [] };
  if (sacrifice && mode) {
    state.removed.push(sacrifice.toObject());
    await sacrifice.delete();
  }
  // Dark Delirium / Quietus : « Effect: Dark Delirium » porte les PV temporaires (règle TempHP de PF2e : ils partent avec l'effet, à la fin du prochain tour)
  const tempUuid = total > 0 ? actor.itemTypes.effect.map((e) => e.flags?.[MODULE_ID]?.bloodPriceTempHp).find(Boolean) : null;
  if (tempUuid) {
    const t = Math.max(1, Math.floor(total / 2));
    const now = Number(actor.system.attributes.hp.temp) || 0;
    const src = t > now ? await Promise.resolve(fromUuid(tempUuid)).catch(() => null) : null;
    if (src) {
      for (const old of actor.itemTypes.effect.filter((e) => e.flags?.[MODULE_ID]?.bloodPriceTempFx)) {
        state.removed.push(old.toObject());
        await old.delete();
      }
      const data = src.toObject();
      data.system.badge = { type: "counter", value: t, min: 1, max: 999, labels: null };
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.bloodPriceTempFx`, true);
      foundry.utils.setProperty(data, "_stats.compendiumSource", tempUuid);
      const [made] = await actor.createEmbeddedDocuments("Item", [data]);
      if (made) state.created.push(made.id);
      lines.push(`<strong>Dark Delirium</strong>: you gain ${t} temporary Hit Points until the end of your next turn (effect added: they leave with it).`);
    } else if (t <= now) {
      lines.push(`<strong>Dark Delirium</strong>: ${t} temporary Hit Points — you already have ${now}, nothing changes.`);
    } else {
      // l'effet du compendium n'est pas lisible (compendium caché aux joueurs…) : les PV temporaires sont écrits sur la fiche
      await actor.update({ "system.attributes.hp.temp": t });
      lines.push(`<strong>Dark Delirium</strong>: you gain ${t} temporary Hit Points until the end of your next turn (written on your sheet: remove them at the end of that turn).`);
    }
  }
  const bonusUuid = total > 0 ? actor.itemTypes.effect.map((e) => e.flags?.[MODULE_ID]?.bloodPriceBonus).find(Boolean) : null;
  if (bonusUuid) {
    const src = await Promise.resolve(fromUuid(bonusUuid)).catch(() => null);
    const n = Math.min(total, Math.floor(lvl(actor) / 2));
    if (!src && n > 0) {
      lines.push(`<strong>Scarlet Delirium</strong>: +${n} status bonus to your next successful damage roll before the end of your next turn (add it in the damage roll window).`);
    }
    if (src && n > 0) {
      for (const old of actor.itemTypes.effect.filter((e) => e.flags?.[MODULE_ID]?.bloodPriceBonusFx)) await old.delete();
      const data = src.toObject();
      data.system.badge = { type: "counter", value: n, min: 1, max: 99, labels: null };
      foundry.utils.setProperty(data, `flags.${MODULE_ID}.bloodPriceBonusFx`, true);
      foundry.utils.setProperty(data, "_stats.compendiumSource", bonusUuid);
      const [made] = await actor.createEmbeddedDocuments("Item", [data]);
      if (made) state.created.push(made.id);
      lines.push(`<strong>Scarlet Delirium</strong>: +${n} status bonus to your next successful damage roll before the end of your next turn (effect added; it is removed after that roll).`);
    }
  }
  for (const text of [...(price.after ? price.after(ctx) : []), ...pick.after]) lines.push(esc(text).replace(/@(Damage|Check|Template)\[/g, "@$1["));
  lines.push(...triggers(actor, ctx));

  // 5. La carte
  const short = paid < total ? ` (only ${paid} Hit Points were left)` : "";
  const content = `<div class="ff2e-bp-card">
    <p class="ff2e-bp-title"><i class="fa-solid fa-droplet"></i> Blood Price — ${esc(price.name)}</p>
    <p>${detail.join(" · ")}</p>
    <p>Hit Points ${before.hp} → <strong>${before.hp - paid}</strong>${short}${before.counter !== null ? ` · « Blood Price paid » = <strong>${total}</strong>` : ""}</p>
    ${lines.length ? `<ul class="ff2e-bp-lines">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>` : ""}
    <button type="button" data-ff2e-bp="undo"><i class="fa-solid fa-rotate-left"></i> Undo — I don’t pay (the action is lost)</button>
  </div>`;
  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor }),
    content,
    flags: { [MODULE_ID]: { bloodPrice: state } },
  });
}

export async function undoBloodPrice(message) {
  const s = message.flags?.[MODULE_ID]?.bloodPrice;
  if (!s || s.undone) return;
  const actor = await fromUuid(s.actorUuid);
  if (!actor?.isOwner) return ui.notifications.warn("Blood Price: you do not own this character.");
  const hp = actor.system.attributes.hp;
  const changes = { "system.attributes.hp.value": Math.min(hp.max, hp.value + s.paid), "flags.ff2e.bloodPriceDice": s.before.dice ?? 0 };
  await actor.update(changes);
  if (s.before.counter !== null && actor.getResource?.("blood-price")) await actor.updateResource("blood-price", s.before.counter);
  const ids = (s.created ?? []).filter((id) => actor.items.has(id));
  if (ids.length) await actor.deleteEmbeddedDocuments("Item", ids);
  if (s.removed?.length) await actor.createEmbeddedDocuments("Item", s.removed, { keepId: true });
  await message.update({ [`flags.${MODULE_ID}.bloodPrice.undone`]: true });
}

/* -------------------------------------------- */
/*  Saignement de fin de tour                   */
/* -------------------------------------------- */

export async function turnBleed(combatant) {
  const actor = combatant?.actor;
  if (!actor || actor.isDead) return;
  for (const fx of actor.itemTypes.effect) {
    if (fx.flags?.[MODULE_ID]?.turnBleed !== "half-level") continue;
    const n = Math.floor(lvl(actor) / 2);
    if (n <= 0 || (Number(actor.system.attributes.hp?.value) || 0) <= 0) continue;
    const token = combatant.token ?? actor.getActiveTokens(true, true)[0];
    if (!token) continue;
    await actor.applyDamage({ damage: n, token, skipIWR: true, breakdown: [`${fx.name}: persistent bleed ${n} (no recovery check — it ends with the stance)`] });
  }
}

/* -------------------------------------------- */
/*  Branchements                                */
/* -------------------------------------------- */

export function registerBloodPrice() {
  document.addEventListener("click", (event) => {
    const link = event.target?.closest?.("a.ff2e-blood-price");
    if (!link) return;
    event.preventDefault();
    event.stopPropagation();
    const { actor, item } = actorOf(link);
    payBloodPrice(actor, link.dataset.price, { item }).catch((err) => error("Blood Price", err));
  });

  Hooks.on("renderChatMessageHTML", (message, html) => {
    const s = message.flags?.[MODULE_ID]?.bloodPrice;
    if (!s) return;
    const button = html.querySelector?.("button[data-ff2e-bp='undo']");
    if (!button) return;
    if (s.undone) {
      const note = document.createElement("p");
      note.className = "ff2e-bp-undone";
      note.innerHTML = "<strong>Undone</strong>: not paid, Hit Points and counter restored.";
      button.replaceWith(note);
      html.querySelector(".ff2e-bp-card")?.classList.add("undone");
      return;
    }
    const actor = fromUuidSync(s.actorUuid);
    if (!actor?.isOwner) return button.remove();
    button.addEventListener("click", (event) => {
      event.preventDefault();
      button.disabled = true;
      undoBloodPrice(message).catch((err) => error("Blood Price (undo)", err));
    });
  });

  // Le bonus de Scarlet Delirium vaut pour « your next successful damage roll » : l'effet part avec ce jet.
  Hooks.on("createChatMessage", (message, options, userId) => {
    if (userId !== game.user.id || !message.isDamageRoll) return;
    const actor = message.actor;
    const fx = actor?.itemTypes?.effect?.filter((e) => e.flags?.[MODULE_ID]?.bloodPriceBonusFx) ?? [];
    if (!fx.length) return;
    const used = (message.flags?.pf2e?.modifiers ?? []).some((m) => m.slug === "blood-price-bonus" && m.enabled !== false);
    if (used) for (const e of fx) e.delete().catch((err) => error("Blood Price (bonus)", err));
  });

  Hooks.on("pf2e.endTurn", (combatant) => {
    turnBleed(combatant).catch((err) => error("Blood Weapon", err));
  });
}
