import { MODULE_ID, log, error } from "./const.mjs";

/**
 * (1.2.8) Fiches déjà posées sur des personnages. Une réinstallation remplace les compendiums, pas les copies que les personnages possèdent :
 * quand une version réécrit des fiches (elles portent flags.ff2e-automation.refresh = « version », posé par la construction), le MJ se voit
 * proposer de mettre à jour ces copies — sinon il faudrait retirer et reprendre chaque don (1.2.8 : les 40 fiches du Warmage à bouton de prix).
 * Repris du compendium : la description (texte, boutons, notes) et l'effet de l'action (selfEffect) ; les règles aussi quand la copie n'a ni
 * choix ni fiche accordée (comme « Refresh from compendium » de PF2e, qui refuse ces fiches) ; sinon seuls les compteurs absents sont ajoutés.
 * (1.2.14) Icônes : une copie qui porte encore une icône générique (livre rouge…) alors que la fiche du compendium en a reçu une vraie est
 * proposée aussi ; seule son image change. Une image choisie à la main sur le personnage n'est jamais remplacée.
 */
const PACKS = ["ff2e-feats", "ff2e-actions", "ff2e-class-features", "ff2e-spells"];
const ICON_PACKS = [...PACKS, "ff2e-ancestries", "ff2e-equipment", "ff2e-effects", "ff2e-classes"];
const GENERIC_ICONS = ["book-red-exclamation.webp", "default-icons/feat.svg", "default-icons/effect.svg", "default-icons/class.svg", "default-icons/action.svg",
  "features/feats/feats.webp", "icons/svg/aura.svg", "icons/svg/upgrade.svg", "icons/svg/sword.svg", "icons/svg/target.svg", "icons/svg/item-bag.svg", "icons/svg/shield.svg"];

/** Icône générique (celles que la construction remplace, tools/icons.py) ? */
export function isGenericIcon(img, type) {
  const s = String(img ?? "");
  if (!s) return true;
  if (type === "shield" && s.endsWith("actions/raise-a-shield.webp")) return true;
  return GENERIC_ICONS.some((g) => s.endsWith(g));
}

/** Copies dont l'icône est restée générique alors que la fiche du compendium en a une : [{ actor, item, img }]. */
export async function findStaleIcons() {
  const byUuid = new Map(), byName = new Map();
  for (const p of ICON_PACKS) {
    const pack = game.packs.get(`world.${p}`);
    if (!pack) continue;
    const index = await pack.getIndex();
    for (const e of index) {
      if (isGenericIcon(e.img, e.type)) continue;
      byUuid.set(e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, e.img);
      const k = `${e.type}|${e.name}`;
      byName.set(k, byName.has(k) && byName.get(k) !== e.img ? null : e.img);
    }
  }
  const out = [];
  if (!byUuid.size) return out;
  for (const actor of game.actors) {
    if (!actor.items) continue;
    for (const item of actor.items) {
      if (!isGenericIcon(item.img, item.type)) continue;
      const src = item._stats?.compendiumSource ?? item.flags?.core?.sourceId ?? null;
      const img = (src && byUuid.get(src)) || ((!src || src.startsWith("Compendium.world.")) && byName.get(`${item.type}|${item.name}`)) || null;
      if (img && img !== item.img) out.push({ actor, item, img });
    }
  }
  return out;
}

const newer = (a, b) => foundry.utils.isNewerVersion(String(a ?? "0"), String(b ?? "0"));

/* ------------------------------------------------------------------ */
/*  (1.2.19) Mise à jour COMPLÈTE des copies                            */
/* ------------------------------------------------------------------ */
// Jusqu'à la 1.2.18, seules les fiches marquées « refresh » (réécrites par les dernières versions) étaient proposées : un personnage créé
// plus tôt gardait ses anciennes fiches (pas de [SA] / [LB], pas de notes, pas de règles). Chaque fiche des compendiums porte maintenant
// flags.ff2e-automation.rev (empreinte de son contenu, posée par la construction) : une copie dont l'empreinte diffère est comparée à la
// fiche du compendium, et tout ce qui a changé est repris — en gardant ce qui appartient au personnage (choix, cases, compteurs…).
const REV_PACKS = [...PACKS, "ff2e-ancestries", "ff2e-classes"];
const SPELL_KEYS = ["damage", "heightening", "defense", "area", "range", "target", "time", "duration", "cost", "requirements", "overlays"];
// (1.2.24) + fileSpells / fileOwners / innatePlan : une entrée de sorts déjà sur la fiche apprend quels sorts elle range (Dragoon Dedication Spells)
const FLAG_KEYS = ["autoUntick", "manualEffect", "toggleEffects", "weaponPick", "fileSpells", "fileOwners", "innatePlan", "refresh", "rev"];

