import { MODULE_ID, log, warn, error } from "./const.mjs";
import { registerSettings, openInstaller, install, promptOnReady } from "./installer.mjs";
import { registerAmmoTypes } from "./weapons.mjs";
import { setupMateria } from "./materia.mjs";
import { registerRestrictionSettings, registerRestrictionHooks } from "./restrictions.mjs";
import { registerUseButtons } from "./use-buttons.mjs";
import { registerCompanionHooks, openCompanionLinker, linkCompanion, unlinkCompanion, syncCompanion } from "./companions.mjs";
import { registerSeraphsFlight } from "./seraphs-flight.mjs";
import { registerArchetypeCasting } from "./archetype-casting.mjs";
import { registerFamiliarGrants } from "./familiars.mjs";
import { registerSharedFeats } from "./shared-feats.mjs";
import { registerManifestation } from "./manifestation.mjs";
import { registerMeleeGroups, repairMeleeGroups, repairCritSpecs } from "./melee-groups.mjs";
import { registerWeaponForms, repairWeaponForms, refreshMeleeCombinations } from "./weapon-forms.mjs";
import { registerDoubleWeapons } from "./double-weapons.mjs";
import { registerRoyalArm } from "./royal-arm.mjs";
import { registerBloodPriceEnricher, registerBloodPrice, payBloodPrice } from "./blood-price.mjs";
import { registerRefreshSettings, refreshOwned } from "./refresh-owned.mjs";
import { registerQuickEffectsSettings, registerQuickEffects } from "./quick-effects.mjs";
import { registerToggleGroupsSettings, registerToggleGroups } from "./toggle-groups.mjs";
import { registerNoteStyle } from "./note-style.mjs";
import { registerCounterEnricher, registerCounters, changeCounter } from "./counters.mjs";
import { registerThemeSettings, registerTheme } from "./theme.mjs";
import { registerToggleEffects } from "./toggle-effects.mjs";
import { registerArtDC } from "./art-dc.mjs";
import { registerEquipGrants, syncAllEquipGrants } from "./equip-grants.mjs";
import { registerWeaponPickEnricher, registerWeaponPick, migrateOldPicks } from "./weapon-pick.mjs";
import { registerMystic, removeLegacyHelpers } from "./mystic.mjs";
import { registerMechWeaponsEnricher, registerMechWeapons, openMechWeapons } from "./mech-weapons.mjs";
import { registerManaAmp } from "./mana-amp.mjs";
import { registerHeldWeapons } from "./held-weapons.mjs";
import { registerAuraSaves } from "./aura-saves.mjs";

const INSTALLER_MACRO = "FF2e - Installer / mettre à jour le contenu";

Hooks.once("init", () => {
  try {
    registerWeaponForms();                    // (1.2.58) dès « init » : avant la première préparation des fiches (« setup » arrivait trop tard)
  } catch (err) {
    console.error("ff2e-automation | armes à deux formes (init)", err);
  }
  registerSettings();
  registerRestrictionSettings();
  registerRefreshSettings();
  registerQuickEffectsSettings();
  registerToggleGroupsSettings();
  try {
    registerEquipGrants();                    // (1.2.22) objet physique équipé qui donne une fiche (GrantItem refusé par PF2e sur ces objets)
    registerArtDC();                          // (1.2.21) DD des weapon arts : le plus haut du DD de classe et de 10 + attaque
    registerToggleEffects();                  // (1.2.19) case qui pose un effet (Conflux des styles du Sword Saint)
    registerWeaponPickEnricher();             // (1.2.19) bouton @WeaponPick{…} : armes choisies (Lightning Stab)
    registerWeaponPick();
    registerMechWeaponsEnricher();            // (1.2.31) bouton @MechWeapons{…} : armes intégrées au mech (Slayer–Class)
    registerMechWeapons();
  } catch (err) {
    error("Cases à effet / armes choisies", err);
  }
  try {
    registerMystic();                         // (1.2.23) trait d'arme Mystic : ses règles viennent du trait (plus de fiche « Mystic Weapons »)
    registerManaAmp();                        // (1.2.32) trait d'arme « ManaAmp » : Heaven's Eye aux jets d'attaque de sort et aux DD de sort (arme tenue à deux mains)
    registerHeldWeapons();                    // (1.2.63) armes tenues en main : options « held-weapons:… » pour les règles (Envenom Fangs, Snake Scales)
  } catch (err) {
    error("Trait Mystic", err);
  }
  try {
    registerThemeSettings();                  // (1.2.18) interface « style Final Fantasy » : réglage par poste, quatre ères
    registerTheme();
  } catch (err) {
    error("Interface style Final Fantasy", err);
  }
  registerToggleGroups();                     // (1.2.13) onglet Actions : cases regroupées par capacité (à l'affichage de la fiche)
  registerUseButtons();
  try {
    registerBloodPriceEnricher();             // (1.2.8) bouton @BloodPrice[…] des fiches du Warmage
  } catch (err) {
    error("Prix du sang (bouton)", err);
  }
  try {
    registerCounterEnricher();                // (1.2.15) bouton @Counter[…] : compteurs de classe en un clic
  } catch (err) {
    error("Compteurs (bouton)", err);
  }
  try {
    registerNoteStyle();                      // (1.2.14) notes du module en encadrés de couleur
  } catch (err) {
    error("Notes en encadrés", err);
  }
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = { openInstaller, install, openCompanionLinker, linkCompanion, unlinkCompanion, syncCompanion, payBloodPrice, refreshOwned, changeCounter, openMechWeapons };
});

