# FF2e Automation v1.0.38 — module Foundry VTT (Pathfinder 2e)

Module d'automatisation du homebrew **FF2e** (Final Fantasy pour Pathfinder 2e).
Prévu pour : Foundry VTT v14 (testé sur le papier avec le build 365/370) · système **PF2e 8.7.x** · hébergement The Forge.

> **À lire d'abord.** Ce module a été fabriqué et contrôlé hors de Foundry : ses données ont été comparées aux règles de validation du code source de PF2e 8.7.1 (0 erreur) et ses scripts ont été essayés avec un faux Foundry (tous les essais passent). **Il n'a pas encore tourné dans un vrai Foundry.** Faites donc l'« Essai rapide » avant l'installation complète, et lisez `POINTS_A_VERIFIER.md`.

---

## 1. Ce que contient le module

| Compendium créé dans votre monde | Contenu |
|---|---|
| FF2e - Classes | 79 classes (38 classes de personnage + 41 classes de compagnons : PV, maîtrises, aptitude clé, liste des capacités par niveau) |
| FF2e - Class Features | 1628 capacités de classe, liées aux classes, dont les « options de choix » (collèges, sectes, contrats, styles, Jinx du Jammer…, dossiers « Choices - … ») |
| FF2e - Feats | 5052 dons (classe, ascendance, compétence, général…) |
| FF2e - Actions & Limit Breaks | 465 actions, Limit Breaks, Triple Triad |
| FF2e - Spells | 974 sorts rangés par école (Arcanima, Blue, Thaumaturgy, Conjury), sorts focalisés, chants, AMP |
| FF2e - Equipment & Materia | 699 objets (armes, munitions, consommables, matérias, Stellazio…) rangés par dossiers |
| **FF2e - Effects** | **1037 effets prêts à l'emploi** (sorts, dons/classes, objets, effets spéciaux, Glitching, **fenêtres de choix des sorts**) |
| FF2e - Ancestries & Heritages | 30 ascendances + 141 hérédités |
| FF2e - Bestiary | 105 monstres **classés par CR** (dossiers « CR 00 », « CR 01 »…), 58 d'entre eux avec leurs sorts (596 sorts dans 92 entrées de lanceur) |
| FF2e - Companions | 45 fiches : 16 compagnons animaux du Beastmaster, 6 Avatars du Reaper (Sin Eater, Voidsent, Wyvern — 2 variantes chacun), 9 éidolons de l'Invocateur (carbuncles, chocobos, Egi, Nouliths), 10 Palicos / Palamutes, 4 familiers |
| FF2e - Rules Journals | 7 journaux de règles (dont **Mix Results** du Chemist : 36 résultats de mixage) |
| FF2e - Macros | Warmage : Blood Price et Darkside · **Lier un compagnon** |

Le module modifie aussi PF2e (sans toucher à ses fichiers) :

