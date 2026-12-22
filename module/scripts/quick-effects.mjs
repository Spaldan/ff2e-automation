import { MODULE_ID, error } from "./const.mjs";

/**
 * (1.2.12) Moins de clics (demande du 13/12/2026 : « rendre cela plus accessible et simple à utiliser […] tout en général »).
 *
 * 1. Effet d'une action posé dès « Use ». PF2e publie la carte de l'action avec un bouton « Apply Effect » (302 actions du module) :
 *    le module clique ce bouton pour celui qui a utilisé l'action (même traitement que PF2e : c'est son bouton).
 * 2. Une seule posture à la fois : poser un effet « Stance: … » (nom, ou slug « stance-… ») retire les autres postures du personnage
 *    (PF2e ne le fait pas : vu en jeu). Exception : le don Fuse Stance du Monk (deux postures fusionnées).
 * 3. Cases « pour ce jet » décochées seules. Les fiches dont la note disait « untick it after… » portent
 *    flags.ff2e-automation.autoUntick = [{ option, slugs, on: "damage" | "check", miss? }] (tools/less_clicks.py) :
 *    quand un jet du personnage a utilisé un des modificateurs (slugs) de la case, elle est décochée ; « miss » : aussi après
 *    une attaque ratée de cette Frappe (la case valait « pour cette Frappe »).
 * 4. (1.2.43) « You or an ally » (Magitek Barrier, remarque du 20/12/2026 : « s'applique automatiquement à celui qui l'utilise.
 *    Pourtant c'est bien précisé que c'est "vous ou un allié" »). Une fiche qui porte flags.ff2e-automation.effectTarget = "ally"
 *    pose son effet sur le ou les jetons ciblés par celui qui l'utilise ; sans cible, sur lui-même comme avant. L'effet garde
 *    l'origine (durée comptée sur le tour de l'utilisateur) et le niveau de l'utilisateur (« @actor.level » des règles lu sur l'effet).
 *    Un joueur ne peut pas modifier le personnage d'un autre : la demande passe alors par le MJ connecté (socket du module).
 * Réglage du monde « quickEffects » (activé par défaut) pour revenir au fonctionnement de PF2e.
 */

const on = () => {
  try {
    return game.settings.get(MODULE_ID, "quickEffects") !== false;
  } catch (err) {
    return true;
  }
};

/* ---------------------------------- 1. « Apply Effect » ---------------------------------- */

const pending = new Set();

function clickApply(id, tries = 0) {
  if (!pending.has(id)) return;
  const sel = `[data-message-id="${id}"] button[data-action="applyEffect"]`;
  const button = document.querySelector(`.chat-log ${sel}`) ?? document.querySelector(sel);
  if (button && !button.disabled) {
    pending.delete(id);
    button.click();
    return;
  }
  if (tries < 12) setTimeout(() => clickApply(id, tries + 1), 250);
  else pending.delete(id);
}

/* ---------------------------------- 4. Effet sur le jeton ciblé (« you or an ally ») ---------------------------------- */

const SOCKET = `module.${MODULE_ID}`;
const EFFECT_PACK = "Compendium.world.ff2e-effects.Item.";

/** Acteurs visés par l'utilisateur de l'action : les jetons ciblés (sans doublon) ; aucun = lui-même (fonction pure). */
export function effectRecipients(self, targeted) {
  const seen = new Set();
  const out = [];
  for (const actor of targeted ?? []) {
    if (!actor?.uuid || seen.has(actor.uuid)) continue;
    seen.add(actor.uuid);
    out.push(actor);
  }
  return out.length ? out : self ? [self] : [];
}

/** Dans les règles d'un effet posé sur un autre, « @actor.level » devient cette référence au niveau de l'utilisateur, gardé sur l'effet. */
export const ORIGIN_LEVEL = `@item.flags.${MODULE_ID}.originLevel`;

/**
 * Source de l'effet à poser sur un autre : origine = l'utilisateur, et son niveau à la place de celui du porteur (fonction pure).
 * Le niveau n'est pas écrit en chiffres dans la formule : PF2e ne calcule une valeur de règle que si elle contient un « @ »
 * (vu en jeu le 21/12/2026 : « 5+3*floor(max(10 - 2,0)/4) » restait un texte, la Hardness n'était plus un nombre).
 */
export function effectSourceFor(source, origin) {
  const out = JSON.parse(JSON.stringify(source));
  delete out._id;
  const level = Number(origin?.level) || 0;
  out.system ??= {};
  out.system.rules = JSON.parse(JSON.stringify(out.system.rules ?? []).replaceAll("@actor.level", ORIGIN_LEVEL));
  out.system.context = {
    origin: { actor: origin?.actor ?? null, token: origin?.token ?? null, item: origin?.item ?? null, spellcasting: null, rollOptions: [] },
    target: null,
    roll: null,
  };
  out.flags ??= {};
  out.flags[MODULE_ID] = { ...(out.flags[MODULE_ID] ?? {}), appliedBy: origin?.actor ?? null, originLevel: level };
  return out;
}

