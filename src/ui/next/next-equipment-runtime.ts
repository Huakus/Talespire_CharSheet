import {normalizeEquipmentDefinition} from '../../domain/equipment/equipment-catalog';
import {playSpellCatalog} from '../localized-spells';
import {createRandomId} from '../../shared/id';
import {equipmentChannelChoices} from '../../domain/equipment/equipment-channel-divinity';
import {SpellDefinitionSchema} from '../../domain/character/character-spell-model';
import {projectSpellDamageExpression} from '../../domain/character/character-projection';
import type {CampaignApplication} from '../../application/campaign/campaign-application';
import type {CharacterV2} from '../../domain/character/character-v2';
import type {CharacterInventoryItemV2} from '../../domain/character/character-inventory-model';
import type {BrowserAppRuntime} from '../browser-app';
import {assertItemIdentified} from '../../domain/equipment/equipment-identification';
import {equipmentBearerIssue,inventoryEquipmentDefinition} from '../../domain/equipment/equipment-live';
import {inventoryHealingExpression} from '../../domain/equipment/equipment-healing';
import {equipmentLastChargeRule} from '../../domain/equipment/equipment-last-charge';
import {equipmentConsumableRule,equipmentImprovisedRangedAttack,type EquipmentConsumableAction} from '../../domain/equipment/equipment-consumables';
import {projectCharacterStatistics} from '../../domain/character/character-projection';
import {equipmentClassResourceIssue} from '../../domain/equipment/equipment-class-resources';
import {coreFeatureIssue} from '../../domain/equipment/equipment-lucent-core';
import type {EquipmentRecoveryEvent} from '../../domain/equipment/equipment-resource-runtime';