* **Éléments** : `e-fire`, `e-water`, `e-wind`, `e-earth`, `e-lightning`, `e-ice`, `e-holy`, `e-shadow`, `e-unaspected` sont ajoutés comme types de dégâts.
* **Écoles de magie** : Arcane → *Arcanima*, Divine → *Blue*, Occult → *Thaumaturgy*, Primal → *Conjury* (le nom s'affiche ainsi partout dans PF2e).
* **Traits** : traits de classe FF2e, traits de dons/sorts/armes/objets, groupes d'armes, créatures et langues du homebrew sont déclarés automatiquement (rien à saisir dans les réglages Homebrew de PF2e).
* **Matérias à la place des runes** : dans une arme, une armure ou un bouclier, le menu des runes n'affiche que des matérias. Les runes fondamentales sont renommées (Heaven's Eye = puissance, Savage Aim = frappe, Battledance = puissance d'armure, Savage Might = résilience, Reinforcing = bouclier).
* **Munitions** : 11 types de munitions FF2e (chargeurs et cartouches) dans le menu « type de munition » des armes à feu.

**Nouveautés de la version 1.0.23** : **Knight relu au contrôle strict** (don de classe de niveau 1 rétabli — aussi Ranger et Samurai —, capacités fantômes retirées, serments et Exalt au texte du document, Terms of Note et table des domaines ajoutés, points de focalisation, effet Taunt) ; soins, zones et jets de sauvegarde cliquables dans tout le module ; nom du sort accordé lié au sort · **version 1.0.22** : Limit Breaks entièrement cliquables dès la première itération (dés de soins / dégâts, gabarits de zone, jets de sauvegarde contre le DD de classe ou de sort) · **version 1.0.21** : texte parasite (« Skill Feats 2nd… ») retiré de 85 capacités de classe, présentation des 38 classes ajoutée, Limit Level 2 à 5 corrigés, nouveau contrôle strict du Fighter (99/99 identiques au document) · **version 1.0.20** : Dragon Jump + Dragonfire Dive + Geirskogul donnent bien 1 + 1 + 1 points de focalisation · **version 1.0.19** : la réserve de points de focalisation des dons du Fighter (Dragon Jump, Dragonfire Dive, Geirskogul) est enfin conservée par PF2e · **version 1.0.18** : **Fighter relu à la loupe** (document en entier, 70 dons comparés à PF2e, essais en jeu) : le choix du groupe d'armes ne se demande plus deux fois, Juggernaut / Evasive Jump corrigés, effets imprécis en double retirés, Resounding Bravery avec PV temporaires, compétence au choix à la création · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.17** : **audit des classes une par une** (script `audit_class.py`, une fiche par classe) ; maîtrises d'**armure** et **attribut clé** lus correctement pour les 79 classes (Sage / Blaster / Conjurer n'étaient plus « formés » par erreur) ; texte parasite retiré de 51 actions, 8 sorts et 38 descriptions de classe ; choix de l'**ordre du Conjurer** (compétence + don) ; nouveau test `classes_test.mjs` · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.16** : **les 77 Limit Breaks relues une par une** contre vos documents (ligne Portée / Zone / Défense / Durée, tableaux de dés, Big Brawl à 2 actions) ; **90 effets par Limit Level** (durées, résistances, PV temporaires, vol, accélération) à la place des 13 effets approximatifs ; les 17 dons de dévotion accordent leur Limit Break ; nouveau test `limit_breaks_test.mjs` et script d'audit `audit_limit_breaks.py` · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.15** : **relecture de vos documents source** (PDF / Word) pour les 14 classes déjà importées : *Beast Jug*, *Bestiary* (Beastmaster) et *Versatile Vial* (Chemist) existent maintenant ; ~119 entrées mal lues sont récupérées ; contrats du Dragoon complétés + 60 Dragonlores avec fenêtres de choix ; Chemist : champs de recherche, 48 découvertes, journal *Mix Results* ; barre de progression de l'installateur modernisée · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.14** : **lot 2 de l'import de vos documents** (Dragoon, Samurai, Sage, Jammer, Beastmaster, Blaster, Chemist, Conjurer) : fenêtres de choix (collèges, Jinx, contrats, particules…), copies PET du Beastmaster · voir `CHANGELOG.md` et `IMPORT_VOS_DOCUMENTS.md`.

**Nouveautés de la version 1.0.13** : les 8 monstres « bombes » retrouvent leur attaque (type de dégâts « elemental » refusé par PF2e) + contrôle automatique des types de dégâts · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.12** : le +2 Seek / Track de *Hunter's Quarry* s'active maintenant avec l'effet *Hunted Prey* (PF2e n'envoie pas de cible à Seek) · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.11** : premier essai dans un vrai Foundry ; correction de l'erreur « otherSpeeds is not iterable » sur les fiches de compagnons / Avatars (41 fiches) + contrôle automatique · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.10** : correctifs après essai : action *Hunter's Prey* utilisable avec marquage de la cible (effet *Hunted Prey*), Paladin / Crystalsworn Oath accordent le rang de sorts, textes étrangers retirés de *Crystalsworn Oath* et *Hunter's Path*, listes d'options refaites (5 serments) · voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.9** : **vos documents Foundry servent de base** (lot 1 : Reaper, Knight, Gunner, Thief, Viper, Fighter) : leurs règles sont reprises et auditées, 122 documents ajoutés (Oaths, Styles, copies PET du Reaper, stances…) · voir `IMPORT_VOS_DOCUMENTS.md`.

**Version 1.0.8** : **montées de rang de toutes les classes relues et corrigées** (Reaper, Healer, Fighter, Gunner, Enhancer, Berserker, Celebrant, Attacker…) avec un contrôle automatique qui relit chaque capacité · reste manuel : armes de paradigme / de dragoon / de racket, groupes d'armes choisis. Voir `CHANGELOG.md`.

**Version 1.0.7** : variantes de sorts **affichées par leur seul nom** (description complète après le choix) · Limit Breaks avec la **montée de Limit Level écrite en entier** · **compagnons refaits** (une classe par compagnon qui leur donne leurs capacités de niveau, mêmes maîtrises que le maître, 10 Palicos / Palamutes) · compétences **Vehicles** et **Computers** · matérias qui ne disparaissent plus et **critiques corrigés** · traditions corrigées (*Meteor*) et dégâts en deux parties · **sorts d'Engineer réservés aux Engineers** · **boucliers magiques en vrais objets** (*Elemental Barrier*, *Carbuncle Guard*, *Siren Wavebreak*, *Manifest Shield*, *Dragon Force*, et *Shield* / *Glass Shield* / *Knight's Sonnet* / *Magitek Barrier* à la manière du sort Shield de PF2e). Voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.6** : les derniers sorts à choix passent aussi en **variantes** : *Elemental Nova / Weapon / Barrier / Blast / Wrath*, *Carbuncle Guard*, *Fold Space*, *Dragon Shift*, *Draconic Shadow*, les 18 **sorts d'affinité du Celebrant** (une variante par trait d'affinité) et les **23 sorts AMP de l'Engineer** (variantes Standard / Unstable / Manadrive). Voir `CHANGELOG.md`.

