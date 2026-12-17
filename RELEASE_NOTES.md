## 1.2.39 — Readable inventory; Element-Ablative materia: one per element, with its action

- **Character sheet inventory**: the expanded description of an item sat on PF2e's white wash (meant for a light sheet): light text on grey. It now uses the dark background of the theme. Same fix for the row being dragged (white, name invisible) and for the container hovered during a drag (light green).
- **Element-Ablative**: one materia per element and per grade, such as "Element-Ablative Lightning (Greater) Materia" (8 elements × 4 grades = 32). Same level, price and traits as the materia of the document; the damage carries the element (1 / 1d4, then 1d4 / 2d4, 2d4 / 3d6, 2d6 / 4d6 by grade).
- Each one gives a **free action** of the same name (trigger and effect of the document, two damage buttons: yours and the enemy's) in the Actions tab:
  - while the materia is worn in the inventory (not stowed in a container);
  - or while it is affixed to the armor you wear: the armor's materia menu offers "Element-Ablative (Greater) (materia, lightning)", and so on.
  Worn and affixed at the same time: a single action.
- The four element-less materias of the document stay, with a note that points to the element materias; they are no longer offered in the armor menu.
- Technical: an affixed materia can now give a sheet (like a worn item); the start-up sync waits for the materias to be loaded.

**Existing characters**: an Element-Ablative materia already in an inventory (or renamed by hand) is the old sheet without an action. Replace it with the materia of its element from the compendium.

### Install / update
Foundry → Add-on Modules → Install Module → Manifest URL:
`https://github.com/Spaldan/ff2e-automation/releases/latest/download/module.json`
Then, in your world: Game Settings → FF2e Automation → install the content again ("Installer le contenu").
