## 1.2.58 — Melee combination weapons: the fix now applies from world start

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