**Nouveautés de la version 1.0.5** : les sorts « à choix » (Summon Eikon, Summon Eidolon, Shadow Blast, Resistance, Météores, formes…) sont maintenant des **variantes de sort** avec leur zone (bouton de gabarit), portée, dégâts, jet de sauvegarde et texte, au lieu d'une fenêtre de choix (voir ci-dessous).

**Nouveautés de la version 1.0.4** : voir `CHANGELOG.md` (icône « i » dans les choix, compteur de Limit Breaks, rangs de maîtrise et capacités corrigés, Potion Mastery, variantes de sorts, « Heightened » condensé, tag homebrew « ff », matérias à part et critiques corrigés, PV des compagnons refaits).

Images : les dons/capacités utilisent l'image du livre rouge ; les matérias utilisent vos 5 images (bleue = runes élémentaires/modificateurs/passifs, verte = runes de lancement, jaune = propriétés actives/actions, violette = fondamentales, rouge = invocation).

---

## 2. Installation sur The Forge (par fichier ZIP — sans GitHub)

1. Gardez le fichier **`ff2e-automation.zip`** (ne le dézippez pas).
2. Allez sur <https://forge-vtt.com/setup> (page « Games Configuration »), section **Table Tools** → bouton **Summon Import Wizard**.
3. Dans l'assistant, **désactivez** l'option « Install found packages from the Bazaar ».
4. Choisissez l'import par **fichier ZIP**, sélectionnez `ff2e-automation.zip`, cliquez **Analyze**, puis terminez l'assistant.
5. Sur la page Games Configuration, **arrêtez puis relancez** votre serveur Foundry (Stop, puis Start) pour qu'il reconnaisse le nouveau module.
6. Lancez le jeu, ouvrez votre monde, puis **Paramètres → Gérer les modules** et cochez **FF2e Automation**. Enregistrez (le monde se recharge).
7. Au rechargement, le MJ voit la fenêtre **« FF2e Automation »** → **Installer…** → choisissez **Essai rapide** d'abord (3 documents par compendium, supprimés ensuite) ; si le rapport dit « Aucun refus », relancez et choisissez **Tout installer**. L'installation dure quelques minutes : ne fermez pas la page.
   * Si vous avez cliqué « Plus tard », ouvrez l'onglet **Macros** et lancez la macro **« FF2e - Installer / mettre à jour le contenu »**.
