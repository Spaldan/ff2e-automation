## 1.2.76 — Healing Hands applies, Regen heals, spells named in texts are links

- **Healing Hands finally applies.** Cure is always cast through one of its versions (1, 2 or 3 actions); the module no longer recognised the spell once a version was chosen, so the d10s were never rolled. Every version of Cure now rolls d10s, at every rank. Same fix for the other abilities that target a spell with versions (Unmend, Knight's Minne, Mage's Carol).
- **Regen: a healing version and a damage version.** The spell card only offered the holy damage roll; the healing was only a link in the text. As with Cure, the card now offers two versions: "Regen (living creature)" rolls the healing, applied to an ally with the roll's healing button, no save; "Regen (undead)" rolls the holy damage and asks the Will save. Ranks 6 (2d8) and 9 (3d8) are applied.
- Same shape for **Holy Touch** and **Shadow Tap**: a "willing creature" version (healing, 6 per rank) and an "unwilling creature" version (damage and Fortitude).
- **Spells named in a text are clickable links.** In Channeled Esuna, "basuna", "clear", "esuna" and "restore" open the spell; likewise for 198 mentions in 143 feats, features and actions.
- **Sin-Eater**: the Nascent Wings action now says what Sinner’s Wings adds to it (fly 25 feet instead of 15), and Unyielding Light what Refuse the Darkness adds (once per hour).
- Characters who already own these spells and feats: "Update" in the "Character sheets" window.

## From 1.2.75 — Beast Boost counts the Beast's real damage dice; expanded descriptions readable

- **Beast Boost (and Blood Frenzy): +2 per damage die of the Beast.** The spell says "+2", then "2 per weapon damage die, up to +8 with four dice". The bonus stayed at +2 when the Beast rolled several dice: those dice are not on its attack, they come from the striking materia its master shares (invested handwraps or weapon) or from a stage (Mature, Specialized), and the rule only counted the attack's own die. The bonus now follows the dice actually rolled: +2, +4, +6, +8.
- When a stage and the master's striking materia each set a number of dice, the highest one is now always rolled (it used to depend on the order of the items).
- **Expanded descriptions are readable.** On the character sheet, the expanded description of a spell was drawn, every other row, on an almost white veil under the theme's light text: unreadable (the same defect as the inventory one fixed in 1.2.39). Same for a crafting formula. They now get the inventory's dark background.
- I measured the contrast of every displayed text on all the sheets the theme recolours, tab by tab, descriptions expanded. Also fixed: on the creature sheet, the expanded description of a spell, the band of a spellcasting entry (DC and attack bonus were light on light, invisible) and the hovered spell name; on the creature, loot, party and vehicle sheets, the expanded description of an inventory item.
- These display fixes only concern the module's "Final Fantasy style" theme; without it nothing changes.

## From 1.2.74 — Class-reserved spells no longer show up in the tradition lists

- **Red Mage spells no longer appear in the conjury (or thaumaturgy) list.** On a Conjurer's sheet, the magnifier of the cantrip row opened the compendium browser with the Red Mage's eight "conjury" vessel cantrips (Archbishop’s Light, Seedseer’s Tangle…) among the ordinary cantrips; the browser's "Conjury" filter listed 29 Red Mage spells. These spells kept the "Traditions" line of their sheet in the field PF2e uses to sort spells by tradition. The field is now empty for the 48 Red Mage spells; the line is written at the top of their description instead ("Traditions conjury", "Traditions thaumaturgy").
- **Same fix for the focus spells of the other classes** that had a tradition (118 spells: Arcanist, Bahamut, Blue Mage, Chocokin, Conjurer, Dragoon, Fighter, Knight, Monk, Reaper, Rune Fencer, Sage, SeeD, Thaumaturge, Thief, Warmage). As in Pathfinder 2, a focus spell no longer appears in the tradition lists: find it with the "Focus" category filter or in its class folder.
- Nothing changes in play: the tradition of a cast comes from the spellcasting entry (the primary spark for a Red Mage), not from the spell. Spells stay in the same entries.
- Characters who already own these spells: "Update" in the "Character sheets" window brings the new description.
- Not changed: the Thaumaturge's "Empowered - …" and "Astral - …" cantrips, the Attacker's Ruinous Strike and the Engineer's AMP spells keep their tradition and still show in the thaumaturgy / arcanima lists.

## From 1.2.73 — Rune Fencer: rune menus grouped in order on the sheet, Runic Lunge's rune wins

Follow-up to the player's report.

- **Rune menus together and in order, this time on the displayed sheet.** 1.2.72 ordered them in the data, but the module itself sorts the sheet's toggles by ability name (Duplus, Harbor Rune, …, Triplus), which gave "Second rune, Primary rune, …, Third rune" again. The three menus now sit under one "Harbored runes" heading: Primary rune, Second rune, Third rune. With a single rune (levels 1 to 4) there is no heading.
- **Runic Lunge: the rune of the Strike wins over the primary rune.** The text says the weapon's damage changes to the element of the rune spent. When the weapon already had the primary rune's element (ignited weapon of Runic Weapons, bolt of Runic Ammunition, splinter of Runic Splinter) and the Runic Lunge rune was a different one, the primary rune stayed on the weapon's damage. While "Runic Lunge: rune of this Strike" is ticked, the weapon now takes the element chosen in that menu. Untick it after the action.

