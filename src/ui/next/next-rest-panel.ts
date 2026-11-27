import type { CampaignApplication } from '../../application/campaign/campaign-application';
import type { CampaignSnapshot } from '../../application/ports/campaign-repository';
import type { BrowserAppRuntime } from '../browser-app';
import type { NextWorkspaceRequest, NextWorkspaceResult } from './next-workspace-contract';
import { restPanel, previewRest, type RestPresentation } from './next-recovery';

/** Stages real dice results; one shared command commits the entire rest. */
export class NextRestPanel {
  private snapshot: CampaignSnapshot | null = null;
  private request: NextWorkspaceRequest | null = null;
  private state: RestPresentation = {rolls: []};
  private correlation: string | null = null;
  private task: Promise<void> | null = null;
  private stopped = false;
  private stops: Array<()=>void> = [];
  constructor(private root: HTMLElement, private application: CampaignApplication, private runtime: BrowserAppRuntime) {}
  private character() { return this.snapshot?.campaign.characters[this.request?.characterId ?? '']; }
  async open(request: NextWorkspaceRequest): Promise<void> {
    this.request=request;this.snapshot=await this.application.loadCampaign();
    if(!this.character())throw new Error('El personaje ya no está disponible.');
    if(this.stopped)return;
    this.root.addEventListener('click',this.onClick);
    const results=this.runtime.subscribeDiceResults?.(result=>{if(result.correlationId)this.resolve(result.correlationId,result.total);});
    const cancellations=this.runtime.subscribeDiceCancellations?.(id=>{
      if(id!==this.correlation)return;
      this.correlation=null;this.state.waiting=false;this.state.message='Tirada retirada. Podés volver a tirar el dado.';this.render();
    });
    const changes=this.runtime.subscribeCampaignChanges?.(()=>{void this.refresh();});
    for(const stop of [results,cancellations,changes])if(stop)this.stops.push(stop);
    this.render();
  }
  workspaceState(): NextWorkspaceResult {
    return {campaignId:this.snapshot?.campaign.id??null,characterId:this.request?.characterId??null,
      manual:this.request?.manual??null,armed:this.request?.armed??false,message:this.state.message??''};
  }
  private render(focus?:string): void {
    if(this.stopped)return;
    const character=this.character();
    this.root.innerHTML=`<section class="next-character-panel" data-next-rest-panel aria-busy="${!!this.state.busy}">${character?restPanel(character,this.state):'<p role="alert">El personaje ya no está disponible.</p>'}</section>`;
    if(character?.combat.hitPoints.current===0)for(const button of this.root.querySelectorAll<HTMLButtonElement>('button'))button.disabled=true;
    if(focus)this.root.querySelector<HTMLElement>(focus)?.focus({preventScroll:true});
  }
  private readonly onClick=(event:Event):void=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button');
    if(!button||button.disabled||this.state.busy||this.state.waiting)return;
    if(button.dataset.restChoice){
      if(this.state.rolls?.length)return;
      this.state={kind:button.dataset.restChoice === 'short-rest' ? 'short-rest' : 'long-rest',rolls:[]};this.render('[data-rest-complete]');
    }else if(button.hasAttribute('data-rest-back')){
      if(this.state.rolls?.length){this.state.message='Completá este descanso o descartá su preparación antes de cambiar.';this.render();return;}
      this.state={rolls:[]};this.render('[data-rest-choice]');
    }else if(button.hasAttribute('data-rest-discard')){
      this.task=this.discard();
    }else if(button.hasAttribute('data-rest-roll'))this.task=this.roll();
    else if(button.hasAttribute('data-rest-complete'))this.task=this.complete();
  };
  private async discard():Promise<void>{
    this.state.busy=true;this.render();
    try{const current=await this.application.loadCampaign();if(this.stopped)return;this.snapshot=current;this.state={rolls:[],message:'Preparación descartada sin aplicar cambios.'};}
    catch(error){this.state.busy=false;this.state.message=String(error);}
    this.render('[data-rest-choice]');
  }
  private async refresh():Promise<void>{
    if(this.stopped||this.state.busy)return;
    try{
      const current=await this.application.loadCampaign();if(this.stopped||this.state.busy)return;
      this.acceptCurrent(current);this.render();
    }catch{this.state.message='No se pudo actualizar la ficha. Reintentaremos al completar el descanso.';this.render();}
  }
  private acceptCurrent(current:CampaignSnapshot|null):boolean{
    const next=current?.campaign.characters[this.request?.characterId??''];
    if(current?.campaign.id!==this.snapshot?.campaign.id||JSON.stringify(next)!==JSON.stringify(this.character())){
      if(this.state.rolls?.length||this.state.waiting||this.state.kind){
        this.state.conflict=true;this.state.message='La ficha cambió durante la preparación. Revisá los cambios y descartá esta preparación antes de continuar.';return false;
      }
    }
    this.snapshot=current;return !!next;
  }
  private async roll():Promise<void>{
    if(this.state.kind!=='short-rest'||this.state.conflict||this.state.completed)return;
    const c=this.character()!,rolls=this.state.rolls??[];
    if(c.spellcasting.druid?.form||rolls.length>=c.combat.hitDice.remaining||previewRest(c,'short-rest',rolls).combat.hitPoints.current>=c.combat.hitPoints.maximum)return;
    const id=crypto.randomUUID();this.correlation=id;this.state.waiting=true;this.state.message='';this.render();
    try{
      const result=await this.runtime.diceRoller.roll({name:'Dado de Golpe · descanso corto',characterId:c.id,correlationId:id,expressions:[`1d${c.combat.hitDice.dieSize}`],mode:'normal'});
      if(result.kind==='rolled')this.resolve(id,result.totals[0]!);
    }catch(error){
      if(this.correlation!==id||this.stopped)return;
      this.correlation=null;this.state.waiting=false;this.state.message=error instanceof Error?error.message:String(error);this.render('[data-rest-roll]');
    }
  }
  private resolve(id:string,total:number):void{
    if(this.stopped||this.correlation!==id)return;
    this.correlation=null;this.state.waiting=false;
    if(!Number.isInteger(total)||total<1||total>this.character()!.combat.hitDice.dieSize){this.state.message='El resultado no corresponde al Dado de Golpe. Podés reintentar.';this.render('[data-rest-roll]');return;}
    this.state.rolls=[...(this.state.rolls??[]),total];this.render('[data-rest-complete]');
  }
  private async complete():Promise<void>{
    if(!this.state.kind||this.state.completed||this.state.conflict)return;
    this.state.busy=true;this.state.message='';this.render();
    try{
      const current=await this.application.loadCampaign();if(this.stopped)return;
      if(!this.acceptCurrent(current))return;
      const c=this.character()!;
      if(c.combat.hitPoints.current<=0)throw new Error('El personaje debe tener al menos 1 PG para completar el descanso.');
      const result=await this.application.applyCharacterResource({characterId:c.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:current!.checksum,
        action:this.state.kind==='short-rest'?{kind:'short-rest',hitDiceRolls:this.state.rolls??[]}:{kind:'long-rest'}});
      this.snapshot=result.snapshot;this.state={completed:true,rolls:[],message:'Descanso completado.'};
    }catch(error){this.state.message=`No se pudo confirmar el descanso: ${error instanceof Error?error.message:String(error)}. Conservamos los resultados para reintentar sin tirar otra vez.`;}
    finally{this.state.busy=false;this.render('[data-rest-back]');}
  }
  async savePendingChanges():Promise<boolean>{
    if(this.task)await this.task;
    if(this.state.waiting||this.state.rolls?.length){this.state.message='Completá el descanso o descartá su preparación antes de cerrar. Si hay dados en la bandeja, tiralos o retiralos primero.';this.render();return false;}
    return !this.state.busy;
  }
  stop():void{this.stopped=true;this.correlation=null;this.stops.splice(0).forEach(stop=>stop());this.root.removeEventListener('click',this.onClick);}
}
