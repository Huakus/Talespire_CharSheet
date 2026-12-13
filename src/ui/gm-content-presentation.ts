import type {CampaignContent} from '../domain/content/campaign-content';
import type {GmContentSection} from './gm-tools-panel';

/** Presentation only: editors and all catalog commands belong to GmToolsPanel. */
export interface GmContentPresentation {
  beforeRender(root:HTMLElement):void;
  render(context:{
    section:GmContentSection;campaignId:string|null;content:CampaignContent;
    editor:string|null;preparation:string;refresh:()=>void;
    actions:(key:string,preparationKey?:string)=>string;
    favorite:(key:string,value:boolean)=>string;
    bindCards:(scope:ParentNode)=>void;
    details:(entry:CampaignContent['spells'][number]|CampaignContent['equipment'][number])=>string;
  }):string;
  page(content:string,navigation:string,message:{kind:string;text:string}|null):string;
  bind(root:HTMLElement):void;
  flush():Promise<void>;
  stop():void;
}