Hooks.once("setup", async () => {
  // (1.1.5) boucliers culinaires (Cutting Board, Grater) : les traits d'objet ajoutés par les réglages Homebrew de PF2e ne s'appliquent pas aux boucliers
  const st = CONFIG.PF2E?.shieldTraits;
  if (st && !st.culinarian) st.culinarian = "Culinarian";
  if (st && !st.ff) st.ff = "FF2e";          // (après 1.1.5) étiquette FF2e des boucliers (vu en jeu : retirée sinon)
  try {
    registerMeleeGroups();                    // (1.1.123) « gun-arm » gardé par le menu de l'usage au corps à corps
    registerWeaponForms();                    // (1.2.56) armes « combination » à deux formes : une seule arme, deux Frappes nommées
    registerRoyalArm();                       // (1.2.1) Kingsglaive : runes du King's Sigil sur les formes du Royal Arm, Perfect Barrier
  } catch (err) {
    error("Groupe gun-arm", err);
  }
  try {
    await registerAmmoTypes();
  } catch (err) {
    error("Types de munitions", err);
  }
});

Hooks.once("ready", async () => {
  try {
    // (1.2.23) anciens personnages : armes cochées de Lightning Stab -> vrai trait, puis ancienne fiche « Mystic Weapons » retirée
    await migrateOldPicks();
    await removeLegacyHelpers();
  } catch (err) {
    error("Trait Mystic (anciens personnages)", err);
  }
  if (game.system.id !== "pf2e") return warn("Ce module est prévu pour le système Pathfinder 2e.");
  try {
    await setupMateria();
  } catch (err) {
    error("Matérias", err);
  }
  try {
    syncAllEquipGrants();                     // (1.2.22) fiches données par les objets équipés : remise d'accord au démarrage (MJ actif) ; (1.2.39) après les matérias
  } catch (err) {
    error("Fiches données par un objet", err);
  }
  try {
    registerRestrictionHooks();
  } catch (err) {
    error("Restriction des sorts de classe", err);
  }
  try {
    registerCompanionHooks();
  } catch (err) {
    error("Compagnons", err);
  }
  try {
    registerSeraphsFlight();
  } catch (err) {
    error("Seraph’s Flight", err);
  }
  try {
    registerArchetypeCasting();
  } catch (err) {
    error("Entrées d'incantation des dédicaces", err);
  }
  try {
    registerFamiliarGrants();
  } catch (err) {
    error("Capacités des familiers spécifiques", err);
  }
  try {
    registerSharedFeats();
  } catch (err) {
    error("Dons partagés", err);
  }
  try {
    registerBloodPrice();                     // (1.2.8) Warmage : paiement du prix du sang, saignement de Blood Weapon en fin de tour
  } catch (err) {
    error("Prix du sang", err);
  }
  try {
    registerAuraSaves();                      // (1.2.41) Bane, Malediction : jet de Volonté des ennemis posé par l'aura
  } catch (err) {
    error("Auras à jet de sauvegarde", err);
  }
  try {
    registerCounters();                       // (1.2.15) clic sur un bouton de compteur, carte « Undo », « − / + » sur la fiche
  } catch (err) {
    error("Compteurs", err);
  }
  try {
    registerQuickEffects();                   // (1.2.12) effet posé dès « Use », une posture à la fois, cases « pour ce jet » décochées seules
  } catch (err) {
    error("Moins de clics", err);
  }
  try {
    registerManifestation();
  } catch (err) {
    error("Manifestations du Thaumaturge", err);
  }
  try {
    registerMeleeGroups();                    // redit au cas où les groupes Homebrew de PF2e arrivent après « setup »
    registerWeaponForms();                    // redit : sans effet si déjà fait
    refreshMeleeCombinations();               // (1.2.58) fiches préparées avant le correctif : préparées de nouveau
    registerDoubleWeapons();                  // (1.2.59) trait Double : rebond suivi d'une Frappe à l'autre
    await repairMeleeGroups();                // armes dont le groupe est devenu « axe » à l'enregistrement de leur fiche
    await repairWeaponForms();                // (1.2.56) armes déjà possédées : seconde forme, rechargement « - » des armes de corps à corps
    await repairCritSpecs();                  // (1.2.51) power weapons déjà possédés : effet critique de leur élément
  } catch (err) {
    error("Groupe gun-arm", err);
  }
  if (game.user.isGM) {
    try {
      await ensureInstallerMacro();
    } catch (err) {
      warn("Macro d'installation non créée", err);
    }
    // (1.2.8) contenu à jour : copies de fiches réécrites encore anciennes sur des personnages ? (après une installation, c'est l'installateur qui le propose)
    // Seulement quand le contenu était déjà à jour au démarrage : sinon l'installateur pose lui-même la question après l'installation
    // (vu en jeu, 1.2.10 : la question arrivait deux fois de suite).
    const upToDate = game.settings.get(MODULE_ID, "installed")?.version === game.modules.get(MODULE_ID)?.version;
    promptOnReady()
      .then(() => (upToDate ? refreshOwned({ auto: true }) : 0))
      .catch((err) => error(err));
  }
  log("prêt");
});

/** Une macro « Installer / mettre à jour » dans la barre de macros du MJ (créée une seule fois). */
async function ensureInstallerMacro() {
  if (game.macros.find((m) => m.getFlag(MODULE_ID, "installer"))) return;
  await Macro.create({
    name: INSTALLER_MACRO,
    type: "script",
    img: "icons/svg/book.svg",
    command: `game.modules.get("${MODULE_ID}")?.api?.openInstaller();`,
    flags: { [MODULE_ID]: { installer: true } },
  });
}
