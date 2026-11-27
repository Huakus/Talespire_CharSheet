import {expect,it,vi} from 'vitest';
import {SupabaseCampaignPlayerNotes} from '../../src/infrastructure/remote/supabase-campaign-player-notes';
import {PlayerNoteConflictError} from '../../src/application/ports/campaign-player-notes';
import type {SupabaseClient} from '@supabase/supabase-js';
const campaign='11111111-1111-4111-8111-111111111111',id='22222222-2222-4222-8222-222222222222';
const row={id,campaign_id:campaign,title:'Título',content:'Contenido',revision:1,created_at:'2026-11-27T03:00:00+00:00',updated_at:'2026-11-27T03:00:00+00:00'};
function fixture(responses:Array<{data:unknown;error:{message:string;code?:string}|null}>){
 const chain:Record<string,ReturnType<typeof vi.fn>>={};for(const name of ['select','eq','order','insert','update'])chain[name]=vi.fn(()=>chain);
 for(const name of ['range','single','maybeSingle'])chain[name]=vi.fn(async()=>responses.shift());
 const from=vi.fn(()=>chain),store=new SupabaseCampaignPlayerNotes({from} as unknown as SupabaseClient,campaign);return {chain,from,store};
}
it('scopes listing and paging to the selected campaign',async()=>{
 const f=fixture([{data:Array.from({length:51},()=>row),error:null}]);const page=await f.store.list(50);
 expect(f.from).toHaveBeenCalledWith('campaign_player_notes');expect(f.chain.eq).toHaveBeenCalledWith('campaign_id',campaign);expect(f.chain.range).toHaveBeenCalledWith(50,100);expect(page.notes).toHaveLength(50);expect(page.hasMore).toBe(true);
});
it('inserts only editable fields and a stable client identity',async()=>{
 const f=fixture([{data:row,error:null}]);await f.store.save(id,{title:' Título ',content:'Contenido'},null);
 expect(f.chain.insert).toHaveBeenCalledWith({id,campaign_id:campaign,title:'Título',content:'Contenido'});
});
it('updates by revision without sending protected audit fields',async()=>{
 const f=fixture([{data:{...row,revision:2},error:null}]);await f.store.save(id,{title:row.title,content:row.content},1);
 expect(f.chain.update).toHaveBeenCalledWith({title:row.title,content:row.content});expect(f.chain.eq).toHaveBeenCalledWith('id',id);expect(f.chain.eq).toHaveBeenCalledWith('revision',1);
});
it('rejects stale edits while allowing acknowledgement-loss retries with identical saved text',async()=>{
 const f=fixture([{data:null,error:null},{data:{...row,content:'Cambio remoto',revision:2},error:null}]);await expect(f.store.save(id,{title:row.title,content:row.content},1)).rejects.toBeInstanceOf(PlayerNoteConflictError);
 const retry=fixture([{data:null,error:null},{data:{...row,revision:2},error:null}]);expect((await retry.store.save(id,{title:row.title,content:row.content},1)).revision).toBe(2);
 const create=fixture([{data:null,error:{code:'23505',message:'duplicate'}},{data:row,error:null}]);expect((await create.store.save(id,{title:row.title,content:row.content},null)).id).toBe(id);
});
it('does not treat permission errors as successful writes',async()=>{
 const f=fixture([{data:null,error:{code:'42501',message:'Access denied'}}]);await expect(f.store.save(id,{title:row.title,content:row.content},1)).rejects.toThrow('Access denied');expect(f.chain.maybeSingle).toHaveBeenCalledTimes(1);
});