async function createEffect(actorUuid, effectUuid, origin) {
  if (typeof effectUuid !== "string" || !effectUuid.startsWith(EFFECT_PACK)) return false;     // seulement les effets du module
  const [actor, effect] = await Promise.all([fromUuid(actorUuid), fromUuid(effectUuid)]);
  if (!actor?.createEmbeddedDocuments || effect?.type !== "effect") return false;
  const source = effectSourceFor(effect.toObject(), origin);
  source._stats = { ...(source._stats ?? {}), compendiumSource: effectUuid };
  await actor.createEmbeddedDocuments("Item", [source]);
  return true;
}

async function applyToTargets(message) {
  const item = message.item;
  const self = message.actor ?? item?.actor;
  const effectUuid = item?.system?.selfEffect?.uuid;
  // seulement des alliés (ou soi) : une cible ennemie restée d'une attaque précédente ne reçoit pas l'effet
  const targeted = [...(game.user.targets ?? [])].map((t) => t.actor).filter((a) => a && (a.uuid === self?.uuid || self?.isAllyOf?.(a)));
  const recipients = effectRecipients(self, targeted);
  if (!effectUuid || !recipients.length || (recipients.length === 1 && recipients[0].uuid === self?.uuid)) {
    pending.add(message.id);                                         // personne d'autre de ciblé : sur soi, par le bouton de PF2e
    setTimeout(() => clickApply(message.id), 150);
    return;
  }
  const origin = { actor: self?.uuid ?? null, token: message.token?.uuid ?? null, item: item?.uuid ?? null, level: self?.level ?? 0 };
  const done = [];
  const waiting = [];
  for (const actor of recipients) {
    if (actor.isOwner) {
      if (await createEffect(actor.uuid, effectUuid, origin)) done.push(actor.name);
    } else if (game.users.activeGM) {
      game.socket.emit(SOCKET, { type: "applyEffect", actor: actor.uuid, effect: effectUuid, origin });
      waiting.push(actor.name);
    } else {
      ui.notifications?.warn(`${item.name}: no Gamemaster is connected to put the effect on ${actor.name}. Drag it from the card onto that token.`);
    }
  }
  if (done.length) ui.notifications?.info(`${item.name}: effect placed on ${done.join(", ")}.`);
  if (waiting.length) ui.notifications?.info(`${item.name}: effect sent to the Gamemaster for ${waiting.join(", ")}.`);
}

function onSocket(data) {
  if (data?.type !== "applyEffect" || game.users.activeGM?.id !== game.user.id) return;      // un seul MJ répond
  createEffect(data.actor, data.effect, data.origin).catch((err) => error("Effet posé pour un joueur", err));
}

/* ---------------------------------- 2. Une posture à la fois ---------------------------------- */

export const isStance = (item) => item?.type === "effect" && (/^stance-/.test(item.slug ?? item.system?.slug ?? "") || /^Stance: /.test(item.name ?? ""));

async function singleStance(item) {
  const actor = item.actor;
  if (!actor || actor.rollOptions?.all?.["feat:fuse-stance"]) return;
  const others = actor.itemTypes.effect.filter((e) => e.id !== item.id && isStance(e)).map((e) => e.id);
  if (others.length) await actor.deleteEmbeddedDocuments("Item", others);
}

/* ---------------------------------- 3. Cases décochées seules ---------------------------------- */

/** Cases à décocher après ce message : [{ item, option }] (fonction pure, testée hors de Foundry). */
export function togglesToClear(actor, message) {
  const flags = message.flags?.pf2e ?? {};
  const ctx = flags.context ?? {};
  const isDamage = !!message.isDamageRoll;
  const isCheck = !isDamage && !!ctx.type && ctx.type !== "damage-roll" && ctx.type !== "self-effect" && Array.isArray(flags.modifiers);
  if (!isDamage && !isCheck) return [];
  const used = new Set();
  for (const m of flags.modifiers ?? []) if (m?.slug && m.enabled !== false && !m.ignored) used.add(m.slug);
  for (const d of flags.dice ?? []) if (d?.slug && d.enabled !== false && !d.ignored) used.add(d.slug);
  const options = new Set(ctx.options ?? []);
  const missed = isCheck && ctx.type === "attack-roll" && ["failure", "criticalFailure"].includes(ctx.outcome);
  const out = [];
  for (const item of actor.items ?? []) {
    for (const t of item.flags?.[MODULE_ID]?.autoUntick ?? []) {
      if (!actor.rollOptions?.all?.[t.option]) continue;
      const hit = (t.slugs ?? []).some((s) => used.has(s));
      const byRoll = (t.on === "damage" ? isDamage : isCheck) && hit;
      const byMiss = !!t.miss && missed && options.has(t.option);
      if (byRoll || byMiss) out.push({ item, option: t.option });
    }
  }
  return out;
}

