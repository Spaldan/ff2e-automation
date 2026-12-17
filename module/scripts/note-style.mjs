/**
 * (1.2.14) Notes du module en encadrés de couleur (demande du 13/12/2026 : « plus visuellement agréable »).
 * Les notes sont des paragraphes `<p class="ff2e-note"><strong>Titre.</strong> texte</p>` ; la feuille de style leur donne un cadre.
 * Pour la couleur il faut savoir de quelle note il s'agit, et une feuille de style ne lit pas le texte : à l'affichage (enrichHTML, donc
 * fiches, cartes de discussion, infobulles, y compris les fiches déjà posées sur les personnages), le titre reçoit une balise :
 *   - vert  « Automated. », « Choice (automated). »            → le module le fait ;
 *   - orange « By hand. », « Not automated. », « Manual. »      → à faire soi-même ;
 *   - bleu  « How to use. »                                     → mode d'emploi.
 * Les autres titres gardent l'encadré gris. Rien n'est changé dans les données des fiches.
 * (1.2.17) Dans une note verte, bleue ou grise, les mots « by hand » / « not automated » écrits au fil du texte (« …: by hand. ») sont surlignés en
 * orange : ce qui reste à faire soi-même se voit aussi là. (La construction coupe déjà les parties « By hand: … » en notes orange : tools/note_split.py.)
 */
export const NOTE_KINDS = {
  auto: { titles: ["Automated.", "Choice (automated)."], icon: "fa-gears" },
  hand: { titles: ["By hand.", "Not automated.", "Manual."], icon: "fa-hand" },
  use: { titles: ["How to use."], icon: "fa-circle-info" },
};

/** Genre d'une note d'après son titre exact ; null pour les autres titres. */
export function noteKind(title) {
  const t = String(title ?? "").trim();
  for (const [kind, def] of Object.entries(NOTE_KINDS)) if (def.titles.includes(t)) return kind;
  return null;
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Motif : un nœud de texte qui est EXACTEMENT un de ces titres (le texte d'un `<strong>Automated.</strong>`), jamais un mot au milieu d'une phrase. */
export function notePattern() {
  const all = Object.values(NOTE_KINDS).flatMap((d) => d.titles).map(escapeRegExp);
  return new RegExp(`^(${all.join("|")})$`, "g");
}

/** « by hand », « not automated » au fil d'une phrase, et « By hand: » / « Not automated: » en tête de phrase — jamais le titre « By hand. ». */
export function inlineHandPattern() {
  return /\bby hand\b|\bnot automated\b|\b(?:By hand|Not automated)(?=[:,])/g;
}

export function registerNoteStyle() {
  CONFIG.TextEditor.enrichers.push({
    pattern: inlineHandPattern(),
    enricher: async (match) => {
      const span = document.createElement("span");
      span.className = "ff2e-hand";
      span.textContent = match[0];
      return span;
    },
  });
  CONFIG.TextEditor.enrichers.push({
    pattern: notePattern(),
    enricher: async (match) => {
      const kind = noteKind(match[1]);
      if (!kind) return null;
      const span = document.createElement("span");
      span.className = `ff2e-k ff2e-k-${kind}`;
      const i = document.createElement("i");
      i.className = `fa-solid ${NOTE_KINDS[kind].icon}`;
      span.append(i, document.createTextNode(` ${match[1]}`));
      return span;
    },
  });
}
