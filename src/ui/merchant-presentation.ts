import type {SymbiotePreferences} from './symbiote-preferences';

/** Presentation of shared, already-bound commerce controls; it never executes game commands. */
export interface MerchantPresentation {
  render(source:string,context:{key:string;shops:{name:string;npc:string}[];active:string|null;mode:'buy'|'sell'}):string;
  beforeRender(root:HTMLElement):void;
  bind(root:HTMLElement):void;
  flush():Promise<void>;
  stop():void;
}
export type MerchantPresentationFactory=(preferences:SymbiotePreferences,refresh:()=>void)=>MerchantPresentation;
