release: 1.0.48 - improve Nueva performance, navigation and GM workflows

## Added
- Integrated operational GM combat and a dedicated monster catalog into Nueva, using shared commands, compact creature cards, persistent filters and native dice routing.
- Added direct spell learning and wizard spellbook copying with source selection, material costs, school discounts, scroll checks and retry-safe saves.
- Added session undo/redo and character history with conflict checks and atomic character transfers.
- Added reproducible runtime benchmarks and local filter timing diagnostics.

## Changed
- Made More expand the character navigation inline; secondary sections now use the main content area and preserve drafts and carts across navigation.
- Made editors inline and minimizable so players can browse and filter while saves are pending, while preserving write and dice guards.
- Displayed contextual available counts alongside unfiltered totals in all shared filter lists.
- Reused card nodes, projections and open filter editors; updated only the active list region and deferred deduplicated local preference writes.
- Precompiled the 456-spell runtime catalog, preserved aliases, deferred builder equipment resolution and cached unchanged validated campaign envelopes.
- Reused confirmed command snapshots to avoid redundant campaign reads.
- Reworked compact merchant trade and loot, retaining combined carts, commission, funds, stock, identification privacy and transaction checks.

## Fixed
- Preserved search fields, caret positions and text selections during filtering and catalog updates.
- Prevented completed operations from stealing focus and retained editors when their source cards are filtered out.
- Preserved unfinished secondary-page fields during campaign notifications and synchronized the character header after confirmed saves.
- Shared one GM controller across combat, monsters and tools, retaining drafts, creature controls and pending native results.

## Removed
- Removed automated merchant persuasion, intimidation, theft, assault and evidence planting, including their difficulty, reputation, suspicion, discounts, limits, dice handling and dedicated UI.
- Reduced active merchant configuration to six settings while retaining historical data compatibility without migrations.
- Removed native global-blob list preferences, unused TaleSpire icon/font requests, the character More hub and secondary-page back buttons.

## Documentation and distribution
- Bumped the Symbiote to 1.0.48 and regenerated the production build and mod.io package with current runtime assets and both interfaces.
- Updated the canonical offline prototype, regression coverage, performance evidence, README, redesign continuity and cumulative English release notes.
- Consolidated the existing local 1.0.47 release history for initiative, traits, progression and pets; their earlier implementations are already present in HEAD.
- Preserved per-role interface defaults, isolated local/public interop IDs and existing campaign data formats.

## Validation
- Verified 1,799 V2 cases across 193 files: 1,798 passed in the full run; the exhaustive Hunter case hit its existing 15-second timeout, then the entire unchanged Ranger test file passed in isolation.
- Passed TypeScript, production build, diff checks and archive integrity checks. See docs/v2/release-1.0.48-validation.json for details and the package SHA256.
- Real two-client and in-game visual validation remain pending; the existing large-chunk build warning remains.
