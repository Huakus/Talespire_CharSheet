# Release notes: 1.0.48 → 1.0.49

Version **1.0.49** · December 13, 2026.

Changes since the 1.0.48 release, focused on the GM interface and shared catalogs.

## Added

- Integrated GM Content directly into Nueva's main page, with dedicated Spells,
  Items and Merchants catalogs. Search, combinable filters, sorting priorities,
  favorites and contextual available/total counts use the shared list controls.
- Connected complete catalog editors and existing commands for creation, editing,
  cloning, equipment preparation and confirmed deletion. Rules are built when
  cards expand, and archived spell definitions remain read-only.
- Added direct navigation from a combat participant to its linked character sheet.

## Changed

- Made Nueva the default interface for both GMs and players. Explicit local
  choices remain valid and independent per role; Default now selects Nueva for
  GMs too. Traditional and emergency recovery remain available.
- Placed the GM's main section navigation above the character name selector.
  Character sections open the sheet directly and use the name dropdown to switch
  sheets. Combat and other GM sections do not show that character selector.
- Shared the player's compact card structure and styles across GM Content,
  Monsters and Combat: semantic colors, expandable identities, metadata and
  consistently aligned icon controls.
- Simplified combat details: association controls, creature editing and linked
  character-sheet access appear directly when a participant expands. Extra
  statistics and states move into that detail; expanding another participant
  closes the previous one. Native turn and order remain unchanged.
- Kept character HP, conditions and statistics read-only in combat. Creature HP,
  condition, initiative, check, action and spell commands retain their shared
  application behavior.

## Fixed

- Preserved search fields, focus, selection, filter preferences, open cards and
  equipment-preparation drafts during local catalog filtering and updates.
  Filter changes do not read or write campaign content.
- Reused one GM controller across combat and catalogs, retaining name/initiative
  drafts, shared command bindings and pending native dice results.
- Cleared stale section and character notices when navigating. The offline
  prototype no longer leaves an old condition notice such as “Ensordecido activada”
  beneath unrelated GM sections; its message history remains available.
- Aligned the offline prototype with direct character selection, read-only
  character conditions and single-participant combat expansion.

## Removed

- Removed the GM's global More menu and Checklist, Tables, Travel and Jump, the
  NPC generator, References and Google Docs from both interfaces, including
  dedicated forms, handlers, styles and checklist save/delete commands.
- Excluded retired checklist rows from remote catalog requests and active content
  projection. Historical payloads and campaign fields remain readable for
  existing archives, imports, exports and checksums; no data migration or
  deletion is required.
- Removed the combat Management tab, nested association disclosure and combat
  Defenses section. Monster catalog rules and character-specific More sections
  remain available.

## Documentation and distribution

- Bumped the Symbiote to 1.0.49 and regenerated the production build and mod.io
  package with the current runtime assets, both interfaces and the SVG license.
- Updated the canonical offline prototype, regression coverage and redesign
  continuity. Existing campaigns, saved interface choices, drafts and pending
  operations retain their protections. There are no database schema or RLS changes.
- Validation results and package integrity are recorded in
  [release-1.0.49-validation.json](release-1.0.49-validation.json).
- In-game visual review and testing with two real clients remain pending. The
  existing large-chunk build warning remains; this release does not claim a fix
  for TaleSpire's initial empty-board loading issue.
