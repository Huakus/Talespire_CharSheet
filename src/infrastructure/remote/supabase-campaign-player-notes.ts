import type {SupabaseClient} from '@supabase/supabase-js';
import {z} from 'zod';
import {CampaignPlayerNoteSchema,PlayerNoteDraftSchema,PlayerNoteConflictError,type CampaignPlayerNotes,type PlayerNoteDraft} from '../../application/ports/campaign-player-notes';

const columns='id,campaign_id,title,content,revision,created_at,updated_at';
const rowSchema=z.object({id:z.string(),campaign_id:z.string(),title:z.string(),content:z.string(),revision:z.number(),created_at:z.string(),updated_at:z.string()});
const parse=(input:unknown)=>{const row=rowSchema.parse(input);return CampaignPlayerNoteSchema.parse({id:row.id,campaignId:row.campaign_id,title:row.title,content:row.content,revision:row.revision,createdAt:row.created_at,updatedAt:row.updated_at});};
function check(error:{message:string}|null):void{if(error)throw new Error(error.message);}

export class SupabaseCampaignPlayerNotes implements CampaignPlayerNotes {
  constructor(private client:SupabaseClient,private campaignId:string){z.string().uuid().parse(campaignId);}
  async list(offset=0){
    const start=Math.max(0,Math.trunc(offset));
    const result=await this.client.from('campaign_player_notes').select(columns).eq('campaign_id',this.campaignId).order('created_at',{ascending:false}).order('id').range(start,start+50);
    check(result.error);const notes=z.array(z.unknown()).parse(result.data).map(parse);
    return {notes:notes.slice(0,50),hasMore:notes.length>50};
  }
  async get(id:string){
    z.string().uuid().parse(id);
    const result=await this.client.from('campaign_player_notes').select(columns).eq('campaign_id',this.campaignId).eq('id',id).maybeSingle();
    check(result.error);return result.data?parse(result.data):null;
  }
  async save(id:string,input:PlayerNoteDraft,expectedRevision:number|null){
    z.string().uuid().parse(id);const draft=PlayerNoteDraftSchema.parse(input);
    if(expectedRevision!==null)z.number().int().positive().parse(expectedRevision);
    const table=this.client.from('campaign_player_notes');
    const result=expectedRevision===null
      ?await table.insert({id,campaign_id:this.campaignId,...draft}).select(columns).single()
      :await table.update(draft).eq('campaign_id',this.campaignId).eq('id',id).eq('revision',expectedRevision).select(columns).maybeSingle();
    if(result.error&&!(expectedRevision===null&&result.error.code==='23505'))check(result.error);
    if(result.data&&!result.error)return parse(result.data);
    // A retry after an acknowledgement was lost must not create or apply twice.
    const current=await this.get(id);
    if(current&&current.title===draft.title&&current.content===draft.content)return current;
    throw new PlayerNoteConflictError();
  }
  subscribe(changed:()=>void){
    const channel=this.client.channel('player-notes:'+this.campaignId+':'+crypto.randomUUID()).on('postgres_changes',{event:'*',schema:'public',table:'campaign_player_notes',filter:'campaign_id=eq.'+this.campaignId},changed).subscribe(status=>{if(status==='SUBSCRIBED')changed();});
    return ()=>{void this.client.removeChannel(channel);};
  }
}
