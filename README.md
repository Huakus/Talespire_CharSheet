# TaleSpire Character Sheet

Clean TypeScript implementation of a D&D 5e character-sheet Symbiote for
TaleSpire.

## Development

```powershell
npm install
npm run dev:v2
```

Validation:

```powershell
npm run check
```

The application entry point is `v2.html`; production assets are generated in
`dist-v2/` and loaded by `manifest.json`.

Campaign player notes are shared across all members, with explicit create/edit
and save controls in **Notas**. They require the connected database and are
independent of character sheets, personal notes and private GM notes. Concurrent
edits retain the local draft and show the saved version before reloading. The
table is protected by campaign membership RLS; verification is in
`supabase/tests/campaign_player_notes.sql` (run as the database owner, with four
registered identities; its fixtures are rolled back). Shared notes live in their
own table and are not included in character/campaign-state JSON exports.

To generate the mod.io ZIP, run `npm run package:modio`. The package includes
all current runtime assets, both interfaces and the icon license. It excludes
old build outputs retained locally for TaleSpire. These untracked outputs are
ignored by Git; existing tracked builds remain tracked. When committing a
release, explicitly stage the fresh build manifest's assets:

```powershell
$releaseManifest = Get-Content dist-v2/.vite/manifest.json -Raw | ConvertFrom-Json
$releaseAssets = @($releaseManifest.PSObject.Properties | ForEach-Object {
  $_.Value.file; $_.Value.css; $_.Value.assets
} | Where-Object { $_ } | Sort-Object -Unique | ForEach-Object { "dist-v2/$_" })
git add -f -- @releaseAssets
git add -- dist-v2/v2.html dist-v2/.vite/manifest.json dist-v2/third-party
```

The latest release notes are in
[Changelog 1.0.48 → 1.0.49](docs/v2/CHANGELOG_1.0.48_TO_1.0.49.md).
The earlier consolidated notes remain in
[Changelog 1.0.46 → 1.0.48](docs/v2/CHANGELOG_1.0.46_TO_1.0.48.md).

The **Interfaz** control defaults to **Nueva** for GMs and players.
Choices are local and stored separately for each role. Existing
explicit choices are respected; select **Predeterminada** to restore the role's
default. Select a version and press **Aplicar ahora** to save pending changes and
reload; unfinished operations or unsaved manual editors block the switch.
Emergency recovery to Tradicional remains available. For redesign work, start with the
[current implementation status and next task](docs/v2/UI_REDESIGN_PROGRESS.md).

Nueva includes the compact character sheet with real statistics, bundled SVG
icons, source tooltips, XP/level progression, inspiration and temporary/locked
advantage controls for its skill/ability/save rolls. At zero HP it permits death
save counters and healing, with other character actions blocked. The third death
success restores 1 HP atomically in both interfaces. Players start on **Ficha**;
GMs using Nueva open **Combate**, with operational combat cards in the page;
character selection is available in **Personajes**. Use Interfaz to choose a presentation.
Nueva now includes dedicated editors and operational controls for actions,
spells, equipment, rests, conditions and resources through shared commands.
Initiative rolls directly from the sheet. Traits and Resources and Progression
have dedicated pages, and summary traits can be collapsed. Pets are available
in both interfaces, with editable copied creature profiles and GM combat integration.

The GM **Combate** panel follows TaleSpire's native turn queue, restores saved
miniature-to-character/creature associations, and receives character initiative
rolls automatically. One active combat is saved automatically per campaign,
including initiative and creature HP/conditions, and restored when reopened.
Character statistics continue to come from their sheets. See
[native combat](docs/v2/NATIVE_COMBAT.md) for behavior and validation.

