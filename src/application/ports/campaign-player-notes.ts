import {z} from 'zod';

export const PlayerNoteDraftSchema=z.object({title:z.string().trim().min(1).max(120),content:z.string().max(20000).refine(value=>value.trim().length>0)}).strict();
export const CampaignPlayerNoteSchema=PlayerNoteDraftSchema.extend({id:z.string().uuid(),campaignId:z.string().uuid(),revision:z.number().int().positive(),createdAt:z.string().datetime({offset:true}),updatedAt:z.string().datetime({offset:true})});
export type PlayerNoteDraft=z.infer<typeof PlayerNoteDraftSchema>;
export type CampaignPlayerNote=z.infer<typeof CampaignPlayerNoteSchema>;
export class PlayerNoteConflictError extends Error {
  constructor(){super('Otra persona editó esta nota. Tu borrador se conserva; revisá la versión guardada antes de continuar.');}
}
/** Shared campaign content, independent of characters and private GM notes. */
export interface CampaignPlayerNotes {
  list(offset?:number):Promise<{notes:CampaignPlayerNote[];hasMore:boolean}>;
  get(id:string):Promise<CampaignPlayerNote|null>;
  save(id:string,draft:PlayerNoteDraft,expectedRevision:number|null):Promise<CampaignPlayerNote>;
  subscribe?(changed:()=>void):()=>void;
}
