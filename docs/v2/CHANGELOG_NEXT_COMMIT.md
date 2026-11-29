# Next commit changelog

Prepared on November 28, 2026, from the 42 files staged against `HEAD`.
The staged release metadata advances the Symbiote from **1.0.45 to 1.0.46**.

## Added

### Traits and resources in Nueva

- Added dedicated **Traits and Resources** and **Progression** pages for players
  and the GM's character view, with navigation back to the character's More menu.
- Added searchable trait cards with collapsible rules, group labels, available
  uses, recovery timing, exhaustion indicators and active-effect controls.
- Added combinable trait filters for group, counters, availability, recovery and
  active effects. Search, filter selections and sorting priorities use the
  existing local preference storage, scoped by role and campaign.
- Connected resource use to shared application commands and the appropriate
  class-specific operations. Personal resources can recover one spent use, and
  trait effects can be activated or deactivated directly from the list.
- Added a dedicated group and trait editor with counter validation, recovery
  settings, ordering, effect descriptions and personal statistic adjustments.
  Adjustment choices include abilities, skills, initiative, saving throws,
  passives and combat statistics, with advantage/disadvantage controls.
- Preserved class-managed rules and counters as reference fields while allowing
  supported personal adjustments. Removing a personal trait or group requires
  explicit confirmation.

### Character progression

- Added a searchable, read-only level timeline using the shared progression
  projection: recorded choices, replacements, benefits, HP gains, acquired or
  improved traits, retired traits, spell access and additional studies.
- Added level jumping, expand/collapse controls, experience progress, loading
  and retry states, and an explanation for sheets without guided-creation history.
- Connected eligible advancement to the existing guided level-up flow. Daily
  resource spending and spell preparation remain separate from recorded history.

### Pets and companions

- Added a shared **Pets** section in Nueva and Tradicional. Create a named copy
  of an animal or monster from the campaign bestiary, or create a custom creature.
- Added editing for AC, maximum HP, initiative, speeds, ability scores, saves,
  skills, defenses, senses, languages and spellcasting. Traits, actions,
  reactions and legendary actions can be added, edited or removed without
  changing the bestiary definition.
- Added independent pet HP, temporary HP, conditions, ability checks, saves,
  initiative, attacks, damage/effect rolls and creature spell controls.
- Added compact pet selection, a shared HP/AC/initiative/speed strip, icon and
  modifier controls, accessible tooltips, and **Sheet**, **Actions**, **Traits**
  and **Magic** tabs with keyboard navigation. Health and management controls,
  full rules and advanced editor settings use disclosures to save space.
- Reused saving-throw indicators and damage-type colors for pet attacks and
  spells. Creature spell formulas, missing-data warnings and supported higher-level
  casting use the shared engine; spell costs and rule-based recharges remain manual.
- Stored pets in existing character extras, preserving source metadata and
  recognizing compatible older creature copies without a campaign schema change.

### Pet combat integration

- Added shared commands to deploy, withdraw and remove pets, bind or unbind
  miniatures, and apply HP, condition and initiative changes.
- Deployed pets appear as full creature combatants in the GM's combat view,
  including their copied actions, defenses and spells. Pet definition edits are
  directed to the owner's Pets section.
- Synchronized HP and conditions between the pet sheet and GM combat, including
  combat restoration and withdrawal. Recreated native queue entries retain the
  pet's saved state.
- Prevented duplicate deployment and conflicting miniature ownership. An existing
  unassigned native miniature can be merged with the pet's combat entry.
- Added combatant routing metadata to native dice requests and results. Pet
  initiative stays associated with its original combatant, encounter and epoch;
  stale results cannot replace an already assigned initiative. Failed result
  saves can be retried without rolling again.
- Allowed a living pet to act while its owner is unconscious. A pet at zero HP
  cannot roll, and its healing controls remain available.

## Changed and fixed

- Made initiative a direct roll from Nueva's sheet, using the existing shared
  command, projected bonuses, conditional dice, advantage/disadvantage, locked
  modes and armed inspiration. Removed the separate initiative panel and its
  request-list/manual-result controls.
- Preserved modes and inspiration when initiative submission fails, prevented
  repeated submissions while busy, and retained native result routing across
  navigation and character changes.
- Tracked unresolved initiative dice in Tradicional and cached workspace views.
  Interface switching waits for pending dice resolution or cancellation, including
  direct rolls made without opening a workspace panel.
- Made the summary's Traits section collapsible, with its local open/closed
  choice saved separately by role, campaign and character. Frequently used
  resources remain accessible outside the disclosure.
- Added compact resource headers that avoid repeating a trait's name in its card.
- Preserved invalid or conflicting trait and pet drafts across navigation and
  interface checks, with explicit reload controls for discarding conflicts.
- Preserved pet reading state, HP amounts, selected tabs and spell casting levels
  during panel updates. Damage rolls do not consume a temporary mode reserved for
  the next d20 roll.
- Kept trait and progression consultation available at zero HP while disabling
  character mutations. Cached panels and subscriptions are cleaned up on shutdown.
- Added scoped, responsive pet and character-page styles for compact layouts,
  both themes and touch controls, preserving separate interface style loading.

## Documentation and distribution

- Extended the single offline canonical prototype with synthetic trait/resource,
  progression and pet creation, editing, compact-sheet and combat flows, using
  the existing embedded official SVG icons and local tooltips.
- Updated the redesign plan, progress log and rollout notes with implementation
  details, validation results, limitations and concrete follow-up checks.
- Updated README links and Nueva's feature summary, added Spanish release notes
  for 1.0.45 to 1.0.46, and added the corresponding English release summary to
  the main changelog.
- The release notes also consolidate earlier work on action/spell/equipment
  workflows, list preferences, rest previews and Hit Dice, shared campaign notes,
  per-role interface defaults and TaleSpire initialization. Those entries document
  release history; their implementations are outside this staged source diff.
- Updated `manifest.json` to 1.0.46 and regenerated the production HTML entry
  point and Vite asset manifest.

## Regression coverage and validation

- Added or updated coverage for direct initiative, temporary and locked modes,
  inspiration, native result routing/cancellation and interface-switch guards.
- Covered trait filtering, resource commands, group/trait editing, validation,
  conflict retention, class-rule protection, progression history and level-up.
- Covered pet creation, persistence, editing, GM combat integration, HP/condition
  synchronization, miniature identity, native initiative retries, independent
  roll modes, keyboard controls, health disclosures and higher-level spell rolls.
- Extended offline prototype coverage for the new synthetic flows and icon controls.
- The latest targeted verification passed **173 tests in seven files** and
  TypeScript. The final prototype checks passed **39/39**, and the interface build
  check and `npm run build:v2 -- --emptyOutDir=false` passed after the final CSS
  adjustment. The existing large-chunk build warning remains.
- Visual review and a real two-client TaleSpire check remain pending; browser
  access was unavailable during the latest UI iteration.
