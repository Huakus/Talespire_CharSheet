# Release notes: 1.0.46 → 1.0.47

Version **1.0.47** · November 28, 2026.

## Direct initiative rolls

- Roll initiative directly from Nueva's sheet using the shared application
  command, projected initiative bonuses, conditional dice, advantage/disadvantage,
  locked roll modes and armed inspiration.
- The separate initiative section and manual result controls have been removed.
- Failed submissions preserve roll modes and inspiration. Repeated clicks are
  blocked while submitting, and native results remain associated with their
  original character and combat after navigation.
- Changing interfaces waits for unresolved initiative dice in cached views,
  including direct rolls made without opening another panel.

## Traits and resources

- Nueva has a dedicated Traits and Resources page for players and the GM's
  character view, with searchable cards and collapsible full rules.
- Cards show groups, available uses, recovery timing, exhausted resources and
  active effects. Resource use follows the existing shared and class-specific
  commands; personal resources support recovering one spent use.
- Combinable filters and sorting priorities use local preference storage.
- A dedicated editor manages groups, personal traits, counters, recovery,
  effects, ordering and personal statistic adjustments. Class-managed rules
  and counters retain their existing operations.
- Summary traits are collapsible, with the choice saved locally by role,
  campaign and character. Frequently used resources remain outside the fold.
- Invalid and conflicting drafts are preserved. Removal requires confirmation;
  explicit reload controls let users discard a conflicting draft.

## Progression

- Nueva has a searchable, read-only timeline of recorded level choices,
  replacements, benefits, HP gains, acquired or improved traits, retired traits,
  spell access and additional studies.
- Jump to a level, expand or collapse entries, review experience progress and
  start the existing guided advancement flow when eligible.
- Sheets without guided history show an explanation, and projection failures
  offer a retry. Daily resource use and preparation do not create level history.
- Traits and progression can be consulted at zero HP; character mutations remain
  restricted.

## Pets and companions

- Create a named pet from a campaign animal or monster, or create a custom
  creature. The pet is a separate copy and does not change the bestiary.
- Edit AC, maximum HP, initiative, speeds, ability scores, saves, skills,
  defenses, senses, languages and spellcasting. Add or change traits, actions,
  reactions and legendary actions over time.
- Nueva and Tradicional share a compact pet sheet: selector, HP/AC/initiative/
  speed strip, icon-and-modifier controls, accessible tooltips and Sheet,
  Actions, Traits and Magic tabs. Health controls, management, rules and advanced
  editor options unfold when needed.
- Pet dice, HP, temporary HP, conditions and temporary or locked roll modes are
  independent of the owner. Rolling damage does not consume a mode reserved for
  the next d20. A living pet can act while its owner is unconscious; healing
  remains accessible when the pet reaches zero HP.
- Attacks and spells reuse save indicators and damage-type colors. Creature
  spell formulas, warnings and supported higher-level casting use the shared
  engine; spell costs and rule-based recharges remain manual.
- Pets use existing character extras and recognize compatible older creature
  copies without a campaign schema migration.

## Pet combat integration

- Deploy pets into active combat as full creature combatants with their own
  actions, defenses and spells. Edit copied definitions from the owner's Pets
  section.
- HP and conditions synchronize between the pet sheet and GM combat, including
  restoration and withdrawal. Recreated native queue entries retain pet state.
- Miniature linking prevents conflicting ownership and duplicate combat entries;
  an existing unassigned native miniature can be merged with a deployed pet.
- Native initiative results carry the pet's combatant, encounter and epoch.
  Stale results cannot overwrite assigned initiative, and failed result saves
  can be retried without rolling again.
- Interface switching preserves drafts and waits for pending operations.

## Distribution and validation

- Updated the single offline canonical prototype with synthetic trait, resource,
  progression and compact pet flows, using embedded official SVG icons.
- Expanded behavior tests for shared commands, drafts, conflicts, native dice,
  miniature identity, keyboard navigation and pet spell controls.
- The mod.io package includes both interfaces, current dynamic modules and
  styles, this release's notes, the main changelog and the icon license.
- GM defaults to Tradicional and players to Nueva unless a local per-role
  choice is saved. The public communication channel remains unchanged.
- Visual review and a real two-client TaleSpire check remain pending. The known
  large-chunk production build warning remains.