## From 1.2.72 — Rune Fencer: Nullus, two-handed Runic Lunge, Runic Growth

Four points reported by a player.

- **Rune menus in order.** On the sheet they came out of order (Second rune, Primary rune, …, Third rune). This version ordered them in the data only; the displayed sheet is fixed in 1.2.73.
- **Nullus (feat 10) can be selected.** "Nullus (unaspected)" appears in the four rune menus as soon as the character has the feat. It behaves like a basic rune: unaspected damage (ignited weapon of Runic Weapons, runic bolt, runic splinter, dice of secondary runes, Runic Lunge), resistance to unaspected damage with Runic Body, one degree better on saves against unaspected spells and effects with Runic Shell (primary rune). No weakness, no critical specialization. Until now the feat was "by hand".
- **Runic Lunge and a weapon held in two hands.** The d8 (instead of d6) was only given to weapons that require two hands: a bastard sword gripped in two hands stayed at d6. It is now given to any melee weapon held in two hands.
- **Runic Growth (feat 2) is automated.** When the feat is taken, a window offers the runic manifestations the character does not have yet; the chosen one is added to the sheet with its automation, and Manifestation Experience applies to it at 5th level. A character who already had the feat and added the manifestation by hand does not change.

## From 1.2.71 — Red Mage Dedication: the red mana counter was missing

- **Red Mage Dedication: the red mana counter was missing from the sheet.** The dedication says you gain red mana as your shade does, but only the class's "Red Mana" item put the counter on the sheet: a character with only the dedication could neither see it nor pay the cost of Verstrike, Verbarrier, Verdash, Dualcast or Spellstrike. The Red Mage Dedication feat now adds the counter (maximum 3, starts at 0, not refilled by a rest), with "+1 red mana" and "back to 0" buttons in its note and in the note of the chosen shade.
- For a character who already has the dedication: "Mettre à jour" in the "Fiches des personnages" window adds the counter.
- The other dedications were reviewed for the same defect: no other one uses a counter without putting it on the sheet.

## From 1.2.70 — Beastmaster Dedication: no flying or swimming without Initial Beast Ability

- **A Beastmaster Dedication's Beast neither flies nor swims without the Initial Beast Ability feat.** The Bird's fly Speed and the Scalekin's swim Speed now come with their 1st-level ability (Soaring Flight, Amphibious). Until the master has the feat, a dedication's Bird only has its land Speed (10 feet) and the Scalekin does not swim; both Speeds come back as soon as the feat is taken. Version 1.2.67 left them on.
- Beasts imported earlier are updated by themselves when they are linked to their master.
- A real beastmaster's Beast, and a Beast linked to nobody, keep their flying and swimming.

## From 1.2.69 — Wording fixes

- **Corrected texts.** An ability switched off on the sheet of a dedication's companion (Avatar, Beast) is no longer shown in the sheet's list: PF2e hides it, and it comes back as soon as the master has the feat that gives it. The notes of versions 1.2.66 and 1.2.67 said it stayed listed; they are corrected, as are the notes of Reaper Dedication, Beastmaster Dedication, Initial Avatar Ability, Advanced Adaptation, Initial Beast Ability and the text of the "Shared proficiencies (master)" item. No rule change.

## From 1.2.68 — Linked companions no longer receive class abilities twice

- **Linked companion: class abilities received twice.** When the master changed level and then received a feat a few seconds later (an ordinary level-up), the companion's sheet could be brought up to date twice at the same time; PF2e then added the class abilities of the gained levels twice. Seen in play on a master with several companions. The updates of one companion now run one after the other. A sheet that already has duplicated abilities is not cleaned by itself: remove the duplicate by hand.

## From 1.2.67 — Beastmaster Dedication: the Beast's initial ability now comes from a feat

Same model as the eidolon of Pathfinder 2e's summoner archetype.

- **New archetype feat: Initial Beast Ability** (level 4, prerequisite Beastmaster Dedication): "Your Beast gains the initial ability listed for a Beast of its type." It sits with the other Beastmaster Dedication feats. The Reaper Dedication already had its equivalent (Initial Avatar Ability); the Beastmaster Dedication had none.
- **Without this feat, a dedication's Beast no longer has its 1st-level ability** (Trusty Steed, Amphibious and Pincer Rend, Tendril Strike, Pouncing Charge, Soaring Flight, Breath Weapon, Shadow Strike or Sled Fang, depending on its type): it is switched off (PF2e then no longer lists it on its sheet) and comes back by itself as soon as the master takes the feat. Version 1.2.66 left it on.
- **Chocobo and Scalekin**: the "(PET)" feat given by their 1st-level ability (Steed, Amphibious) switches off and on with it. Beasts imported earlier are updated by themselves when they are linked to their master.
- The senses written in the Beast's statistics do not change. (The Bird's flight and the Scalekin's swimming, left on in this version, come with the feat since 1.2.70.)
- A real beastmaster's Beast does not change.

