import type {CampaignApplication} from '../../application/campaign/campaign-application';
import type {CampaignSnapshot} from '../../application/ports/campaign-repository';
import type {CharacterV2} from '../../domain/character/character-v2';

interface Change {id: string; before: CharacterV2; after: CharacterV2;}
interface Entry {label: string; changes: Change[]; time: string;}
const labels: Record<string, string> = {
  editCharacter:'Editar ficha', advanceGuidedCharacter:'Subir de nivel',
  applyCharacterResource:'Cambiar recursos o condiciones', setTraitUsed:'Usar recurso', upsertTrait:'Editar rasgo',
  upsertCharacterAction:'Editar acción', removeCharacterAction:'Quitar acción', setCharacterActionSettings:'Ajustar acción',
  setSpellcastingProfile:'Editar magia', upsertCharacterSpell:'Editar conjuro', removeCharacterSpell:'Quitar conjuro',
};
// These workflows also change NPC content, miniature links or encounter state.
// Restoring only the character would reverse just one side of the operation.
const externalEffects = new Set(['restoreCharacterState','restoreCharacterStates','linkCharacterMiniature','recordCharacterInitiative','administerCharacter']);
function snapshotResult(value: unknown): CampaignSnapshot | null {
  if (!value || typeof value !== 'object') return null;
  const result = 'snapshot' in value ? value.snapshot : value;
  return result && typeof result === 'object' && 'campaign' in result && 'checksum' in result ? result as CampaignSnapshot : null;
}
/** Revisions advance on undo too; compare the saved game state rather than its clock. */
function state(character: CharacterV2): string {
  const {revision: _revision, metadata, ...rest} = character;
  const {updatedAt: _updatedAt, ...stableMetadata} = metadata;
  return JSON.stringify({...rest, metadata: stableMetadata});
}

/** Session-local history around the same application used by every Nueva editor.
 * Recording reuses command snapshots: it never adds a storage read to a save. */
export class NextSessionHistory {
  readonly application: CampaignApplication;
  private current: CampaignSnapshot | null = null;
  private undo: Entry[] = [];
  private redo: Entry[] = [];
  private log: {characterIds: string[]; label: string; time: string}[] = [];
  private listeners = new Set<()=>void>();
  private working = false;

  constructor(private readonly source: CampaignApplication) {
    this.application = new Proxy(source, {get: (owner, key) => {
      const method = Reflect.get(owner, key, owner) as unknown;
      if (typeof method !== 'function') return method;
      return async (...args: unknown[]) => {
        const command = args[0] as {expectedCampaignChecksum?: string; characterId?: string; sourceCharacterId?: string; targetCharacterId?: string} | undefined;
        const before = command?.expectedCampaignChecksum === this.current?.checksum ? this.current : null;
        const result: unknown = await Reflect.apply(method, owner, args);
        const snapshot = snapshotResult(result);
        if (snapshot) {
          if (key !== 'loadCampaign' && !externalEffects.has(String(key)) && before) this.record(before, snapshot, String(key), [command?.characterId,command?.sourceCharacterId,command?.targetCharacterId]);
          this.observe(snapshot);
        }
        return result;
      };
    }});
  }
  subscribe(listener: ()=>void): ()=>void {this.listeners.add(listener); return ()=>this.listeners.delete(listener);}
  private notify(): void {for (const listener of this.listeners) {try {listener();} catch { /* Presentation must not turn a confirmed save into a retry. */ }}}
  observe(snapshot: CampaignSnapshot | null): void {
    if(snapshot&&this.current?.campaign.id===snapshot.campaign.id&&snapshot.campaign.revision<this.current.campaign.revision)return;
    if (this.current && this.current.campaign.id !== snapshot?.campaign.id) {this.undo=[]; this.redo=[]; this.log=[];}
    this.current=snapshot;
  }
  private record(before: CampaignSnapshot, after: CampaignSnapshot, method: string, affected: (string|undefined)[]): void {
    if (before.campaign.id !== after.campaign.id) return;
    const previous=before.campaign.characters, next=after.campaign.characters;
    // Creation/deletion are administrative operations, not reversible character edits.
    if (Object.keys(previous).some(id=>!next[id]) || Object.keys(next).some(id=>!previous[id])) return;
    // A merge may contain another client's edits to the same character. Never
    // offer to reverse that combined state as if it were only our command.
    if(affected.some(id=>id&&previous[id]&&next[id]&&next[id].revision!==previous[id].revision&&next[id].revision!==previous[id].revision+1))return;
    const changes=Object.values(next).filter(character=>affected.includes(character.id)).flatMap(character=>{
      const old=previous[character.id]!;
      return old.revision !== character.revision && state(old) !== state(character)
        ? [{id:character.id, before:structuredClone(old), after:structuredClone(character)}] : [];
    });
    if (!changes.length) return;
    const label=labels[method] ?? (/spell|wizard|sorcer|cleric|bard|druid|warlock/i.test(method)?'Cambiar conjuros o magia':/inventory|equipment|item|transfer|currency/i.test(method)?'Cambiar equipo o monedas':/rest/i.test(method)?'Descanso':'Actualizar personaje');
    const entry={label, changes, time:new Date().toISOString()};
    this.undo.push(entry); if(this.undo.length>30)this.undo.shift(); this.redo=[];
    this.append(entry,label); this.notify();
  }
  private append(entry: Entry, label: string): void {
    this.log.push({characterIds:entry.changes.map(change=>change.id),label,time:new Date().toISOString()});
    if(this.log.length>100)this.log.shift();
  }
  view(characterId: string) {
    const last=(entries: Entry[])=>[...entries].reverse().find(entry=>entry.changes.some(change=>change.id===characterId));
    return {undo:last(this.undo)?.label, redo:last(this.redo)?.label, busy:this.working,
      entries:this.log.filter(entry=>entry.characterIds.includes(characterId)).slice().reverse()};
  }
  async perform(kind: 'undo'|'redo', characterId: string): Promise<CampaignSnapshot> {
    if (this.working) throw new Error('Esperá a que termine el cambio de historial.');
    const from=kind==='undo'?this.undo:this.redo, to=kind==='undo'?this.redo:this.undo;
    const entry=[...from].reverse().find(entry=>entry.changes.some(change=>change.id===characterId));
    if(!entry)throw new Error('No hay acciones para '+(kind==='undo'?'deshacer.':'rehacer.'));
    this.working=true;this.notify();
    try {
      const current=await this.source.loadCampaign();
      if(!current || current.campaign.id!==this.current?.campaign.id)throw new Error('La campaña cambió. Volvé a abrir el historial.');
      const characters=entry.changes.map(change=>{
        const character=current.campaign.characters[change.id];
        if(!character || state(character)!==state(kind==='undo'?change.after:change.before))
          throw new Error('La ficha cambió después de esta acción. No se reemplazaron los cambios posteriores.');
        return {characterId:change.id, expectedCharacterRevision:character.revision, character:kind==='undo'?change.before:change.after};
      });
      const saved=await this.source.restoreCharacterStates({expectedCampaignChecksum:current.checksum,characters});
      from.splice(from.indexOf(entry),1);to.push(entry);this.observe(saved);
      this.append(entry,`${kind==='undo'?'Deshacer':'Rehacer'}: ${entry.label}`);
      return saved;
    } finally {this.working=false;this.notify();}
  }
}
