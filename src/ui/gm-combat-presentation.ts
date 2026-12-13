import type {Encounter} from '../domain/encounter/encounter-model';
import type {MonsterDefinition} from '../domain/monsters/monster-catalog';
import type {CharacterV2} from '../domain/character/character-v2';
import type {SpellDefinition} from '../domain/character/character-spell-model';

export interface GmCombatPresentation {
  beforeRender(root:HTMLElement):void;
  render(source:string,context:{campaignId:string|null;encounter:Encounter|null;message:{kind:'success'|'error';text:string}|null;monsters:ReadonlyMap<string,MonsterDefinition>;characters:Record<string,CharacterV2>;spells:readonly SpellDefinition[];spellLevel:(scope:string,monster:string,name:string)=>number|undefined}):string;
  bind(root:HTMLElement):void;
  decorate(root:ParentNode):void;
  hasPendingChanges(root:HTMLElement):boolean;
  stop():void;
}
