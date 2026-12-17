// (1.2.18) Interface « style Final Fantasy » : réglage par poste, quatre ères au choix.
// Le CSS (styles/ff2e-theme.css) est entièrement limité à body.ff2e-ui ; ce script ne fait que
// poser les classes sur <body>, le curseur, l'image d'en-tête choisie et la barre de points de vie.
// (1.2.23) L'image d'en-tête est rognée à ses pixels visibles (une image entourée de marges vides ou d'un fond uni
// paraissait minuscule) et sa hauteur se règle (réglage « uiLogoHeight »).
import { MODULE_ID, error } from "./const.mjs";

export const ERAS = ["14", "10", "7", "1"];
export const DEFAULT_ERA = "14";

// Curseurs : dessins du module (flèche claire à bord doré ; bleutée sur ce qui se clique).
const ARROW_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">'
  + '<path d="M3 2 L3 21 L8.5 16.5 L12.5 25 L16 23.4 L12.1 15.2 L19.5 15 Z" fill="#f4ecd2" stroke="#2c2410" stroke-width="1.6" stroke-linejoin="round"/>'
  + '<path d="M4.7 5.8 L4.7 17.6 L8.9 14.2" fill="none" stroke="#c8a96a" stroke-width="1.1" stroke-linejoin="round"/></svg>';
const POINTER_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28">'
  + '<path d="M3 2 L3 21 L8.5 16.5 L12.5 25 L16 23.4 L12.1 15.2 L19.5 15 Z" fill="#d9f0ff" stroke="#12324e" stroke-width="1.6" stroke-linejoin="round"/>'
  + '<path d="M4.7 5.8 L4.7 17.6 L8.9 14.2" fill="none" stroke="#58aee6" stroke-width="1.3" stroke-linejoin="round"/></svg>';

/** Valeur CSS d'un curseur (Foundry 14 attend une CHAÎNE dans CONFIG.cursors ; vérifié en jeu). */
export function cursorValue(svg, fallback) {
  return `url("data:image/svg+xml;base64,${btoa(svg)}") 3 2, ${fallback}`;
}

/** Classes à poser sur <body> pour un choix de réglage (« off », « 14 », « 10 », « 7 », « 1 »). */
export function themeClasses(choice) {
  if (!ERAS.includes(String(choice))) return [];
  return ["ff2e-ui", `ff2e-era-${choice}`];
}

/** Adresse absolue d'une image choisie par le joueur ; "" si rien d'utilisable. */
export function logoUrl(path, origin = "http://localhost", route = (p) => `/${p}`) {
  const p = String(path ?? "").trim();
  if (!p) return "";
  if (/^javascript:/i.test(p)) return "";
  try {
    const href = /^(https?:|data:image\/|\/)/i.test(p) ? p : route(p);
    return new URL(href, origin).href;
  } catch (err) {
    return "";
  }
}

/** Remplissage de la barre de PV : part de 0 à 1 et classe de couleur (vert, jaune < 50 %, rouge < 25 %). */
export function hpState(value, max) {
  const v = Number(value), m = Number(max);
  if (!Number.isFinite(v) || !Number.isFinite(m) || m <= 0) return { ratio: 1, cls: "" };
  const ratio = Math.max(0, Math.min(1, v / m));
  return { ratio, cls: ratio < 0.25 ? "ff2e-hp-low" : ratio < 0.5 ? "ff2e-hp-mid" : "" };
}

/** L'image a-t-elle un fond uni opaque ? Renvoie sa couleur [r, g, b] (les quatre coins se ressemblent), sinon null. */
export function flatBackground(data, width, height, tolerance = 14) {
  if (!data || width < 2 || height < 2) return null;
  const at = (x, y) => { const i = (y * width + x) * 4; return [data[i], data[i + 1], data[i + 2], data[i + 3]]; };
  const corners = [at(0, 0), at(width - 1, 0), at(0, height - 1), at(width - 1, height - 1)];
  if (corners.some((c) => c[3] < 250)) return null;
  const [r, g, b] = corners[0];
  const same = corners.every((c) => Math.abs(c[0] - r) <= tolerance && Math.abs(c[1] - g) <= tolerance && Math.abs(c[2] - b) <= tolerance);
  return same ? [r, g, b] : null;
}

