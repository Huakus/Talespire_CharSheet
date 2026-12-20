import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { CampaignAnswer, CampaignPrior } from "../../ui/chatgpt-campaign";

const source = z.object({ title: z.string().max(300), chapterNumber: z.number().int().positive().nullable() });
const row = z.object({
  id: z.string().uuid(), requester_label: z.string(), question: z.string(),
  status: z.enum(["pending","working","answered","rejected"]), answer: z.string().nullable(),
  sources: z.array(source), created_at: z.string(), claimed_at: z.string().nullable(), inbox:z.boolean(), reply_to:z.string().uuid().nullable().optional(),
});
const channel = z.object({active:z.boolean(),mine:z.boolean(),name:z.string().nullable(),
  waiting:z.boolean(),incoming:z.string().nullable(),incomingToken:z.string().uuid().nullable()});
const historyRow = row.pick({id:true,requester_label:true,question:true,sources:true}).extend({answer:z.string().nullable(),answered_at:z.string().nullable(),created_at:z.string().optional(),claimed_at:z.string().nullable().optional(), status:row.shape.status.optional(),archived_at:z.string().nullable().optional(),reply_to:z.string().uuid().nullable().optional(),prior_question:z.string().nullable().optional()});
const claimResult=z.object({claimed:z.literal(true),question:z.string().optional(),prior:z.object({question:z.string().min(1),answer:z.string().min(1)}).nullable()});
export type OracleClaim=boolean|{claimed:true;prior:CampaignPrior|null;question?:string|undefined};
export type OracleHistoryEntry=z.infer<typeof historyRow>;
export type OracleHistoryCursor={id:string;created_at?:string|undefined;answered_at?:string|null};
export type OracleHistoryPage={entries:OracleHistoryEntry[];next:OracleHistoryCursor|null};
export type OracleRequest = z.infer<typeof row>;
export type OracleChannel = z.infer<typeof channel>;
export type ChannelAction = "status"|"heartbeat"|"start"|"stop"|"transfer"|"decline";
export class OracleNoCanalizerError extends Error {
  constructor(){super("No hay nadie canalizando el Oráculo. La consulta no se envió.");}
}
export interface CampaignOracle {
  list(): Promise<OracleRequest[]>;
  history(before?:OracleHistoryCursor):Promise<OracleHistoryPage>;
  ask(label: string, question: string, replyTo?:string): Promise<void>;
  channel(action:ChannelAction,label?:string,candidate?:string):Promise<OracleChannel>;
  reject(id:string):Promise<boolean>;
  moderate?(id:string,action:"edit"|"archive"|"delete",question?:string):Promise<boolean>;
  claim(id: string, token: string): Promise<OracleClaim>;
  finish(id: string, token: string, answer: CampaignAnswer): Promise<boolean>;
  release(id: string, token: string): Promise<boolean>;
}
export function oracleUuid():string {
  const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]!&15)|64;bytes[8]=(bytes[8]!&63)|128;
  const hex=Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}
export class SupabaseCampaignOracle implements CampaignOracle {
  private readonly instance=oracleUuid();
  constructor(private readonly client: SupabaseClient, private readonly campaign: string) {}
  private async requests(action:string,args:Record<string,unknown>={}) {
    const {data,error}=await this.client.rpc("oracle_routed_requests",{p_campaign:this.campaign,p_client:this.instance,p_action:action,...args});
    if(error) throw new Error("No se pudo actualizar la bandeja del Oráculo.");
    return data;
  }
  async channel(action:ChannelAction,label?:string,candidate?:string) {
    const {data,error}=await this.client.rpc("oracle_channel",{p_campaign:this.campaign,p_client:this.instance,p_action:action,
      ...(label===undefined?{}:{p_label:label}),...(candidate===undefined?{}:{p_candidate:candidate})});
    if(error)throw new Error("No se pudo actualizar la canalización del Oráculo.");
    return channel.parse(data);
  }
  async list() { return z.array(row).parse(await this.requests("list")); }
  async history(before?:OracleHistoryCursor):Promise<OracleHistoryPage> {
    const {data,error}=await this.client.rpc("oracle_campaign_history",{p_campaign:this.campaign,
      ...(before?{p_before:before.created_at??before.answered_at,p_before_id:before.id}:{})});
    if(error)throw new Error("No se pudo cargar el historial del Oráculo.");
    const rows=z.array(historyRow).parse(data),entries=rows.slice(0,25),last=entries.at(-1);
    return {entries,next:rows.length>25&&last?{id:last.id,created_at:last.created_at,answered_at:last.answered_at}:null};
  }
  async ask(label:string,question:string,replyTo?:string) {
    const {error}=await this.client.rpc(replyTo?"oracle_ask_followup":"oracle_ask_shared",{p_campaign:this.campaign,p_label:label,p_question:question,...(replyTo?{p_parent:replyTo}:{})});
    if(error?.code==="OR001")throw new OracleNoCanalizerError();
    if(error)throw new Error("No se pudo enviar la consulta al Oráculo.");
  }
  async moderate(id:string,action:"edit"|"archive"|"delete",question?:string) {return await this.requests(action,{p_request:id,...(question===undefined?{}:{p_question:question})})===true;}
  async reject(id:string) {return await this.requests("reject",{p_request:id})===true;}
  async claim(id:string,token:string):Promise<OracleClaim> {
    const value=await this.requests("claim_with_context",{p_request:id,p_token:token});
    if(value===false)return false;
    const parsed=claimResult.safeParse(value);
    if(!parsed.success){await this.release(id,token);throw new Error("No se pudo leer el contexto de la pregunta.");}
    const prior=parsed.data.prior;
    if(prior&&(prior.question.length>600||prior.answer.length>5000)){
      await this.release(id,token);throw new Error("La respuesta anterior excede el tamaño admitido para una repregunta.");
    }
    return parsed.data;
  }
  async finish(id:string,token:string,answer:CampaignAnswer) {
    const sources=[...new Map(answer.sources.map(s=>[s.title+":"+s.chapterNumber,{title:s.title.slice(0,300),chapterNumber:s.chapterNumber}])).values()].slice(0,12);
    return await this.requests("finish",{p_request:id,p_token:token,p_answer:answer.text.slice(0,5000),p_sources:sources})===true;
  }
  async release(id:string,token:string) {return await this.requests("release",{p_request:id,p_token:token})===true;}
}
