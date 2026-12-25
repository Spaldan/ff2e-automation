## 1.2.62 — Two-form weapons: the Strike buttons no longer leave the sheet

- On the Dual Spear, the Switch Axe and the Cheese Wire, the name of each form ("Dual Spear", "Three-Section Spear") was placed inside the row of Strike buttons and took its whole width: the Strike and Damage buttons were pushed out of the sheet, to the right, and could not be clicked. The form name is now a line of its own above its row of buttons. The "Change form / Change Grip / Sheathe / Drop" row wraps on a narrow sheet instead of overflowing.

## From 1.2.61 — Bifurcated weapons: Bulk is counted once

- A complete Charge Blade (Charge Axe + Charge Blade + Bladed Shield) counted 4 Bulk in the inventory and a complete Vega (Vega Rifle + Vega 42s) counted 3, although each is a single object. The assembled form (Charge Axe, Vega Rifle, Focus Rapier), which already carries the price, keeps its Bulk; the separate pieces (Charge Blade, Bladed Shield, Vega 42s) now count no Bulk. Pieces already on character sheets are corrected automatically once the content is reinstalled.

## From 1.2.60 — Double trait: the larger die is now applied

- The Double trait's die was not applied when it was larger than the weapon's (seen in game with a Viper's versatile weapon: the d8 stayed a d8). Fixed: a d8 weapon with Double d10 rolls d10s after a successful Strike; a weapon whose die is already larger (Dual Spear, d12) keeps its die.

## From 1.2.59 — Combination weapons: change form; the Double trait is tracked automatically

- **Change form.** Under the Strike of the Switch Axe and the Dual Spear, a "Change form" button transforms the weapon: the form in use changes (damage, category, group, traits) and the weapon keeps its materia. It is an Interact action (1 action, or a free action once per round with Twinblood), announced in chat.
- **Combination Strike.** The second row of buttons remains the Strike with the other form, for use right after a successful Strike with the form in use, without transforming the weapon.
- **Double trait.** When a Strike hits a target with a Double weapon, the "Double Rebound" effect is put on the sheet. If the next Strike of the same turn hits with the same weapon, it uses the trait's die (when larger than the weapon's) and gains one die of the trait when its multiple attack penalty is higher. Two toggles on the effect: "Chained" (+2 damage per die instead of the extra die) and the trait's damage type. A miss or a Strike with another weapon breaks the chain; the effect ends with the turn.
- **Proficiency gate.** The trait only works if the character is at least trained in the weapon category above. Master in that category: die one step larger, two extra dice (or +3 per die when Chained).
- **Viper.** Viper Weapon Expertise: with a martial Double weapon, advanced proficiency counts as martial proficiency for this trait only. Viper Double Weapons: versatile, combination and bifurcated weapons count as Double.
- Without a target the outcome of the Strike is unknown: nothing is tracked, and the two manual "Effect: Double Weapon Rebound" effects remain available.

## From 1.2.58 — Melee combination weapons: the fix now applies from world start

- The 1.2.57 fix (Switch Axe and Dual Spear kept as melee weapons) was installed too late during start-up: when the world opened, sheets had already been prepared without it and the weapons stayed "ranged" until the sheet was next modified. The fix is now installed at the very beginning of loading, and any sheet prepared before it is prepared again.

## From 1.2.57 — Melee combination weapons are melee weapons again

- **Switch Axe and Dual Spear were treated as ranged weapons.** Pathfinder gives a 10-foot range to any weapon bearing the "combination" trait, then strips its melee-only traits. The attack roll used Dexterity, the weapon had a 10-foot range, the Axe Form lost reach and the Dual Spear lost disarm. The module now keeps these weapons in melee: Strength, reach and disarm are back, and the "combination" trait is still shown. This also covers old "Sword Form" and "Three-Section Spear" items left on a sheet.
- Gunblades, Punching Pistols and the Cheese Wire, which have a real range, are unchanged.
- Cheese Wire: its two Strikes are named "Cheese Wire (ranged)" and "Cheese Wire (melee)".

## From 1.2.56 — Combination weapons: one weapon for both forms

- **Switch Axe**, **Dual Spear** and **Cheese Wire** were each two separate compendium items (Axe Form / Sword Form, Dual Spear / Three-Section Spear, Cheese Wire (melee) / (ranged)), which meant two items and two sets of materia. They are now three weapons, each with its two Strikes on the sheet, like the gunblades. Both forms share the weapon's materia.
- The name of the form is written before each row of Strike buttons ("Axe Form", "Sword Form"…) and in the roll message.
- The second form has its own category when it differs: the Three-Section Spear is an advanced weapon, the Dual Spear a martial one.
- Weapons already on character sheets are upgraded automatically once the content is reinstalled: "Axe Form" becomes "Switch Axe", "Cheese Wire (ranged)" becomes "Cheese Wire", the Dual Spear gains its second form. Materia and item settings are kept. The old second-form items ("Sword Form", "Three-Section Spear", "Cheese Wire (melee)") stay on the sheets: delete them by hand after moving their materia.
- A stray **"Reload / Empty"** line shown under the Strike of 38 melee weapons of the module is gone (in the compendium and on weapons already owned).

**To use it**: reinstall the FF2e content (the GM is offered it at start-up).

### Install / update
Foundry → Add-on Modules → Install Module → Manifest URL:
`https://github.com/Spaldan/ff2e-automation/releases/latest/download/module.json`
Then, in your world: Game Settings → FF2e Automation → install the content again ("Installer le contenu").
