import type {MonsterDefinition} from '../domain/monsters/monster-catalog';

export interface GmMonstersPresentation {
  beforeRender(root:HTMLElement):void;
  render(source:string,context:{campaignId:string|null;refresh:()=>void;monsters:readonly MonsterDefinition[];rollOptions:string;spells:readonly import('../domain/character/character-spell-model').SpellDefinition[];spellLevel:(monster:string,name:string)=>number|undefined;message:{kind:string;text:string}|null}):string;
  decorate(root:ParentNode):void;
  bind(root:HTMLElement):void;
  stop():void;
}
