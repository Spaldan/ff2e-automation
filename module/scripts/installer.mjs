// =====================================================================================
//  Installeur de contenu FF2e : crée des compendiums « du monde » (World) remplis d'objets, d'acteurs, de journaux et de macros.
//  - Les identifiants sont fixes (clé « _id » des données) : réinstaller redonne les MÊMES identifiants, donc les
//    liens @UUID[Compendium.world.ff2e-….Item.…] écrits dans les descriptions restent valables.
//  - Mode test : installe 3 documents par compendium dans des compendiums « TEST », affiche le rapport, puis les supprime.
// =====================================================================================
import { fromSystem } from "./pf2e-source.mjs";
import { MODULE_ID, DEFAULT_MATERIA_IMG_BASE, loadData, moduleVersion, log, warn, error } from "./const.mjs";

const TEST_SUFFIX = "-test";
const BATCH = 60;
/** Profondeur maximale de dossiers acceptée par Foundry dans un compendium (le 4e niveau est refusé en v14 : les objets se retrouvaient hors des dossiers). */
const MAX_FOLDER_DEPTH = 3;

/** Ramène un chemin de dossiers à MAX_FOLDER_DEPTH niveaux : les niveaux en trop sont fusionnés dans le dernier (« A › B »). */
export function capFolderPath(folder) {
  if (!Array.isArray(folder) || folder.length <= MAX_FOLDER_DEPTH) return folder;
  return [...folder.slice(0, MAX_FOLDER_DEPTH - 1), folder.slice(MAX_FOLDER_DEPTH - 1).join(" › ")];
}
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const CompendiumClass = () => foundry.documents?.collections?.CompendiumCollection ?? globalThis.CompendiumCollection;
const DOC_CLASS = { Item: () => Item, Actor: () => Actor, JournalEntry: () => JournalEntry, Macro: () => Macro };