/** Nom sans le préfixe [SA] / [LB] posé par le module. */
export const stripPrefix = (name) => String(name ?? "").replace(/^\[(?:SA|LB)\]\s+/, "");
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** Règles du compendium, avec l'état de la copie : choix faits, cases cochées, compteurs, armes choisies. */
export function mergeRules(cur = [], src = []) {
  const myChoices = cur.filter((r) => r.key === "ChoiceSet");
  const srcChoices = src.filter((r) => r.key === "ChoiceSet");
  const myGrants = cur.filter((r) => r.key === "GrantItem");
  const usedGrants = new Set();
  let n = 0;
  return src.map((rule) => {
    if (rule.key === "ChoiceSet") {
      // PF2e écrit dans la règle de la copie le choix fait (selection) et, pour un choix de fiche, complète rollOption (« option:slug »)
      const at = n++;
      const mine = (rule.flag && myChoices.find((c) => c.flag === rule.flag))
        || (rule.rollOption && myChoices.find((c) => typeof c.rollOption === "string" && (c.rollOption === rule.rollOption || c.rollOption.startsWith(`${rule.rollOption}:`))))
        || (myChoices.length === srcChoices.length ? myChoices[at] : null);
      if (!mine || mine.selection === undefined) return rule;
      const out = { ...rule, selection: mine.selection };
      if (mine.rollOption !== undefined) out.rollOption = mine.rollOption;
      return out;
    }
    if (rule.key === "GrantItem") {
      // PF2e écrit dans la règle de la copie le drapeau sous lequel la fiche accordée est suivie (flags.pf2e.itemGrants)
      const mine = myGrants.find((c) => c.uuid === rule.uuid && !usedGrants.has(c));
      if (!mine) return rule;
      usedGrants.add(mine);
      return mine.flag !== undefined && rule.flag === undefined ? { ...rule, flag: mine.flag } : rule;
    }
    if (rule.key === "RollOption" && rule.toggleable) {
      const mine = cur.find((c) => c.key === "RollOption" && c.option === rule.option && (c.domain ?? "all") === (rule.domain ?? "all"));
      if (!mine) return rule;
      const out = { ...rule };
      if (mine.value !== undefined) out.value = mine.value;
      if (mine.selection !== undefined) out.selection = mine.selection;
      return out;
    }
    if (rule.key === "SpecialResource") {
      const mine = cur.find((c) => c.key === "SpecialResource" && c.slug === rule.slug);
      return mine && mine.value !== undefined ? { ...rule, value: mine.value } : rule;
    }
    if (rule.key === "AdjustStrike" && rule.slug === "ff2e-picked-weapons") {
      const mine = cur.find((c) => c.key === "AdjustStrike" && c.slug === rule.slug);
      return mine?.definition ? { ...rule, definition: mine.definition } : rule;
    }
    return rule;
  });
}