8. Les compendiums « FF2e - … » apparaissent dans l'onglet **Compendiums** (rubrique du monde).
   * Pour les retrouver dans le navigateur de compendiums PF2e, activez-les dans les réglages de ce navigateur.

> **Mise à jour / réinstallation** : relancez la macro d'installation. Elle **remplace** les compendiums « FF2e - … » (vos modifications dans ces compendiums seront perdues ; les acteurs et objets déjà copiés dans vos mondes ne changent pas). Les identifiants étant fixes, les liens des descriptions restent valables.

*Option avancée (installation par adresse)* : si un jour vous voulez installer par adresse, créez un dépôt GitHub public, ajoutez à `module.json` les lignes `url`, `manifest` et `download`, puis publiez une « release » contenant `module.json` et un `module.zip` **dont les fichiers sont à la racine** (zippez le contenu du dossier, pas le dossier lui-même).

---

## 3. Utilisation

### Choix automatiques des classes (fenêtres de choix « à la PF2e »)
Quand un personnage **obtient une classe** (glisser la classe sur la fiche) ou **monte de niveau**, les capacités qui demandent un choix ouvrent maintenant une **fenêtre de sélection par-dessus la fiche**, exactement comme PF2e le fait pour la lignée d'un Ensorceleur. La réponse est enregistrée et son résultat est **ajouté automatiquement** à la fiche.

Exemple — **Sage** : la capacité *Sage College* propose les 6 collèges. Si vous choisissez *College of Aetherology*, la fiche reçoit la capacité « College of Aetherology » (texte complet), l'**entraînement en Occultisme** et le don de niveau 1 **Read the Ley Lines**. Le cantrip appris et le sort accordé sont cités avec un lien cliquable (voir limites).

Choix automatisés :
* **Sous-classes de niveau 1** : Sage (collège) · Astrologian (secte) · Attacker (paradigme) · Blaster (2 particules + don de manifestation) · Celebrant (vérité, puis ordre) · Chemist (domaine de recherche) · Dancer (école) · Defender (style de combat) · Disciple (forge) · Dragoon (contrat, avec choix du don si le contrat en propose plusieurs) · Enhancer (style de soutien et style de commandement) · Healer (connexion) · Illusionist (image, puis 2 phénomènes) · Jammer (ancre) · Knight (serment) · Machinist (machine, technique) · Ranger (expertise ésotérique) · Red Mage (nuance / shade) · Samurai (style bushido) · SeeD (jardin d'origine et 1re Guardian Force ; les 2e, 3e et 4e Guardian Forces aux niveaux 5, 10 et 15) · Sword Saint (style de base) · Thaumaturge (domaine d'étude) · Thief (racket) · Viper (voie du chasseur) · Warmage (sentiment).
* **Monk** : les trois « Path to Perfection » (le jet de sauvegarde choisi passe à maître, puis maître, puis légendaire ; 2e choix différent du 1er).
* **Toutes les classes — Limit Style et Limit Breaks** : *Limit Level 1* accorde l'action **Limit Break** de la classe, demande le **style** (Commando, Medic, Ravager, Saboteur, Sentinel, Synergist) puis la **Limit Break** de ce style ; *Limit Level 2, 3, 4* (niveaux 5, 10, 15) demandent une Limit Break de plus (niveau de Limit Break inférieur ou égal) ; au niveau 10 la fenêtre propose aussi un **second style** (facultatif).
* Selon l'option choisie : **entraînement en compétence** (seulement quand le texte est sans ambiguïté) et **don de niveau 1** (ou fenêtre de choix du don s'il y en a plusieurs).