// ---------------------------------------------------------------------------------------- réglages
export function registerSettings() {
  game.settings.register(MODULE_ID, "installed", { scope: "world", config: false, type: Object, default: {} });
  game.settings.register(MODULE_ID, "materiaDropdown", {
    name: "FF2e.Settings.MateriaDropdown.Name",
    hint: "FF2e.Settings.MateriaDropdown.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    requiresReload: false,
  });
  game.settings.register(MODULE_ID, "materiaImageBase", {
    name: "FF2e.Settings.MateriaImageBase.Name",
    hint: "FF2e.Settings.MateriaImageBase.Hint",
    scope: "world",
    config: true,
    type: String,
    default: DEFAULT_MATERIA_IMG_BASE,
  });
  game.settings.register(MODULE_ID, "promptOnStart", {
    name: "FF2e.Settings.PromptOnStart.Name",
    hint: "FF2e.Settings.PromptOnStart.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
}

const getInstalled = () => foundry.utils.deepClone(game.settings.get(MODULE_ID, "installed") ?? {});

// ---------------------------------------------------------------------------------------- boîtes de dialogue
async function ask({ title, content, buttons }) {
  const DV2 = foundry.applications?.api?.DialogV2;
  if (DV2) {
    const r = await DV2.wait({
      window: { title },
      content,
      buttons: buttons.map((b) => ({ action: b.action, label: b.label, default: !!b.default })),
      rejectClose: false,
      modal: true,
    });
    return r ?? null;
  }
  return new Promise((resolve) => {
    new Dialog({
      title,
      content,
      buttons: Object.fromEntries(buttons.map((b) => [b.action, { label: b.label, callback: () => resolve(b.action) }])),
      default: buttons.find((b) => b.default)?.action,
      close: () => resolve(null),
    }).render(true);
  });
}

let progressNote = null;

/** Barre de progression : notification « progress » (Foundry v13+), sinon l'ancienne barre de la navigation des scènes. Facultative : jamais d'erreur. */
function progress(label, pct) {
  try {
    const v = Math.max(0, Math.min(1, pct / 100));
    const notes = globalThis.ui?.notifications;
    if (notes && typeof notes.info === "function") {
      if (!progressNote) progressNote = notes.info(label, { progress: true, permanent: true });
      if (progressNote && typeof progressNote.update === "function") {
        progressNote.update({ message: label, pct: v });
        if (v >= 1) progressNote = null;
        return;
      }
      progressNote = null;
    }
    const nav = globalThis.SceneNavigation ?? ui.nav?.constructor;
    nav?.displayProgressBar?.({ label, pct: Math.round(pct) });
  } catch (_) {
    progressNote = null;               // barre de progression facultative
  }
}

// ---------------------------------------------------------------------------------------- installation
const worldPack = (name) => game.packs.get(`world.${name}`);

/** Remplace l'adresse de base des images de matéria si le MJ l'a changée dans les réglages. */
function makeImageFixer() {
  let base = DEFAULT_MATERIA_IMG_BASE;
  try {
    base = game.settings.get(MODULE_ID, "materiaImageBase") || DEFAULT_MATERIA_IMG_BASE;
  } catch (_) {
    /* réglage absent : valeur par défaut */
  }
  if (base === DEFAULT_MATERIA_IMG_BASE) return (d) => d;
  if (!base.endsWith("/")) base += "/";
  return (d) => JSON.parse(JSON.stringify(d).split(DEFAULT_MATERIA_IMG_BASE).join(base));
}

/** Crée l'arborescence de dossiers d'un compendium ; renvoie une fonction chemin -> identifiant de dossier. */
async function createFolders(pack, docType, docs) {
  const paths = new Map();
  for (const d of docs) {
    for (let i = 1; i <= d.folder.length; i++) paths.set(d.folder.slice(0, i).join("\u0001"), d.folder.slice(0, i));
  }
  const ids = new Map();
  const byDepth = [...paths.values()].sort((a, b) => a.length - b.length);
  const maxDepth = byDepth.at(-1)?.length ?? 0;
  for (let depth = 1; depth <= maxDepth; depth++) {
    const level = byDepth.filter((p) => p.length === depth);
    if (!level.length) continue;
    const datas = level.map((p) => ({
      name: p[p.length - 1],
      type: docType,
      sorting: "a",
      folder: depth > 1 ? ids.get(p.slice(0, -1).join("\u0001")) ?? null : null,
    }));
    let created;
    try {
      created = await Folder.createDocuments(datas, { pack: pack.collection });
    } catch (err) {
      warn(`Dossiers de niveau ${depth} : création par lot impossible, essai un par un`, err);
      created = [];
      for (const data of datas) {
        try {
          created.push(await Folder.create(data, { pack: pack.collection }));
        } catch (e2) {
          created.push(null);
          warn(`Dossier « ${data.name} » non créé`, e2);
        }
      }
    }
    // (1.0.97) Foundry ne renvoie pas toujours les dossiers créés dans l'ordre demandé : les relier par (nom, dossier parent), pas par position
    // (remarque de l'utilisateur : « Les Chocobos sont dans le dossier Egi Companions et inversement »).
    const keyOf = (name, parent) => `${parent ?? ""}\u0002${name}`;
    const wanted = new Map(level.map((p) => [keyOf(p[p.length - 1], depth > 1 ? ids.get(p.slice(0, -1).join("\u0001")) ?? null : null), p]));
    for (const doc of created) {
      if (!doc) continue;
      const parent = doc._source?.folder ?? doc.folder?.id ?? doc.folder ?? null;
      const p = wanted.get(keyOf(doc.name, parent));
      if (p) ids.set(p.join("\u0001"), doc.id);
    }
  }
  return (folder) => (folder?.length ? ids.get(folder.join("\u0001")) ?? null : null);
}

async function installPack(name, meta, { test, fix }) {
  const report = { name, label: meta.label, created: 0, failed: [] };
  const packName = test ? name + TEST_SUFFIX : name;
  const label = test ? `TEST - ${meta.label}` : meta.label;
  let docs = await loadData(name);
  docs = docs.map((d) => ({ ...d, folder: capFolderPath(d.folder) }));
  if (test) docs = docs.slice(0, 3);
  const existing = worldPack(packName);
  if (existing) {
    try {
      await existing.deleteCompendium();
    } catch (err) {
      error(`Suppression de l'ancien compendium ${packName}`, err);
      report.failed.push(`Ancien compendium non supprimé : ${err.message}`);
      return report;
    }
  }
  let pack;
  try {
    pack = await CompendiumClass().createCompendium({ name: packName, label, type: meta.type, package: "world" });
  } catch (err) {
    error(`Création du compendium ${packName}`, err);
    report.failed.push(`Création du compendium impossible : ${err.message}`);
    return report;
  }
  const folderId = await createFolders(pack, meta.type, docs);
  const Doc = DOC_CLASS[meta.type]();
  const options = { pack: pack.collection, keepId: true };
  for (let i = 0; i < docs.length; i += BATCH) {
    const chunk = docs.slice(i, i + BATCH);
    const datas = await Promise.all(chunk.map(async (d) => {
      const data = await fromSystem(fix(foundry.utils.deepClone(d.doc)));       // (1.2.41) dons repris du système PF2e installé : texte et règles
      const f = folderId(d.folder);
      if (f) data.folder = f;
      return data;
    }));
    try {
      const made = await Doc.createDocuments(datas, options);
      report.created += made.length;
    } catch (batchErr) {
      warn(`${name} : échec d'un lot (${batchErr.message}), essai un par un`);
      for (let k = 0; k < datas.length; k++) {
        try {
          await Doc.create(datas[k], options);
          report.created++;
        } catch (err) {
          error(`${name} › ${datas[k].name}`, err);
          report.failed.push(`${datas[k].name} : ${err.message}`);
        }
      }
    }
    progress(`FF2e › ${meta.label}`, ((i + chunk.length) / docs.length) * 100);
  }
  return report;
}

function reportHtml(reports, { test }) {
  const rows = reports
    .map((r) => `<tr><td>${esc(r.label)}</td><td style="text-align:right">${r.created}</td><td style="text-align:right">${r.failed.length ? `<strong style="color:#a00">${r.failed.length}</strong>` : "0"}</td></tr>`)
    .join("");
  const failed = reports.flatMap((r) => r.failed.map((f) => `${r.label} › ${f}`));
  const list = failed.length
    ? `<p><strong>${failed.length} document(s) refusé(s)</strong> (les 15 premiers) :</p><ul>${failed.slice(0, 15).map((f) => `<li>${esc(f)}</li>`).join("")}</ul><p>Détails complets : console du navigateur (F12).</p>`
    : "<p>Aucun refus : tout a été créé.</p>";
  const head = test ? "<p><em>Essai terminé : les compendiums TEST vont être supprimés.</em></p>" : "";
  return `${head}<table style="width:100%"><thead><tr><th style="text-align:left">Compendium</th><th>Créés</th><th>Refusés</th></tr></thead><tbody>${rows}</tbody></table>${list}`;
}

/** Installe (ou réinstalle) le contenu. */
export async function install({ test = false } = {}) {
  if (!game.user.isGM) return ui.notifications.warn("FF2e : seul le MJ peut installer le contenu.");
  let meta;
  try {
    meta = await loadData("meta");
  } catch (err) {
    error(err);
    return ui.notifications.error("FF2e : fichiers de données introuvables (voir la console).");
  }
  const fix = makeImageFixer();
  const reports = [];
  ui.notifications.info(test ? "FF2e : installation d'essai…" : "FF2e : installation en cours (quelques minutes, ne fermez pas la page)…");
  const names = Object.keys(meta.packs);
  for (const [i, name] of names.entries()) {
    log(`Compendium ${i + 1}/${names.length} : ${name}`);
    try {
      reports.push(await installPack(name, meta.packs[name], { test, fix }));
    } catch (err) {
      error(`Compendium ${name}`, err);
      reports.push({ name, label: meta.packs[name].label, created: 0, failed: [String(err.message ?? err)] });
    }
  }
  progress("FF2e", 100);
  if (!test) {
    // (1.1.0) version notée AVANT la fenêtre de résultat : fermer cette fenêtre par la croix ne la notait pas (la mise à jour était reproposée)
    const done = getInstalled();
    done.version = moduleVersion();
    done.date = new Date().toISOString();
    done.counts = Object.fromEntries(reports.map((r) => [r.name, r.created]));
    await game.settings.set(MODULE_ID, "installed", done);
    Hooks.callAll(`${MODULE_ID}.installed`, done.version);   // (1.2.54) les compagnons liés se remettent à jour avec le contenu neuf
  }
  await ask({
    title: test ? "FF2e — Résultat de l'essai" : "FF2e — Installation terminée",
    content: reportHtml(reports, { test }),
    buttons: [{ action: "ok", label: "OK", default: true }],
  });
  if (test) {
    for (const name of names) {
      try {
        await worldPack(name + TEST_SUFFIX)?.deleteCompendium();
      } catch (err) {
        warn("Suppression du compendium de test", err);
      }
    }
    return reports;
  }
  // (1.2.51) armes déjà possédées : règles de spécialisation critique que le compendium vient de recevoir (sans attendre le rechargement)
  try {
    const { repairCritSpecs } = await import("./melee-groups.mjs");
    await repairCritSpecs();
  } catch (err) {
    error("Spécialisation critique des armes déjà possédées", err);
  }
  // (1.2.8) fiches réécrites par cette version et déjà posées sur des personnages : proposer de mettre leurs copies à jour
  try {
    const { refreshOwned } = await import("./refresh-owned.mjs");
    await refreshOwned();
  } catch (err) {
    error("Mise à jour des fiches des personnages", err);
  }
  return reports;
}

/** Fenêtre principale : installer / essayer / plus tard. */
export async function openInstaller() {
  if (!game.user.isGM) return ui.notifications.warn("FF2e : réservé au MJ.");
  const installed = getInstalled();
  const status = installed.version
    ? `<p>Contenu installé : version <strong>${esc(installed.version)}</strong> (module : ${esc(moduleVersion())}).</p><p><strong>Attention :</strong> réinstaller remplace les compendiums « FF2e - … » (vos modifications dans ces compendiums seront perdues ; les acteurs et objets déjà copiés dans vos mondes ne changent pas, sauf les fiches réécrites par une version, dont la mise à jour vous est proposée).</p>`
    : "<p>Le contenu FF2e n'est pas encore installé dans ce monde.</p>";
  const choice = await ask({
    title: "FF2e Automation — Installer le contenu",
    content: `${status}<p>Cela crée 12 compendiums (classes, dons, sorts, objets & matérias, effets, ascendances, bestiaire, compagnons, journaux, macros). Comptez quelques minutes.</p><p>Conseil : faites d'abord l'<strong>essai</strong> (3 documents par compendium, supprimés ensuite).</p>`,
    buttons: [
      { action: "test", label: "Essai rapide", default: !installed.version },
      { action: "install", label: installed.version ? "Réinstaller / mettre à jour" : "Tout installer", default: !!installed.version },
      { action: "cancel", label: "Annuler" },
    ],
  });
  if (choice === "test") return install({ test: true });
  if (choice === "install") return install({ test: false });
  return null;
}

/** Au démarrage : propose l'installation (ou la mise à jour) au MJ. */
export async function promptOnReady() {
  if (!game.user.isGM) return;
  if (!game.settings.get(MODULE_ID, "promptOnStart")) return;
  const installed = getInstalled();
  if (installed.version === moduleVersion()) return;
  const update = !!installed.version;
  const choice = await ask({
    title: "FF2e Automation",
    content: update
      ? `<p>Une nouvelle version du contenu FF2e est disponible (${esc(installed.version)} → ${esc(moduleVersion())}).</p><p>La mise à jour remplace les compendiums « FF2e - … ».</p>`
      : "<p>Bienvenue ! Le contenu FF2e (classes, dons, sorts, objets, matérias, effets…) n'est pas encore installé dans ce monde.</p>",
    buttons: [
      { action: "open", label: update ? "Mettre à jour…" : "Installer…", default: true },
      { action: "later", label: "Plus tard" },
    ],
  });
  if (choice === "open") await openInstaller();
}