/** Tout ce qui diffère entre une copie et la fiche du compendium (données sources). Seul « _id » = rien à changer. */
export function fullUpdate(current, source) {
  const upd = { _id: current._id };
  const cs = current.system ?? {}, ss = source.system ?? {};
  const set = (path, value, mine) => { if (!same(value, mine)) upd[path] = value ?? null; };
  const sameName = stripPrefix(current.name) === stripPrefix(source.name);
  if (sameName && current.name !== source.name) upd.name = source.name;                    // préfixe [SA] / [LB] ; un nom changé par un choix est gardé
  if (ss.slug && cs.slug !== ss.slug && (sameName || !cs.slug)) upd["system.slug"] = ss.slug;
  set("system.description.value", ss.description?.value ?? "", cs.description?.value ?? "");
  set("system.rules", mergeRules(cs.rules ?? [], ss.rules ?? []), cs.rules ?? []);
  if (["feat", "action"].includes(source.type)) {
    if ("selfEffect" in ss) set("system.selfEffect", ss.selfEffect ?? null, cs.selfEffect ?? null);
    if (ss.actionType) set("system.actionType.value", ss.actionType.value, cs.actionType?.value);
    if (ss.actions) set("system.actions.value", ss.actions.value ?? null, cs.actions?.value ?? null);
    if (ss.frequency) {
      set("system.frequency.max", ss.frequency.max, cs.frequency?.max);
      set("system.frequency.per", ss.frequency.per, cs.frequency?.per);
    }
    // traits : seulement les traits ajoutés (weapon-art, apex…) ; les traits de classe / d'ascendance retirés à la prise du don le restent
    const reserved = new Set([...(source.flags?.[MODULE_ID]?.classTraits ?? []), ...(source.flags?.[MODULE_ID]?.ancestryTraits ?? [])]);
    const mine = cs.traits?.value ?? [];
    const added = (ss.traits?.value ?? []).filter((t) => !mine.includes(t) && !reserved.has(t));
    if (added.length) upd["system.traits.value"] = [...mine, ...added];
  }
  if (source.type === "spell") {
    for (const k of SPELL_KEYS) if (k in ss) set(`system.${k}`, ss[k], cs[k]);
    set("system.traits.value", ss.traits?.value ?? [], cs.traits?.value ?? []);
    set("system.traits.traditions", ss.traits?.traditions ?? [], cs.traits?.traditions ?? []);
  }
  if (source.type === "class") set("system.items", ss.items ?? {}, cs.items ?? {});        // capacités données aux niveaux suivants
  // (1.2.28) nombre de compétences supplémentaires de la classe (Monk : 4, il était resté à 3)
  if (source.type === "class" && ss.trainedSkills?.additional !== undefined) set("system.trainedSkills.additional", ss.trainedSkills.additional, cs.trainedSkills?.additional);
  const sf = source.flags?.[MODULE_ID] ?? {}, cf = current.flags?.[MODULE_ID] ?? {};
  for (const k of FLAG_KEYS) {
    if (sf[k] !== undefined) { if (!same(sf[k], cf[k])) upd[`flags.${MODULE_ID}.${k}`] = sf[k]; }
    else if (cf[k] !== undefined) upd[`flags.${MODULE_ID}.-=${k}`] = null;
  }
  return upd;
}

/** Vrai si la mise à jour ne fait que noter l'empreinte (rien de visible ne change). */
export const onlyStamp = (upd) => Object.keys(upd).every((k) => k === "_id" || k === `flags.${MODULE_ID}.rev` || k === `flags.${MODULE_ID}.refresh`);

/** GrantItem nouveaux (absents des anciennes règles), à adresse fixe : [{ uuid, flag, predicate }]. */
export function newGrants(oldRules = [], newRules = []) {
  const had = new Set(oldRules.filter((r) => r.key === "GrantItem").map((r) => r.uuid));
  return newRules.filter((r) => r.key === "GrantItem" && typeof r.uuid === "string" && !r.uuid.includes("{") && !had.has(r.uuid))
    .map((r) => ({ uuid: r.uuid, flag: r.flag ?? null, predicate: r.predicate ?? [], onDelete: r.onDeleteActions?.granter ?? "cascade" }));
}

/** Fiches des compendiums, par adresse et par (type, nom sans préfixe) : { uuid, name, type, rev }. */
async function revIndex() {
  const byUuid = new Map(), byName = new Map();
  for (const p of REV_PACKS) {
    const pack = game.packs.get(`world.${p}`);
    if (!pack) continue;
    const index = await pack.getIndex({ fields: [`flags.${MODULE_ID}.rev`] });
    for (const e of index) {
      const rev = e.flags?.[MODULE_ID]?.rev;
      if (!rev) continue;
      const entry = { uuid: e.uuid ?? `Compendium.${pack.collection}.Item.${e._id}`, name: e.name, type: e.type, rev };
      byUuid.set(entry.uuid, entry);
      const k = `${e.type}|${stripPrefix(e.name)}`;
      byName.set(k, byName.has(k) ? null : entry);          // nom porté par deux fiches : pas de repli par le nom
    }
  }
  return { byUuid, byName };
}