/**
 * Rectangle { x, y, w, h } qui contient tout ce qui se voit dans l'image : pixels non transparents, ou, si l'image a un
 * fond uni opaque, pixels d'une autre couleur que ce fond. null si rien ne se voit.
 */
export function visibleBounds(data, width, height, alphaMin = 24, tolerance = 28) {
  if (!data || !width || !height) return null;
  const bg = flatBackground(data, width, height);
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let seen = data[i + 3] >= alphaMin;
      if (seen && bg) seen = Math.abs(data[i] - bg[0]) > tolerance || Math.abs(data[i + 1] - bg[1]) > tolerance || Math.abs(data[i + 2] - bg[2]) > tolerance;
      if (!seen) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Le rognage vaut-il la peine ? (au moins 4 % de marge sur la largeur ou la hauteur) */
export function worthTrimming(bounds, width, height) {
  if (!bounds) return false;
  return bounds.w < width * 0.96 || bounds.h < height * 0.96;
}

/** Hauteur de l'image d'en-tête, bornée (40 à 200 px ; 72 par défaut). */
export function logoHeight(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) return 72;
  return Math.max(40, Math.min(200, n));
}

const trimmed = new Map();      // adresse de l'image -> adresse à afficher (image rognée en data: ou adresse d'origine)

/** Image rognée à ce qui se voit (data:image/png), ou l'adresse d'origine si le rognage est inutile ou impossible. */
export async function trimmedLogo(url) {
  if (!url) return "";
  if (trimmed.has(url)) return trimmed.get(url);
  let out = url;
  try {
    const img = new Image();
    if (!/^(data:|blob:)/i.test(url)) img.crossOrigin = "anonymous";
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("image illisible"));
      img.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round((img.naturalWidth || 300) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || 150) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const b = visibleBounds(ctx.getImageData(0, 0, w, h).data, w, h);
    if (worthTrimming(b, w, h)) {
      const pad = Math.max(1, Math.round(Math.max(b.w, b.h) * 0.01));
      const x = Math.max(0, b.x - pad), y = Math.max(0, b.y - pad);
      const cw = Math.min(w - x, b.w + 2 * pad), ch = Math.min(h - y, b.h + 2 * pad);
      const cut = document.createElement("canvas");
      cut.width = cw;
      cut.height = ch;
      cut.getContext("2d").drawImage(canvas, x, y, cw, ch, 0, 0, cw, ch);
      out = cut.toDataURL("image/png");
    }
  } catch (err) {
    out = url;                  // image d'un autre site sans autorisation de lecture, format inconnu… : affichée telle quelle
  }
  trimmed.set(url, out);
  return out;
}

const cssUrl = (url) => `url("${String(url).replace(/["\\\n\r]/g, encodeURIComponent)}")`;

let baseCursors = null;

function setting(key, fallback) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch (err) {
    return fallback;
  }
}

function applyCursors(on) {
  if (!globalThis.CONFIG?.cursors) return;
  if (!baseCursors) baseCursors = { ...CONFIG.cursors };
  if (on) {
    CONFIG.cursors.default = cursorValue(ARROW_SVG, "default");
    CONFIG.cursors["default-down"] = cursorValue(ARROW_SVG, "default");
    CONFIG.cursors.pointer = cursorValue(POINTER_SVG, "pointer");
    CONFIG.cursors["pointer-down"] = cursorValue(POINTER_SVG, "pointer");
  } else {
    for (const k of ["default", "default-down", "pointer", "pointer-down"]) CONFIG.cursors[k] = baseCursors[k];
  }
  // Avant « setup », Foundry lira CONFIG.cursors lui-même ; après, il faut le lui redemander.
  if (game.ready || game.canvas) {
    try {
      game.configureCursors?.();
    } catch (err) {
      error("Curseur du thème", err);
    }
  }
}