Pour un **personnage déjà créé**, supprimez la capacité concernée (ex. *Sage College*) puis glissez-la à nouveau depuis « FF2e - Class Features » : la fenêtre s'ouvre.

### Jammer : le choix du Jinx
La classe **Jammer** a maintenant, comme le Sage, une capacité **Jinx** (« Jinxes (Jammer Subclasses) ») avec une **fenêtre de choix** parmi les 8 Jinx ; le Jinx choisi est ajouté à la fiche avec son texte complet. L'effet **Glitching** (état « tech » repris de Starfinder 2e : jet simple DD 5 + valeur en début de tour ; en cas d'échec, malus d'objet égal à la valeur, appliqué via un interrupteur de l'effet ; le jet lui-même reste manuel) existe dans « FF2e - Effects » et est lié dans les descriptions du Jammer. Pour un personnage déjà créé : supprimez *Jinx* puis re-glissez-la.

### Liens vers les conditions et effets de PF2e
Dans les sorts, dons, capacités, objets et effets, les mots qui désignent une condition PF2e (*Quickened, Frightened, Off-Guard, Slowed…*) sont des **liens cliquables** vers la condition du compendium de PF2e (`@UUID[Compendium.pf2e.conditionitems.Item.…]`), environ 4 800 liens. Les conditions propres à FF2e (qui n'existent pas dans PF2e) restent du texte.

### Sorts à choix : une variante par choix (Summon Eikon, Shadow Blast, Resistance…)
Quand un sort demande un choix (quel eikon, quelle forme, quel type de dégâts, combien d'actions…), **chaque choix est une variante du sort**, comme dans votre exemple de Cure. Ouvrez la fiche du sort : les variantes y sont listées avec leur nom explicite ; au lancer, PF2e vous demande la variante. Chacune a **son propre temps d'incantation, sa portée, sa zone** (cône, explosion, ligne, émanation : le bouton de **gabarit** s'affiche et vous le placez sur la carte), sa cible, son jet de sauvegarde, ses dégâts, ses traits et **son propre texte** (la carte de chat ne montre que le choix fait).
* **Summon Eikon** (14 variantes : 7 eikons × Arrive / Depart, ex. *Alexander — Sacrament*, ligne de 600 pieds ; *Ark — Eternal Darkness*, explosion de 100 pieds ; *Diabolos — Ruinous Omen*, émanation de 100 pieds), **Summon Eidolon** (18), **Summon Draconic Legion** (6), **Shockwave Pulsar** (2).
* **Shadow Blast** (33 : 11 types de dégâts × cône de 30 pieds / explosion de 15 pieds à 120 pieds / ligne de 50 pieds) et **Thaumaturgy Blast I** (24).
* **Black / White Meteors** (4 types d'étoiles chacun, avec les 14d6 du type choisi), **Crimson Meteo** (réel / illusoire), **Black / White Torrent I** (2 actions = ligne de 60 pieds, 3 actions = cône de 60 pieds), **Amethyst Bolt** (1 / 2 / 3 actions), **Topaz Quake** (émanation ou cône), **Wave of Conjury I / Wave of Thaumaturgy I** (2 actions, 3 actions, 2 rounds).
* **Avec effet prêt à glisser, sans fenêtre** : **Resistance** (3 jets × 1 / 2 / 3 actions = 9 variantes), **Elemental Gift** (4 éléments), **Variable Gravity**, **Concordance** (6 éléments), **Asylum** (6 types de créatures), **Imperil** (11 types de dégâts). La description de la variante contient le lien vers l'effet correspondant (« Effect: Resistance (Reflex, 2 actions) »…) : glissez-le sur la cible. Ces effets sont rangés dans « Spell Effects / Spell variants ».
* **Sorts d'affinité du Celebrant** (1.0.6) : une variante par trait d'affinité (earth, fire, holy, ice, lightning, shadow, water, wind, mental, unaspected ; *Temple Torrent* a aussi cure et unmend) avec le bon type de dégâts : *Cleric's Bolt*, *Cleric's Spikes*, *Cleric's Blast* (30 variantes : 10 affinités × 1 / 2 / 3 actions), *Destructive Arc*, *Dragon Pit*, *Elemental Shields / Maelstrom / Ashura*, *Heaven's / Hell's Wrath*, *Knight's Grasp / Burst*, *Nether / Sky Realm*, *Mana From Heaven*, *Rain of Hellfire*, *Mantra Link*, *Temple Torrent*. Si votre ordre n'a pas d'affinité listée (cure, unmend sur un sort de dégâts), lancez le sort de base.
* **Sorts à choix d'élément ou d'option** (1.0.6) : *Elemental Nova* (8 éléments), *Elemental Blast* (6), *Elemental Weapon* (8, effet « +1d4 » activable), *Elemental Barrier* et *Carbuncle Guard* (8 chacun, effet « +1 à la CA »), *Conjurer's Erosion* et *Thaumaturge's Imperil* (effet « faiblesse 1 »), *Elemental Wrath*, *Draconic Shadow*, *Dragon Materia*, *Fold Space* et *Golem Resolve* (effet « 10 PV temporaires » ou dégâts), *Valefor Gale*, *Dragon Shift* (effets : griffes, mâchoires, queue, résistance, ailes).
* **Sorts AMP de l'Engineer** (1.0.6) : chaque sort a **trois variantes : Standard, Unstable Function, Manadrive Function**, avec le texte de la fonction choisie, ses dégâts, sa zone, sa portée et sa montée de rang ; *Clockwork Element-ra* a 18 variantes (6 éléments × 3 fonctions). Effets prêts à l'emploi pour *Bravery, Faith, Protect, Shell, Deprotect, Deshell*. *Wild Card* reste en texte (la table de d8 manque dans la source).
* **Choix sans bonus automatique** : Restore, Mudslide, Melodies of Life, Endure Elements, Environmental Endurance I, Elemental Zone, Shadow Army, Spirit Flare, **formes de combat** (Elemental Form, Element Embodied, Horror Form, Cosmic Form, Stellar Form) : la variante donne le nom du choix, le trait qui va avec et le texte de ce choix seulement.

### Effets prêts à l'emploi (compendium « FF2e - Effects »)
* Dossiers : **Spell Effects** (par école), **Feat & Class Effects**, **Item Effects**, **Special Effects** (Hâte, Lenteur, armes doubles, triple canon).
* **Dans chaque description** de sort, don, capacité ou objet qui a un effet, un lien **« Effect : … »** est ajouté en bas : faites-le **glisser** sur la fiche du personnage (ou sur un jeton) pour l'appliquer. Vous pouvez aussi glisser l'effet depuis le compendium.
* Beaucoup d'effets appliquent déjà leurs bonus/malus (statuts, dés de dégâts, vitesses, conditions). Les effets dont le texte était trop libre pour être automatisé n'ont que leur description.

### Matérias
* Chaque matéria a maintenant sa **description complète** (déclencheur, fréquence, prérequis, effet, durée — y compris pour les matérias d'une même famille qui héritent de celle du niveau précédent, ex. *Cover II*) et la **couleur** de votre liste (bleu / vert / jaune / violet / rouge). Les sorts cités dans les descriptions sont des liens cliquables.
* Fiche d'une arme/armure/bouclier → menu des **runes** : on choisit une matéria ; son niveau, son prix et ses dégâts supplémentaires sont pris en compte comme pour une rune PF2e.
* Les objets matérias (compendium Equipment & Materia : Foundation / Property / Summon Materia…) ont aussi un effet lié à glisser sur le personnage.
* Réglage « Matérias à la place des runes » : décochez-le pour retrouver le menu d'origine de PF2e.

### Armes doubles (Viper) et triple canon
* Les armes avec le trait **double-d6 / d8 / d10 / d12** (ex. *Dual Spear*, *Three-Section Spear*) ont un lien vers **Effect: Double Weapon Rebound** (et sa version *master*). Glissez l'effet sur le personnage : deux interrupteurs apparaissent (« frappe précédente réussie », « malus d'attaques multiples plus élevé ») ; les dés de dégâts changent en conséquence.
* Le **Triple-Barreled Pistol** (trait `triple-barrel`) a l'effet **Triple-Barrel (all barrels)** : l'interrupteur augmente de deux crans le dé de dégâts et le dé « fatal » et donne le trait *kickback* pour ce Strike.
* Les armes à feu avancées utilisent les types de munitions FF2e (chargeurs 8–10 balles, cartouches, etc.) avec leur capacité et leur rechargement déjà réglés.

### Choix, variantes de sorts, tag « ff »
* **Icône « i »** : dans une fenêtre de choix (collège du Sage, Limit Style, Limit Breaks, Jinx…), cliquez sur le « i » d'une option pour lire sa fiche avant de choisir.
* **Variantes de sorts** : ouvrez un sort comme Cure I, Unmend, Fire ou Summon Eikon : ses variantes (1 / 2 / 3 actions, vivants / morts-vivants, un eikon, une forme, un type de dégâts…) sont dans la fiche du sort ; au lancer, PF2e propose la variante, avec ses propres temps, portée, zone et dégâts. 227 variantes sur 44 sorts.
* **Tag homebrew** : dans le navigateur de compendiums, filtrez par **Traits → FF2e** ou **Source → FF2e Homebrew** pour ne voir que le homebrew.

### Compagnons (animaux, éidolons, avatars) liés à leur maître
Les compagnons sont dans « FF2e - Companions » (dossiers *Beasts*, *Reaper Avatars*, éidolons, familiers) : glissez-les dans vos acteurs.

**Lier un compagnon à son maître** — lancez la macro **« FF2e - Lier un compagnon »** (dans le compendium « FF2e - Macros », à glisser dans la barre de macros) : choisissez le maître et le compagnon. À partir de là :
* le compagnon **prend le niveau de son maître** et le suit à chaque montée de niveau ;
* ses **capacités de niveau** (7e, 17e…) apparaissent et disparaissent selon ce niveau ;
* si la case **« PV partagés »** est cochée (par défaut), ses **PV sont ceux du maître** : maximum, PV actuels et PV temporaires sont lus sur la fiche du maître ; les dégâts et soins reçus par le compagnon sont enregistrés sur le maître (et inversement). Aucune classe particulière n'est exigée (pas besoin d'être Invocateur) ; décochez la case pour des PV séparés ;
* **chaque compagnon a sa propre classe** (ajoutée à la liaison) qui lui donne ses capacités à leur niveau (ex. Tiger : *Primal Roar* au niveau 7) ; il prend aussi **les mêmes rangs que son maître** en Perception, jets de sauvegarde, attaques à mains nues et défense sans armure ;
* pour la **Bête du Beastmaster** : sa progression (spécialisation d'arme, expertise, *Leader of the Pack*…) vient de sa classe ; pour les **Avatars du Reaper** : leurs 13 capacités de niveau.
La macro sert aussi à détacher un compagnon (il retrouve ses propres PV). Le **MJ doit être connecté** pour les mises à jour de niveau et de capacités ; pour les PV partagés, le joueur qui soigne ou blesse le compagnon doit être **propriétaire des deux fiches**.

### Boucliers magiques (Elemental Barrier, Carbuncle Guard, Siren Wavebreak, Manifest Shield, Dragon Force)
Glissez l'**effet** du sort sur la cible (le lien « Effect: … » est en bas de la description ; avec Elemental Barrier et Carbuncle Guard, il est dans la variante choisie). L'effet **ajoute un vrai bouclier** à la fiche (objet tenu, dureté et PV du rang du sort) :
* utilisez le bouton **Bloquer au bouclier** de la carte de dégâts : PF2e réduit les dégâts de la dureté et **retire les PV du bouclier** ; le bouclier se brise à la moitié de ses PV, comme dans PF2e ;
* le bouclier accordé dépend du **niveau de l'effet** : c'est le rang du sort quand l'effet est glissé depuis le sort ; sinon, réglez le niveau de l'effet ou glissez le bon objet du dossier « Magic Shields » (compendium d'équipement) ;
* le bouclier disparaît quand l'effet se termine ; supprimez l'effet quand le sort prend fin (blocage, PV épuisés, durée) ;
* *Shield*, *Glass Shield*, *Knight's Sonnet*, *Magitek Barrier* : pas d'objet, la fiche prend « bouclier levé, +1 CA, dureté du rang » comme avec le sort Shield de PF2e ; supprimez l'effet après le blocage (le sort se termine).

### Sorts réservés à leur classe
Un personnage ne peut plus **glisser sur sa fiche** un sort d'une autre classe : les 24 sorts AMP seulement pour l'Engineer, les autres sorts de classe pour la classe ou son archétype *Dedication*. Un message dit pourquoi. Réglage « Restreindre les sorts de classe » (tous / Engineer seulement / désactivé). Les sorts donnés par une capacité ne sont jamais bloqués ; le MJ peut désactiver le réglage pour faire une exception.

### Réglages du module (Paramètres → Configurer les paramètres → FF2e Automation)
* Matérias à la place des runes (oui/non).
* Dossier des images de matéria (adresse) — à changer **avant** de réinstaller si vos images bougent.
* Proposer l'installation au démarrage (oui/non).
* Restreindre les sorts de classe (tous les sorts de classe / sorts d'Engineer seulement / désactivé).

---

## 4. En cas de problème

* Appuyez sur **F12** → onglet **Console** : tous les messages du module commencent par `ff2e-automation |`.
* Si l'installation signale des « documents refusés », la liste (15 premiers) s'affiche et le détail est dans la console : envoyez-la-moi telle quelle.
* Si les matérias ne remplacent pas les runes, la console contient « impossible d'accéder aux tables de runes de PF2e » : le module fonctionne alors sans cette fonction (les matérias restent des objets normaux).
* Pour tout retirer : supprimez les compendiums « FF2e - … » (clic droit → Supprimer le compendium) puis désactivez le module.

## 5. Limites connues (détail dans `POINTS_A_VERIFIER.md`)

Pas testé dans un vrai Foundry · effets déduits automatiquement du texte à relire · Hâte : la restriction de l'action supplémentaire n'est pas appliquée · armes doubles : type de dégâts et bonus des actions enchaînées non automatisés · triple canon : les 3 munitions se retirent à la main · matérias d'arme « à effet » : l'effet touche tous les Strikes tant qu'il est actif · **matérias d'armure et de bouclier : nom, description et effet lié seulement (PF2e ne permet pas d'automatiser les bonus de runes d'armure personnalisées)** · **choix de sorts : il faut glisser l'effet du sort sur la cible (pas d'ouverture automatique au lancer)** · **formes (Cosmic Form…) : le choix est enregistré mais les statistiques de la forme restent à appliquer à la main** · **compagnons : croissance des compagnons non-Bête (mature, nimble, savage…) non automatisée ; synchronisation seulement si un MJ est connecté** · quelques capacités de classe du tableau d'avancement n'ont pas de texte dans les documents (fiche vide « Possibly related ») · choix de classe **non** automatisés (texte seul) : Beastmaster (Beast), Reaper (Avatar, Hunter's Path), Engineer (Opus), Rune Fencer (manifestations), Elementalist (stock), Blue Mage (cabal), Berserker (instinct), groupes d'armes, éléments à choisir dans une capacité, cantrips/livres de sorts, Limit Breaks propres à une classe · quelques sorts du bestiaire et du Healer citent des sorts qui n'existent pas dans les documents (laissés sans lien) · quelques ascendances ont des bonus « variables » à régler à la main.

*Contenu de jeu : homebrew FF2e (fan-made). Final Fantasy est une marque de Square Enix ; ce module n'est ni affilié ni approuvé. Voir `LICENSE.txt`.*
