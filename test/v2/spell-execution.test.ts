import { expect, it, vi } from 'vitest';
import { SpellExecutions, type SpellAttempt } from '../../src/ui/spell-execution';

function fixture(attack = true, damage = true) {
  const changed=vi.fn(), commit=vi.fn(async()=>{}), roll=vi.fn<SpellAttempt['roll']>(async()=>({kind:'submitted',summary:'Bandeja',totals:[]}));
  const attempt:SpellAttempt={campaignId:'campaign',characterId:'caster',spellId:'spell',attack,damage,roll,commit};
  const engine=new SpellExecutions(changed);
  return {engine,changed,commit,roll,attempt,start:()=>engine.perform('cast',attack?'attack':damage?'damage':'launch',()=>attempt)};
}

it('waits for each matching result, then commits once even if results are duplicated',async()=>{
  const s=fixture();await s.start();const attack=s.roll.mock.calls[0]![1];
  expect(s.commit).not.toHaveBeenCalled();expect(s.engine.state('cast')!.stage).toBe('waiting-attack');
  await s.engine.resolve('other',8);await s.engine.resolve(attack,NaN);
  expect(s.engine.state('cast')!.stage).toBe('waiting-attack');
  await s.engine.resolve(attack,8);
  expect(s.engine.state('cast')).toEqual({stage:'damage',canCancel:true});
  await s.engine.perform('cast','damage',()=>s.attempt);const damage=s.roll.mock.calls[1]![1];
  expect(s.commit).not.toHaveBeenCalled();await s.engine.resolve(damage,8);await s.engine.resolve(damage,8);
  expect(s.commit).toHaveBeenCalledTimes(1);expect(s.engine.state('cast')).toBeNull();
});

it.each([[true,false],[false,true]])('commits a single-part spell only after its result (%s, %s)',async(attack,damage)=>{
  const s=fixture(attack,damage);await s.start();expect(s.commit).not.toHaveBeenCalled();
  await s.engine.resolve(s.roll.mock.calls[0]![1],0);
  expect(s.commit).toHaveBeenCalledTimes(1);
});

it('commits a utility spell immediately without any dice',async()=>{
  const s=fixture(false,false);await s.start();expect(s.roll).not.toHaveBeenCalled();expect(s.commit).toHaveBeenCalledTimes(1);
});

it('records a miss only after the attack result, without rolling damage',async()=>{
  const s=fixture();await s.start();await expect(s.engine.perform('cast','cancel',()=>s.attempt)).rejects.toThrow();
  await s.engine.resolve(s.roll.mock.calls[0]![1],3);await s.engine.perform('cast','cancel',()=>s.attempt);
  expect(s.roll).toHaveBeenCalledTimes(1);expect(s.commit).toHaveBeenCalledTimes(1);
});

it('rejects duplicate clicks and another spell for the same character while awaiting dice',async()=>{
  const s=fixture();await s.start();await expect(s.start()).rejects.toThrow();
  await expect(s.engine.perform('other','attack',()=>({...s.attempt,spellId:'other'}))).rejects.toThrow('pendiente');
  expect(s.roll).toHaveBeenCalledTimes(1);expect(s.commit).not.toHaveBeenCalled();
});

it('keeps a failed final write retryable without repeating the dice',async()=>{
  const s=fixture(false,true);s.commit.mockRejectedValueOnce(new Error('Conflicto'));
  await s.start();await s.engine.resolve(s.roll.mock.calls[0]![1],9);
  expect(s.engine.state('cast')!.stage).toBe('commit');
  await s.engine.perform('cast','commit',()=>s.attempt);
  expect(s.commit).toHaveBeenCalledTimes(2);expect(s.roll).toHaveBeenCalledTimes(1);
});

it('restores a removed roll, ignores its late result, and accepts a new roll',async()=>{
  const s=fixture(false,true);await s.start();const old=s.roll.mock.calls[0]![1];
  s.engine.cancelTray(old);await s.engine.resolve(old,9);expect(s.commit).not.toHaveBeenCalled();
  await s.start();await s.engine.resolve(s.roll.mock.calls[1]![1],9);expect(s.commit).toHaveBeenCalledTimes(1);
});

it('does not spend for a malformed immediate result or for a result received after teardown',async()=>{
  const s=fixture(false,true);s.roll.mockResolvedValueOnce({kind:'rolled',summary:'Sin resultados',totals:[]});
  await s.start();expect(s.engine.state('cast')!.stage).toBe('damage');expect(s.commit).not.toHaveBeenCalled();
  await s.start();const key=s.roll.mock.calls[1]![1];s.engine.stop();await s.engine.resolve(key,4);
  expect(s.commit).not.toHaveBeenCalled();
});
