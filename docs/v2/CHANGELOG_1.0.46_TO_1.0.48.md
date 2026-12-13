# Release notes: 1.0.46 → 1.0.48

Version **1.0.48** · December 13, 2026.

This document consolidates the local 1.0.47 release and the current 1.0.48
changes. The 1.0.47 features are documented in
[their original release notes](CHANGELOG_1.0.46_TO_1.0.47.md); several of their
implementations were already committed before this release's pending changes.

## Added

- Integrated operational GM combat into Nueva's main page, with turn controls,
  combatant cards, HP, conditions, initiative, checks, saves, actions, spells,
  defenses and management through shared commands.
- Added a dedicated GM Monsters section with compact profiles, search,
  combinable filters, contextual counts, favorites and sorting priorities.
  Creation, editing, cloning and confirmed deletion reuse the shared catalog
  controller. Filters and reading state remain local to the client.
- Added direct **Learn Spells** access. Wizards copy eligible spells into their
  books from another text, their own notation or a scroll, using existing
  material costs, time, school discounts, book-access checks and scroll checks.
  Failed saves retain the selection for retry; preparation remains separate.
  Other characters retain manual spell learning through the shared command.
- Added character session undo, redo and history for supported confirmed
  application commands. History retains up to 30 operations and 100 log entries,
  rejects conflicting later changes and restores character transfers atomically.
  It does not partially undo NPC trade, miniature links or initiative, and is
  cleared when the application reloads.
- Added reproducible synthetic runtime benchmarks and local filter timing
  diagnostics without recording character data or sending telemetry.

## Changed

- **More** expands additional character section buttons below the existing menu.
  Selecting a section collapses the list; Escape closes it. Traits, Progression,
  Character Notes, Pets, Extras, Merchants, Edit Sheet and Campaign use the same
  main content area as Actions, Spells and Equipment. Player and GM character
  navigation share this behavior.
- Cached visited secondary sections by campaign and character to retain drafts,
  carts and controls across navigation. Clean cached pages adopt newer campaign
  snapshots; unfinished fields are preserved. Stale asynchronous mounts cannot
  replace the user's newer section selection.
- Made operation editors inline and minimizable. Players can browse, filter and
  consult another character while a save is pending. Conflicting writes,
  unresolved dice and interface changes retain their existing protections.
- Reused confirmed command snapshots instead of rereading the campaign after
  every operation or reloading the catalog when a character editor closes.
- Showed filter options as **available (total)**. The available count applies the
  search and every other criterion, excluding the option's own criterion. The
  original unfiltered total remains in parentheses. This behavior is shared by
  character, monster and merchant lists.
- Updated only the active list region during filtering. Reused card nodes,
  rendered rules and character projections; built only the open filter editor;
  deferred local preference writes and skipped identical values.
- Moved list preferences to WebView-local storage, preserving existing keys and
  role/campaign scopes without reading or writing TaleSpire's native global blob.
- Precompiled all 456 spell definitions and their aliases into the runtime
  catalog. The build regenerates it from the retained source recipe, avoiding
  duplicate source/translation processing at startup.
- Deferred canonical builder equipment resolution until an entry is requested.
  Reused unchanged validated campaign envelopes with bounded text caches while
  returning independent mutable snapshots. Changed data still goes through
  validation and checksum checks; writes retain conflict verification.
- Reworked merchant trade and loot with compact cards, public item details,
  separate buy/sell selections, combined cart review, configured commission,
  projected balances and weight. Remote stock updates clamp quantities;
  unidentified item secrets stay outside cards, searches and filter options.
- Reduced active merchant configuration to interaction availability, barter,
  loot, commission, funds and NPC state. Loot has a direct **Collect Items** action
  and retains its existing permission and unconscious/dead NPC requirements.
- Retained Tradicional for GMs and Nueva for players by default, independent
  saved interface choices per role, shared game commands and existing campaign
  data formats.

## Fixed

- Preserved search input nodes, caret positions and selection direction while
  filtering with an editor open or receiving catalog updates.
- Prevented completed asynchronous operations and editor closure from stealing
  focus from a newer user interaction, including fields inside Shadow DOM.
- Kept an inline editor and its exact draft when its source card is filtered out.
- Updated the character header after confirmed saves from a secondary section
  without replacing unfinished fields during campaign notifications.
- Shared one GM controller between combat, monsters and administrative panels,
  retaining pending native dice, drafts and combatant state while navigating.

## Removed

- Removed automated merchant persuasion, intimidation, theft, assault and
  evidence planting in both interfaces. These interactions are resolved through
  roleplay.
- Removed their dedicated difficulty calculations, defenses, reputation,
  suspicion, automatic discounts, quantity/weight limits, prepared attempts,
  native dice orchestration, controls and styles.
- Retained legacy merchant fields only where needed to read historical content
  and preserve character serialization/checksums. They no longer implement game
  rules; no campaign migration or database change is required.
- Removed unused TaleSpire native icon/font requests, the native global-blob
  list-preference adapter, the character More hub and secondary-page back buttons.

## Earlier local 1.0.47 features included

- Direct sheet initiative with shared bonuses, roll modes, inspiration and
  correlated native results.
- Dedicated Traits and Resources and read-only Progression pages, personal trait
  editing, collapsible summary traits and guarded drafts.
- Shared compact pets in both interfaces, editable creature copies, independent
  health/conditions/dice and synchronized GM combat integration.

## Documentation, distribution and validation

- Updated the single self-contained offline prototype, embedded icon controls,
  redesign plan, progress and rollout documents, README and main changelog.
- Generated the 1.0.48 production build and mod.io ZIP using only assets listed
  in the current Vite manifest, including both interfaces, dynamic modules,
  styles, release notes and the icon license. Historical locked build files
  remain outside the package.
- Preserved the local Code installation's isolated interop ID and the public
  package's existing communication channel.
- Detailed validation and archive checks are recorded in
  [release-1.0.48-validation.json](release-1.0.48-validation.json).
- Synthetic timings do not measure TaleSpire rendering or native/network latency.
  Real two-client and visual validation remain pending. The initial empty-board
  campaign-load issue has no confirmed fix in this release. The existing warning
  about production chunks larger than 500 kB remains.