## From 1.2.66 — Dedication companions no longer get the class's companion abilities

Reaper's Avatar versus the Reaper Dedication's Avatar, beastmaster's Beast versus the Beastmaster Dedication's Beast: the differences were checked one by one.

- **A dedication's companion received what is reserved for the class's companion.** The sheet of an Avatar or a Beast has its own "class", which grants it abilities at every level. For a master who only has the dedication, only the proficiency ranks were corrected; the rest went through: the Avatar's initial ability without the Initial Avatar Ability feat, Avatar's Strength from level 7 instead of the Advanced Adaptation feat, successes turned into critical successes (Twin Juggernauts, Twinned Resolve, Shared Resolve), the level 7 and level 17 abilities, Leader of the Pack's +1 attribute. These abilities are now switched off on the companion's sheet (PF2e then no longer lists them there; they come back as soon as the condition is met).
  - Avatar: the initial ability comes back with Initial Avatar Ability (4), Avatar's Strength with Advanced Adaptation (12).
  - Beast: it keeps the initial ability of its type; with Expert Commands (12) it regains Weapon Specialization if its master has it.
- **Reduced attribute before level 5** ("It starts with a +3 in any attribute modifiers listed at +4"): applied automatically while the companion is linked, and restored at level 5. A companion already set to +3 by hand is left alone.
- **The Avatar's listed skills** given to the master (class and dedication): Arcana and Intimidation for the Voidsent and for the Wyvern, as on the sheets (the module gave Occultism and Nature).
- **Sin Eater, Brand of Death**: the third hit (level 19) was never added outside Enshrouded.
- The rank labels of a dedication Avatar said "Beastmaster Dedication".

## From 1.2.65 — Two-form melee weapons, once transformed

- **A transformed Dual Spear (Three-Section Spear form in hand): the second row still struck with the numbers of the form in hand.** The second form was then named "Dual Spear", like the item itself, and PF2e mixed them up. In that case it is now named "Dual Spear (other form)" in the attack message.
- **Twinblade Specialist: the combination Strike (second row) also gains the Twin bonus.**
- The "Twin" and "Double Rebound" effects keep the weapon's name, whichever form just struck.

## From 1.2.64 — Two-form melee weapons: the second row uses its own numbers

- **Dual Spear, Switch Axe: the second row struck with the numbers of the form in hand.** As soon as a target was selected, the Strike button of the second form rolled the attack of the form in hand (same bonus, same proficiency), and the damage button of the attack message rolled the damage of the form in hand. Each row now rolls its own attack and its own damage (Three-Section Spear: d8 piercing, advanced category; Sword Form: its own values). Without a target the numbers were already right.
- Twinblood: the tooltip of the "Change form" button no longer says "used" before the click.

## From 1.2.63 — The Viper, played through button by button

A level 8 Viper (Dual Spear, Venomous path) was played in a test world: every button of the sheet was used.

- **Envenom Fangs dealt no poison damage with a single weapon in hand.** The "second weapon (optional)" question opened empty, and closing it switched the whole effect off. With a single weapon there is no question any more: the effect is applied and the 1d4 (2d4 with Improved Envenom Fangs) is added. With two weapons in hand, both are poisoned.
- **Envenom Fangs: frequency is "per day"** (it showed "per round" on a new sheet, hence no limit). An invalid rule that logged a warning on every sheet calculation is removed.
- **Snake Scales: the +2 Parry bonus was never applied.** It now applies by itself when the weapon in hand has the Parry trait on its own sheet (the Three-Section Spear form of the Dual Spear, for instance); +1 otherwise. Unarmed attacks and bombs no longer get the "Parry" button.
- **Twinblade Specialist: the Twin bonus is added automatically** from the second attack of the turn with the Double weapon (a "Twin" effect appears after the first attack). Before, "Twin 2nd+ Attack" had to be ticked in the damage dialog for every Strike. Also works for two Twin weapons of the same type.
- **Twinblood is counted.** In an encounter, the first "Change form" of the round is a free action and spends Twinblood's use; the next ones cost 1 action until the next turn. The button shows the matching sign.
- **Double trait and the combination Strike.** The trait's die now also applies to the second row (Three-Section Spear: d8 → d10). Fixed along the way: after a hit with the second form, the die of the form in hand was lowered (d12 → d10).
- **Old "second form" items (Sword Form, Three-Section Spear, Cheese Wire (melee)) left on sheets**: at start-up the GM is offered to remove them. Nothing is removed without the GM's approval, and never an item that carries a rune or materia.
- Reaving Fangs: a rule pointing to a non-existent item is removed (no visible change).
- Damage dialog: rows that do not concern the character (Superior Hunter's Instinct before level 15, Envenom Fangs variants) are no longer listed.
- Character sheet: on the tab with the longest title ("Pathfinder Society") the last button of the tab bar stuck out by 8 pixels; the title now shortens.

## From 1.2.62 — Two-form weapons: the Strike buttons no longer leave the sheet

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
