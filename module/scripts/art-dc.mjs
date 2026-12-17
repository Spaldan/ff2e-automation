// (1.2.21) DD des weapon arts du Sword Saint — règle « Weapon Art Attacks and DCs » : « you can either use your class DC, or you may
// instead add 10 to your total bonus to attack rolls, treating the total as the DC for your weapon arts if this number would be higher ».
// Sur la fiche d'un personnage, un bouton de sauvegarde « contre le DD de classe » d'une fiche Sword Saint / weapon art affiche donc le
// plus haut des deux DD, calculé à l'affichage : 10 + bonus d'attaque actuel de l'arme prête (runes, bonus, états compris), et un bouton
// par pénalité d'attaques multiples quand elle change le résultat. Hors personnage (compendium), le bouton de PF2e reste tel quel.
import { error } from "./const.mjs";

/** Frappe prise pour le DD : l'arme prête au meilleur bonus d'attaque ; à défaut le meilleur bonus tout court. */
export function pickStrike(actions) {
  const list = (actions ?? []).filter((a) => Number.isFinite(a?.totalModifier));
  if (!list.length) return null;
  const best = (arr) => arr.reduce((m, a) => (a.totalModifier > m.totalModifier ? a : m), arr[0]);
  const weapons = list.filter((a) => a.ready && a.slug !== "basic-unarmed");
  const ready = list.filter((a) => a.ready);
  return best(weapons.length ? weapons : ready.length ? ready : list);
}

/** Pénalités d'attaques multiples d'une frappe : [0, -5, -10] (ou -4 / -8 pour une arme agile, ou ce que PF2e affiche). */
export function mapsOf(strike) {
  const out = [0];
  for (const i of [1, 2]) {
    const m = String(strike?.variants?.[i]?.label ?? "").match(/MAP\s*(-\d+)/);
    out.push(m ? Number(m[1]) : (strike?.item?.system?.traits?.value?.includes?.("agile") ? -4 : -5) * i);
  }
  return out;
}

/** DD retenu pour chaque pénalité : le plus haut du DD de classe et de 10 + attaque + pénalité. */
export function artDCs(classDC, attack, maps = [0, -5, -10]) {
  return maps.map((map) => {
    const weapon = 10 + attack + map;
    const cls = Number.isFinite(classDC) ? classDC : -Infinity;
    return { map, dc: Math.max(cls, weapon), from: weapon > cls ? "weapon" : "class" };
  });
}

const SWORD = ["weapon-art", "sword-saint"];

async function enrichArtCheck(match, options) {
  try {
    const item = options?.rollData?.item ?? (options?.relativeTo?.documentName === "Item" ? options.relativeTo : null);
    const actor = item?.actor ?? options?.rollData?.actor ?? null;
    if (!item || actor?.type !== "character") return null;
    const traits = item.system?.traits?.value ?? [];
    if (!SWORD.some((t) => traits.includes(t))) return null;
    const params = match[1].split("|").map((p) => p.trim()).filter(Boolean);
    if (!params.includes("against:class")) return null;
    const strike = pickStrike(actor.system?.actions);
    const classDC = actor.classDC?.dc?.value ?? actor.system?.attributes?.classDC?.value ?? null;
    if (!strike || !Number.isFinite(classDC)) return null;
    const rows = artDCs(classDC, strike.totalModifier, mapsOf(strike));
    const rest = params.filter((p) => p !== "against:class" && !p.startsWith("dc:"));
    const label = match[2] ? `{${match[2]}}` : "";
    const Editor = foundry.applications.ux.TextEditor.implementation;
    const link = async (dc) => {
      // immutable : PF2e n'ajuste pas ce DD une seconde fois (vu en jeu : avec « effrayé 2 », un DD fixe de 19 s'affichait 17 ;
      // le bonus d'attaque et le DD de classe lus ci-dessus comptent déjà les états du personnage)
      const html = await Editor.enrichHTML(`@Check[${[rest[0], `dc:${dc}`, ...rest.slice(1).filter((p) => !p.startsWith("immutable")), "immutable:true"].join("|")}]${label}`, { rollData: options?.rollData, relativeTo: options?.relativeTo });
      const box = document.createElement("span");
      box.innerHTML = html;
      return box.firstElementChild ?? box;
    };
    const span = document.createElement("span");
    span.className = "ff2e-art-dc";
    span.append(await link(rows[0].dc));
    const small = document.createElement("small");
    const sign = (n) => (n >= 0 ? `+${n}` : `−${Math.abs(n)}`);
    small.append(` (weapon art DC ${10 + strike.totalModifier} = 10 ${sign(strike.totalModifier)} ${strike.label ?? strike.item?.name ?? "attack"} · class DC ${classDC}`);
    let last = rows[0].dc;
    for (const r of rows.slice(1)) {
      if (r.dc === last) continue;                 // même DD que la ligne d'avant (DD de classe atteint) : pas répété
      last = r.dc;
      small.append(` · MAP ${sign(r.map)}: `);
      small.append(await link(r.dc));
    }
    small.append(")");
    span.append(small);
    span.title = "Weapon Art Attacks and DCs: the higher of your class DC and 10 + your total attack bonus (multiple attack penalty included).";
    return span;
  } catch (err) {
    error("DD des weapon arts", err);
    return null;
  }
}

export function registerArtDC() {
  // en tête : avant l'enrichisseur @Check de PF2e, qui garde tous les autres cas (ce module rend « null » = texte laissé tel quel)
  CONFIG.TextEditor.enrichers.unshift({
    pattern: /@Check\[([^\]]*\bagainst:class\b[^\]]*)\](?:\{([^}]*)\})?/g,
    enricher: enrichArtCheck,
  });
}
