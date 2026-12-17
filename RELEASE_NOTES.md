## 1.2.36 — Multiclass dedications no longer hand over the whole class feature

All 38 multiclass dedications (336 archetype feats) were re-read against their documents: a dedication feat must give only what its text says, never the full class feature. Seven defects were found and fixed.

- **Reaper Dedication** granted the class's whole *Avatar* feature: Call Avatar, but also **Act Together**, the Hunter's Shroud and the Avatar's initial ability. It now gives only the choice of Avatar type ("Voidsent / Sin Eater / Wyvern Avatar (Dedication)", listed skills trained) and the Call Avatar action. The rest comes from the feats of the document:
  - *Initial Avatar Ability* (4) → the initial ability of the chosen type;
  - *Tandem Synergy* (8) → "Hunter's Shroud (Dedication)" (the Hunter's Shroud box, no action);
  - *Act Together* (10) → the **Reaper's** Act Together (the feat granted the Beastmaster's action);
  - *Hunter's Path* (10) → "Reaper level = level – 9" applied: Brand of Death deals 1d6 (2d6 at 20th level), Patience never reaches its 17th-level bonus.
- **Berserker — Instinct Ability (6)** granted the full class instinct, whose specialization ability switched on with any class's Weapon Specialization. It now grants "<Instinct>: Instinct Ability (Dedication)": the rage ability only, no specialization ability, no raging resistance.
- **Engineer Dedication, Magitek Pilot path**: the dedication variant no longer grants Collapse Mech. The standalone Magitek Pilot Dedication, whose text gives it, grants it itself.
- **Machinist — Mechanical Superiority (4)**: with Multi Tools, only one tool is offered instead of two.
- **Thief — Sneak Attacker (4)**: the feat did not set the values read by Sneak Attack, so it dealt no damage with the dedication. It now deals 1d4 (1d6 at 6th level), never more dice.
- **SeeD Dedication**: Spell Cards no longer gives the class's Seed Cards counter (level + Charisma). No counter with the dedication alone; it appears with Mag-RF (2 + SeeD rank + Charisma) and follows Mid-Mag-RF, High-Mag-RF and SeeD Elite.
- Typo of the source data fixed on the way (Reaper class): the third Brand of Death mark (19th level) never applied for Voidsent and Wyvern.

The other 31 dedications already matched their documents. A new automated check covers these points and verifies that no dedication feat grants a sheet that belongs to another class.

**Existing characters** keep the sheets they received when they took the feat. Remove the feat and add it again (Reaper Dedication, Instinct Ability, Engineer Dedication, Mechanical Superiority, SeeD Dedication) to get the right ones.

### Install / update
Foundry → Add-on Modules → Install Module → Manifest URL:
`https://github.com/Spaldan/ff2e-automation/releases/latest/download/module.json`
Then, in your world: Game Settings → FF2e Automation → install the content again ("Installer le contenu").