The guided builder supports single-class 2014 Fighters, Wizards, Warlocks,
Clerics, Rogues, Barbarians, Bards, Druids, Rangers, Sorcerers, Monks and Paladins from level 1 to 20, with PHB and Xanathar options: six Fighter
archetypes, nine Wizard traditions, five Warlock patrons, nine Cleric domains,
seven Rogue archetypes, five Barbarian paths, five Bard colleges and four Druid circles
(with all eight Land terrains), five Ranger archetypes, five Sorcerer origins, six Monk traditions and five Paladin oaths. Shared
choices include 15 PHB racial profiles, 18 customizable backgrounds, 57 feats,
equipment packages or gold purchases, and 456 spells with Spanish display text.
Monks include ki and elemental disciplines; Paladins include daily preparation, oath spells, Lay on Hands, Divine Smite and shared Channel Divinity. See [Monk and Paladin implementation](docs/v2/MONK_PALADIN_IMPLEMENTATION.md).
Unavailable choices are explained and disabled; duplicate spell learning is
filtered across selectors. Clerics include daily preparation, domain spells,
shared Channel Divinity, rituals and Divine Intervention. See
[`CLERIC_XANATHAR_IMPLEMENTATION.md`](docs/v2/CLERIC_XANATHAR_IMPLEMENTATION.md)
for Cleric coverage and source corrections. Rogue expertise, Arcane Trickster
school restrictions, Spell Thief, equipment and validation are documented in
[`ROGUE_BUILDER_IMPLEMENTATION.md`](docs/v2/ROGUE_BUILDER_IMPLEMENTATION.md),
including which combat effects are resolved at the table.
Barbarian paths, independent totems, storm environments, rage, frenzy exhaustion,
unarmored defense and the level twenty capstone are documented in
[`BARBARIAN_BUILDER_IMPLEMENTATION.md`](docs/v2/BARBARIAN_BUILDER_IMPLEMENTATION.md).
Bard colleges, instrument training, expertise, Magical Secrets, Jack of All Trades,
shared inspiration and manual effect resolution are documented in
[`BARD_BUILDER_IMPLEMENTATION.md`](docs/v2/BARD_BUILDER_IMPLEMENTATION.md).
Druid preparation, circle spells, Wild Shape limits and separate form HP, circle
resources and the manual use of creature stat blocks are documented in
[`DRUID_BUILDER_IMPLEMENTATION.md`](docs/v2/DRUID_BUILDER_IMPLEMENTATION.md).
Ranger favored enemies, terrains, spells, all five archetypes and separate beast
companion resources are documented in
[`RANGER_BUILDER_IMPLEMENTATION.md`](docs/v2/RANGER_BUILDER_IMPLEMENTATION.md).
Sorcerer origins, all eight Metamagic options, flexible casting and temporary
slots, wild surges and class resources are documented in
[`SORCERER_BUILDER_IMPLEMENTATION.md`](docs/v2/SORCERER_BUILDER_IMPLEMENTATION.md).
Open **Crear con tutorial** under character management, choose the class and initial level,
then use **Subir de nivel con tutorial** on that sheet.
The **Progresión** tab shows every recorded level with decisions, replaced
choices, new or improved traits, spell access, HP and resource changes. Search,
expand/collapse and level navigation are available in both sheet modes. This is
a read-only view of the saved tutorial; it does not alter campaign data. See
[`CHARACTER_PROGRESSION.md`](docs/v2/CHARACTER_PROGRESSION.md).
Available options, manual resolutions and remaining coverage are documented in
[`CHARACTER_BUILDER_IMPLEMENTATION.md`](docs/v2/CHARACTER_BUILDER_IMPLEMENTATION.md).
The reviewed rules, corrections and outstanding PHB coverage are recorded in
[`CHARACTER_BUILDER_RULES_AUDIT.md`](docs/v2/CHARACTER_BUILDER_RULES_AUDIT.md).
Wizard rules, school coverage, persistence and manual resolutions are documented
in [`WIZARD_BUILDER_IMPLEMENTATION.md`](docs/v2/WIZARD_BUILDER_IMPLEMENTATION.md).
SRD content attribution and data adaptations are listed in
[`PHB_2014_CONTENT_NOTICE.md`](docs/v2/PHB_2014_CONTENT_NOTICE.md) and in the tutorial's
**Fuentes y créditos** section.

Campaign data in `.localstorage/` is user-owned and intentionally excluded
from Git.

Campaign state is stored in granular, revision-checked Supabase fragments;
campaign-scoped catalog content is stored separately. The persistence model is
documented in [`docs/v2/GRANULAR_PERSISTENCE.md`](docs/v2/GRANULAR_PERSISTENCE.md),
and the catalog model in [`docs/CAMPAIGN_CONTENT.md`](docs/CAMPAIGN_CONTENT.md).
The read-only campaign lore browser is documented in
[`docs/CAMPAIGN_LORE.md`](docs/CAMPAIGN_LORE.md).