const sourceOf = (item) => item._stats?.compendiumSource ?? item.flags?.core?.sourceId ?? null;

/** Copies des personnages à mettre à jour : [{ actor, item, entry, update, grants }]. Les copies identiques sont notées en silence. */
export async function findOutdated() {
  const { byUuid, byName } = await revIndex();
  if (!byUuid.size) return [];
  const out = [];
  for (const actor of game.actors) {
    if (actor.type !== "character" || !actor.items) continue;
    const stamps = [];
    for (const item of actor.items) {
      const src = sourceOf(item);
      const entry = (src && byUuid.get(src)) || ((!src || src.startsWith("Compendium.world.")) && byName.get(`${item.type}|${stripPrefix(item.name)}`)) || null;
      if (!entry || entry.type !== item.type || item.flags?.[MODULE_ID]?.rev === entry.rev) continue;
      const source = await fromUuid(entry.uuid);
      if (!source) continue;
      const current = item.toObject(), fresh = source.toObject();
      const update = fullUpdate(current, fresh);
      if (onlyStamp(update)) stamps.push(update);
      else out.push({ actor, item, entry, update, grants: newGrants(current.system?.rules ?? [], update["system.rules"] ?? []) });
    }
    if (stamps.length) {
      try {
        await actor.updateEmbeddedDocuments("Item", stamps, { render: false });
      } catch (err) {
        error(`Empreintes des fiches de ${actor.name}`, err);
      }
    }
  }
  return out;
}

/** Capacités de classe que la classe donne aujourd'hui à ce niveau et que le personnage n'a pas : [{ actor, cls, uuid, name, level }]. */
export async function findMissingFeatures() {
  const out = [];
  for (const actor of game.actors) {
    const cls = actor.type === "character" ? actor.class : null;
    if (!cls) continue;
    const src = sourceOf(cls);
    const pack = game.packs.get("world.ff2e-classes");
    if (!pack) continue;
    let fresh = src && src.startsWith(`Compendium.${pack.collection}.`) ? await fromUuid(src) : null;
    if (!fresh) {
      const hit = (await pack.getIndex()).find((e) => e.type === "class" && e.name === cls.name);
      fresh = hit ? await pack.getDocument(hit._id) : null;
    }
    if (!fresh) continue;
    const owned = new Set(actor.items.map((i) => sourceOf(i)).filter(Boolean));
    const names = new Set(actor.itemTypes.feat.map((i) => stripPrefix(i.name)));
    for (const f of Object.values(fresh.system.items ?? {})) {
      if (!f?.uuid || (f.level ?? 1) > actor.level) continue;
      if (owned.has(f.uuid) || names.has(stripPrefix(f.name))) continue;
      out.push({ actor, cls, uuid: f.uuid, name: f.name, level: f.level ?? 1 });
    }
  }
  return out;
}

async function createGranted(actor, parent, grant) {
  const source = await fromUuid(grant.uuid);
  if (!source) return null;
  if (actor.items.some((i) => sourceOf(i) === grant.uuid || (i.type === source.type && stripPrefix(i.name) === stripPrefix(source.name)))) return null;
  const Predicate = game.pf2e?.Predicate;
  if (grant.predicate?.length && Predicate && !new Predicate(grant.predicate).test(actor.getRollOptions())) return null;
  const data = source.toObject();
  delete data._id;
  data._stats = { ...(data._stats ?? {}), compendiumSource: grant.uuid };
  foundry.utils.setProperty(data, "flags.pf2e.grantedBy", { id: parent.id, onDelete: grant.onDelete ?? "cascade" });
  const [made] = await actor.createEmbeddedDocuments("Item", [data]);
  if (made) {
    // comme PF2e : la fiche accordée est suivie sous un drapeau, noté aussi dans la règle de la fiche qui l'accorde
    const key = grant.flag ?? game.pf2e.system.sluggify(source.name, { camel: "dromedary" });
    const rules = parent.toObject().system.rules.map((r) => (r.key === "GrantItem" && r.uuid === grant.uuid && r.flag === undefined ? { ...r, flag: key } : r));
    await parent.update({ [`flags.pf2e.itemGrants.${key}`]: { id: made.id, onDelete: "detach" }, "system.rules": rules });
  }
  return made ?? null;
}

