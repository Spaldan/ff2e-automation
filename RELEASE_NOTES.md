## 1.2.40 — Every materia with an activation now gives an action

- **One action per "Activate" of the document**, in the Actions tab: cost (1, 2 or 3 actions, reaction, free action), traits, **frequency with a counter** (once per day, once per hour, 3 times per day…) and the text of the document. What a higher grade changes is added after it.
  - Property materias: Cover, Cover II, Element-Adaptive, Geomancy (3 actions per grade), Deflecting, Elemental Spikes, Polished, Draining (Drain Strike), Energizing, Entropic, Healing (Healing Strike), Holybane, Shadowbane, Lightgraven (Shine Bright), Shadowgraven (Snuff Light), Warpstrike.
  - Summon materias (80): one action per spell (132 in all), named like "Ifrit: Volcanic Eruption II", with the link to the spell, the spell's casting time, the materia's "spell attack roll +N, spell DC N" line and the matching buttons (attack roll, saving throw at the right DC).
- The action is there while the materia is **worn in the inventory**, or **affixed** to the armor you wear (invested) or to a weapon you hold. Shield materias (Amplifier, Deflecting, Elemental Spikes, Polished) have no affixing menu: wear the materia.
- **Element chosen at creation**: one materia per element, as for Element-Ablative.
  - Element-Absorbing and Element-Absorbing (Greater): 16 materias ("Element-Absorbing Fire Materia"…), resistance and damage of the element.
  - Amplifier I to IX: 72 materias ("Amplifier Fire III Materia"…), which carry the trait of their element.
- **Element only known at activation** (Geomancy, Energizing, Elemental Spikes): a single action, with one damage button per element.
- Lightgraven / Shadowgraven: counteract check button (+19, +31 for the Greater grade).
- A spent use does not come back by removing and re-equipping the materia (or the weapon, the armor): it comes back with the night's rest, like other actions.
- Fixed along the way: an affixed Element-Absorbing (Greater) materia gave resistance 5 instead of 10.
- Still by hand: Dampening (two elements chosen at creation, passive effect on a flat check); 42 summon activations whose spell has no sheet in the documents (call white/black eidolon, summon white/black eikon, biora, bioga, chain thundaga, protectra, restora, restoraga, slowga, hastega, ruinra, whirlwind): the action exists and tracks the use, with a note.

**Existing characters**: a materia already in an inventory is the old sheet without an action. Replace it with the one from the compendium (for Element-Absorbing and Amplifier, the materia of its element). A materia already affixed to an armor or a weapon gives its action without doing anything.

### Install / update
Foundry → Add-on Modules → Install Module → Manifest URL:
`https://github.com/Spaldan/ff2e-automation/releases/latest/download/module.json`
Then, in your world: Game Settings → FF2e Automation → install the content again ("Installer le contenu").
