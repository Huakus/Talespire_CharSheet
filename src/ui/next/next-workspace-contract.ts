import type { CharacterSheetMode, CharacterSheetTab } from "../browser-app";
import type { ManualRollModeState } from "../character-play-controls";
import type { SpellCastFields } from '../spell-cast-controls';
import type { SpellExecutionState, SpellResolution } from '../spell-execution';

export interface NextWorkspaceRequest {
  characterId: string | null;
  tab: CharacterSheetTab;
  mode: CharacterSheetMode;
  purpose?: string;
  title: string;
  entityId?: string;
  gm?: boolean;
  manual?: ManualRollModeState | null;
  armed?: boolean;
}
export type NextDirectCommand =
  | {kind:'initiative'}
  | {kind:'equipment'; command:import('./next-equipment-runtime').EquipmentCommand}
  | {kind: 'action'; resolution: SpellResolution; hitOutcome?: 'hit' | 'critical' | 'natural-20'; phaseBlade?: boolean}
  | {kind: 'trait'}
  | {kind: 'spell'; resolution: SpellResolution; fields?: SpellCastFields}
  | {kind: 'prepare-spell'};
export interface NextDirectResult extends NextWorkspaceResult {
  message: string;
  pending: ('attack' | 'damage')[];
  spellState?: SpellExecutionState | null;
  actionState?: SpellExecutionState | null;
}
export interface NextSpellUpdate extends NextWorkspaceResult { entityId: string; state: SpellExecutionState | null; kind?: 'spell' | 'action'; }
export interface NextWorkspaceResult {
  message?: string;
  campaignId: string | null;
  characterId: string | null;
  manual: ManualRollModeState | null;
  armed: boolean;
}
export interface NextWorkspace {
  subscribeEquipmentUpdates?(listener:(update:import('./next-equipment-runtime').EquipmentUpdate)=>void):()=>void;
  subscribeSpellUpdates?(listener: (update: NextSpellUpdate) => void): () => void;
  perform(request: NextWorkspaceRequest, command: NextDirectCommand): Promise<NextDirectResult>;
  open(request: NextWorkspaceRequest, anchor?: HTMLElement): Promise<NextWorkspaceResult | null>;
  savePendingChanges(): Promise<boolean>;
  stop(): void;
}
