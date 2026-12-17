# FF2e Automation v1.1.117 — Points à vérifier

Ce document liste ce qui a été **deviné, arrondi, laissé manuel ou jamais essayé en vrai**. Il est volontairement franc : mieux vaut le lire avant la première partie.

## 1. Ce qui a (et n'a pas) été testé

- **Fait** : les 11 compendiums de données ont été comparés, document par document, aux règles de validation du code source de PF2e 8.7.1 (dons, actions, effets, classes, ascendances, hérédités, attaques de monstres, sorts, objets) → 0 erreur. Les 9 212 liens `@UUID` / références de règles (GrantItem) vers vos compendiums « du monde » pointent tous vers un document existant. Les 275 fenêtres de choix (ChoiceSet) et leurs 6 128 règles GrantItem ont été contrôlées (valeurs uniques, prédicats cohérents, ordre des règles) et simulées : chaque réponse possible déclenche exactement l'option attendue ; chaque style de Limit Break (et chaque paire de styles) propose bien des Limit Breaks.
- **Fait** : les scripts (installation, matérias, munitions, réglages) ont tourné avec un faux Foundry/PF2e : 10 scénarios, tous réussis (installation d'essai, complète, réinstallation, document refusé, création de compendium impossible, changement d'adresse des images…).
- **Fait (1.0.7)** : 33 objets bouclier et 8 effets reliés contrôlés (pour chaque niveau d'effet de 0 à 30, exactement un bouclier est accordé ; dureté et PV de chaque rang comparés au texte des sorts) ; formules de dureté des boucliers de sort évaluées rang par rang ; 41 classes de compagnon, 98 capacités et leurs niveaux (Tiger : Primal Roar au 7) ; restrictions de sorts simulées ; 4 fichiers de test (faux Foundry 141 contrôles, compagnons 49, restrictions 12, boucliers 38).
- **Fait (1.0.8)** : relecture automatique des 1 437 capacités de classe (texte ↔ règles de rang), simulation de la progression 1 → 20 de 79 classes, 5 fichiers de test (faux Foundry 141 contrôles, compagnons 49, restrictions 12, boucliers 38, rangs 35). **Non fait** : aucun essai dans un vrai Foundry.
- **Fait (1.0.6)** : 588 variantes de sorts au total contrôlées (dont 361 nouvelles : zones valides, dégâts définis en entier, montée de rang cohérente, traits enregistrés, liens vers les 70 effets prêts à l'emploi) ; test avec faux Foundry étendu à 108 contrôles (Elemental Nova / Weapon / Barrier, Cleric's Blast 30 variantes, Temple Torrent, Heaven's Wrath, Nether / Sky Realm, Fold Space, Dragon Shift, 23 sorts AMP, Clockwork Element-ra 18 variantes, Jongleur's X).
- **Fait (1.0.5)** : 227 variantes de sorts contrôlées (clés, ordre, zones valides, texte présent, dégâts définis en entier, traits enregistrés, liens vers les effets existants) ; test avec faux Foundry étendu à 90 contrôles (14 variantes de Summon Eikon dont la ligne de 600 pieds et l'explosion de 100 pieds, 33 variantes de Shadow Blast, 9 de Resistance avec leur effet, plus aucun sort à fenêtre de choix).
- **Fait (1.0.4)** : test des compagnons réécrit (PV lus sur le maître, redirection des dégâts / soins, droits manquants, niveau, capacités, détachement, ancien effet supprimé : 36 contrôles) ; scénarios d'installation étendus (80 contrôles : choix à UUID, variantes de Cure I / Unmend, tag « ff », source unique, dossiers de matérias, Potion Mastery, Resolve, Sage of Legend, Limit Breaks).
- **Fait (1.0.3)** : contrôles ajoutés pour les liens de conditions PF2e, les fenêtres de choix des sorts (ChoiceSet/GrantItem cohérents, aucun `{item|…}`), le Jinx du Jammer, l'effet Glitching, le classement du bestiaire, la progression de la Bête et la macro de liaison des compagnons ; la synchronisation maître/compagnon (niveau, capacités, PV partagés dans les deux sens, détachement) a été simulée avec de fausses fiches.
- **Pas fait** : aucun essai dans un vrai Foundry v14 / The Forge. Les points les plus susceptibles de réserver une surprise : (0) l'ouverture des fenêtres de choix à la création d'un personnage (voir §3 bis) ; (a) la capture des tables de runes de PF2e pour les matérias (si elle échoue, un message le dit et les matérias restent des objets normaux) ; (b) l'import du ZIP par l'assistant de The Forge ; (c) l'affichage des types de dégâts `e-…` et des écoles renommées.

## 2. Choix que j'ai faits à votre place

- **Écoles** : PF2e n'accepte que 4 traditions (arcane, divine, occulte, primal). Correspondance retenue : *Arcanima* = arcane, *Blue* = divine, *Thaumaturgy* = occulte, *Conjury* = primal. Le nom FF2e s'affiche partout à la place du nom PF2e. Un sort FF2e à plusieurs écoles reçoit plusieurs traditions.
- **Couleurs des matérias** : j'ai suivi votre liste (bleu = runes élémentaires/modificateurs/passifs, vert = runes de lancement, jaune = propriétés actives/actions, violet = fondamentales, rouge = invocation). Les documents corrigés disent parfois autre chose (matérias d'arme élémentaires en vert) : votre consigne l'a emporté. Les cinq images se changent dans les réglages du module.
- **Sorts du wikidot** : 168 sorts présents sur les pages Magie du wikidot mais absents de vos documents ont été ajoutés (publication « FF2e Homebrew » comme tout le reste ; l'origine « wikidot » reste notée dans les drapeaux de chaque sort). Quand un sort existe dans les deux, c'est la version de vos documents corrigés qui est utilisée.
- **Rang des sorts AMP / « Spell 16 »** : la source donne un *niveau* (ex. AMP 14). Foundry demande un *rang* de sort (1–10) : j'ai pris la moitié du niveau, arrondie au supérieur (AMP 14 → rang 7). Le niveau d'origine est écrit en tête de la description.
- **Runes renommées partout dans PF2e** : puissance → *Heaven's Eye*, frappe → *Savage Aim*, résilience → *Savage Might*, puissance d'armure → *Battledance*, renforcement de bouclier → *Reinforcing*. Cela change aussi l'affichage des objets PF2e standard qui portent ces runes.
- **Revolver Gunblade** : portée « melee » remplacée par 10 pieds (portée minimale acceptée par PF2e).
- **Strikes par défaut des Avatars du Reaper** : la source ne donne que des « attaques suggérées » ; j'ai créé deux Strikes de départ sur le modèle d'un éidolon PF2e (principal 1d8, secondaire 1d6 agile/finesse) avec les deux premiers types suggérés. À modifier selon vos choix.
- **PV des compagnons** : ceux de la source sont repris quand ils existent ; à la liaison, la case « PV partagés » est cochée par défaut pour tous les compagnons (Bêtes et Avatars partagent leurs PV d'après les règles ; pour les chocobos / carbuncles / Egi c'est un choix de ma part, décochable).

## 3. Automatisations incomplètes (à faire à la main ou à surveiller)

- **Effets déduits du texte** (≈ 940 effets) : bonus/malus, dés de dégâts, vitesses et conditions ont été extraits automatiquement des descriptions. Les effets très simples (« +1 statut aux jets d'attaque ») devraient être fiables ; relisez ceux de vos sorts et dons favoris. Les effets au texte trop libre n'ont que la description.
- **Hâte (Haste)** : accorde *Quickened*, mais l'extra action est utilisable pour *tout* ; la restriction (Strike/Stride seulement) n'est pas appliquée.
- **Lenteur (Slow)** : trois effets (réussite / échec / échec critique) à glisser selon le jet de sauvegarde de la cible.
- **Armes doubles (Viper)** : les interrupteurs changent le dé et le nombre de dés. *Pas automatisés* : le type de dégâts du trait double, le bonus de +2 par dé des actions enchaînées et la vérification de maîtrise de la catégorie supérieure. À désactiver en début de tour.
- **Triple canon** : l'interrupteur augmente le dé de dégâts et le dé fatal de deux crans et ajoute *kickback* ; les 3 munitions se retirent à la main.
- **Matérias d'arme « à effet »** : l'effet associé s'applique à tous les Strikes du porteur tant qu'il est actif (pas seulement à l'arme qui porte la matéria).
- **Matérias d'armure et de bouclier** : nom, niveau, prix et effet lié ; pas d'automatisation de leurs bonus (PF2e n'en prévoit pas pour les runes d'armure personnalisées).
- **Macros Warmage** : Blood Price et Darkside ont été adaptées aux effets du module ; les décisions « À trancher » du Warmage signalées dans les documents ne sont pas tranchées ici.
- **Hérédités et ascendances** : Au Ra, Lupin et Wavekin ont des bonus d'attributs « variables selon l'hérédité » (à régler sur la fiche) ; Slood est « Small or Medium » (Moyenne par défaut) ; l'ascendance Animated n'a pas d'hérédité dans la source.
- **Bestiaire** : 105 monstres importés avec leurs statistiques ; les capacités spéciales sont des actions descriptives (sans automatisation).

## 3 bis. Choix automatiques des classes : ce qui est fait, ce qui reste à la main

**Comment ça marche** (même mécanique que les lignées / raquets de PF2e) : la capacité « parent » porte une règle *ChoiceSet* (la fenêtre de choix) ; chaque option est une capacité distincte, accordée par une règle *GrantItem* conditionnée par la réponse. Les conditions passent par des « roll options » (`ff2e-sage-college:college-of-aetherology`…) et non par l'injection de propriétés `{item|flags…}`, dont le chemin dépend de la version de PF2e.

**À surveiller lors du premier essai**
- Créez un personnage test, glissez la classe **Sage** : la fenêtre « Choose your college. » doit s'ouvrir, puis le collège choisi, la compétence entraînée et le don de niveau 1 doivent apparaître sur la fiche. Faites de même avec une classe à Limit Break (ex. Attacker) : action *Limit Break*, fenêtre du style, fenêtre de la Limit Break.
- Si une fenêtre ne s'ouvre pas, ouvrez la capacité parent → onglet Règles : un message d'erreur de règle y serait affiché ; envoyez-le moi avec la console (F12).
- Les fenêtres s'ouvrent à l'**ajout** de la capacité. Un personnage créé avant cette version doit supprimer puis re-glisser la capacité.

**Choix qui restent du texte (non automatisés)**
- **Jammer — Jinx** : désormais automatisé (voir 3 ter).
- **Beastmaster — Beast**, **Reaper — Avatar** et **Hunter's Path** (les Hunter's Path *Cooperation* et *Patience* sont mélangés à la capacité « Masterful Hunter Upgrade » par le découpage), **Engineer — Opus path**, **Rune Fencer — manifestations**, **Elementalist — stock**, **Blue Mage — cabal** et **Berserker — instinct** (un seul choix documenté dans chaque cas) : structure trop différente d'une liste d'options.
- **Groupes d'armes** (Fighter, Healer…), **éléments** à choisir à l'intérieur d'une capacité (Knight, Dragoon, Bard…), **compétence « au choix »** (certaines options du Machinist, de Disciple…), **sorts, cantrips, livres de sorts, sorts signature, Disciple — Gift of the Land** (choix quotidien).
- **Sorts accordés par une option** (cantrip appris, sort accordé, sort focalisé) : le sort est cité avec un lien cliquable, mais n'est **pas** ajouté à votre répertoire (PF2e ne permet pas de remplir une entrée de lanceur de sorts par règle).
- **Compétences hors PF2e** (Computers, Vehicles…) : non accordées automatiquement ; seules les compétences PF2e le sont (ex. Personal Assistant : Society seulement).
- **Sage — College of Sorcery** : le don de niveau 1 « Familiar » n'existe pas pour le Sage dans les documents (seulement pour Attacker, Blaster, Ranger) : à ajouter à la main.
- **Warmage — Sentiment** : l'option accorde « un don de classe » non nommé dans le texte : à choisir à la main.
- **Celebrant — Order** : la liste propose les 8 ordres, étiquetés par vérité (Cleric's / Knight's) ; rien n'empêche de choisir un ordre qui ne correspond pas à la vérité choisie.
- **Limit Breaks propres à une classe** (par ex. celles du Dragoon, ou des Guardian Forces) : non proposées par la fenêtre (qui ne propose que les Limit Breaks de style) ; à glisser à la main.
- Pour les classes Engineer, Rune Fencer et Sword Saint, la description des capacités « Limit Level » contient aussi du texte voisin (découpage des documents) ; cela n'affecte pas les règles.
- Les effets spéciaux de réussite/échec (Monk — Path to Perfection) restent dans le texte ; seul le rang de maîtrise est automatisé.

## 3 ter. Nouveautés 1.0.3 : choix faits et limites

- **Liens PF2e** : seules les conditions qui existent dans PF2e sont liées (liste des identifiants dans `tools/data/pf2e_conditions.json`). Les états propres à FF2e (ex. *Glitching*) renvoient vers l'effet du module quand il existe.
- **Jammer / Glitching** : le texte du Jinx vient des documents ; Glitching est une adaptation de l'état Starfinder 2e (jet simple DD 5 + valeur en début de tour, malus d'objet égal à la valeur en cas d'échec via un interrupteur ; le jet, la baisse de la valeur et l'état étourdi restent manuels) — à relire si votre version FF2e diffère.
- **Sorts avec choix** : depuis la 1.0.5, plus de fenêtre de choix : voir « Nouveautés 1.0.5 » ci-dessous.
- **Sorts du bestiaire** : 17 sorts cités dans les statistiques des monstres n'existent pas dans les documents et restent en texte simple ; les sorts du Healer *biora, restora, protectra…* de même.
- **Compagnons** : la **Bête** suppose Fortitude expert, Réflexes entraîné, Volonté expert au niveau 1 et la spécialisation d'arme à partir du niveau 7 ; l'augmentation d'attribut du niveau 17 (*Leader of the Pack*), les vitesses du Chocobo doré, etc. restent du texte. La croissance des compagnons non-Bête (mature, nimble, savage, specialized) vient des dons et n'est pas automatisée. Le lien maître/compagnon repose sur des drapeaux du module : le **MJ doit être connecté** pour que niveau et PV max se resynchronisent.
- **Noms de documents** : 109 noms ont perdu leur préfixe « ##### » ; la réinstallation complète (« Tout installer ») est recommandée.
- **Matérias d'armure et de bouclier** : leurs effets passifs ne sont pas automatisables (les tables de runes de PF2e ne portent pas de règles) ; la description complète et l'effet lié à glisser sont fournis. La couleur suit votre liste, pas celle écrite dans les documents corrigés (conservée dans le drapeau `materia.docColor`).

## 3 quater. Nouveautés 1.0.4 : choix faits et limites

- **Icône « i »** : seulement quand **toutes** les options d'une fenêtre de choix sont des objets accordés. 3 fenêtres restent sans « i » : les 3 chemins du Monk, dont les options n'ont pas de fiche à ouvrir.
- **Rangs** : j'ai lu les phrases « devient expert / maître / légendaire » et les ai traduites en règles. **101 phrases n'ont pas été reconnues** et restent à la main : groupes d'armes et « armes de paradigme », spécialisation critique, « armes de mêlée à une main », DD de classe conditionnel de l'Attacker. Si un rang vous paraît faux, c'est ce point : dites-moi lequel.
- **Compteur de Limit Break** : le nombre d'utilisations par jour est celui du niveau de Limit (1/2/3/4/5 aux niveaux 1/5/10/15/20) ; PF2e ne le remet à zéro qu'avec le repos quotidien. Les règles propres à une classe (Limit Breaks particuliers) ne sont pas touchées.
- **Variantes de sorts** : voir « Nouveautés 1.0.5 ». Dégâts de Cure I en **vitality** (type de votre JSON), pas en dégâts « holy ». La demi-dégâts « en cas d'échec » des sorts élémentaires 3 actions reste dans le texte (non automatisée).
- **« Heightened » condensé** : 76 sorts ont une seule ligne « +X ». **93 sorts gardent leur liste** parce qu'elle n'est pas une simple progression (nouveaux effets à certains rangs, ex. Haste, Armor) ou que la phrase ne se laisse pas réécrire sans risque (ex. Verdant Sprout, Tremor, Rasp). La montée de dégâts native de PF2e n'est posée que si un seul pas de dés est possible (46 sorts).
- **Tag « ff »** : si votre monde avait déjà un trait « ff » créé à la main (comme dans votre JSON de Cure), c'est le même ; les objets que vous avez créés à la main n'ont ce trait que si vous le leur avez mis.
- **Matérias** : dossier « Materia » (Foundation, Property, Summon, Magic/Fragments). Je n'ai pas pu savoir ce que vous voyiez exactement pour « antidote / Al Bhed Potion = materia fragments » : dans mes données ce sont des consommables alchimiques rangés dans Consumables / Restoratives. Si vous en voyez encore sous un dossier de matérias, envoyez-moi une capture.
- **Critique des matérias** : « +1, ou 1d4 en critique » (Aero & co.) : le +1 ne s'applique que hors critique, le 1d4 que sur critique, **non doublé**. Non essayé dans un vrai Foundry.
- **PV des compagnons** : les PV partagés sont lus sur la fiche du maître (accesseur sur `system.attributes.hp` après la préparation PF2e) et les changements sont redirigés par `preUpdateActor`. Testé avec un faux Foundry, **pas dans un vrai Foundry v14**. Limites : le joueur qui blesse / soigne le compagnon doit être propriétaire du maître (sinon un avertissement est affiché et rien n'est transmis) ; quand le maître tombe à 0 PV, le compagnon n'est pas retiré automatiquement de la scène ; les jetons non liés (copies synthétiques) lisent aussi les PV du maître mais n'ont pas été essayés.

## 3 septies. Nouveautés 1.0.7 : choix faits et limites

- **Boucliers magiques** (jamais essayés dans un vrai Foundry) :
  * Le bouclier accordé est choisi d'après le **niveau de l'effet**. PF2e le règle sur le rang du sort quand l'effet est glissé *depuis le sort* (carte de chat / fiche du sort) ; si votre effet reste au niveau de base, glissez le bon objet du dossier « Magic Shields » ou changez le niveau de l'effet **avant** de le glisser. *Shield*, *Glass Shield* et *Knight's Sonnet* (dureté dépendant du rang) ont la même limite, qui est celle du sort Shield de PF2e lui-même.
  * PF2e calcule le **seuil de rupture = la moitié des PV** : *Siren Wavebreak* dit « pas de seuil de rupture » (le bras apparaît donc « brisé » à la moitié de ses PV ; réglez les PV de l'objet à la main pour suivre le sort à la lettre).
  * *Elemental Barrier* et *Carbuncle Guard* : le **+2 de dureté contre l'élément choisi** et l'usage de la réaction contre les sorts de cet élément restent à la main. Si le personnage tient aussi un bouclier ordinaire, PF2e utilise le **meilleur des deux** (le « bouclier levé d'office » vaut alors pour celui-là).
  * Un bouclier de sort **sans PV** (*Shield*, *Glass Shield*, *Knight's Sonnet*, *Magitek Barrier*) : l'effet ne se supprime pas tout seul après le blocage (le sort prend fin, le sort ne peut être relancé avant 10 minutes) ; supprimez-le à la main. *Magitek Barrier* : « Unstable » = case à cocher dans l'effet ; la dureté suit le niveau du personnage qui porte l'effet (pas celui du lanceur) ; la fonction Manadrive (deux barrières) n'est pas automatisée.
  * *Manifest Shield* : « traité comme un bouclier d'acier » est lu comme +2 CA, dureté 5, 20 PV (+1 / +4 PV tous les 3 niveaux, comme « Level (+3) ») ; la résistance de *Charged (Aetheric)* n'est pas automatisée. *Dragon Force* : le bonus de la rune de puissance (Heaven's Eye) à la dureté est à ajouter à la main.
  * **Non faits** (le bouclier serait recréé à chaque tour ou dépend d'une valeur de la fiche) : *Raise a Tome*, *Raise an Ornament*, *Inquartata* (dureté = Charisme, PV = 2 × niveau), *Shielded Sentinel* (bouclier de la marionnette), *Magitek Shield* (PV temporaires du bouclier), *Don't Eat That Hit!* (dureté = niveau du lanceur, pas du bénéficiaire).
- **Compagnons** : un compagnon a sa **propre classe** (6 PV par niveau de classe : ils ne comptent que si les PV ne sont pas partagés avec le maître ; quand ils sont partagés, ce sont ceux du maître). Les rangs copiés du maître sont Perception, jets de sauvegarde, attaques à mains nues et défense sans armure (**pas les compétences**). *Leader of the Pack* : le choix de l'attribut donne +1 de modificateur (+2 de score). Les spécialisations d'arme passent par des règles à prédicat sur le rang du compagnon. **Palicos / Palamutes** : les armes et les effets de spécialité sont parfois du texte seulement ; les Strikes de plunderblade, shieldspire, parasol, dual-bladed chain et steel fang sont posés d'après le document.
- **Compétences** : *Vehicles* (Dex) et *Computers* (Int) sont déclarées dans la configuration homebrew de PF2e ; l'attribut de *Computers* (Int) est **une hypothèse** (le document ne le précise pas). Les héritages « trained in X **or** another skill » ne sont pas automatisés ; la spécialité de *Vehicle Specialization* n'est pas choisie automatiquement.
- **Sorts de classe réservés** : repérés par le trait de classe du sort (24 sorts AMP stricts + 348 autres) ; un sort sans trait de classe n'est pas restreint. Un MJ peut contourner en désactivant le réglage. Les personnages « multiclasse » doivent avoir l'archétype *Dedication* de l'autre classe.
- **Traditions** (18 sorts changés) : en cas de désaccord entre vos documents et le wikidot, **le wikidot l'emporte** (par exemple *Meteor* : Arcanima).
- **Matérias** : le niveau « Property Materia » du compendium est supprimé (les matérias sont un niveau plus haut) pour tenir dans les 3 niveaux de dossiers acceptés par Foundry. Quelques matérias à effets particuliers ne sont **pas** automatisées : Bane, Colorful, Entropic, Griever, Shinra.
- **Limit Breaks** : les durées des lignes « Limit Level N » sont **relatives** (« 2 rounds de plus qu'au niveau du Limit Break ») dans la phrase d'origine ; depuis la 1.0.16, chaque Limit Break a un effet **par Limit Level** avec la bonne durée (voir la section 1.0.16).


## 3 centnovemdecies. Nouveautés 1.1.18 : vos remarques du 27/11
- **Seiken Saint** : choisissez « Seiken Style (Seiken Saint) » dans la fenêtre du Basic Style. Les dons d'arts des styles Duelist et Ironbreaker se prennent normalement (prérequis à la main). Donner le trait Weapon Art à un sort, sorts de signature : à la main.
- **Primal Fist** : déposez la capacité « Primal Fist » sur votre moine au niveau 1 (archétype de classe). Les ajustements (pas de don de classe au niveau 1, pas d'Incredible Movement, 2 compétences formées de moins) sont à faire à la main. Blitz : tradition conjury (primal) et attribut clé de votre moine (votre décision du 27/11/2026), suivi automatiquement.
- **Zones** : vérifiez qu'aucune phrase de taille n'est devenue un gabarit par erreur (signalez-la moi).

## 3 centoctodecies. Nouveautés 1.1.16 : compagnons
- **Familiers spécifiques** : les capacités accordées sont ajoutées quand vous tirez le familier du compendium (1.1.17) ; la rareté « Rare » du Support Pod n'est pas gardée par PF2e sur un familier (elle est écrite sur sa fiche « Support Pod (Specific Familiar) ») ; les autres capacités du familier (jusqu'au nombre demandé) se choisissent à la main.
- **Support Pod** : la lumière (Pod Light) s'allume en cochant la case « Pod Light » sur la fiche du familier (cône de 90° : 60 pieds de lumière vive, 60 de plus de pénombre).
- **Meowlatov Cocktail** : la bombe du Palico (dégâts persistants, éclaboussure = Sagesse) n'a pas de Frappe : jetez les dés depuis le texte.
- **Silent Dusk** (Selene) : le jet de Volonté contre votre DD de sort n'a pas de bouton (le familier n'a pas de DD de sort à lui).

## 3 centseptdecies. Nouveautés 1.1.14 et 1.1.15 : corrections des dédicaces
- **Samurai Dedication** : la tradition des sorts focalisés se choisit sur Style Focus (le document de la dédicace n'en parle pas ; j'ai repris la règle de la classe : « Choose a spellcasting tradition. Your focus spells are spells of that tradition »).
- **Thaumaturge Dedication** : l'entrée de sorts focalisés et Manifestation sont occultes (thaumaturgy), comme l'entrée d'incantation. Les personnages déjà créés gardent l'ancienne entrée « arcane » : changez la tradition à la main ou reposez la dédicace.

## 3 centsexdies. Nouveautés 1.1.13 : dédicaces refaites (dernier lot)
- **Warmage** : avec Persistent Darkness, la durée de l'effet Darkside (Dedication) reste à 1 minute : mettez-la à « illimitée » à la main.
- **SeeD** : le rang de SeeD n'a pas de règle (1, puis Mid-Mag-RF, High-Mag-RF, SeeD Elite) : à suivre à la main.

## 3 centquindies. Nouveautés 1.1.12 : dédicaces refaites (lot 6)
- **Red Mage** : les compétences de l'étincelle sont des Lore : à ajouter à la main (expert au niveau 8, maître au 16 pendant l'harmonisation).
- **Reaper** : capacité initiale de l'Avatar, Hunter’s Path (niveau – 9) et Hunter’s Shroud : à la main.

## 3 centquattuordies. Nouveautés 1.1.11 : dédicaces refaites (lot 5)
- **Monk Moves** : le +10 pieds s'applique toujours (comme dans PF2e) ; retirez-le à la main quand vous portez une armure.
- **Machinist** : le mod de la machine (Mechanical Superiority) et les augmentations de compétence de Signature Technique restent à la main.

## 3 centtredies. Nouveautés 1.1.10 : dédicaces refaites (lot 4)
- **Engineer** : les exigences des modifications ne sont pas contrôlées. **Elementalist** : Elemental Genesis (portée et Encombrement à la moitié du niveau) reste à la main.
- **Enhancer** : avec Master Improvisation, le passage d'expert à maître se fait à la main (seule la fréquence est automatique).

## 3 centduodies. Nouveautés 1.1.9 : dédicaces refaites (lot 3)
- **Disciple** : seuls la compétence, les règles de départ et l'accès aux dons de la forge sont automatiques ; les autres paliers (Standard, Advanced, Supreme Forge) sont listés sur la fiche « (Dedication) » et à appliquer à la main.
- **Dragoon** : la capacité de furie draconique du contrat (Pride and Wrath) reste à appliquer à la main pendant la furie.

## 3 centunies. Nouveautés 1.1.8 : dédicaces refaites (lot 2)
- **Blaster** : la résistance des particules n'est pas donnée (la dédicace ne la donne pas). **Celebrant** : la malédiction de l'ordre (Celebrant’s Curse) et la réduction du « cursebound » par Refocus restent à suivre à la main.
- **Discoveries (Chemist Dedication)** : seules les découvertes de votre domaine sont proposées ; leurs autres prérequis ne sont pas contrôlés.

## 3 centies. Nouveautés 1.1.7 : dédicaces refaites (lot 1)
- **Entrées d'incantation des dédicaces** : les emplacements sont recalculés quand un don est ajouté / retiré ou quand le niveau change (par le joueur qui fait la modification). Les sorts à préparer restent à glisser dans l'entrée. Broad Crystarium (Attack-Witch) : emplacements spéciaux à la main.
- **Bard Dedication** : aucune maîtrise des armes bardiques n'est donnée (le document n'en parle pas) : question posée dans le récapitulatif. La limite de rang des chansons (Stage Presence) n'est pas contrôlée.
- **Beastmaster Dedication** : la baisse de l'attribut à 18 (16 jusqu'au niveau 5) et les primes d'attribut de la Bête restent à faire à la main ; spécialisation martiale de la Bête (Expert Commands) aussi.
- **Seraph’s Flight** : seuls les états AJOUTÉS sont contrés ; un état déjà présent dont la valeur augmente (effrayé 1 → 2) ne l'est pas. Plusieurs états en même temps : contrés dans l'ordre d'ajout.

## 3 novemnonagies. Nouveautés 1.1.6 : Sword Saint, dédicaces, réponses 44 à 47
- **Sword Saint** : le dé d'art, le type de dégâts et le heaven's eye se règlent dans les menus de Weapon Arts (fiche du personnage, onglet Actions ou Caractéristiques) ; les boutons de dégâts des arts lisent ces menus. Le choix du dé d'art n'est pas recalculé selon l'arme tenue.
- **Weapon Conflux** : cochez la case dans l'effet « Style: … » quand le Conflux s'applique ; Duelist, Ironbreaker et Mystic Ranger demandent de glisser leur effet de Conflux. Les autres effets écrits (Dragonheart, Golden Arm) restent à appliquer à la main.
- **Practiced Strike / Shot** : la case reste cochée tant que vous ne la décochez pas ; pensez à la décocher après la Frappe.
- **Singular Focus** : la maîtrise du groupe choisi s'ajoute à la ligne de votre style ; si vous changez de style ensuite, rouvrez le choix.
- **Knight Dedication** : la prouesse de Knight’s Prowess dépend du serment choisi sur la dédicace ; les capacités initiales du serment ne sont pas données (votre décision 46).
- **Manifestation** (Thaumaturge Dedication) : sort focalisé « gratuit » qui rappelle l'effet de manifestation de vos sorts mineurs astraux ; il ajoute 1 point de focalisation.

## 3 octononagies. Nouveautés 1.1.5 : objets et équipements
- **Armes culinaires** : le bonus « Specialist » (si vous avez Specialty Crafting en cuisine) et la spécialisation critique (maître en Artisanat ou Impeccable Crafting) sont **à appliquer à la main**. Chef’s Cutlery : type de dégâts tiré au dé (contondant par défaut). Le trait *culinarian* des boucliers est déclaré par le module au démarrage.
- **Crème a la Kefka** : la bombe n'inflige que des dégâts persistants (dé de base 0) : à vérifier au premier jet.
- **Shieldspire** : le +2 s'applique à toute l'Intimidation quand le bouclier est levé ; décochez-le dans la fenêtre du jet si le test n'est pas visuel.
- **Armes combinées** (Switch Axe, Dual Spear) et **bifurquées** (Focus Rapier, Vega, Charge Blade) : une fiche par forme, comme dans le document.

## 3 septnonagies. Nouveautés 1.1.4 : archétypes autonomes et de classe
- **Multi-Tool** : les « Custom Modifications » (Mk I, II, III) restent écrites à la suite de la dernière fonction de chaque outil, là où le document les place. Munitions (anchor shells, drill bits, saw blades, piles) : à suivre à la main.
- **Primal Fist** : les sorts « blitz » des éléments sont dans le compendium des sorts (propriétaire Primal Fist) ; à ajouter selon vos éléments.

## 3 sexnonagies. Nouveautés 1.1.3 : dévotions d'Esper
- **Sorts innés** : ils sont ajoutés à la fiche ; créez l'entrée de sorts innés (une utilisation par jour, rang = moitié de votre niveau) et glissez-les dedans. Les dons « … Expertise » rappellent de passer cette entrée à expert.
- **Laissé à la main** : formes de combat des « Avatar of … », objets apex, Sleipnir (compagnon), Zantetsuken / Shin-Zantetsuken (matérias du jour), Student of Levin.

## 3 quinnonagies. Nouveautés 1.1.2 : archétypes multiclasses (Monk → Warmage)
- **Deux documents différents** : Samurai Dedication — la classe (v6.8) ajoute « and gain access to simple and martial doman weapons », l'archétype non : le texte de la classe (le plus récent) est gardé.
- **Laissé à la main** : nuances et sorts de réceptacle (Red Mage), capacités d'Avatar (Reaper), compétences d'expertise (Ranger), armes du style de base (Sword Saint), maîtrises d'armes du jardin (SeeD), langue Runic.
- **Question** : le point de focalisation de Thaumaturge Dedication (les astral cantrips ne sont pas des sorts focalisés : PF2e ne le compte pas).

## 3 quattuornonagies. Nouveautés 1.1.1 : archétypes multiclasses (Defender → Machinist)
- **Noms différents entre dévotion et classe** : « suppressing fire » = Suppressive Fire, « mystic bond » = Healer’s Bond, « thunderflash » = Thunderclap, « Phantasmal Summon » = Phantasmal Call (liés à la fiche de la classe, note sur le don).
- **Laissé à la main** : bénéfices des forges (Disciple), dragonlore et don de contrat (Dragoon), opus de l'Engineer (choisi, mais à construire d'après la voie), machine du Machinist, armure lourde « si déjà formé » (Defender), augmentations de compétence (Signature Technique, Skill Mastery).
- **Question** : Knight's Reaction (« the reaction associated with your Knight’s Oath ») — les serments n'ont pas de réaction dans vos documents.

## 3 trenonagies. Nouveautés 1.1.0 : archétypes multiclasses (Arcanist → Dancer)
- **Emplacements de sorts des archétypes** : PF2e ne les compte pas ; chaque don « Basic / Expert / Master … Spellcasting » rappelle lesquels ajouter à votre entrée de sorts. Créez vous-même l'entrée de sorts de l'archétype (comme pour les classes).
- **Sorts focalisés accordés** (secte, ordre, révélation, cabale, Counter Performance) : glissez-les dans une entrée de sorts focalisés ; PF2e compte alors leur point de focalisation.
- **Laissé à la main** : bénéfices de paradigme (Attacker), découvertes du Chemist, compagnon Bête (Beastmaster), aura musicale du Bard, sorts de signature.
- **Questions posées dans le récapitulatif** : l'« ordre » de l'Arcanist Dedication (la classe n'en a pas) et le « contrat » d'Alchemical Power (Chemist).

## 3 duononagies. Nouveautés 1.0.98 : vos remarques du 25/11/2026
- **Mech** : la Mech Handwrap applique ses matérias à TOUTES vos attaques à mains nues tant qu'elle est portée (règle de PF2e des handwraps) : enlevez-la en sortant du mech. Les mechs posés sur la carte ont leurs PV et leurs modificateurs d'attaque (votre Intelligence) à régler à la main.
- **Summon GF** : le sort se glisse dans l'entrée « SeeD Focus Spells » (comme les chansons du Bard).
- **Unlimited Signature Spells** : PF2e n'a pas de règle pour « tous les sorts sont emblématiques » : cochez l'étoile des sorts sur la fiche.

## 3 unnonagies. Nouveautés 1.0.97 : vos remarques du 24/11/2026
- **Engineer** : le texte de chaque voie reste celui du document ; les modifications sont des fiches à part (« cf:engineer-mod:… »), données par les fenêtres. Restent manuels : les traits à choisir (Complex Simplicity, Valoredge), la suppression de l'armure portée dans le mech, les règles de véhicule, les PV partagés du mech, les modifications du Puppeteer (elles changent le compagnon : à appliquer sur sa fiche). Les statistiques de l'Automaton Queen viennent du compagnon de construction de PF2e (le document y renvoie).
- **Elemental Blast** : la perte d'un cran de dégâts tous les 30 pieds reste à faire à la main.
- **Fenêtres de choix** : le bouton « i » n'existe que si le choix donne une fiche ; les choix simples (élément, compétence, attribut) n'en ont pas.

## 3 nonagies. Nouveautés 1.0.96 : Yeti (dernière ascendance)
- Défaut : choisissez Charisme, sauf si vous prenez Bloodthirsty, Terrifying ou Timid Yeti (le don indique le défaut).
- Snowplain Sasquatch : choisissez « neige » dans la fenêtre de Terrain Stalker.
- Icy Aspect, Cryptid Aspect et les sorts innés : à la main.

## 3 novoctogies. Nouveautés 1.0.95 : Wavekin
- Primes : choisissez sur l'ascendance celles indiquées par la note de votre héritage.
- Hydration (malus de Vigueur hors de l'eau), Kami’s Initiate et ses suites, Wave Speaker : à la main.

## 3 octooctogies. Nouveautés 1.0.94 : Viera
- Rabbit Reflexes : la case « initiative en Perception » est cochée par défaut ; décochez-la si vous lancez l'initiative avec une compétence.
- Keen Eyes : les tests nets réduits contre les cibles masquées ou cachées sont à la main.

## 3 septoctogies. Nouveautés 1.0.93 : Slood
- Les slimes (Slood Split, Amalgoomate…), les jellybeans et les dons de lignée élémentaires : à la main.
- Mousse Like Jaggi, Ooze Line Is It?, You Jelly? : utiliser la Constitution au lieu du Charisme se règle à la main.

## 3 sexoctogies. Nouveautés 1.0.92 : Roegadyn
- Sea Wolf : Vehicle Specialization n'existe pas dans PF2e ; A Sailor Never Sleeps : Pick Up the Pace introuvable dans PF2e 8.7.1 : à ajouter à la main.

## 3 quinoctogies. Nouveautés 1.0.91 : Qu
- Chef Weapon Familiarity : les armes « culinarian » n'existent pas dans le module ; donnez-leur le trait culinarian pour que la règle s'applique.
- Snapping Tongue, Tongue Disarm/Tether, Stretchy Tongue, Hangry : à la main.

## 3 quattuoroctogies. Nouveautés 1.0.90 : Proudkin
- Primes : choisissez la 3e prime et le défaut indiqués par la note de votre héritage.
- Le clanmask du Garif n'est pas un objet du module : à créer à la main.
- Proud Crafter, Proud Grappler et Heartfire Supremacy demandent l'héritage « Harbl », absent du document.

## 3 treoctogies. Nouveautés 1.0.89 : Nu Mou
- Slough Magic : le document n'écrit pas « Reaction » dans l'encadré ; la fiche a été créée comme réaction (symbole ⟦R⟧).
- Fae Transcendence : le +2 s'applique aux effets portant le trait arcanima (ou de tradition arcanique).
- Porxie Familiar et ses dons, sorts innés : à la main.

## 3 duooctogies. Nouveautés 1.0.88 : Nimblekin
- Primes : choisissez la 3e prime et le défaut indiqués par la note de votre héritage (PF2e ne peut pas les lier à l'héritage).
- Grebuloff Diving Suit : seule la version « sans armure » est automatisée ; les versions légère/intermédiaire/lourde et les runes sont à la main.
- Nimble Spark : vérifiez sur la fiche qu'aucun modificateur d'attribut n'est ajouté aux dégâts.

## 3 unoctogies. Nouveautés 1.0.87 : Moogle
- Wings (sauts plus longs, aucun dégât de chute), Animal Friend (familier), sorts innés : à la main.
- Good King : l'allonge +5 et maladroit 1 permanent sont à la main.

## 3 octogies. Nouveautés 1.0.86 : Miqo’te
- Mystel, Cat’s Luck et ses dons, Cat Nap : à la main (relance et état mourant non automatisables).

## 3 noviesseptuagies. Nouveautés 1.0.85 : Mandragora
- Dense Bark : l'armure donnée doit être équipée sur la fiche ; les matérias s'y glissent comme dans une armure normale.
- Peel Away et Anchor sont écrits dans le texte de leur don (pas de fiche d'action à part) ; Anchor a son effet.
- Cross-Pollinated, Botanical Adaptation, Towering Growth et les sorts innés : à la main.

## 3 octiesseptuagies. Nouveautés 1.0.84 : Lynian
- Palico Training : les armes de corail, la plunderblade et les cocktails meowlotov n'existent pas dans PF2e ; à créer à la main.
- Dauntless : le +2 au DD de Volonté contre Démoraliser passe par une case à cocher.
- Gajalaka, Shakalaka : les bonus aux dégâts persistants sont à la main.

## 3 septiesseptuagies. Nouveautés 1.0.83 : Lupin
- Primes : PF2e donne le même nombre de primes à tous les héritages. Gnoll et Werewolf reçoivent leur 2e prime et leur défaut comme +1 / –1 sur le modificateur : si cela dépasse +4 au niveau 1, corrigez à la main.
- Change Shape : la forme choisie et la perte des attaques à mains nues pendant la transformation sont à gérer à la main.
- Dons de sorts innés (Lunar Magic…, Stardust Ray, Grandmother’s Wisdom, Team Kelgar…) : ajoutez les sorts à la main.

## 3 sexiesseptuagies. Nouveautés 1.0.82 : Loporrit
- A Pipe Dream : la ligne « Original Feat Safety Measures » du document a été lue comme « Compare to Safety Measures ». À corriger si ce n'est pas ça.
- Drivingway : Vehicle Specialization n'existe pas dans PF2e : à ajouter à la main.

## 3 quinquiesseptuagies. Nouveautés 1.0.81 : Lalafell
- Tarutaru, Knack for Wizardry et les dons de sorts innés : ajoutez les sorts à la main ; Plainsfolk : les langues aussi.

## 3 quattuorseptuagies. Nouveautés 1.0.80 : Hyur
- Hume, General Training, Natural Ambition, Multitalented, Advanced General Training : le don choisi se prend à la main.
- Garlean : l'interdiction de lancer des sorts n'est pas appliquée par le module.

## 3 treseptuagies. Nouveautés 1.0.79 : Hrothgar
- Mighty Roar, No Quarter, Save the Queen! : dégâts, soins et PV temporaires à la main.

## 3 duoseptuagies. Nouveautés 1.0.78 : Gria
- Breath of the Dragon : la zone et les dégâts (1d4 par tranche de niveaux) se lancent à la main, du type de votre élément.
- Wings (sauts, chute) et Geomantic : à la main.

## 3 unseptuagies. Nouveautés 1.0.77 : Forgekin
- Mystic Vessel, Vessel Breadth : les sorts innés s'ajoutent à la main ; Mascot Model : la compétence et Assurance aussi.
- Le trait « mystic » d'Elemental Spark n'existe pas dans PF2e : non mis.

## 3 septuagies. Nouveautés 1.0.76 : Elezen
- Woodcraft : cochez la case « en forêt ou jungle » dans la fenêtre du jet.
- Ishgardian Astrology, Martial Experience, Wildwood Elezen : à la main.

## 3 noniessexagies. Nouveautés 1.0.75 : Dwarf
- L'héritage Conde Piete a une nouvelle fiche (l'ancienne avait un nom faux) : sur un personnage existant, remettez l'héritage.
- Lali-Ho! : l'action est décrite dans le don ; son effet se pose sur l'allié (menu : rang du nain en Diplomatie).

## 3 octiessexagies. Nouveautés 1.0.74 : Cloudkin
- Cloudkin Instincts (sauts, pas de dégâts de chute) : à la main.
- Weapon Familiarity : Dual-Bladed Sword et Gale Staff n'existent ni dans PF2e ni dans le module ; le Yagudo choisit ses armes à la main.

## 3 septiessexagies. Nouveautés 1.0.73 : Chocokin
- Prairie Yellow, General Training, Natural Ambition, Multitalented : le don choisi se prend à la main.
- Choco Kick : créez une entrée de sorts focalisés et glissez-y le sort.

## 3 sexiessexagies. Nouveautés 1.0.72 : Burmecian
- Skillful Attacks, Deadly Attacks : les traits choisis s'ajoutent à la main ; les sorts innés (Desert Magic, Air and Land…) aussi.
- Vicious Attacks avec l'héritage Cleyran : choisissez la même attaque dans les deux fenêtres.

## 3 quinquiessexagies. Nouveautés 1.0.71 : Bangaa
- Armored Scales : vérifiez sur la fiche que l'armure « Armored Scales » est bien portée (équipée) après avoir pris le don.
- Armor of Yiazmat : le trait « Entrench Ranged » s'ajoute à la main.

## 3 quattuorsexagies. Nouveautés 1.0.70 : Au Ra
- Primes : sur la fiche de l'ascendance, choisissez les primes et le défaut que votre héritage indique (le module ne peut pas les imposer selon l'héritage).
- Void Magic, Primal Rampage : les sorts innés s'ajoutent à la main.

## 3 tresexagies. Nouveautés 1.0.69 : Animated
- Votre document a deux dons de niveau 5 nommés « Reforge Self » (le second parle des capacités qui modifient un objet équipé) : deux fiches du même nom. Dites-moi le vrai nom du second.
- Taille d'une armure ou d'une arme animée (un ou deux crans sous la créature prévue) : à régler à la main ; l'objet inné lui-même (dégâts, Encombrement…) aussi.
- Mystical Object, Dual Object : surtout du texte (bâton, familier) ; Ancestral Object : le don bonus de l'ascendance ancienne se prend à la main.

## 3 duosexagies. Nouveautés 1.0.68 : Android
- Votre document liste « Defender's Frame » et « Type H Preparation » sous les héritages, mais les dons s'appellent *Defender Frame* et *Type H Restoration* : les liens mènent à ces dons (le texte garde l'ancien nom).
- Types A, B, D : la caractéristique à la place de la Dextérité se choisit à la main dans les primes de l'ascendance.
- Type B : la fenêtre propose tous les dons d'android de niveau 1 ; vérifiez vous-même les prérequis.
- Executioner : choisissez dans la fenêtre du jet de dégâts combien de conditions la cible remplit.

## 3 unsexagies. Nouveautés 1.0.67 : Aetherkin
- Déposer l'ascendance ouvre deux fenêtres (élément inné, tradition). Les dons qui demandent un élément précis ne vérifient pas encore ce choix.
- L'aura de Porxie ne marche que sur une scène à grille carrée (limite de PF2e).

## 3 sexagies. Nouveautés 1.0.66 : effets relus (classes d'avant l'Enhancer)
- Les effets « jusqu'à votre prochaine attaque » ou « contre le prochain jet » durent au plus 1 round / 1 minute : retirez-les après usage.
- Les menus « Result » des effets sur une cible se règlent sur la fiche de la cible (onglet Effets).

## 3 novemquinquagies. Nouveautés 1.0.65 : Warmage
- **Blood Price** : payez les Points de vie à la main (le champ est écrit en tête de chaque don ou action).
- **Darkside** : utiliser la Constitution pour les attaques se règle à la main dans la fenêtre du jet.

## 3 octoquinquagies. Nouveautés 1.0.64 : Thaumaturge
- La réserve de 2 points de focalisation des manifestations n'est pas posée (PF2e ne compte des points que pour des sorts focalisés) : à la main, comme les manifestations elles-mêmes.
- Les bonus de dégâts d'Enochian et de Dangerous Magicks s'appliquent à tous vos sorts : retirez-les dans la fenêtre de dégâts pour un sort à durée.

## 3 septenquinquagies. Nouveautés 1.0.63 : Sword Saint
- **Choix des rangs** : Advanced Style II / III proposent tous les rangs ; choisissez un rang I d'un nouveau style ou le rang suivant d'un style que vous avez déjà (rien ne l'empêche automatiquement).
- **Group Mastery** : choisissez le même groupe d'armes que pour Singular Focus. Les maîtrises propres au groupe (Singular Focus, Legendary Saint) restent à la main.
- À la main : les dégâts des arts d'arme (dés de l'arme × niveau), Conflux, les bonus de matéria « heaven's eye », la plupart des effets de groupe et des rangs.

## 3 sexquinquagies. Nouveautés 1.0.62 : SeeD
- **Summon GF** est une action (encadré « Action » du document) : PF2e ne compte donc pas de point de focalisation pour elle ; dépensez-le à la main. Choisissez d'abord votre GF principal dans le menu « Primary GF » de la fiche.
- À la main : la liste de cartes, les cartes de sort et *Draw*, les effets *Leave* (boutons dans le texte de chaque GF), les capacités de 13e / 19e niveau des GF autres qu'Ixion, Ramuh, Golem et Titan, *SeeD Grit*, *SeeD Skill Training*, *Legendary SeeD*, *Phase Shot*.
- *ST-Atk-J* / *ST-Def-J* lisent les traits de l'action ou du sort (trait de l'élément du GF principal) : à vérifier sur vos jets.

## 3 quinquinquagies. Nouveautés 1.0.61 : Rune Fencer

- **Choisi à votre place** : le menu « Primary rune » de Runic Awakening ne change encore aucune règle (prévu pour les effets qui liront la rune principale).
- **Reste à la main** : les runes préparées et harboured du jour, les effets des manifestations (résistances, bonus, Frappe du runic splinter), Manifestation Experience, Runic Specialization, Pflug.

## 3 quattuorquinquagies. Nouveautés 1.0.60 : Red Mage

- **Choisi à votre place** : maîtrises qui suivent : armes de guerre experte au 5e / maître au 13e (Weapon Expertise / Mastery), armures expertes au 11e / maître au 17e (Defense Expertise / Red Redoubt).
- **Reste à la main** : les étincelles du jour (compétences de Connaissance, sorts de vaisseau et accordés), le Red Mana (gain et dépense), le groupe d'armes de Scarlet Knight, l'arme avancée de Vermilion Duelist, les emplacements de sorts.

## 3 triquinquagies. Nouveautés 1.0.59 : Ranger

- **Choisi à votre place** : l'armure lourde d'Aiming monte aux niveaux de *Medium Armor Expertise* (11e) et *Mastery* (19e).
- **Reste à la main** : les améliorations des étapes (bonus de CA de Charging Aim, portées d'Ultima Shot, jets de Nature’s Aid, parties du corps de Called Shot…), Nature’s Discourse, le groupe d'armes avancées de Precise.

## 3 duoquinquagies. Nouveautés 1.0.58 : Monk

- **Choisi à votre place** : les Frappes des postures utilisent les traits de PF2e (eau = « water ») ; *Diamond Soul* vise les objets « magical » et les sorts.
- **Reste à la main** : les conditions des postures (sans armure, seules Frappes permises), le pas de 10 pieds de Coeurl, le trip de Raptor en prise en tenaille, la contre-attaque d'Opo-opo, les sorts ki, Zeninage Stance.

## 3 unquinquagies. Nouveautés 1.0.57 : Machinist

- **Choisi à votre place** : faiblesse sacrée de Necrotech = la moitié de la résistance à l'ombre (au moins 1) ; *Promotion* : la case de jet de sauvegarde couvre « magique » (Shell) ou « zone » (Protect).
- **Reste à la main** : les multi tools comme armes (statistiques dans leur fiche), le robot compagnon (à créer depuis le châssis) et ses personnalisations, la tourelle elle-même (CA, Solidité, PV, sauvegardes, éléments), les mods (sauf Pinpoint Shot), la compétence d'Industrial.

## 3 quinquagies. Nouveautés 1.0.56 : Illusionist

- **Choisi à votre place** : le bonus de l'image *Element* aux dégâts du fling phantasm prend le plus haut de l'Intelligence et du Charisme (votre attribut d'incantation) ; « Unlimited signature spells » (3e) et la compétence d'image (« its image skill ») n'existent que dans le tableau / une phrase : questions 40 et 41.
- **Reste à la main** : le type de dégâts de Create a Phantasm (à choisir dans le jet), les dés plus gros (phénomène choisi plusieurs fois, Powerful / Vicious Phantasms), formes, avantages et fléaux des phénomènes, compagnon et familier fantasmatiques, auras, sorts de mirage (à glisser dans une entrée de sorts focalisés).

## 3 novaquadragies. Nouveautés 1.0.55 : Healer

- **Choisi à votre place** : la connexion Space nomme « spatial snap » et « spatial erosion », sorts absents du document : *Fold Space* et *Summon Star* (Geomancy, comme *Spatial Prison*) sont indiqués à leur place (question 38) ; compétence d'Elemental selon la tradition (blue → Religion, conjury → Nature, thaumaturgy → Occultism) ; dans les effets d'harmonie, le palier d'épiphanie suit le niveau du soigneur (7e, 11e) quand l'effet est glissé depuis la carte de discussion.
- **Reste à la main** : les Points de vie du réseau de vitalité (dépense, regain au début du tour), les emplacements de sorts gagnés / perdus des étapes, l'arme ou le groupe d'armes choisi, les spécialisations critiques et d'armure, le jet de Volonté de l'harmonie de Majesty, les Perfect Harmony (sauf Elemental et Space), les coûts de transfert.

## 3 octoquadragies. Nouveautés 1.0.54 : Enhancer

- **Choisi à votre place** : *Digital Diversion* (don de Starfinder) n'existe pas dans PF2e : à ajouter à la main ; *Mastermind’s Assurance* gardée avec une note (question 37).
- **Reste à la main** : les atouts de Size Up, Lead by Example des directives (sauf Get ‘Em!), Acts of Leadership, Adaptive Talent, Tactician (rôles), Practiced Mastermind (relancer).

## 3 septaquadragies. Nouveautés 1.0.53 : Engineer

- **Choisi à votre place** : DD de Overclock = 14 + niveau + niveau/3 (approximation du DD standard) ; l'introduction du chapitre « Opus Paths » est rangée dans la description de la classe.
- **Reste à la main** : l'objet de l'opus (armure, arme, mech, marionnette) et ses modifications, Offensive Boost, le mech (PV partagés, immunités), les marionnettes et leurs têtes, les charges de Drive.

## 3 sexaquadragies. Nouveautés 1.0.52 : Elementalist

- **Choisi à votre place** : l'attaque d'impulsion est un jet 1d20 + DD de classe – 10 (PF2e n'a pas de statistique « impulsion » hors Kineticist) ; les dégâts « aetheric » ont un bouton sans type (choisir l'élément actif sur la carte).
- **Reste à la main** : choix des éléments et des impulsions, tissages (weaves) et leurs effets, cœurs élémentaires, réduction des dégâts avec la distance, formes de combat (Living X), sprites.

## 3 quinquaquadragies. Nouveautés 1.0.51 : Disciple

- **Choisi à votre place** : l'attribut clé propose Int / Sag / Cha (celui du forge est écrit sur sa fiche) ; changer de don de la terre chaque jour = supprimer / rajouter la fiche du don (l'élément du jour se change au menu sans rien supprimer) ; *Crafter’s Art* et *Gift of Immunity* gardées avec une note (question 36).
- **Reste à la main** : l'entrée de sorts préparés (et les emplacements en plus des forges), les Connaissances de Boundless Sky, le familier d'Entwined Souls, les dons de recollection de Lost Order, les résistances des bijoux de Material Constellation, Disciple of the Hand (dons en bonus).

## 3 quaterquadragies. Nouveautés 1.0.50 : Defender

- **Choisi à votre place** : « suppressed » est un effet du module (PF2e n'a pas cet état) ; Area Fire / Auto-Fire (actions de Starfinder, seulement nommées dans les mots-clés du document) ne sont pas créées : question 35 du récapitulatif.
- **Reste à la main** : la Frappe gratuite de Primary Target, les zones plus grandes de Close Quarters et des postures, la Connaissance d'Erudite Warrior, la Constitution pour la Force requise par l'armure, les résistances d'Armor Storm (case à cocher).

## 3 triquadragies. Nouveautés 1.0.49 : Dancer

- **Choisi à votre place** : les géodances d'un terrain suivent le tableau de *Terrain Attunement* (il diffère parfois de la ligne « Terrains » de la géodance : Arctic Rondo y liste Arctic, Mountain, Underground ; le tableau la donne aussi à Aquatic, Desert, Forest). Le don *Raccoon* donne le finisher *Raccoon* (le document écrit « Quicksand »). *Landstep* a une ligne « Prerequisite » vide dans le document. Questions 32 à 34 du récapitulatif.
- **Choisi à votre place** : *Land’s Grasp* = une attaque à distance (1d4, 20 pieds) et une au contact (1d6) par type de dégâts de la géodance, sans trait d'élément (seul le type de dégâts change).
- **Reste à la main** : cumul des flux du Thavnair (compteur de l'effet), bonus de dons en plus (Homefield Advantage, Practiced Grace), pénalité contre une autre cible que le défi, « première attaque du round », effets « Flourishing » des pas de base hors bonus chiffrés, dégâts de Jeté sur un finisher sans Frappe, la plupart des effets « when you gain flow ».

## 3 duoquadragies. Nouveautés 1.0.48 : Celebrant

- **Choisi à votre place** : Mantra Link garde le champ « Defense Fortitude » du document et reçoit un bouton « basic Fortitude save » dans son texte (le document écrit les deux).
- **Reste à la main** : Elemental Mantra (dégâts en plus), compétences de Skill Mantra d'un temple knight, Cure / Unmend / Ice Mantra, malédictions de Royal Cleric, Heaven Knight et Hell Knight, sorts signatures, emplacement de 10e rang, dons de mantra en bonus.

## 3 unquadragies. Nouveautés 1.0.47 : Blue Mage

- **Choisi à votre place** : les sorts « rote » sont liés aux sorts FF2e (« Stoneskin I », « Traveler I »…) ou de PF2e (animal / insect / aerial form). L'attribut clé (Intelligence ou Charisme selon la cabale) se choisit en ajoutant la classe.
- **Reste à la main** : les emplacements de sorts supplémentaires (Rote Spells, Carnivalist), Encore, la Charisme pour Monster Lore, l'apprentissage des sorts (trophées, Research), Eikon Priming.

## 3 quadragies. Nouveautés 1.0.46 : Berserker

- **Choisi à votre place** : les dégâts de Rage et les résistances suivent le Barbarian de PF2e (effet « Rage » posé par la carte de l'action ; retirez-le à la fin de la rage). La résistance d'Inner Beast « aux dégâts physiques des armes et attaques à mains nues » est une résistance physique (PF2e ne sait pas limiter aux armes).
- **Reste à la main** : allonge 10 pieds du tentacule du malboro et des bois du kirin, condition maladroit 1 de SOLDIER Weapons, interdiction des actions de concentration, Devastator (ignorer 10 de résistance), Quick Rage, Deny Advantage.

## 3 novotricies. Nouveautés 1.0.45 : Bard

- **Auras** : les overtures, Hero's March, Hero's Fantasia et Knight's Paean donnent leur bonus par une aura de PF2e ; **PF2e n'applique les auras que sur une scène à grille carrée**.

- **Choisi à votre place** : les chansons portent le trait « cantrip » (c'est ce qui les rend gratuites, illimitées et montées au rang = moitié du niveau dans l'entrée Songbook). Les armes bardiques (catégorie « avancée ») utilisent une ligne de maîtrise qui suit les armes de guerre : le document ne donne au barde aucune maîtrise pour elles. Les sorts symphoniques titrés « Feat 10 / 20 » sont de rang 5 / 10.
- **Reste à la main** : portée de l'instrument = aura musicale, la moitié de la résistance de Knight's Minne / Mage's Carol au tour suivant, Mage's Threnody, Saber's Edge (arme de corps à corps), Versatile Lyricist, Yes, And, Steady Performer, nombre de chansons préparées.

## 3 octotricies. Nouveautés 1.0.44 : Attacker

- **Choisi à votre place** : « armes agiles à une main » de l'Attack-Knight = armes de corps à corps agiles (PF2e ne permet pas de tester « à une main » dans la définition) ; ajustez si une arme agile à deux mains existe.
- **Reste à la main** : la marque de *Blitz* (appliquez l'effet seulement contre elle), *Launch*, les capacités de paradigme sans chiffre (rechargement, Paladin’s Precision…).

## 3 septatricies. Nouveautés 1.0.43 : Astrologian

- **Choisi à votre place** : *Prescience* et *Superior Divination* restent des actions (le document les écrit comme des actions mais les appelle « astromancy spell ») : dépenser le point de focalisation à la main.
- **Reste à la main** : *Constellation Weaving*, *Shuffle*, *Star Globe Array*, les emplacements des sorts de secte, les arcanes inversées.

## 3 sexatricies. Nouveautés 1.0.42 : Arcanist

- **Reste à la main** : la réaction *Embrace* se glisse sur la fiche du familier ; les emplacements d'*Arcanima Summoning* et le tome de *Personal Library* ; le DD de *Silent Dusk* (celui du maître).
- **Prérequis des options** (compagnon carbuncle / egi, familier Eos / Selene, thèse Librarian) : affichés sur chaque option, pas vérifiés par la fenêtre.

## 3 quinquatricies. Nouveautés 1.0.41 : Conjurer

- **Reste à la main** : les emplacements de *Healing Font* (créer une seconde liste de sorts préparés), *Assisting Shot* (bonus du prochain attaquant), les sorts d'ordre à glisser dans une liste de focalisation.

## 3 quatertricies. Nouveautés 1.0.40 : Chemist

- **Reste à la main** : les effets de *Mix* (résultats dans le journal « FF2e — Chemist: Mix Results ») et de la plupart des découvertes (ils dépendent des deux objets mélangés) ; le type de la fiole jetée (glisser dans l'inventaire la Versatile Vial de votre niveau : le compteur de fioles ne crée pas l'objet, car vos documents donnent 4 objets séparés et non un seul objet qui monte) ; les bonus des assaisonnements (Seasoning).
- **Choisi à votre place** : *Quick Alchemy* est un don dans le document (« Quick Alchemy ⟦1⟧ | Feat 1 ») : c'est cette fiche que *Chemistry* donne ; la copie de l'action de PF2e venue de vos fichiers est retirée.

## 3 tritricies. Nouveautés 1.0.39 : capacités des Bêtes et des Avatars, vos réponses 17 à 21

- **Essayé dans le monde de test avant publication** : menu de polyvalence (Imp : « Claw: versatile piercing » ajoute le trait à la griffe, PF2e propose alors les deux types), +1 shadow / +1 holy sur les Frappes, trait reach (allonge 10), Tendril Strike (allonge 15 avec reach), aura de Wings of Cover, résistance de Dragoon Scales avec « Attuned to Fire », Mysidian Regen (rang 3 → 6), Augment (+1 CA), Field of Roots (vitesse 25 → 15), Invincible Moon (résistance 15 physique sauf adamantine), menu de l'élément des sen (« 1d8 + 2 fire »), boutons Demoralize / Survival / sauvegarde avec ajustement.
- **Reste à la main** : la condition des 20 pieds en ligne droite (Pouncing Charge, Sled Fang : on applique l'effet seulement si c'est le cas) ; réduire les dégâts de Wings of Cover ; les PV temporaires d'Aethersup (niveau de l'ennemi, inconnu du module) ; la durée d'Invincible Moon qui baisse d'une minute par coup reçu ; les dégâts de Field of Roots (Frappe la plus forte de la Bête) ; le trait élémentaire que gagne une capacité du Samurai dont les dégâts changent d'élément.
- **Choco Magic** : aucun sort « choco comet » dans vos documents (le sort chocobo de rang 2 est *Choco Meteo I*) : question posée dans le récapitulatif.
- **Greater Warp** (Jammer) : don absent du document, ajouté à votre demande (note « Your decision » sur la fiche).

## 3 duotricies. Nouveautés 1.0.37 : Blaster

**Personnage neuf (à vérifier en jeu)** : *Particle Orbit* demande deux particules (compétence orbitale formée) et donne *Attune*, *Attunement Control* et *Particles* ; *Particle Manifestation* demande Particle Blast, Cloak ou Edge.

**Attunement** : utilisez *Attune* depuis la fiche : l'effet « Effect: Attunement » demande la particule accordée puis celle en sommeil. Particle Blast / Particle Edge / Particle Cloak lisent cet effet. Quand vous devenez non accordé (fission), supprimez l'effet ; après un effet de cycle, supprimez-le et refaites *Attune* en inversant les particules.

**Reste à la main** : dégâts supplémentaires de *Cyclical Spells* (2 par dé avec fission, 1 dé avec cycle) et états infligés par *Advanced / Greater / Superior Cyclical Spells* ; trait « versatile (élément accordé) » de Particle Edge ; défenses hadron, positron, fermion de Particle Cloak ; *Particle Shield* (bouclier : points de vie et solidité) ; activation des particules tripartites ; muon (choix de ses aspects).

**À trancher** :
- (j) **Photon** : le document dit « Element: Light » ; FF2e n'a pas d'élément « light ». J'ai utilisé *holy* (Cosmic Particle range Photon avec Gluon, Positron et Proton, parmi holy / fire / shadow / ice). Est-ce bien ça ?
- (k) **Advanced / Greater Orbital Conditions** (tableau d'avancement) = *Advanced / Greater Cyclical Spells* (titres du texte) : j'ai pris les titres du texte. D'accord ?

## 3 untricies. Nouveautés 1.0.35 : Beastmaster et ses Bêtes

**Personnage neuf (à vérifier en jeu)** : *Beast* ouvre une fenêtre (tradition parmi celles de votre Bête) et donne *Arcane Gourd*, *Act Together* et *Share Senses*. La Bête est une fiche à part : glissez-la depuis « FF2e - Companions », dossier Beasts, puis lancez la macro « FF2e - Lier un compagnon ».

**Les tours de dressage** : le don va sur la fiche du maître, sa copie « (PET) » sur la fiche de la Bête (lien dans le don). Trois copies ont été ajoutées : *Airborne*, *Merciless Rend*, *Trample*.

**Reste à la main** :
- *Instant Call* (Arcane Gourd en une action au niveau 19) ; préparation des Beast Jugs et choix des créatures du bestiaire ;
- *Dual Studies*, *Special Tricks* (trait ajouté à une attaque), *Magical Understudy / Adept / Master* (sorts innés de la Bête) ;
- *Blood Frenzy* : fatigue d'une minute à la fin ; *Reactive Return* : réduction des dégâts ;
- *Breath Weapon* du Drake : utilisez le bouton du type choisi ; *Wyrm’s Breath* : lancez deux fois ;
- langue « Chocobo » : écrite sur la fiche seulement (PF2e ne la connaît pas).

**À trancher** :
- (h) **Share Senses** : la ligne « Special This activity has the trait matching the tradition… » apparaît deux fois dans le document (après Arcane Gourd et après le paragraphe des points de vie partagés). Je l'ai laissée sur *Share Senses* et son trait est posé comme pour *Arcane Gourd*. Est-ce voulu ?
- (i) **Draconic Frenzy (Pet) / Wyrm’s Breath (Pet)** : vos deux fiches pour le Drake sont retirées (la classe « Drake » de la Bête donne ces capacités). Dites-moi si vous vous en serviez autrement.

## 3 tricies. Nouveautés 1.0.34 : Jammer

**Personnage neuf (à vérifier en jeu)** : la fenêtre *Jinx* (8 jinx) donne la compétence du jinx et l'action « Warp Reality (nom du jinx) » ; *Quantum Field* donne *Quantum Pulse* ; au niveau 3, *Anchoring Spells* donne *Isolated Spell Matrix*.

**Champ quantique** : envoyez Warp Reality dans la discussion, puis glissez « Effect: Quantum Field (…) » depuis la carte sur chaque créature concernée. Pris depuis la carte, l'effet lit le niveau du jammer ; pris dans le compendium, il lirait le niveau de la créature qui le reçoit. Il faut le retirer à la main quand la créature sort du champ.

**Reste à la main** :
- le malus de *Sharp Hostility* au DD de classe (les PNJ n'en ont presque jamais) ; « 1 higher for the triggering Strike / spell » de *Warp Pain* et *Warp Fog* ;
- les effets d'ancrage (réduire stupefied / clumsy / frightened de 1 quand vous maintenez le champ) ; *Core Memories* : glissez *Assurance* vous-même (la compétence change chaque jour) ;
- *Shattered Shell* : le bouton donne le nombre, l'élément est celui des dégâts déclencheurs ; *Elemental Punishment* : changez le type de dégâts à la main ;
- *Warp Old* : états à poser à la main ; *Warp Wound*, *Jinxed Ablation*, *Spellsurge Ammo* : réglez le compteur de l'effet ;
- zones (*Debris Zone*, *Radiant Zone*, *Twisted Dark Zone*…), *Enlarge Field*, *Quantum Aura* : gabarits et terrain à gérer sur la carte.

**À trancher** :
- (e) **Greater Jinx** : capacité de vos fichiers (11e niveau, donne le sort « greater » du jinx), absente du document. Gardée, mais non donnée par la classe. Faut-il l'ajouter à la classe au niveau 11 ?
- (f) **Réactions de 2e niveau** (*Hostile Fog*, *Sharp Pain*, *Pierced Protection*, *Shattered Shell*) : « with a basic Will save » sans DD. Le bouton utilise le DD de classe (comme *Curse the Caster*). DD de sort à la place ?
- (g) **Warp Reality** : une fiche par jinx (votre idée d'origine, texte du document). Dites-moi si vous préférez une seule action commune.

## 3 novovicies. Nouveautés 1.0.32 : vos corrections du 23/11/2026 et le Sage

**Vos décisions (récapitulatif) appliquées** — à vérifier en jeu :
1. **Points de focalisation** : plus aucune capacité ni don ne donne « +1 point ». PF2e compte lui-même 1 point par sort focalisé posé sur la fiche (3 au plus). Posez *Semi Prime* dans une entrée de sorts focalisés : la réserve passe à 1.
2. **Communio** (Reaper) : demi-dégâts sur une réussite, *drained 2* sur un échec.
3. **Masterful Hunter** (Viper) : la pénalité d'attaques multiples réduite ne s'applique qu'avec une arme dont vous êtes maître.
4. **Ascensions du Dragoon** : sous *First / Second / Third Ascension* apparaît la fiche au texte de votre contrat (ex. « First Ascension (Gagazet Contract) »). Au niveau 1, elle arrive à la première modification de la fiche.
5. **Samurai** : *Bushido Code* ouvre une fenêtre (Bushi, Junshi, Ronin, Yojimbo). Sen : un effet « Effect: Sen » à compteur, et une case à cocher par sen sur la fiche (setsu, getsu, ka ; yoiyami et mu quand vous les apprenez).

**Vos quatre remarques** :
- **Reaper, Enshroud** : case à cocher « Enshroud: +2 to this skill check » sur la fiche (cochée par défaut ; décochez-la quand le modificateur de l'Avatar est supérieur).
- **Gunner** : deux lignes seulement, « Gunner Weapons (Simple + Martial) » et « Gunner Weapons (Advanced) », dès le niveau 1 (expert / formé). *Gunner Weapon Mastery* et *Gunslinging Legend* font monter ces deux lignes. Même principe pour le Dragoon (« Dragoon Weapons »), le Ninja (« Ninja Weapons (Monk) ») et le Sage (« Power Weapons »).
- **Thief** : les débilitations de *Vicious*, *Precise*, *Eldritch* et *Critical Debilitations* s'ajoutent au menu déroulant de *Debilitating Strike* (et au second menu de *Double Debilitation*).
- **Dragoon, Attune Contract** : utiliser l'action pose un effet qui demande l'élément (seuls ceux de votre contrat sont proposés) et ajoute le buff « Attuned to … ». *Wrathful Fury* lit ce buff : ses dégâts prennent l'élément.

**À trancher** :
- (a) *Gunslinging Legend* : votre consigne monte toute la ligne « Simple + Martial » à légendaire ; le document laisse les **arcs** simples et martiaux à maître. J'ai suivi votre consigne.
- (b) Sen : j'ai mis les deux (compteur + cases). Dites-moi si vous n'en voulez qu'un.
- (c) Attune Contract : seul *Wrathful Fury* lit l'élément pour l'instant. Les autres boutons de dégâts « of your attuned element » restent sans type : dites-moi lesquels vous voulez voir suivre le buff.
- (d) Sage : *Mysidian Regen* (« Regen ») et *Augment* n'ont pas d'effet automatique ; *Quick Study* (un Lore par jour) reste à la main.

**Sage** (personnage neuf) : fenêtre *Sage College* (6 collèges ; chacun lie son cantrip, son sort et donne son don de niveau 1). Les 13 leçons suivent maintenant le texte du document (*cleanse*, *wall of energy*…).

## 3 octovicies. Nouveautés 1.0.31 : Samurai

**À vérifier en jeu** (personnage neuf, classe Samurai glissée sur la fiche) :
1. **Niveau 1** : fenêtre *Bushido Style* (6 styles) puis fenêtre *Student of Sen* (Gekko, Kasha ou Yukikaze). Aux niveaux 5 et 10, une nouvelle fenêtre propose les actions restantes.
2. **Style Ability** : deux capacités (niveaux 3 et 11) ; chacune liste le sort de chaque style, avec un lien pour l'ouvrir.
3. **Kenki** : faites glisser « Effect: Kenki » sur le personnage ; son compteur est le nombre de points (clic = +1, clic droit = –1) et donne le bonus de vitesse.
4. **Dons furinkazan** (Clear as Water, Fierce as Flames…) : l'effet demande « 1 ou 2 actions » puis ajoute les dégâts aux Frappes de mêlée.
5. **Armes doman** : une arme doman avancée (ex. *Butterfly Sword*) est « formé » dès le niveau 1.

**À trancher / à la main** :
- (a) **Bushido Code** : le choix entre Bushi, Junshi, Ronin, Yojimbo n'a pas d'effet chiffré : pas de fenêtre.
- (b) **Sen** (setsu, getsu, ka, yoiyami, mu) : à suivre à la main ; seul le kenki a un compteur.
- (c) **+1 point de focalisation par sort focalisé** (style, Style Ability, dons « You gain the iai: … focus spell ») : même règle que Knight et Reaper, à confirmer.
- (d) **Dons de l'archétype** : votre document « Dedication, Samurai » et le document de la classe (v6.8) diffèrent d'une phrase (« … and gain access to simple and martial doman weapons »). J'ai gardé le texte de la v6.8.
- (e) **Armes doman** : après le niveau 1, le document ne monte que les armes simples, martiales et à mains nues ; une arme doman avancée reste donc « formé » jusqu'à *Katana Lore*.
- (f) Dés « of one of that sen’s associated elements » : boutons sans type (l'élément se choisit en appliquant). Sorts : le bouton de sauvegarde est celui de la carte du sort.
- (g) *Power / Magic / Armor / Spirit Break* : l'effet se pose sur la cible et la valeur (moitié ou quart du niveau du samurai) se règle au compteur.

**Aussi dans la 1.0.31** (trouvé à l'essai en jeu du Dragoon) : 28 sorts sans ligne « Defense » ont maintenant leur bouton de sauvegarde ; 6 contrats du Dragoon demandent leur compétence ; le +2 à Seek / Track contre la proie (Viper, Reaper) est de nouveau actif.

## 3 septvicies. Nouveautés 1.0.30 : Dragoon

**À vérifier en jeu** (personnage neuf, classe Dragoon glissée sur la fiche) :
1. **Niveau 1** : fenêtre *Dragoon Contract* (7 contrats), puis les fenêtres du contrat (don de classe, dragonlore). Avec une lance martiale (ex. *Ranseur*), le personnage est **expert**.
2. **Draconic Fury** : trois actions sur la fiche ; *Wrathful Fury* applique son effet (+1 aux dégâts de mêlée, +2 avec une lance).
3. **Niveaux 5, 13, 19** : maître, puis légendaire avec les armes de dragoon.
4. **À trancher / à la main** : (a) *Dragon Lore* (compétence de l'en-tête) à ajouter à la main ; (b) *Master Lancer* : le type d'arme porté à légendaire se règle à la main ; (c) dégâts « of your attuned element » : boutons sans type ; (d) les bonus de fureur propres à chaque contrat (*Kin* : 2 → 5 ou 12…) et *Dragoon Scales* (résistance à l'élément accordé) restent manuels ; (e) *First / Second / Third Ascension* ne contiennent qu'un renvoi vers les contrats.

## 3 sexvicies. Nouveautés 1.0.29 : Viper

**À vérifier en jeu** (personnage neuf, classe Viper glissée sur la fiche) :
1. **Hunter's Quarry** : ciblez une créature (touche T), puis utilisez l'action depuis la fiche : l'effet « Effect: Hunted Prey » arrive sur votre personnage et marque la créature. La deuxième attaque contre elle est alors à –3 (–2 avec une arme agile) au lieu de –5.
2. **Hunter's Path** : la fenêtre propose Handler, Hunter Scholar, Tracker, Trapper, Venomous.
3. **À trancher** : (a) *Hunter's Aim* est dans vos fichiers mais **pas dans le document du Viper** ; je l'ai gardé tel quel ; (b) *Nature's Edge*, *Trackless Journey*, *Swift Quarry*, *Vidraal Hunter* : narratifs, à appliquer à la main ; (c) *Masterful Hunter* : la réduction de pénalité s'applique sans vérifier que vous êtes maître de l'arme.

## 3 quinvicies. Nouveautés 1.0.28 : Thief

**À vérifier en jeu** (personnage neuf, classe Thief glissée sur la fiche) :
1. **Niveau 1** : la fenêtre *Thief's Racket* propose Corsair, Ninja et Treasure Hunter ; Vigueur est « formé ».
2. **Ninja** : réserve de focalisation à 1 ; le mot « ninja vanish » ouvre le sort (à glisser dans une entrée « sorts focalisés ») ; dans l'onglet de création, Sagesse peut être choisie comme attribut clé.
3. **Niveau 9** : *Debilitating Strike* ajoute l'action du même nom (texte du document) et la liste déroulante « Debilitation » sur la fiche.
4. **À trancher** : (a) *Ninja* — « You can deal sneak attack with a katana and all monks weapons » : j'ai retenu le katana et toute arme portant le trait *monk* ; (b) *Corsair* — « improvised weapon » : arme portant l'étiquette « improvised » de PF2e.

## 3 quatervicies. Nouveautés 1.0.27 : Gunner

**À vérifier en jeu** (personnage neuf, classe Gunner glissée sur la fiche) :
1. **Niveau 1** : la fenêtre *Gunner's Style* propose les 5 styles ; le style choisi donne son rechargement, son deed initial et sa compétence (*Grafted Style* : une fenêtre demande le type de bras greffé).
2. **Niveaux 9 et 15** : *Advanced Deed* et *Greater Deed* ajoutent le deed du style choisi.
3. **Dégâts** : avec une arme à feu, un arc ou une arbalète, +2 de précision (*Gunner's Precision*), +3 à partir du niveau 13.
4. **À trancher** : (a) *Initial Deed* n'a pas de texte propre dans le document : la fiche ne contient qu'un renvoi vers les deeds des styles — à retirer si vous préférez ; (b) dons partagés entre plusieurs classes (ex. *Quick Draw*) : **tranché le 23/11/2026 — chaque classe garde sa fiche du don**, rien n'est fusionné.

## 3 tervicies. Nouveautés 1.0.25 et 1.0.26 : Reaper (Faucheur)

**À vérifier en jeu** (personnage neuf, classe Reaper glissée sur la fiche) :
1. **Niveau 1** : *Avatar*, *Hunter's Prey*, *Hunter's Path* (fenêtre : Brand of Death, Cooperation, Patience) ; les actions *Call Avatar*, *Act Together* et *Hunter's Prey* sont sur la fiche sans les choisir comme dons. (1.0.26 : *Avatar* donne *Hunter's Shroud*, qui donne Call Avatar et Act Together — vérifié en jeu.)
2. **Niveau 17** : *Masterful Hunter* ajoute l'amélioration de la voie choisie.
3. **Un don de sort d'Avatar** (ex. *Arcane Crest*, niveau 2) : la réserve de focalisation monte de 1 ; le nom du sort ouvre le sort (à glisser dans une entrée « sorts focalisés » créée sur la fiche).
4. **Sorts d'Avatar** : les boutons de sauvegarde du texte utilisent le **DD de classe** ; le bouton « sauvegarde » de la carte du sort utilise le DD de l'entrée de sorts (ce n'est pas le bon pour le Reaper).
5. **À trancher** : (a) +1 point de focalisation par sort d'Avatar : règle de base de PF2e, non écrite dans le document du Reaper ; (b) *Communio*, réussite : le document dit « takes full damage » (sans doute « half ») — texte laissé tel quel ; (c) dégâts de *Harpe* / *Unveiled Strike* : ce sont des frappes (vos règles), pas des boutons dans le texte ; (d) type de dégâts de *Breath Weapon*, *Smiting Breath*, *Unveiled Terror* : il dépend de l'Avatar, le bouton lance des dégâts sans type (à choisir en appliquant).

## 3 duovicies. Nouveautés 1.0.23 : Knight et boutons cliquables partout

**À vérifier en jeu** (personnage neuf, classe Knight glissée sur la fiche) :
1. **Niveau 1** : un emplacement de don de classe est proposé (aussi pour le Ranger et le Samurai).
2. **Knight's Oath** : la fenêtre propose les 5 serments ; *Paladin's Oath* → réserve de focalisation à 1, formé en sorts ; le mot « clemency » de la description ouvre le sort (à glisser dans une entrée « sorts focalisés » créée sur la fiche).
3. **Throw Stone** : le lien « Effect: Taunt » se glisse sur un ennemi ; la case « Taunt » de sa fiche applique –1 aux jets d'attaque.
4. **Description de la classe** : « Terms of Note » et « Table 4: Knight Domains » en fin de description.
5. **À trancher** : (0) *Crystalsworn Oath* (1.0.24) : élément défavorisé = celui qui est faible face à l'élément choisi (Fire → Ice…), à l'inverse de vos fichiers ; (a) *Knight's Prowess* n'a plus de fiche propre (le serment la donne) ; (b) +1 point de focalisation par sort de dévotion : règle de base de PF2e, non écrite dans le document du Knight (sauf *Knight's Sacrifice*) — à retirer si votre table joue autrement ; (c) fiches « Consecrated: X » / « Disfavored: X » : aides au choix venues de vos fichiers, conservées telles quelles.

## 3 unvicies. Nouveautés 1.0.22 : Limit Breaks cliquables

**À vérifier en jeu** (Limit Break re-glissée sur la fiche après la mise à jour) :
1. **Healing Wind** : cliquer « 15-foot-radius burst » → le gabarit suit la souris, clic pour le poser ; cliquer « 4d6 Hit Points » → jet de soins dans le chat.
2. **Starstorm** : « basic Reflex » ouvre un jet de Réflexes pour les cibles, contre votre DD de classe ou de sort (le plus haut).
3. **Clear Tranquil** (personnage de niveau 10, Limit Level 3) : le bouton de la phrase de base lance 9d6.
4. **À savoir** : *Big Brawl* n'a pas de symbole d'action dans le document ; la fiche lui donne 2 actions (règle générale « 2nd- and 3rd-level Limit Breaks use 2 actions »). Les Limit Breaks de Limit Level 4 des dévotions ont la fréquence 1/jour par la règle générale, même quand leur document ne la répète pas.
5. **Limite** : le calcul « par Limit Level » suppose Limit Level = 1 + niveau/5 (arrondi à l'inférieur). Si une règle maison donne un autre Limit Level, utiliser les lignes « Limit Level N » écrites en entier.

## 3 vicies. Nouveautés 1.0.21 : texte parasite des capacités et présentation des classes

**À vérifier en jeu** (après la mise à jour du module, sur une fiche **neuve** ou en re-glissant les capacités) :
1. **Fighter / Shield Block** : la description tient en une phrase (« You gain the Shield Block general feat… »), sans « Skill Feats 2nd ». Idem pour **Bravery**, **Reactive Strike**, **Weapon Legend**, **Versatile Legend**.
2. **Description de la classe Fighter** : après « Fighters are masters of combat… », les rubriques « During Combat Encounters… » à « Others Probably… » sont présentes.
3. **Limit Level 2 à 5** : le texte décrit la montée de Limit Level (il ne répète plus « At 1st level, you gain the Limit Break action »).
4. **Dragonfire Dive** (sort) : la ligne « Defense Basic Reflex (for the fireball) » apparaît.
5. **Limite connue** : les 37 autres classes seront relues une par une avec `tools/strict_check.py` ; d'autres écarts que le texte parasite peuvent s'y trouver.

## 3 novodecies. Nouveautés 1.0.20 : points de focalisation du Fighter

**À vérifier en jeu** : glisser *Dragon Jump*, puis *Dragonfire Dive*, puis *Geirskogul* sur la même fiche : la réserve de focalisation passe à 1, puis 2, puis 3 (plafond de PF2e).

## 3 octodecies. Nouveautés 1.0.19 : la réserve de focalisation du Fighter

**À vérifier en jeu** (après la mise à jour du module) :
1. **Dragon Jump** (Fighter, niveau 2), **Dragonfire Dive**, **Geirskogul** : après avoir glissé le don sur une fiche, ouvrir sa règle (onglet Règles) : la règle « ActiveEffectLike system.resources.focus.max » est **présente** ; la réserve de focalisation de la fiche passe à 1 (puis +1, +1). En 1.0.18 PF2e retirait cette règle à la création du don.
2. **À savoir** : cette règle n'apparaît que sur les dons ayant déjà la version de schéma à jour ; les autres dons à réserve de focalisation (autres classes) seront traités classe par classe.

## 3 septdecies. Nouveautés 1.0.18 : le Fighter à la loupe

**À vérifier en jeu** (après la mise à jour du module) :
1. **Nouveau Fighter niveau 1** : une fenêtre propose *Acrobatics* ou *Athletics* (compétence formée) ; *Limit Style* et *Limit Break* comme avant.
2. **Niveau 5** : *Fighter Weapon Mastery* ne demande le groupe d'armes **qu'une fois** et n'ajoute **qu'une** capacité à la fiche ; même chose pour *Weapon Legend* au niveau 13.
3. **Resounding Bravery** (niveau 8) : déposer *Effect: Resounding Bravery* donne +1 de statut aux jets de sauvegarde et des PV temporaires (moitié du niveau), *Effect: Resounding Bravery (against a fear effect)* le double.
4. **Disarming Stance / Point Blank Stance / Twin Parry** : le bouton du don applique l'effet de PF2e ; plus d'effet « Effect: … » en bas de la description.
5. **Dragon Jump** (Fighter, niveau 2) : la réserve de focalisation passe à 1 ; le sort n'apparaît pas tout seul (à glisser à la main depuis le compendium, la fiche ne l'affiche qu'avec un lanceur de sorts).
6. **À savoir** : Bravery réduit bien l'effet de peur d'un cran de réussite, mais **pas la valeur de l'état effrayé** (PF2e ne le fait pas non plus).

## 3 sexdecies. Nouveautés 1.0.17 : les classes une par une

**À vérifier en jeu** (après la mise à jour du module) :
1. **Création d'un personnage Fighter / Knight / Samurai** : la fiche montre Formé en armure légère, intermédiaire, lourde et sans armure ; **Sage / Blaster / Conjurer** : non formés en armure (seulement sans armure).
2. **Reaper** : attribut clé *Force ou Sagesse* proposé ; **Viper** : *Force ou Dextérité*.
3. **Conjurer** niveau 1 : une fenêtre propose les trois ordres ; le choix forme la compétence (Société / Nature / Médecine) et ajoute le don de l'ordre à la fiche (*Archer of Baron*, *Steadying Stone* ou *Holy Castigation*). Le sort focalisé de l'ordre **n'est pas ajouté tout seul** (lien dans la description).
4. **Description d'une classe** (Fighter, Gunner, Thief…) : on y lit Limit Style, dons de compétence et augmentations de compétence.
5. **Texte d'une action** (Ghost Shot, Mind Blow, Reactive Strike) : plus de titre d'une autre capacité à la fin.
6. **À savoir** : l'audit signale encore, classe par classe, des capacités chiffrées **sans règle** (liste dans `work/class_audit/<Classe>.md`) ; elles sont affichées en texte et seront automatisées au fil des classes. Dragoon (armes « dragoon »), Samurai (« doman weapons ») et Chemist (bombes alchimiques) n'ont pas encore leur maîtrise propre dans la fiche.

## 3 quindecies. Nouveautés 1.0.16 : les Limit Breaks une par une

**À vérifier en jeu** (après la mise à jour du module) :
1. **Compendium « Actions & Limit Breaks »** : ouvrir *Nova*, *Healing Wind*, *Starstorm* : la ligne **Portée / Zone / Cible / Défense / Durée** est affichée ; *Attack Reels*, *Element Reels*, *Status Reels* et *Slots* montrent leur **tableau de dés** puis la montée de Limit Level ; *Big Brawl* coûte **2 actions**.
2. **Effets** : déposer un effet (par exemple *Effect: Aegis (Limit Level 3)*) sur un personnage : +3 → +2 à la CA, à la Vigueur et à la Volonté, durée 3 rounds ; *Stronghold* ajoute une résistance 10 et un **interrupteur** « Stronghold: within the emanation » sur la fiche ; *Lunatic High* donne la condition accélérée et un **compteur** d'alliés (0 à N) ; *Livesaver* accorde la réaction *Spirit Protector*.
3. **Dons de dévotion** : prendre *Glazheim Wall* (Odin) ou *Hellfire* (Ifrit) : l'action de la Limit Break apparaît automatiquement sur la fiche.
4. **À confirmer sur un vrai jet** : le +2 de *Battle Chant* / *Primal Scream* contre la peur (`item:trait:fear`) et celui de *Glazheim Wall* contre la magie (`item:magical`) ; si le bonus ne s'applique pas à un sort ou un effet de peur, le signaler.
5. **Console (F12)** : aucune erreur rouge à l'ouverture des Limit Breaks, aux effets et à la montée de personnage (Limit Style).

## 3 quaterdecies. Nouveautés 1.0.15 : relecture des documents source

**À vérifier en jeu** (après la mise à jour du module) :
1. **Beastmaster** : *Beast Jug* et *Bestiary* sont présents dans la liste de capacités du niveau 1 ; *Beast Jug* donne sa ressource.
2. **Chemist** : *Versatile Vial* (bombes) et le choix du champ de recherche (4 champs) ; *Initial Discovery* ouvre une fenêtre de découvertes ; *Intermediate Discovery* au niveau 3 ; le journal *Mix Results* s'ouvre depuis *Mixology*.
3. **Dragoon** : choisir un contrat (7) ; les contrats à dragonlore fixe l'accordent, les autres ouvrent une fenêtre ; *Dragonlore* / *Greater* / *Major* proposent des dragonlores selon les éléments du contrat. Les prédicats `feature:<slug>` / `feat:<slug>` (éléments déjà possédés) sont à confirmer en jeu : si une dragonlore déjà prise est reproposée, le signaler.
4. **Installation** : la barre de progression s'affiche comme une notification (12 compendiums, sans avertissement de dépréciation dans la console).
5. **Console (F12)** : aucune erreur rouge au montage des classes Beastmaster, Chemist et Dragoon du niveau 1 au niveau 20.

## 3 terdecies. Nouveautés 1.0.14 : lot 2 de l'import

- **Contrôlé hors de Foundry** : 0 erreur de validation, tous les tests (dont `lot2_ref_test.mjs`) passent.
- **Vérifié en jeu (monde de test, après publication)** : les 8 classes (Dragoon, Samurai, Sage, Jammer, Beastmaster, Blaster, Chemist, Conjurer) se montent du niveau 1 au niveau 20 sans règle en échec ni erreur console ; contrat du Dragoon (7 options, le contrat est accordé), collège du Sage (6 options, Aetherology accorde l'entraînement en Occultisme), Jinx et Anchor du Jammer, champ de recherche du Chemist, deux particules du Blaster (la deuxième fenêtre ne repropose pas la première), leçons Basic / Greater / Major (5, 10 et 13 leçons selon le niveau), Double Major, Elemental Punishment, Dracomorph (la Strike choisie apparaît dans les attaques), Ranged Combatant ; 25 copies « (PET) » du Beastmaster déposées sur un compagnon (28 objets, aucune règle en échec).
- **À savoir** : quand une fenêtre de choix propose 10 options ou plus, PF2e affiche une **liste déroulante** (et non des boutons) : choisir l'option puis cliquer sur « Save ».
- **Limite (corrigée en 1.0.15)** : l'installateur utilisait la barre de progression dépréciée de Foundry v13 ; il utilise maintenant les notifications de progression.

## 3 duodecies. Nouveautés 1.0.12 : deuxième série d'essais en vrai Foundry

- **Vérifié en jeu** : plus d'erreur « otherSpeeds » (45 fiches de compagnons ouvertes) ; Gunner, Thief, Viper et Fighter se montent sans règle en échec ; Patience (+2 contre la proie avec une action qui a une cible) ; interrupteur de Brand of Death.
- **Corrigé** : le +2 Seek / Track de *Hunter's Quarry* dépend maintenant de l'effet *Hunted Prey* actif (PF2e n'envoie pas de cible aux jets de Seek).
- **Limites connues** : un clic direct sur une compétence dans la fiche n'a pas de cible, donc les bonus « contre la proie » écrits avec `target:mark:hunted-prey` (Patience…) ne s'activent que pour une attaque ou une action qui vise un jeton. Le choix d'élément de *Crystalsworn Oath* et les dons « (Avatar) » restent à essayer.

## 3 undecies. Nouveautés 1.0.11 : premier essai dans un vrai Foundry

J'ai pu, cette fois, **essayer le module dans un vrai Foundry** (votre monde de test sur The Forge). Résultat :
- **Vérifié en jeu** : chargement des compendiums ; action *Hunter's Prey* et marquage de la cible (effet *Hunted Prey*) ; description propre de *Hunter's Path* ; *Knight's Oath* (5 serments) ; *Paladin's Oath* (rang de sorts Entraîné) ; action *Cover* ; copies « (PET) » déposées sur la fiche d'un Avatar.
- **Défaut réel trouvé et corrigé** : erreur « otherSpeeds is not iterable » à l'import des fiches de compagnons / Avatars (champ manquant).
- **Pas encore vérifié en jeu** : choix de l'élément de *Crystalsworn Oath*, bonus de *Patience* contre la proie, interrupteur *Brand of Death*, objets du Gunner / Thief / Viper, bonus +2 de *Hunter's Quarry* à *Seek* avec une vraie cible (PF2e doit transmettre la cible au jet), dons « (Avatar) » déposés sur l'Avatar.
- **Limite** : le monde de test de The Forge est temporaire (démo) ; ce qui n'a pas été essayé reste à la charge de votre essai.

## 3 decies. Nouveautés 1.0.10 : correctifs après essai

**À tester dans Foundry** (je n'ai pas de Foundry ici) :
1. **Marquer la proie (Reaper)** : glisser *Hunter's Prey* (capacité de classe) sur un Reaper ; la fiche doit montrer l'**action** *Hunter's Prey*. Sélectionner un jeton ennemi (touche **T**), utiliser l'action : l'effet *Effect: Hunted Prey* apparaît et une fenêtre vous laisse 15 secondes pour confirmer la cible. Ensuite *Patience* doit donner ses bonus **contre cette cible seulement**. Même essai avec *Hunter's Quarry* (Viper).
2. **Si la fenêtre de marquage n'apparaît pas** : dites-moi exactement ce que Foundry affiche (message en haut de l'écran, console F12) ; c'est le seul point que je ne peux pas vérifier d'ici (l'interface de marquage est celle de PF2e).
3. **Paladin's Oath / Crystalsworn Oath** : après le choix, la fiche montre « Entraîné » en attaque et DD de sort (onglet Sorts ou Statistiques).
4. **Knight's Oath** : la description liste 5 serments ; *Crystalsworn Oath* n'affiche plus Scarlet Delirium.
5. **Hunter's Path** : la description ne montre plus Brand of Death tant qu'il n'est pas choisi.
6. **Cover** (Knight) : la capacité *Cover* accorde l'action réaction *Cover*.

**Limites** : la même que pour la 1.0.9 (structure et liens contrôlés, pas le jeu réel). La marque est un seul slug (`hunted-prey`) partagé par le Reaper et le Viper : utiliser l'action sur une autre cible **remplace** la marque (il faut supprimer l'ancien effet si Foundry en garde deux). *precise-debilitations* est une marque posée par PF2e lui-même.

## 3 nonies. Nouveautés 1.0.9 : import de vos documents (lot 1)

**À tester en priorité dans Foundry** (je n'ai pas de Foundry ici) :
1. **Reaper** : glisser *Patience* sur un Reaper, marquer une proie (« Hunted Prey ») : +2 aux tests (circonstance) contre elle ? Activer l'interrupteur *Brand of Death* ; glisser les copies **« (PET) »** (sous-dossier *Companion copies*) sur la fiche de l'Avatar.
2. **Knight** : *Knight's Oath* propose bien 5 Oaths et accorde l'Oath choisi ; *Crystalsworn Oath* (choix de l'élément consacré).
3. **Gunner** : *Gunner Style* propose les 5 Styles (étiquette `gunner-style`).
4. **Thief** : *Sneak Attack 1d6* : les dés de précision suivent le niveau (1d6 → 4d6) et ne s'appliquent que contre une cible « off-guard ».
5. **Viper** : *Tracker*, *Trapper*, *Venomous* : la compétence monte d'un rang (chemin corrigé par l'audit).

**Limites** : l'audit vérifie la structure (liens, chemins, sélecteurs connus, ordre des ChoiceSet), pas la **logique de jeu** de vos règles : je ne sais pas si un bonus est voulu « +2 » ou « +1 ». Les 5 sélecteurs douteux sont listés dans `IMPORT_VOS_DOCUMENTS.md`. Les capacités qui se déclenchent « quand… » restent des interrupteurs à activer à la main chez vous (comme *Brand of Death*).

## 3 octies. Nouveautés 1.0.8 : montées de rang, ce qui est automatique et ce qui reste manuel

**Ce qui a été contrôlé (par programme, sur les données du module)** : les 1 437 capacités de classe sont relues ; pour chacune, les rangs que le texte impose sont comparés aux règles présentes (`validate.py`, section « rangs »), et la progression 1 → 20 de 79 classes est simulée (`tests/ranks_test.mjs`). **Ce qui n'a PAS été contrôlé** : aucun test dans un vrai Foundry (le faux Foundry ne calcule pas les rangs de PF2e) ; ouvrez un personnage Reaper, montez-le au niveau 7 puis 9 et regardez Perception / Vigueur / Réflexes sur la fiche.

**Rangs écrits dans le texte mais volontairement non automatisés** (à régler à la main sur la fiche) :
- Attacker (*Master / Legendary / Advanced Commando*) : armes « de paradigme », selon le paradigme choisi.
- Dragoon (*Expert / Master / Legendary Lancer*) : « armes de dragoon » ; l'expertise initiale « simple and martial dragoon weapons » n'est pas non plus appliquée.
- Thief (*Master Tricks*, *Ninja*) : armes accordées par le racket ; armes à trait monk du Ninja.
- Disciple : armes préférées du don choisi ; sauvegardes du don du jour (*Gifted Defenses*).
- Healer (*Fate, Healing, Rhythm, Space*), Ranger (*Adept Expertise*), Sword Saint (6 styles, *Singular Focus*) : groupe d'armes ou type d'arme choisi.
- Red Mage (*Red Resplendence*), Defender (*Erudite Warrior*), Blaster (*Particle Orbit*), Knight (*Knight's Oath*) : compétences ou capacités au choix.
- Fighter *Fighter Weapon Mastery* / *Weapon Legend* : le groupe d'armes se choisit dans la fenêtre de PF2e (capacité PF2e accordée).

**À vérifier dans Foundry** : l'armure qui « suit » une autre (Enhancer, Berserker, Sword Saint) utilise une formule `max(…)` avec une priorité de 60 ; si la fiche n'affiche pas l'armure intermédiaire / lourde experte quand l'armure légère l'est, dites-le-moi.

## 3 sexies. Nouveautés 1.0.6 : affinités, sorts AMP et derniers choix, limites

- **Toujours jamais essayé dans un vrai Foundry** (même remarque qu'en 1.0.5) : vérifiez d'abord qu'une variante lancée affiche son propre texte dans la carte de chat.
- **Traits d'affinité supposés** : les sorts « choisissez un de vos traits d'affinité » n'ont qu'une liste d'éléments par ordre dans les classes ; j'ai fait une variante pour chaque trait qui est un type de dégâts : earth, fire, holy, ice, lightning, shadow, water, wind, **mental** et **unaspected**. Les affinités **cure** et **unmend** n'ont pas de type de dégâts défini : elles ne sont proposées que pour *Temple Torrent* (cure → dégâts de vitalité, unmend → dégâts d'ombre : **supposition**, comme pour *Cure I* / *Unmend*). Pour un autre sort de dégâts avec l'affinité cure ou unmend, lancez le sort de base et choisissez le type à la main.
- **Éléments des sorts « autre que unaspected »** (*Elemental Nova / Weapon / Barrier*) : j'ai pris les 8 éléments earth, fire, holy, ice, lightning, shadow, water, wind. *Elemental Blast* : les 6 éléments de son texte ; les « formes listées » du texte n'existent pas dans la source : la zone de la base (cône de 30 pieds) est gardée. *Carbuncle Guard* : les 8 éléments de son texte.
- **Dégâts « 1 » ou « 5 » fixes** : *Dragon Pit* (1 dégât persistant), *Elemental Ashura* (5 de dégâts à chaque Reactive Strike), *Cleric's Spikes* (1 dégât) sont écrits dans le texte avec un lien de dégâts cliquable ; seul *Dragon Pit* a aussi une ligne de dégâts dans la variante.
- **Une ligne de dégâts de plus qu'un seul jet** : quand un sort inflige plusieurs types (*Heaven's Wrath* : sacré + affinité ; *Elemental Maelstrom* : dégâts + dégâts persistants ; *Clockwork Bio*, *Almost Holy*…), les lignes de dégâts sont lancées ensemble par le bouton « dégâts » ; c'est à vous de ne garder que celles qui s'appliquent au degré de réussite (ex. les dégâts persistants seulement en cas d'échec).
- **Sorts AMP : interprétations** : (a) « the damage die size increases to 1d10 » (*Clockwork Ruin*, Manadrive) est lu comme **2d10** (même nombre de dés, dé plus grand ; 2d12 pour la frappe au corps à corps) ; (b) pour *Knockout*, la fonction Unstable « 1d12 » est lue comme **2d12** et la montée de rang passe à 1d12 ; (c) *Clockwork Element-ra* Unstable : dégâts persistants = nombre de dés (5 ; +1 tous les 2 rangs) ; la combinaison Manadrive + Unstable n'a pas de variante (sauf *Jongleur's X*) ; (d) *Magic Mortar* Manadrive : 2 dégâts de feu persistants (1 par dé de 2d4), +1 tous les 2 rangs ; (e) la partie « Level (+N) » qui n'est pas une montée de dés (bonus +1 de *Bravery / Faith / Protect / Shell*) reste dans le texte ; (f) les sorts AMP ne sont pas liés aux charges Drive / Unstable / Manadrive de la classe : on choisit la variante à la main.
- **Frappes de la marionnette** : les « Clockwork Strike » n'ont pas de jet d'attaque automatique (le bonus de la marionnette n'est pas dans le sort) ; la variante donne les dégâts et le type, pas le jet d'attaque. Les bonus « + modificateur de Sagesse de la marionnette » (*Slapstick*, *Clockwork Cure*, *Ruin* à 2 actions…) restent dans le texte.
- **Effets prêts à l'emploi** : *Clockwork Protect / Shell* donnent +1 (CA / jets de sauvegarde) et une résistance égale à la moitié du **niveau de la créature qui porte l'effet** (pas celui de l'Engineer) : corrigez la valeur si les niveaux diffèrent. *Clockwork Deprotect / Deshell* : le malus –1 « seulement la première attaque / le premier jet » est à retirer à la main après usage ; deux effets (jusqu'au prochain tour / 1 minute). *Elemental Weapon* : l'effet ajoute 1d4 de l'élément aux frappes quand l'**interrupteur** « Elemental Weapon » est activé (il ne sait pas quelle arme est l'arme élémentaire). *Elemental Barrier / Carbuncle Guard* : seul le +1 à la CA est automatique ; le bouclier (solidité, PV) reste dans le texte, et *Carbuncle Guard* n'a pas de durée dans le texte (effet illimité à retirer à la main). *Conjurer's Erosion / Thaumaturge's Imperil* : faiblesse 1 ; critique (2) et montée de rang à modifier à la main.
- **Dragon Shift** : les effets ajoutent une attaque à mains nues (*Strike*), la résistance aux critiques et aux dégâts de précision, ou la vitesse de vol (20 pieds ; si vous avez déjà une vitesse de vol, ajoutez 10 pieds à la main). Si vous avez déjà la même attaque (griffes, mâchoires, queue), le texte du sort donne une autre amélioration : supprimez le Strike ajouté. Les versions améliorées au rang 6 / 10 sont dans le texte.
- **Fold Space / Golem Resolve** : l'effet « 10 PV temporaires » utilise la règle TempHP de PF2e ; la montée de rang (+5 PV temporaires) est à modifier à la main.
- **Laissés en texte** : *Dragon Form I* (le tableau des dragons est illisible dans la source), *Ecstatic Rampage* (relance un autre sort), *Wild Card* (la table de d8 est absente du texte source : à compléter si vous la retrouvez).
- **Fiches déjà existantes** : comme pour la 1.0.5, re-glisser les sorts sur les personnages ; supprimer les anciens effets « Effect: … » déjà appliqués.

## 3 quinquies. Nouveautés 1.0.5 : sorts à choix en variantes, limites

- **Jamais essayé dans un vrai Foundry** : les variantes ont été écrites d'après le code source de PF2e (fusion de la variante dans le sort : zone, portée, dégâts, défense, traits, nom et **texte**) et d'après votre JSON de Cure, mais pas lancées en vrai. Le point à regarder en premier : la **carte de chat d'une variante affiche-t-elle bien son propre texte** (celui du choix seul) ? D'après le code PF2e oui ; sinon, elle afficherait le texte complet du sort, sans que la zone, la portée et les dégâts en pâtissent.
- **Beaucoup de variantes** : Shadow Blast en a 33 et Thaumaturgy Blast I 24 (type × forme). C'est la seule façon d'avoir à la fois le bon type de dégâts et le bon gabarit au lancer ; la liste est longue mais chaque nom dit tout (« Shadow Blast — Fire, 30-foot cone »).
- **Plusieurs gabarits pour un seul lancer** : *Alexander — Sacrament* tire **quatre** lignes de 600 pieds ; la variante propose une ligne, placez les trois autres à la main. Pareil pour les deux souffles de *Summon Draconic Legion* (cône + ligne : une variante par souffle) et les quatre météores de *Black / White Meteors*.
- **Rien ne crée la créature invoquée** : les variantes de *Summon Eikon / Eidolon* donnent la zone, les dégâts, le jet et le texte de l'arrivée ou du départ ; l'eikon / l'éidolon lui-même n'est pas placé ni animé. Les effets d'« arrivée » sans zone ni dégâts (auras, bonus d'alliés) restent du texte.
- **Dégâts à plusieurs types** (Hades — Titanomachy, Ark — Designation) : deux lignes de dégâts dans la variante, un seul jet de sauvegarde. Le feu persistant de *Ifrit — Hellfire* est une deuxième ligne de dégâts : ne la lancez qu'en cas d'échec critique.
- **Effets prêts à l'emploi** : on les glisse à la main sur la cible (rien ne les applique au lancer). Vérifiez surtout : *Elemental Gift (Fire)* (dé de feu persistant sur les frappes de mêlée), *Asylum* (prédicats `origin:trait:` / `target:trait:` : le type de créature doit figurer dans les traits de la créature) et *Concordance* (résistances aux types `e-…`). Les bonus conditionnels (terre de *Elemental Gift*, haute gravité) sont des **interrupteurs** de l'effet à activer au bon moment. *Elemental Gift* ne donne pas la vitesse de vol (air) ni de nage (eau) : texte seulement. La durée des effets de *Imperil* est à régler à la main (elle dépend du jet).
- **Choix sans bonus** : *Elemental Zone*, *Shadow Army*, *Spirit Flare* et les formes de combat donnent seulement la variante (nom, traits, dégâts et texte du choix) ; les statistiques de la forme et le bonus de zone restent à appliquer à la main.
- **Fiches déjà existantes** : un sort déjà glissé sur un personnage garde l'ancienne version ; il faut le retirer et le re-glisser. Les anciens effets « Effect: … » déjà appliqués restent sur les personnages tant qu'on ne les supprime pas.
- **Sorts à choix non traités en 1.0.5** : traités depuis la 1.0.6 (voir ci-dessus), sauf *Dragon Form I*, *Ecstatic Rampage* et *Wild Card*.

## 4. Capacités de classe sans texte dans les documents

Le tableau d'avancement de ces classes cite une capacité dont je n'ai pas trouvé le texte. Une fiche vide « Possibly related… » a été créée pour que la classe reste complète :

- **Blaster** : greater orbital conditions
- **Dancer** : dancer expertise
- **Disciple** : gift of immunity
- **Elementalist** : elemental weave
- **Enhancer** : enhancer directive (Get ‘Em!), mastermind’s assurance
- **Gunner** : gunner style, gunner weapon specialization
- **Knight** : knight’s mastery
- **Red Mage** : second shade ability, third shade ability
- **Rune Fencer** : runic manifestation

Dix capacités de classe sont identiques à celles de PF2e (Weapon Mastery, Greater Weapon Specialization, Fortitude Expertise, Medium Armor Expertise/Mastery, Evasion) : une fiche locale les accorde automatiquement (règle « GrantItem » vers la capacité PF2e). Concerné(es) : Dancer (Weapon Mastery), Dancer (Greater Weapon Specialization), Engineer (Greater Weapon Specialization), Illusionist (Fortitude Expertise), Rune Fencer (Greater Weapon Specialization), Sword Saint (Medium Armor Expertise), Sword Saint (Evasion), Sword Saint (Medium Armor Mastery), Thief (Greater Weapon Specialization), Viper (Greater Weapon Specialization).

## 5. Doublons dans les sources (le premier exemplaire a été gardé)

Ces entrées apparaissent deux fois (même nom, même rang) dans les documents ; vérifiez que la version conservée est la bonne :

- `focus:song:bard-songs:one-winged-angel:9`
- `ff2e-feats:ancestry:animated:reforge-self:5`
- `ff2e-feats:class:bard:wardens-ballad:10`
- `ff2e-feats:class:bard:youre-not-alone:10`
- `ff2e-feats:class:bard:romeos-ballad:20`
- `ff2e-actions:class:dancer:jet:1`
- `ff2e-actions:class:dragoon:draconic-frenzy:1`
- `ff2e-feats:class:samurai:style-focus:4`
- `ff2e-feats:class:warmage:blood-aegis:1`
- `effect:ff2e-feats:class:warmage:blood-strength:1`
- `ff2e-feats:class:warmage:blood-strength:1`
- `ff2e-feats:class:warmage:blood-strike:1`
- `ff2e-feats:class:warmage:blood-vengeance:1`
- `ff2e-feats:class:warmage:blood-vigil:1`

Objets de soin (*Restoratives*) en double, dont seul le premier exemplaire existe : `antidote`, `hi-antidote`, `eye-drops`, `potion`, `hi-potion`, `remedy`, `smelling-salts`, `hi-smelling-salts`, `vaccine`, `hi-vaccine`.

## 6. Si quelque chose ne marche pas

Envoyez-moi : (1) la phrase exacte du message d'erreur, (2) les lignes de la console (F12) qui commencent par `ff2e-automation |`, (3) le nom du document concerné. Les corrections se font dans le générateur, puis on réinstalle par la macro.

## 1.1.20 (vos remarques du 27/11/2026, 11 h)
- Toutes les résistances, faiblesses, immunités et dégâts élémentaires utilisent les types FF2e (e-fire, e-ice, e-lightning…) : plus aucun « fire » simple (contrôle automatique sur tout le module).
- Hyur : une seule langue, Common OU Al Bhed (fenêtre de choix sur l'ascendance).
- Primal Fist : blitz en conjury, attribut = attribut clé du moine (changé avec lui).
- Diamètres (« 10-foot diameter cylinder », « 20 feet in diameter ») : gabarit cylindre de rayon moitié ; « sphere … in diameter » : explosion.

## 1.1.21 (archétypes autonomes, lot 1)
- Journal « FF2e — Archetypes (introductions and rules) » : l'introduction de chaque archétype et ses règles générales (spectateurs du Blitzer, règles des multi-tools, compétence Vehicles) ; chaque dédicace renvoie à sa page.
- Blitzer : Play to the Crowd → effets à glisser (PV temporaires, CA, attaque : retirer l'effet d'attaque après l'attaque). Ricochet Stance : effet de posture (le retour de l'arme reste à gérer à la main). Expert Aim : portée doublée et spécialisation critique des fléaux.
- Gambler : 4 armes du joueur ajoutées (dossier « Gambler Weapons »), maîtrise qui suit votre meilleure maîtrise d'arme. Double Up : l'attaque est jouée deux fois (meilleur résultat) ; les dégâts joués deux fois et les malus ignorés restent à faire à la main.
- Leviathan’s Brine’s Favored et Master Swimmer : la vitesse de nage valait 0 (ancien chemin de PF2e), corrigé.

## 1.1.22 (archétypes autonomes, lot 2)
- Dragoon (archétype autonome) : les sorts du Dragoon sont rangés dans « Dragoon Archetype Focus Spells » en Force ou Dextérité (fenêtre). Tradition : conjury (primal), celle de la moitié des sorts — le document ne la donne pas (question posée). Case « wielding your spear » (cochée par défaut) pour le +2 aux sauts et l'Équilibre.
- Wyrmkiller : marquez la cible avec « Effect: Eye of the Dragon » (cible sélectionnée) ; 4 marques au plus : appliquez l'effet pour chacune.
- Magitek Pilot : dédicace = chemin Magitek Pilot de la dédicace d'Engineer (mech, Board and Take Control, Collapse Mech). Modifications par fenêtre. Canons : boutons de dégâts par élément (d6, d8 avec Advanced Beam), jet de Réflexes contre votre DD de classe (le document ne précise pas le DD).
- Matérias : traits et texte du document remis tels quels (les traits Green / Black / White… avaient été remplacés par la couleur de logement du module) ; la couleur du module reste en note.

## 1.1.23 (chapitre 6 : Magic)
- Les 318 sorts du chapitre 6 sont relus mot pour mot (nouveau contrôle tools/strict_check_magic.py) : 0 écart.
- Les listes « Heightened » du document (2nd Cure II, 3rd Cure III…) sont gardées telles quelles ; avant, le module les résumait en une ligne « Heightened (+1) ». La montée automatique des dégâts (champ de PF2e) est conservée.
- Dés rendus cliquables dans 30 sorts (dégâts selon le rang du sort lancé et l'attribut d'incantation). Pour un sort au choix de type (« bludgeoning, piercing, or slashing »), le bouton est sans type : choisissez le type dans la fenêtre du jet.
- L'école « Arcane » est maintenant un trait des sorts (comme Black, White, Time, Geomancy…).

## 1.1.24 (bestiaire)
- Les 105 créatures sont relues contre le document (nouveau contrôle tools/strict_check_bestiary.py) : 0 écart.
- Dégâts « elemental » ou au choix (« fire, ice, or lightning ») : bouton sans type, choisissez le type dans la fenêtre du jet.
- Sorts que le module n'a pas (Breath Wing, Worst Breath) : nommés dans l'entrée de sorts de la créature.
- Immunité « necromancy » : PF2e n'a pas ce type, elle reste écrite dans les détails des PV.

## 1.1.25 (dés cliquables partout)
- Environ 400 boutons ajoutés dans les dons, capacités, actions, objets, effets, ascendances, compagnons et sorts (« 2d6 fire damage », « recovering 1d8 Hit Points », « the damage is 5d6 », lignes « Damage 2d8 piercing » des formes de combat…).
- Dans un sort, un bouton égal aux dégâts du sort suit le rang lancé quand le sort a une montée automatique (ex. 6d6 au rang 3, 10d6 au rang 5).
- Restent en clair (volontairement) : les dés qui décrivent une montée ou un changement (« increases by 1d8 », « the damage die changes to 1d6 », « 64 HP instead of 8d8 », « maximum 8d6 ») — le bouton principal de la capacité fait déjà le jet.
- Type « au choix » ou « elemental » : bouton sans type, à choisir dans la fenêtre du jet.