/**
 * (1.2.26) Fiches accordées restées en « cascade » alors que la règle qui les accorde dit aujourd'hui « detach » (entrée de sorts
 * partagée par plusieurs dons : elle ne doit plus partir avec le don auquel PF2e l'a rattachée). items = données sources des objets
 * d'un personnage. Renvoie les changements à faire. Pure.
 */
export function staleCascades(items) {
  const byId = new Map((items ?? []).map((i) => [i._id, i]));
  const out = [];
  for (const it of items ?? []) {
    const link = it.flags?.pf2e?.grantedBy;
    if (!link || link.onDelete !== "cascade") continue;
    const src = it._stats?.compendiumSource ?? it.flags?.core?.sourceId ?? null;
    const rule = src && (byId.get(link.id)?.system?.rules ?? []).find((r) => r.key === "GrantItem" && r.uuid === src);
    if (rule?.onDeleteActions?.granter === "detach") out.push({ _id: it._id, "flags.pf2e.grantedBy.onDelete": "detach" });
  }
  return out;
}

async function fixStaleCascades(actors) {
  for (const actor of actors) {
    if (actor?.type !== "character" || !actor.items) continue;
    try {
      const fix = staleCascades(actor.items.map((i) => i.toObject()));
      if (fix.length) await actor.updateEmbeddedDocuments("Item", fix, { render: false });
    } catch (err) {
      error(`Fiches accordées de ${actor.name}`, err);
    }
  }
}

/** Ce qui change sur une copie (données sources de la copie et de la fiche du compendium). */
export function refreshUpdate(current, source) {
  const upd = {
    _id: current._id,
    "system.description.value": source.system?.description?.value ?? "",
    [`flags.${MODULE_ID}.refresh`]: source.flags?.[MODULE_ID]?.refresh,
  };
  // (1.2.12) drapeaux lus par les scripts du module (cases décochées seules, effet à poser à la main…)
  for (const k of ["autoUntick", "manualEffect"]) {
    const v = source.flags?.[MODULE_ID]?.[k];
    if (v !== undefined) upd[`flags.${MODULE_ID}.${k}`] = v;
    else if (current.flags?.[MODULE_ID]?.[k] !== undefined) upd[`flags.${MODULE_ID}.-=${k}`] = null;
  }
  if (source.system && "selfEffect" in source.system) upd["system.selfEffect"] = source.system.selfEffect ?? null;
  const cur = current.system?.rules ?? [], src = source.system?.rules ?? [];
  // (1.2.16) le nombre d'un compteur (SpecialResource) est écrit DANS sa règle : reprendre les règles du compendium sans lui remettrait le compteur à 0
  const keepValue = (rule) => {
    if (rule.key !== "SpecialResource") return rule;
    const mine = cur.find((c) => c.key === "SpecialResource" && c.slug === rule.slug);
    return mine && mine.value !== undefined ? { ...rule, value: mine.value } : rule;
  };
  if (!cur.some((r) => ["ChoiceSet", "GrantItem"].includes(r.key))) upd["system.rules"] = src.map(keepValue);
  else {
    const missing = src.filter((r) => r.key === "SpecialResource" && !cur.some((c) => c.key === "SpecialResource" && c.slug === r.slug));
    if (missing.length) upd["system.rules"] = [...cur, ...missing];
  }
  return upd;
}

/**
 * Propose (ask = true) puis met à jour les copies. Renvoie le nombre de fiches mises à jour.
 * « Plus tard » : rien n'est changé, la question revient au prochain démarrage du monde (tant que des copies sont anciennes).
 */
let asking = false;          // une seule fenêtre à la fois

export async function refreshOwned({ ask = true } = {}) {
  if (!game.user.isGM || asking) return 0;
  asking = true;
  try {
    return await refresh(ask);
  } finally {
    asking = false;
  }
}

