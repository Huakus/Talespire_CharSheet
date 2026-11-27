import type { DiceRollResult } from '../application/ports/dice-roller';

export type SpellResolution = 'launch' | 'attack' | 'damage' | 'cancel' | 'commit';
export interface SpellExecutionState {
  stage: 'attack' | 'damage' | 'waiting-attack' | 'waiting-damage' | 'committing' | 'commit';
  canCancel: boolean;
  error?: string;
}
export interface ResolutionAttempt {
  campaignId: string;
  characterId: string;
  attack: boolean;
  damage: boolean;
  roll(kind: 'attack' | 'damage', correlationId: string): Promise<DiceRollResult | void>;
  commit(): Promise<void>;
}
export interface SpellAttempt extends ResolutionAttempt { spellId: string; }
interface Execution<T extends ResolutionAttempt> { attempt: T; state: SpellExecutionState; correlationId?: string; }

/** A tray submission is not a resolved roll. Only a matching final result commits cost. */
export class ResolutionExecutions<T extends ResolutionAttempt> {
  private readonly entries = new Map<string, Execution<T>>();
  private stopped = false;
  constructor(private readonly changed: (attempt: T, state: SpellExecutionState | null) => void, private readonly label = 'el conjuro') {}
  pending(characterId?:string):boolean { return [...this.entries.values()].some(entry=>!characterId||entry.attempt.characterId===characterId); }
  state(key: string): SpellExecutionState | null { return this.entries.get(key)?.state ?? null; }
  private publish(entry: Execution<T>): void { if (!this.stopped) this.changed(entry.attempt, {...entry.state}); }
  async perform(key: string, resolution: SpellResolution, create: () => T): Promise<void> {
    if (this.stopped) return;
    let entry = this.entries.get(key);
    if (!entry) {
      const attempt = create();
      if ([...this.entries.values()].some(other => other.attempt.campaignId === attempt.campaignId && other.attempt.characterId === attempt.characterId)) throw new Error(`Terminá ${this.label} pendiente antes de iniciar otro.`);
      const first = attempt.attack ? 'attack' : attempt.damage ? 'damage' : 'launch';
      if (resolution !== first) throw new Error('Esta parte no corresponde a la resolución.');
      entry = {attempt, state:{stage:attempt.attack ? 'attack' : 'damage', canCancel:false}};
      this.entries.set(key, entry);
      if (first === 'launch') { await this.commit(key, entry); return; }
    }
    if (resolution === 'commit' && entry.state.stage === 'commit' || resolution === 'cancel' && entry.state.stage === 'damage' && entry.state.canCancel) {
      await this.commit(key, entry); return;
    }
    if (resolution !== entry.state.stage || resolution !== 'attack' && resolution !== 'damage') throw new Error('Esperá el resultado de la tirada pendiente.');
    const correlationId = crypto.randomUUID();
    entry.correlationId = correlationId;
    entry.state = {stage:resolution === 'attack' ? 'waiting-attack' : 'waiting-damage', canCancel:entry.state.canCancel};
    this.publish(entry);
    try {
      const result = await entry.attempt.roll(resolution, correlationId);
      if (this.stopped || entry.correlationId !== correlationId) return;
      if (!result) throw new Error('No se pudo realizar la tirada.');
      if (result.kind === 'rolled') {
        if (!result.totals.length || !result.totals.every(Number.isFinite)) throw new Error('La tirada no devolvió un resultado válido.');
        await this.resolve(correlationId, result.totals[0]!);
      }
    } catch (error) {
      if (this.stopped || entry.correlationId !== correlationId) return;
      delete entry.correlationId;
      entry.state = {stage:resolution, canCancel:entry.state.canCancel, error:error instanceof Error ? error.message : String(error)};
      this.publish(entry);
    }
  }
  async resolve(correlationId: string, total: number): Promise<void> {
    if (this.stopped || !Number.isFinite(total)) return;
    const found = [...this.entries].find(([, entry]) => entry.correlationId === correlationId);
    if (!found) return;
    const [key, entry] = found, stage = entry.state.stage;
    if (stage !== 'waiting-attack' && stage !== 'waiting-damage') return;
    delete entry.correlationId;
    if (stage === 'waiting-attack' && entry.attempt.damage) {
      entry.state = {stage:'damage', canCancel:true}; this.publish(entry);
    } else await this.commit(key, entry);
  }
  cancelTray(correlationId: string): void {
    for (const entry of this.entries.values()) if (entry.correlationId === correlationId) {
      const stage = entry.state.stage === 'waiting-attack' ? 'attack' : 'damage';
      delete entry.correlationId;
      entry.state = {stage, canCancel:entry.state.canCancel, error:'Tirada retirada de la bandeja. Podés volver a tirarla.'};
      this.publish(entry);
    }
  }
  private async commit(key: string, entry: Execution<T>): Promise<void> {
    entry.state = {stage:'committing', canCancel:false}; this.publish(entry);
    try {
      await entry.attempt.commit();
      this.entries.delete(key);
      if (!this.stopped) this.changed(entry.attempt, null);
    } catch (error) {
      entry.state = {stage:'commit', canCancel:false, error:error instanceof Error ? error.message : String(error)};
      this.publish(entry);
    }
  }
  stop(): void { this.stopped = true; this.entries.clear(); }
}

/** Spell-specific metadata over the shared result-driven lifecycle. */
export class SpellExecutions extends ResolutionExecutions<SpellAttempt> {}