/** Pose (ou retire) le thème selon les réglages du poste. */
export function applyTheme() {
  const body = document.body;
  if (!body) return;
  const choice = String(setting("uiTheme", DEFAULT_ERA));
  const wanted = themeClasses(choice);
  for (const c of [...body.classList]) if (c === "ff2e-ui" || c.startsWith("ff2e-era-")) body.classList.remove(c);
  body.classList.add(...wanted);
  const url = wanted.length ? logoUrl(setting("uiLogo", ""), location.origin, (p) => foundry.utils.getRoute(p)) : "";
  body.classList.toggle("ff2e-has-logo", !!url);
  body.dataset.ff2eLogo = url;
  if (url) {
    body.style.setProperty("--ff2e-logo-img", cssUrl(trimmed.get(url) ?? url));
    body.style.setProperty("--ff2e-logo-h", `${logoHeight(setting("uiLogoHeight", 72))}px`);
    if (!trimmed.has(url)) {
      trimmedLogo(url).then((shown) => {
        // le réglage a pu changer pendant le chargement de l'image
        if (document.body.dataset.ff2eLogo === url && shown) document.body.style.setProperty("--ff2e-logo-img", cssUrl(shown));
      }).catch((err) => error("Image d'en-tête", err));
    }
  } else {
    body.style.removeProperty("--ff2e-logo-img");
    body.style.removeProperty("--ff2e-logo-h");
  }
  applyCursors(wanted.length > 0 && setting("uiCursor", true) !== false);
}

function onRenderSheet(app, html) {
  try {
    const root = html instanceof HTMLElement ? html : html?.[0];
    const big = root?.querySelector?.("aside .hitpoints .hp-big");
    const hp = app?.actor?.system?.attributes?.hp;
    if (!big || !hp) return;
    const state = hpState(hp.value, hp.max);
    big.style.setProperty("--ff2e-hp", String(state.ratio));
    big.classList.remove("ff2e-hp-low", "ff2e-hp-mid");
    if (state.cls) big.classList.add(state.cls);
  } catch (err) {
    error("Barre de points de vie", err);
  }
}

export function registerThemeSettings() {
  const choices = { off: "FF2e.Settings.UiTheme.Off" };
  for (const era of ERAS) choices[era] = `FF2e.Settings.UiTheme.Era${era}`;
  game.settings.register(MODULE_ID, "uiTheme", {
    name: "FF2e.Settings.UiTheme.Name",
    hint: "FF2e.Settings.UiTheme.Hint",
    scope: "client",
    config: true,
    type: String,
    choices,
    default: DEFAULT_ERA,
    onChange: () => applyTheme(),
  });
  game.settings.register(MODULE_ID, "uiCursor", {
    name: "FF2e.Settings.UiCursor.Name",
    hint: "FF2e.Settings.UiCursor.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => applyTheme(),
  });
  let type = String;
  try {
    type = new foundry.data.fields.FilePathField({ categories: ["IMAGE"], blank: true, initial: "" });
  } catch (err) {
    type = String;
  }
  game.settings.register(MODULE_ID, "uiLogo", {
    name: "FF2e.Settings.UiLogo.Name",
    hint: "FF2e.Settings.UiLogo.Hint",
    scope: "client",
    config: true,
    type,
    default: "",
    onChange: () => applyTheme(),
  });
  game.settings.register(MODULE_ID, "uiLogoHeight", {
    name: "FF2e.Settings.UiLogoHeight.Name",
    hint: "FF2e.Settings.UiLogoHeight.Hint",
    scope: "client",
    config: true,
    type: Number,
    range: { min: 40, max: 200, step: 4 },
    default: 72,
    onChange: () => applyTheme(),
  });
}

export function registerTheme() {
  applyTheme();
  Hooks.on("renderCharacterSheetPF2e", onRenderSheet);
}