/** Lecture du formulaire de la fenêtre : { actors: [ids cochés], missing: vrai si les fiches manquantes sont à ajouter }. */
export function readChoice(form) {
  const actors = [...(form?.querySelectorAll?.('input[name="actor"]:checked') ?? [])].map((i) => i.value);
  const box = form?.querySelector?.('input[name="missing"]');
  return { actors, missing: box ? !!box.checked : true };
}

/** Applique le choix à la liste par personnage (Map acteur -> { sheets, icons, features }) : personnages décochés retirés,
 *  fiches manquantes retirées si la case est décochée. */
export function applyChoice(per, choice) {
  const keep = new Set(choice?.actors ?? []);
  for (const [actor, v] of [...per]) {
    if (!keep.has(actor.id)) { per.delete(actor); continue; }
    if (choice.missing === false) {
      v.features = [];
      for (const x of v.sheets) x.grants = [];
    }
  }
  return per;
}

async function refresh(ask) {
  await fixStaleCascades(game.actors);       // (1.2.26) personnages déjà à jour : entrées partagées encore rattachées « en cascade »
  const list = await findOutdated();
  const icons = await findStaleIcons();
  const features = await findMissingFeatures();
  if (!list.length && !icons.length && !features.length) return 0;
  const per = new Map();              // acteur -> { sheets, icons, features }
  const of = (actor) => per.get(actor) ?? per.set(actor, { sheets: [], icons: [], features: [] }).get(actor);
  for (const x of list) of(x.actor).sheets.push(x);
  for (const x of icons) of(x.actor).icons.push(x);
  for (const x of features) of(x.actor).features.push(x);
  if (ask) {
    const esc = foundry.utils.escapeHTML;
    const some = (arr, f) => `${esc(arr.slice(0, 4).map(f).join(", "))}${arr.length > 4 ? "…" : ""}`;
    // (1.2.21) Liste à défilement : avec beaucoup de personnages, la fenêtre dépassait l'écran et ses boutons étaient hors d'atteinte.
    // Une case par personnage (on peut commencer par un seul) et une case pour les fiches manquantes.
    const rows = [...per].map(([a, v]) => {
      const parts = [];
      if (v.sheets.length) parts.push(`${v.sheets.length} fiche(s) à mettre à jour — ${some(v.sheets, (x) => x.item.name)}`);
      const grants = v.sheets.reduce((n, x) => n + x.grants.length, 0);
      if (v.features.length || grants) parts.push(`${v.features.length + grants} fiche(s) manquante(s)${v.features.length ? " — " + some(v.features, (x) => x.name) : ""}`);
      if (v.icons.length) parts.push(`${v.icons.length} icône(s)`);
      return `<label style="display:flex;gap:8px;align-items:flex-start;margin:0 0 6px;cursor:pointer;">
        <input type="checkbox" name="actor" value="${a.id}" checked style="flex:0 0 auto;margin-top:2px;">
        <span><strong>${esc(a.name)}</strong> : ${parts.join(" ; ")}</span></label>`;
    }).join("");
    const anyMissing = [...per.values()].some((v) => v.features.length || v.sheets.some((x) => x.grants.length));
    const choice = await foundry.applications.api.DialogV2.confirm({
      window: { title: "FF2e Automation — Fiches des personnages" },
      position: { width: 560 },
      content: `<p style="margin-top:0;">Des personnages possèdent des fiches plus anciennes que celles du module (nom, notes, boutons, cases, règles, icônes…).
        Décochez ceux à laisser tels quels pour l'instant :</p>
        <div class="ff2e-refresh-list" style="max-height:38vh;overflow-y:auto;border:1px solid rgba(128,128,128,0.45);border-radius:4px;padding:8px 8px 2px;">${rows}</div>
        <p style="margin:8px 0 0;"><a data-ff2e-all="1" style="margin-right:12px;">Tout cocher</a><a data-ff2e-all="0">Tout décocher</a></p>
        ${anyMissing ? `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0 0;cursor:pointer;">
          <input type="checkbox" name="missing" checked style="flex:0 0 auto;margin-top:2px;">
          <span>Ajouter aussi les fiches manquantes (ce que la classe ou un don donne aujourd'hui). Des fenêtres de choix peuvent s'ouvrir.</span></label>` : ""}
        <p style="margin:8px 0 0;">Le nom, le texte, les boutons, les règles et l'icône sont repris du compendium ; les choix déjà faits, les cases cochées,
        les compteurs et les images que vous avez choisies vous-même sont gardés.</p>`,
      yes: { label: "Mettre à jour", default: true, callback: (event, button) => readChoice(button.form) },
      no: { label: "Plus tard", default: false },
      rejectClose: false,
      modal: true,
      render: (event, dialog) => {
        const root = dialog instanceof HTMLElement ? dialog : dialog?.element ?? event?.target?.element ?? null;
        root?.addEventListener?.("click", (ev) => {
          const link = ev.target?.closest?.("a[data-ff2e-all]");
          if (!link) return;
          ev.preventDefault();
          for (const box of root.querySelectorAll('input[name="actor"]')) box.checked = link.dataset.ff2eAll === "1";
        });
      },
    });
    if (!choice) {
      ui.notifications.info("FF2e : fiches des personnages non mises à jour — la question sera reposée au prochain démarrage.");
      return 0;
    }
    applyChoice(per, choice);
    if (!per.size) {
      ui.notifications.info("FF2e : aucun personnage coché — rien n'a été changé.");
      return 0;
    }
  }
  let n = 0, added = 0;
  for (const [actor, v] of per) {
    const updates = new Map();
    for (const { item, update } of v.sheets) updates.set(item.id, update);
    for (const { item, img } of v.icons) updates.set(item.id, { ...(updates.get(item.id) ?? { _id: item.id }), img });
    try {
      if (updates.size) await actor.updateEmbeddedDocuments("Item", [...updates.values()]);
      n += updates.size;
      log(`fiches mises à jour sur ${actor.name} : ${updates.size}`);
    } catch (err) {
      error(`Mise à jour des fiches de ${actor.name}`, err);
    }
    // fiches manquantes : capacités de classe d'aujourd'hui, puis fiches accordées par les règles reprises
    for (const f of v.features) {
      try {
        const source = await fromUuid(f.uuid);
        if (!source) continue;
        const data = source.toObject();
        delete data._id;
        data._stats = { ...(data._stats ?? {}), compendiumSource: f.uuid };
        foundry.utils.setProperty(data, "system.location", f.cls.id);
        foundry.utils.setProperty(data, "system.level.value", f.level);
        const made = await actor.createEmbeddedDocuments("Item", [data]);
        added += made.length;
      } catch (err) {
        error(`Capacité de classe manquante (${f.name}) sur ${actor.name}`, err);
      }
    }
    for (const { item, grants } of v.sheets) {
      for (const g of grants) {
        try {
          if (await createGranted(actor, actor.items.get(item.id) ?? item, g)) added++;
        } catch (err) {
          error(`Fiche accordée manquante sur ${actor.name}`, err);
        }
      }
    }
    // (1.2.24) Une règle GrantItem reprise peut avoir reçu une condition (sort de contrat réservé à la classe Dragoon) : PF2e ne revoit ces
    // accords qu'à une modification du PERSONNAGE. Une marque est donc notée sur lui : la fiche accordée à tort est retirée tout de suite.
    if (updates.size) {
      await fixStaleCascades([actor]);       // (1.2.26) après la reprise des règles et l'ajout des fiches manquantes
      try {
        await actor.update({ [`flags.${MODULE_ID}.refreshedAt`]: Date.now() });
      } catch (err) {
        error(`Relecture des fiches accordées de ${actor.name}`, err);
      }
    }
  }
  ui.notifications.info(`FF2e : ${n} fiche(s) de personnage mise(s) à jour${added ? `, ${added} fiche(s) manquante(s) ajoutée(s)` : ""}.`);
  return n + added;
}

export function registerRefreshSettings() {
  // (1.2.8 / 1.2.9) ancien réglage « déjà demandé pour cette version » : gardé déclaré (il existe dans les mondes), plus lu depuis la 1.2.10
  game.settings.register(MODULE_ID, "refreshAsked", { scope: "world", config: false, type: String, default: "" });
}