async function clearToggles(message) {
  const actor = message.actor;
  if (!actor?.isOwner) return;
  for (const { item, option } of togglesToClear(actor, message)) {
    await actor.toggleRollOption("all", option, item.id, false);
  }
}

/** Bénéfice « une fois par tour » : la case décochée après son jet est recochée au début du tour du personnage. */
async function retick(combatant) {
  const actor = combatant?.actor;
  if (!actor) return;
  for (const item of actor.items) {
    for (const t of item.flags?.[MODULE_ID]?.autoUntick ?? []) {
      if (t.turn && !actor.rollOptions?.all?.[t.option]) await actor.toggleRollOption("all", t.option, item.id, true);
    }
  }
}

/* ---------------------------------- 5. Effets « jusqu'à la fin du tour en cours » ---------------------------------- */
// (1.2.50) Signalé le 22/12/2026 sur Danger Alert : « l'effet se met en expired dès que la personne le reçoit ».
// Vu en jeu (PF2e 8.7.1) : un effet « 0 round, fin du tour » retient l'initiative de son ORIGINE (ou de son porteur), pas celle du
// tour en cours, et PF2e le déclare expiré dès que le tour en cours a une initiative plus basse. Un effet donné pendant le tour de
// quelqu'un qui joue APRÈS l'origine dans le round (réaction, action gratuite à déclencheur) expirait donc à l'instant ; pendant le
// tour de quelqu'un qui joue avant, il durait au contraire jusqu'au tour de l'origine. Une cinquantaine d'effets du module sont de
// ce type (Nimble Dodge, Flashy Dodge, Danger Alert, Orc Superstition…).
// Correctif : à la création, l'effet retient l'initiative du tour EN COURS. Avec le calcul de PF2e, il dure alors exactement
// jusqu'à la fin de ce tour (essayé en jeu : premier, milieu et dernier de l'ordre). Rien ne change pendant son propre tour.

const FF2E_EFFECTS = "Compendium.world.ff2e-effects.";

/** L'effet vient-il du module (compendium d'effets du module, ou effet que le module a posé lui-même) ? */
export const isModuleEffect = (source) =>
  String(source?._stats?.compendiumSource ?? source?.flags?.core?.sourceId ?? "").startsWith(FF2E_EFFECTS) || !!source?.flags?.[MODULE_ID];

/**
 * Initiative à retenir pour un effet du module « 0 round, fin du tour » créé pendant une rencontre commencée, sinon null
 * (fonction pure : `source` = données de l'effet, `combat` = { started, combatant: { initiative } }).
 */
export function currentTurnInitiative(source, combat) {
  if (source?.type !== "effect" || !isModuleEffect(source)) return null;
  const d = source.system?.duration;
  if (d?.unit !== "rounds" || Number(d.value) !== 0 || d.expiry !== "turn-end") return null;
  const initiative = combat?.started ? combat.combatant?.initiative : null;
  return Number.isFinite(initiative) ? initiative : null;
}

/* ---------------------------------- Branchements ---------------------------------- */

export function registerQuickEffectsSettings() {
  game.settings.register(MODULE_ID, "quickEffects", {
    name: "FF2e.Settings.QuickEffects.Name",
    hint: "FF2e.Settings.QuickEffects.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
}

export function registerQuickEffects() {
  game.socket?.on(SOCKET, onSocket);        // sans le réglage : un joueur dont le client le fait encore doit être servi
  // (1.2.50) sans le réglage non plus : c'est une correction, pas un confort. Passe après le « _preCreate » de PF2e, qui pose le début.
  Hooks.on("preCreateItem", (item) => {
    if (!item.parent) return;
    const initiative = currentTurnInitiative(item._source, game.combat);
    if (initiative !== null) item.updateSource({ "system.start.initiative": initiative });
  });
  Hooks.on("createChatMessage", (message, options, userId) => {
    if (userId !== game.user.id || !on()) return;
    if (message.flags?.pf2e?.context?.type === "self-effect") {
      if (message.item?.flags?.[MODULE_ID]?.manualEffect) return;          // effet posé seulement dans un cas précis : le bouton reste
      if (message.item?.flags?.[MODULE_ID]?.effectTarget === "ally") {     // (1.2.43) « you or an ally » : le jeton ciblé, sinon soi
        applyToTargets(message).catch((err) => error("Effet sur le jeton ciblé", err));
        return;
      }
      pending.add(message.id);
      setTimeout(() => clickApply(message.id), 150);
      return;
    }
    clearToggles(message).catch((err) => error("Cases décochées seules", err));
  });
  Hooks.on("pf2e.startTurn", (combatant) => {
    if (!on()) return;
    retick(combatant).catch((err) => error("Cases recochées au début du tour", err));
  });
  Hooks.on("createItem", (item, options, userId) => {
    if (userId !== game.user.id || !on() || !isStance(item)) return;
    singleStance(item).catch((err) => error("Une posture à la fois", err));
  });
}
