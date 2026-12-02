# Images du module FF2e Automation

Déposez ici les images des fiches du module. À la prochaine version, chaque image est posée sur la fiche qui porte le même nom.

## Comment faire

1. Ouvrez le sous-dossier qui correspond au genre de fiche (voir la liste ci-dessous).
2. Cliquez sur **Add file** puis **Upload files**, glissez vos images, puis **Commit changes**.
3. Prévenez Claude : il récupère les images, les associe et publie la nouvelle version du module.

## Le nom du fichier = le nom de la fiche

Exemples : `Reach Spell.png`, `Mysidian Stun.webp`, `Sage.png`, `Cowing Strike.jpg`.
Les majuscules, les espaces, les apostrophes et les accents ne comptent pas (`reach-spell.png` marche aussi).
Formats acceptés : webp, png, jpg, jpeg, svg, gif, avif. Le format webp, 256 à 512 pixels de côté, est le plus léger.

## Les sous-dossiers

| Dossier | Pour |
| --- | --- |
| `classes` | les classes (Sage, Dragoon…) |
| `class-features` | les capacités de classe (Astral Cantrips, dragonlores…) |
| `feats` | les dons (de classe, d'ascendance, d'archétype) |
| `spells` | les sorts et tours de magie |
| `actions` | les actions (Limit Breaks, sword arts…) |
| `ancestries` | les ascendances (Hyur, Chocokin…) |
| `heritages` | les héritages (Hume, Midlander…) |
| `equipment` | les objets (armes, armures, matérias…) |
| `effects` | les effets (« Effect: … », « Stance: … ») |
| `bestiary` | les créatures du bestiaire |
| `companions` | les compagnons et familiers |

## Cas particuliers

- **Plusieurs fiches portent le même nom** (par exemple un don présent dans plusieurs classes) : l'image va sur toutes. Pour viser une seule classe ou ascendance, créez un sous-dossier à son nom : `feats/sage/Reach Spell.png`.
- **Effets** : un effet sans image à lui prend celle du sort, du don ou de l'action du même nom. `spells/Ice Spikes.png` sert donc aussi à « Effect: Ice Spikes ».
- **Sorts « Empowered - … » et « Astral - … »** : ils prennent l'image du sort de base (`spells/Mysidian Stun.png`).
- Une image dont le nom ne correspond à aucune fiche est signalée, rien n'est cassé.