export interface EquipmentCommand {
  operation:'equip'|'attune'|'use'|'feature'|'deactivate'|'next'|'cancel'|'last-charge'|'recover'|'food'|'unpack'|'study'|'flight'|'spend'|'consume'|'consumable'|'discard'|'effect'|'core'|'channel'|'stored'|'store'|'ongoing';
  effectAction?:'damage'|'end-turn'|'extinguish'|'concentration'; spellName?:string; slotAbility?:'intelligence'|'wisdom'|'charisma'; attackBonus?:number; saveDc?:number; abilityModifier?:number;
  core?:'configure'|'wear'|'recover'|'repair'|'elapsed'|'end'; resonance?:'green'|'blue'|'violet'; crystal?:boolean; materials?:boolean; rounds?:number; channel?:string; target?:string; storedId?:string;
  featureId?:string; targetCharacterId?:string; amount?:number; slotLevel?:number;
  day?:number; hours?:number; altitude?:number; seconds?:number;
  event?:EquipmentRecoveryEvent; confirmed?:boolean; delivery?:'throw'|'splash'; distance?:number;
  mode?:'normal'|'advantage'|'disadvantage'; flight?:'start'|'land'|'elapsed'|'altitude';
}
export interface EquipmentExecutionState {
  stage:'ready'|'waiting'|'committing'|'commit'; label:string; tone:'attack'|'damage'|'healing'|'use';
  canCancel:boolean; canDiscard?:boolean; featureId?:string|undefined; error?:string;
}
export interface EquipmentUpdate {campaignId:string;characterId:string;itemId:string;state:EquipmentExecutionState|null;message:string;}
interface Step {label:string;expression:string;tone:EquipmentExecutionState['tone'];mode?:'normal'|'advantage'|'disadvantage'|undefined;}
interface Attempt {campaignId:string;characterId:string;itemId:string;command:EquipmentCommand;fingerprint:string;targetFingerprint?:string|undefined;steps:Step[];values:number[];index:number;state:EquipmentExecutionState;correlation?:string;conflicted?:boolean;}
export function equipmentUseIssue(c:CharacterV2,item:CharacterInventoryItemV2,featureId?:string):string {
  if(item.identification?.identified===false)return 'El GM debe identificar el objeto antes de usarlo.';
  if(!item.quantity)return 'No quedan unidades.';
  if(item.rules?.lastChargePending)return 'Resolvé la consecuencia de la última carga.';
  if(c.combat.hitPoints.current<=0||c.combat.conditions.some(s=>['dead','unconscious','incapacitated','stunned','paralyzed','petrified'].includes(s.key)))return 'El personaje no puede actuar.';
  const feature=item.features.find(f=>f.id===featureId),cap=inventoryEquipmentDefinition(item)?.capabilities.find(f=>f.id===featureId);
  if(!item.equipped&&!item.consumable&&cap?.requirements.presence!=='possessed')return 'Equipá el objeto para usarlo.';
  if(item.requiresAttunement&&!item.attuned)return 'Sintonizá el objeto para usarlo.';
  const issue=equipmentBearerIssue(c,item,featureId)||equipmentClassResourceIssue(c,item,featureId??'')||coreFeatureIssue(item,featureId??'');
  if(issue)return issue;
  if(feature?.uses&&feature.uses.current<1)return 'No quedan usos de esta capacidad.';
  if(feature?.chargeCost&&(item.charges?.current??0)<feature.chargeCost)return `Se necesitan ${feature.chargeCost} cargas.`;
  return '';
}
/** Shared by equipment cards and item capabilities in Actions. Costs commit only after real results. */
export class NextEquipmentRuntime {
  private attempts=new Map<string,Attempt>();
  private stops:(()=>void)[]=[];
  private stopped=false;
  constructor(private application:CampaignApplication,private runtime:BrowserAppRuntime,private changed:(update:EquipmentUpdate)=>void){
    const results=runtime.subscribeDiceResults?.(r=>{if(r.correlationId)void this.resolve(r.correlationId,r.total);});if(results)this.stops.push(results);
    const cancellations=runtime.subscribeDiceCancellations?.(id=>{for(const a of this.attempts.values())if(a.correlation===id){delete a.correlation;a.state={...a.state,stage:'ready',canDiscard:a.values.length===0,error:'Tirada retirada. Podés reintentar.'};this.publish(a);}});if(cancellations)this.stops.push(cancellations);
  }
  pending(characterId?:string):boolean{return [...this.attempts.values()].some(a=>!characterId||a.characterId===characterId);}
  private key(characterId:string,itemId:string){return characterId+':'+itemId;}
  private publish(a:Attempt,message=a.state.error??''){if(!this.stopped)this.changed({campaignId:a.campaignId,characterId:a.characterId,itemId:a.itemId,state:{...a.state},message});}
  private effectItem(id:string,name:string):CharacterInventoryItemV2{return {...normalizeEquipmentDefinition({name}),id,quantity:1,group:'effects',order:0};}
  private conflict(a:Attempt,message:string):never{a.conflicted=true;throw new Error(message);}
  private async current(a:Attempt){const snapshot=await this.application.loadCampaign();if(snapshot?.campaign.id!==a.campaignId)this.conflict(a,'La campaña cambió.');const c=snapshot.campaign.characters[a.characterId],effect=c?.equipmentEffects.find(e=>e.id===a.itemId),item=a.command.operation==='ongoing'&&effect?this.effectItem(effect.id,effect.sourceName):c?.inventory.find(i=>i.id===a.itemId);if(!c||!item)this.conflict(a,'El objeto ya no está disponible.');if(JSON.stringify(a.command.operation==='ongoing'?effect:item)!==a.fingerprint)this.conflict(a,'El objeto cambió mientras se resolvía. Conservamos los resultados; revisá el objeto y descartá la resolución si ya no corresponde.');return {snapshot,c,item};}
  async perform(characterId:string,itemId:string,command:EquipmentCommand):Promise<string>{
    if(this.stopped)throw new Error('La interfaz se cerró.');
    const key=this.key(characterId,itemId),existing=this.attempts.get(key);
    if(existing){
      if(command.operation==='discard'&&existing.state.error&&existing.state.canDiscard){this.attempts.delete(key);this.changed({campaignId:existing.campaignId,characterId,itemId,state:null,message:'Resolución descartada sin aplicar efectos ni costes.'});return '';}

      if(command.operation==='next'&&existing.state.stage==='commit'){await this.commit(existing);return '';}
      if(command.operation==='cancel'&&existing.state.stage==='ready'&&existing.state.canCancel){existing.index=existing.steps.length;await this.commit(existing);return '';}
      if(command.operation!=='next'||existing.state.stage!=='ready')throw new Error('Terminá primero el uso pendiente del objeto.');
      await this.roll(existing);return '';
    }
    if(this.pending(characterId))throw new Error('Terminá el otro objeto pendiente antes de continuar.');
    const snapshot=await this.application.loadCampaign(),c=snapshot?.campaign.characters[characterId],effect=c?.equipmentEffects.find(e=>e.id===itemId),item=command.operation==='ongoing'&&effect?this.effectItem(effect.id,effect.sourceName):c?.inventory.find(i=>i.id===itemId);
    if(!snapshot||!c||!item)throw new Error('El objeto ya no está disponible.');
    assertItemIdentified(item);
    const base={characterId,itemId,expectedCharacterRevision:c.revision,expectedCampaignChecksum:snapshot.checksum};
    if(c.combat.hitPoints.current<=0&&command.operation!=='ongoing')throw new Error('El personaje no puede actuar.');
    if(command.operation==='store'){const definition=playSpellCatalog((await this.runtime.loadCustomContent?.())?.spells??[]).find(s=>s.name===command.spellName);if(!definition)throw new Error('Elegí un conjuro existente del catálogo.');await this.application.storeEquipmentSpell({...base,spell:{id:await createRandomId('spl'),definition,slotLevel:command.slotLevel!,ability:command.slotAbility!,saveDc:command.saveDc!,attackBonus:command.attackBonus!,abilityModifier:command.abilityModifier!,expenditureConfirmed:command.confirmed===true}});return 'Conjuro almacenado; no se gasta otro espacio.';}
    if(command.operation==='equip'){await this.application.setInventoryItemEquipped({...base,value:!item.equipped});return 'Equipo actualizado.';}
    if(command.operation==='attune'){await this.application.setInventoryItemAttuned({...base,value:!item.attuned});return 'Sintonización actualizada.';}
    if(command.operation==='effect'){if(!item.effect.active){const issue=equipmentUseIssue(c,item);if(issue)throw new Error(issue);}await this.application.upsertInventoryItem({...base,item:{...item,effect:{...item.effect,active:!item.effect.active}}});return 'Efecto actualizado.';}
    if(command.operation==='channel'){const choice=equipmentChannelChoices(c).find(choice=>choice.key===command.channel);if(!choice||!command.confirmed)throw new Error('Elegí un poder y confirmá sus requisitos.');const classBase={characterId:c.id,operationId:await createRandomId('class'),expectedCharacterRevision:c.revision,expectedCampaignChecksum:snapshot.checksum};if(choice.classKey==='cleric')await this.application.clericAction({...classBase,action:{kind:'channel',key:choice.key,channelItemId:item.id}});else await this.application.martialAction({...classBase,action:{kind:'feature',key:choice.key,channelItemId:item.id,requirementsConfirmed:true,target:command.target??''}});return 'Uso del amuleto registrado; usos de clase conservados.';}
    if(command.operation==='deactivate'){await this.application.setInventoryFeatureActive({...base,featureId:command.featureId!,value:false});return 'Capacidad desactivada.';}
    if(command.operation==='food'){await this.application.eatInventoryFood({...base,day:command.day!});return 'Ración consumida.';}
    if(command.operation==='study'){await this.application.studyInventoryBook({...base,day:command.day!,hours:command.hours!});return 'Estudio registrado.';}
    if(command.operation==='flight'){const action=command.flight==='start'||command.flight==='altitude'?{kind:command.flight,altitudeFeet:command.altitude!}:command.flight==='elapsed'?{kind:'elapsed' as const,seconds:command.seconds!}:{kind:'land' as const};await this.application.equipmentFlightAction({...base,action});return 'Vuelo actualizado.';}
    if(command.operation==='unpack'){await this.application.unpackInventoryPack({...base,catalog:(await this.runtime.loadCustomContent?.())?.equipment??[]});return 'Paquete desembalado.';}
    const feature=item.features.find(f=>f.id===command.featureId);
    if(['feature','use','consumable','spend','consume'].includes(command.operation)){
      const issue=equipmentUseIssue(c,item,command.featureId);if(issue)throw new Error(issue);
    }
    if(command.operation==='feature'&&!feature)throw new Error('La capacidad ya no existe.');
    if(command.operation==='feature'&&c.spellcasting.spells.some(s=>s.casting?.kind==='item'&&s.casting.source===`inventory:${item.id}:${feature!.id}`))throw new Error('Usá el control del conjuro para resolverlo y registrar su único coste.');
    const steps:Step[]=[];
    if(command.operation==='ongoing'){
      const kind=command.effectAction!;if(!effect)throw new Error('El efecto ya terminó.');
      if(kind==='damage')steps.push({label:'Daño del turno',expression:effect.kind==='potion-poison'?`${effect.dice}d6`:'1d4',tone:'damage'});
      else if(kind==='concentration'||kind==='end-turn'&&effect.kind==='potion-poison')steps.push({label:'Salvación de Constitución',expression:`1d20${projectCharacterStatistics(c).savingThrows.constitution>=0?'+':''}${projectCharacterStatistics(c).savingThrows.constitution}`,tone:'use',mode:command.mode});
      else if(kind==='extinguish'){const bonus=Math.floor((c.abilities.dexterity-10)/2);steps.push({label:'Extinguir fuego',expression:`1d20${bonus>=0?'+':''}${bonus}`,tone:'use',mode:command.mode});}
    }else if(command.operation==='stored'){
      const stored=item.rules?.storage?.spells.find(spell=>spell.id===command.storedId);if(!stored)throw new Error('El conjuro ya no está almacenado.');const issue=equipmentUseIssue(c,item);if(issue)throw new Error(issue);const definition=SpellDefinitionSchema.parse(stored.definition);if(definition.attackType==='attack')steps.push({label:'Ataque',expression:`1d20${(stored.attackBonus??0)>=0?'+':''}${stored.attackBonus??0}`,tone:'attack',mode:command.mode});const damage=projectSpellDamageExpression(c,{id:stored.id,order:0,name:definition.name,level:definition.level,definition,prepared:true,casting:{kind:'item',source:`inventory:${item.id}:stored:${stored.id}`,key:stored.id,ability:stored.ability,level:stored.slotLevel,traitId:null},effect:{active:false,description:''}},stored.slotLevel);if(damage)steps.push({label:'Daño',expression:damage,tone:'damage'});
    }else if(command.operation==='core'&&(command.core==='configure'||command.core==='wear'))steps.push({label:command.core==='configure'?'Reconfigurar núcleo':'Desgaste del núcleo',expression:'1d20',tone:'use'});
    else if(command.operation==='feature'){
      const healing=inventoryHealingExpression(item,feature!.id);
      if(healing)steps.push({label:'Curación',expression:healing,tone:'healing'});
      else for(const roll of feature!.rolls)steps.push({label:roll.label,expression:roll.expression,mode:roll.mode,tone:/ataque|attack/i.test(roll.label)?'attack':/daño|damage/i.test(roll.label)?'damage':'use'});
    }else if(command.operation==='last-charge'){
      const rule=equipmentLastChargeRule(item);if(!rule||!item.rules?.lastChargePending)throw new Error('No hay última carga pendiente.');if(rule.sides)steps.push({label:'Última carga',expression:`1d${rule.sides}`,tone:'use'});
    }else if(command.operation==='recover'){
      if(!command.confirmed)throw new Error('Confirmá que ocurrió el evento de recuperación.');
      const resource=inventoryEquipmentDefinition(item)?.resources.find(r=>r.kind!=='spell-storage');
      if(resource?.recovery.kind==='event'&&resource.recovery.amount.kind==='roll')steps.push({label:'Recuperar cargas',expression:resource.recovery.amount.expression,tone:'use'});
    }else if(command.operation==='consumable'){
      const rule=equipmentConsumableRule(item),target=snapshot.campaign.characters[command.targetCharacterId??''];
      if(!rule||!target||!command.confirmed)throw new Error('Elegí y confirmá un objetivo válido al alcance.');
      if(rule.rule==='potion-poison')steps.push({label:'Daño inicial',expression:'3d6',tone:'damage'},{label:'Salvación de Constitución',expression:`1d20${projectCharacterStatistics(target).savingThrows.constitution>=0?'+':''}${projectCharacterStatistics(target).savingThrows.constitution}`,tone:'use',mode:command.mode});
      else {const range=rule.rule==='acid'&&command.delivery==='splash'?5:20;if(!Number.isFinite(command.distance)||command.distance!<0||command.distance!>range)throw new Error(`El objetivo debe estar a ${range} pies o menos.`);steps.push({label:'Ataque',expression:'1d20',tone:'attack',mode:command.mode});}
    }
    if(command.targetCharacterId==='')throw new Error('Elegí un personaje al alcance.');
    const target=command.targetCharacterId?snapshot.campaign.characters[command.targetCharacterId]:undefined;
    if(command.targetCharacterId&&!target)throw new Error('El objetivo ya no está disponible.');
    const a:Attempt={campaignId:snapshot.campaign.id,characterId,itemId,command:{...command},fingerprint:JSON.stringify(command.operation==='ongoing'?effect:item),targetFingerprint:target?JSON.stringify(target):undefined,steps,values:[],index:0,state:{stage:'ready',label:steps[0]?.label??'Usar',tone:steps[0]?.tone??'use',canCancel:false,featureId:command.featureId}};
    this.attempts.set(key,a);
    if(steps.length)await this.roll(a);else await this.commit(a);
    return '';
  }
  private async roll(a:Attempt){
    await this.current(a);const step=a.steps[a.index]!;const id=crypto.randomUUID();a.correlation=id;
    a.state={stage:'waiting',label:step.label,tone:step.tone,canCancel:a.state.canCancel,featureId:a.command.featureId};this.publish(a);
    try{const result=await this.runtime.diceRoller.roll({name:step.label,characterId:a.characterId,correlationId:id,expressions:[step.expression],mode:step.mode??'normal'});if(a.correlation!==id||this.stopped)return;if(result.kind==='rolled'){if(!Number.isFinite(result.totals[0]))throw new Error('La tirada no devolvió un resultado válido.');await this.resolve(id,result.totals[0]!);}}
    catch(error){if(a.correlation!==id||this.stopped)return;delete a.correlation;a.state={...a.state,stage:'ready',canDiscard:a.values.length===0||a.conflicted===true,error:error instanceof Error?error.message:String(error)};this.publish(a);}
  }
  private async resolve(id:string,total:number){
    if(this.stopped||!Number.isFinite(total))return;const a=[...this.attempts.values()].find(a=>a.correlation===id);if(!a)return;delete a.correlation;
    a.values[a.index]=total;a.index++;
    try{
      const {snapshot,c,item}=await this.current(a);
      if(a.command.operation==='consumable'&&a.index===1){const rule=equipmentConsumableRule(item)!;const target=snapshot.campaign.characters[a.command.targetCharacterId!]!;if(rule.rule==='acid'&&equipmentImprovisedRangedAttack(c,target,total).hit)a.steps.push({label:'Daño',expression:total===20?'4d6':'2d6',tone:'damage'});}
      if(a.command.operation==='last-charge'&&a.index===1){const rule=equipmentLastChargeRule(item)!;if(rule.refillOnMaximum&&total===rule.sides)a.steps.push({label:'Recuperar cargas',expression:rule.refillOnMaximum,tone:'use'});}
      if(a.index<a.steps.length){const step=a.steps[a.index]!;a.state={stage:'ready',label:step.label,tone:step.tone,featureId:a.command.featureId,canCancel:['feature','stored'].includes(a.command.operation)&&a.steps[a.index-1]?.tone==='attack'};this.publish(a);}
      else await this.commit(a);
    }catch(error){a.state={...a.state,stage:a.index<a.steps.length?'ready':'commit',canDiscard:a.values.length===0||a.conflicted===true,label:a.steps[a.index]?.label??a.state.label,tone:a.steps[a.index]?.tone??a.state.tone,error:error instanceof Error?error.message:String(error)};this.publish(a);}
  }
  private async commit(a:Attempt){
    a.state={...a.state,stage:'committing',canCancel:false};this.publish(a);
    try{
      const {snapshot,c,item}=await this.current(a),command=a.command;
      const base={characterId:c.id,itemId:item.id,expectedCharacterRevision:c.revision,expectedCampaignChecksum:snapshot.checksum};
      const target=command.targetCharacterId?snapshot.campaign.characters[command.targetCharacterId]:undefined;
      if(command.targetCharacterId&&(!target||JSON.stringify(target)!==a.targetFingerprint))this.conflict(a,'El objetivo cambió durante la tirada. Conservamos el resultado; descartá esta resolución y volvé a elegir el objetivo.');
      if(command.operation==='ongoing'){const kind=command.effectAction!;await this.application.equipmentEffectAction({characterId:c.id,effectId:a.itemId,expectedCharacterRevision:c.revision,expectedCampaignChecksum:snapshot.checksum,action:kind==='damage'?{kind,damageRoll:a.values[0]!}:kind==='extinguish'?{kind,checkTotal:a.values[0]!}:kind==='concentration'?{kind,saveTotal:a.values[0]!}:{kind,...(a.values[0]===undefined?{}:{saveTotal:a.values[0]})}});}
      else if(command.operation==='stored')await this.application.castEquipmentStoredSpell({...base,storedId:command.storedId!});
      else if(command.operation==='core'){const kind=command.core!;const action=kind==='configure'?{kind,resonance:command.resonance!,d20:a.values[0]!}:kind==='wear'?{kind,d20:a.values[0]!}:kind==='recover'?{kind,longRestCompleted:command.confirmed===true,crystalInserted:command.crystal===true}:kind==='repair'?{kind,longRestCompleted:command.confirmed===true,crystalConfirmed:command.crystal===true,materialsConfirmed:command.materials===true}:kind==='elapsed'?{kind,rounds:command.rounds!}:{kind};await this.application.performLucentCoreAction({...base,action});}
      else if(command.operation==='feature'){
        const feature=item.features.find(f=>f.id===command.featureId)!;
        if(inventoryHealingExpression(item,feature.id)){
          if(target&&target.id!==c.id)await this.application.administerInventoryHealingFeature({...base,featureId:feature.id,healing:a.values[0]!,targetCharacterId:target.id,expectedTargetRevision:target.revision});
          else await this.application.useInventoryHealingFeature({...base,featureId:feature.id,healing:a.values[0]!});
        }else await this.application.useInventoryFeature({...base,featureId:feature.id,...(command.slotLevel===undefined?{}:{recoveredSpellSlotLevel:command.slotLevel})});
      }else if(command.operation==='last-charge'){
        const rule=equipmentLastChargeRule(item)!,replacement=rule.outcome==='replace'?(await this.runtime.loadCustomContent?.())?.equipment.find(d=>d.catalog?.contentKey===rule.replacementKey):undefined;
        await this.application.resolveInventoryLastCharge({...base,roll:a.values[0]??null,...(replacement?{replacement:{...replacement,order:item.order,group:item.group}}:{}),...(a.values[1]===undefined?{}:{recoveryRoll:a.values[1]})});
      }else if(command.operation==='recover')await this.application.recoverInventoryItem({...base,event:command.event!,conditionConfirmed:command.confirmed===true,...(a.values[0]===undefined?{}:{rolled:a.values[0]})});
      else if(command.operation==='spend')await this.application.spendInventoryItemCharges({...base,amount:command.amount!});
      else if(command.operation==='consume')await this.application.consumeInventoryUnit(base);
      else if(command.operation==='consumable'){
        const rule=equipmentConsumableRule(item)!;
        const action:EquipmentConsumableAction=rule.rule==='potion-poison'?{kind:rule.rule,damageRoll:a.values[0]!,saveTotal:a.values[1]!,ingested:command.confirmed!}:rule.rule==='acid'?{kind:rule.rule,attackRoll:a.values[0]!,distanceFeet:command.distance!,targetConfirmed:command.confirmed!,delivery:command.delivery??'throw',...(a.values[1]===undefined?{}:{damageRoll:a.values[1]})}:{kind:rule.rule,attackRoll:a.values[0]!,distanceFeet:command.distance!,targetConfirmed:command.confirmed!};
        await this.application.useEquipmentConsumable({...base,targetCharacterId:target!.id,expectedTargetRevision:target!.revision,action});
      }else await this.application.useInventoryItem(base);
      this.attempts.delete(this.key(a.characterId,a.itemId));if(!this.stopped)this.changed({campaignId:a.campaignId,characterId:a.characterId,itemId:a.itemId,state:null,message:'Uso del objeto registrado.'});
    }catch(error){a.state={...a.state,stage:'commit',canDiscard:a.values.length===0||a.conflicted===true,error:error instanceof Error?error.message:String(error)};this.publish(a);}
  }
  stop(){this.stopped=true;this.stops.splice(0).forEach(stop=>stop());this.attempts.clear();}
}
