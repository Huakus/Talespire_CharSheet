// @vitest-environment happy-dom
import {afterEach,expect,it,vi} from 'vitest';
import {createPlayer} from '../../src/ui/next/next-views';
import type {NextApp} from '../../src/ui/next/next-app';
import type {BrowserAppRuntime} from '../../src/ui/browser-app';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {CampaignV2Schema} from '../../src/domain/character/character-v2';
import {createCharacter} from '../../src/domain/character/create-character';
import {normalizeEquipmentDefinition} from '../../src/domain/equipment/equipment-catalog';
import {normalizeMonsterDefinition} from '../../src/domain/monsters/monster-catalog';
import {normalizeMerchantInteraction} from '../../src/domain/commerce/merchant-interaction';
import {currencyTotalInCopper} from '../../src/domain/character/character-currency';

const id='chr_11111111111111111111111111111111',stockId='inv_22222222222222222222222222222222',ownedId='inv_33333333333333333333333333333333';
const views:NextApp[]=[];afterEach(()=>{views.splice(0).forEach(v=>v.stop());document.body.replaceChildren();localStorage.clear();vi.restoreAllMocks();});
const rootNavigation=(root:HTMLElement,section:string)=>root.querySelector<HTMLButtonElement>(`[data-next-section="${section}"]`)!.click();
async function fixture(extra:Partial<BrowserAppRuntime>={},state:'active'|'dead'='active',gold=100){
 document.body.replaceChildren();document.body.dataset.interfaceVersion='next';
 const stamp='2026-11-29T15:00:00.000Z',character=createCharacter(id,'Lira',stamp);character.combat.hitPoints={current:20,maximum:20,temporary:0};character.currency.gold=gold;
 const item=(itemId:string,name:string,quantity:number)=>({...normalizeEquipmentDefinition({name,description:'Regla pública del objeto.',category:'equipment',unitWeight:1,cost:{quantity:2,unit:'gp'}}),id:itemId,group:'backpack',order:0,quantity,equipped:false,attuned:false});
 character.inventory=[item(ownedId,'Cuerda',2)];
 const repository=new InMemoryCampaignRepository();await repository.save(CampaignV2Schema.parse({schemaVersion:2,id:'cmp_44444444444444444444444444444444',revision:0,characters:{[id]:character},metadata:{createdAt:stamp,updatedAt:stamp}}),{kind:'empty'});
 const content={spells:[],equipment:[],monsters:[normalizeMonsterDefinition({id:'mirna',name:'Mirna',abilities:{Cha:12,Wis:14},inventory:[item(stockId,'Linterna',3)]})],shops:[{name:'Tienda de Mirna',npcId:'mirna',categories:{},interactions:normalizeMerchantInteraction({state,steal:true,assault:true,loot:true,plantEvidence:true})}]};
 const application=new CampaignApplication(repository),root=document.createElement('div');document.body.append(root);const roll=vi.fn(async()=>({kind:'rolled' as const,totals:[16],summary:'16'}));
 const listeners:Parameters<NonNullable<BrowserAppRuntime['subscribeCustomContent']>>[0][]=[];
 const runtime:BrowserAppRuntime={storageLabel:'Test',diceRoller:{roll},loadCustomContent:async()=>structuredClone(content),refreshCustomContent:async()=>structuredClone(content),subscribeCustomContent:l=>{listeners.push(l);return()=>{listeners.splice(listeners.indexOf(l),1);};},saveShop:vi.fn(async shop=>{content.shops[0]=structuredClone(shop) as typeof content.shops[0];}),saveMonster:vi.fn(async monster=>{content.monsters[0]=structuredClone(monster);}),...extra};
 const view=createPlayer(root,application,runtime);views.push(view);await view.start();
 const open=async()=>{root.querySelector<HTMLButtonElement>('[data-next-section="more"]')!.click();root.querySelector<HTMLButtonElement>('[data-next-page="interactions"]')!.click();await vi.waitFor(()=>expect(root.querySelector('[data-next-section-host]')?.firstElementChild?.shadowRoot?.querySelector('.nm-merchants')).toBeTruthy(),{timeout:10000});return root.querySelector('[data-next-section-host]')!.firstElementChild!.shadowRoot!;};
 let native=await open();const click=(selector:string)=>{const b=native.querySelector<HTMLButtonElement>(selector);expect(b,selector).toBeTruthy();expect(b!.disabled,selector).toBe(false);b!.click();};
 const idle=()=>vi.waitFor(()=>expect(native.querySelector('.nm-merchants')!.getAttribute('aria-busy')).toBe('false'));
 const enter=async()=>{click('[data-merchant-action="interact"]');await idle();};
 const current=async()=>(await repository.load())!.campaign.characters[id]!;
 return {view,root,application,repository,content,runtime,roll,native,click,idle,enter,current,open,notify:()=>listeners.slice().forEach(l=>l(structuredClone(content)))};
}
it('offers a compact dedicated merchant view and uses the shared buy/sell barter command',async()=>{
 localStorage.setItem('talespire-5e-toolset:v2:inventory-descriptions','hidden');
 const s=await fixture();expect(s.native.querySelector('[data-character-panel-tab],.np-management')).toBeNull();await s.enter();
 expect(s.native.querySelector('[data-merchant-select]')).toBeTruthy();expect(s.native.querySelector('[data-merchant-detail="terms"]')).toBeNull();expect(s.native.querySelector('.nm-item-rules')!.textContent).toContain('Regla pública del objeto.');expect(s.native.querySelector('[data-toggle-inventory-description]')).toBeNull();
 s.click('[data-merchant-quantity-step="1"]');s.click('[data-merchant-mode="sell"]');await s.idle();s.click('[data-merchant-quantity-step="1"]');
 s.click('[data-merchant-action="open-cart-review"]');await s.idle();expect(s.native.activeElement).toBe(s.native.querySelector('.merchant-cart-dialog header button'));expect(s.native.querySelector('.merchant-cart-dialog')!.textContent).toContain('Linterna');expect(s.native.querySelector('.merchant-cart-dialog')!.textContent).toContain('Cuerda');
 s.click('[data-merchant-action="confirm-cart"]');await vi.waitFor(async()=>expect((await s.current()).inventory.some(i=>i.name==='Linterna')).toBe(true));await s.idle();
 expect(currencyTotalInCopper((await s.current()).currency)).toBe(10000);expect(s.content.monsters[0]!.inventory.find(i=>i.name==='Linterna')!.quantity).toBe(2);expect(s.content.monsters[0]!.inventory.some(i=>i.name==='Cuerda')).toBe(true);
});
it('retains selection, expanded rules and persisted filter priorities across navigation and reopening',async()=>{
 const s=await fixture();await s.enter();s.native.querySelector<HTMLDetailsElement>(`[data-merchant-detail="item:${stockId}"]`)!.open=true;s.click('[data-merchant-quantity-step="1"]');
 expect(s.native.querySelector<HTMLDetailsElement>(`[data-merchant-detail="item:${stockId}"]`)!.open).toBe(true);s.click('[data-filter-command="toggle"]');
 const chip=s.native.querySelector<HTMLButtonElement>('[data-filter-id="category"][data-filter-command="edit"]')!;chip.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',altKey:true,bubbles:true}));
 expect(s.native.querySelector('.nf-criteria button')!.getAttribute('data-filter-id')).toBe('rarity');
 const query=s.native.querySelector<HTMLInputElement>('[data-merchant-query]')!;query.focus();query.value='lin';query.dispatchEvent(new Event('input',{bubbles:true}));expect(s.native.activeElement).toBe(s.native.querySelector('[data-merchant-query]'));
 rootNavigation(s.root,'sheet');
 await s.open();expect(s.native.querySelector<HTMLInputElement>('[data-merchant-query]')!.value).toBe('lin');expect(s.native.querySelector<HTMLInputElement>('[data-merchant-select-quantity]')!.value).toBe('1');
 expect(s.native.querySelector('.nf-criteria button')!.getAttribute('data-filter-id')).toBe('rarity');
 s.view.stop();const reopened=await fixture();await reopened.enter();expect(reopened.native.querySelector<HTMLInputElement>('[data-merchant-query]')!.value).toBe('lin');expect(reopened.native.querySelector('.nf-criteria button')!.getAttribute('data-filter-id')).toBe('rarity');
});
it('preserves the cart after a failed save and prevents duplicate submissions',async()=>{
 let reject!:(e:Error)=>void;const execute=vi.fn(()=>new Promise<void>((_resolve,r)=>{reject=r;}));const s=await fixture({executeMerchantTrade:execute});await s.enter();s.click('[data-merchant-quantity-step="1"]');s.click('[data-merchant-action="open-cart-review"]');await s.idle();
 const button=s.native.querySelector<HTMLButtonElement>('[data-merchant-action="confirm-cart"]')!;button.click();button.click();await vi.waitFor(()=>expect(execute).toHaveBeenCalledOnce());expect(await s.view.savePendingChanges()).toBe(false);
 reject(new Error('No se pudo guardar'));await vi.waitFor(()=>expect(s.native.textContent).toContain('No se pudo guardar'));await s.idle();expect(s.native.querySelector<HTMLInputElement>('[data-merchant-select-quantity]')!.value).toBe('1');expect(s.native.querySelector('.merchant-cart-dialog')).toBeTruthy();
});
it('allows reviewing an unaffordable selection and disables its final confirmation',async()=>{
 const s=await fixture({},'active',0);await s.enter();s.click('[data-merchant-quantity-step="1"]');s.click('[data-merchant-action="open-cart-review"]');await s.idle();expect(s.native.querySelector('.merchant-cart-dialog')!.textContent).toContain('Fondos insuficientes');expect(s.native.querySelector<HTMLButtonElement>('[data-merchant-action="confirm-cart"]')!.disabled).toBe(true);
});
it('offers enabled looting instead of trade for an unconscious or dead merchant',async()=>{
 const s=await fixture({},'dead');await s.enter();expect(s.native.querySelector('[data-merchant-action="open-cart-review"]')).toBeNull();s.click('[data-merchant-quantity-step="1"]');s.click('[data-merchant-action="loot-selected"]');
 await vi.waitFor(async()=>expect((await s.current()).inventory.some(i=>i.name==='Linterna')).toBe(true));expect(currencyTotalInCopper((await s.current()).currency)).toBe(10000);
});
it('ignores retired merchant permissions and native roll results without changing prices or inventory',async()=>{
 let receive:Parameters<NonNullable<BrowserAppRuntime['subscribeDiceResults']>>[0]=()=>{};
 const s=await fixture({subscribeDiceResults:listener=>{receive=listener;return()=>{};}});
 Object.assign(s.content.shops[0]!.interactions,{negotiation:true,intimidation:true,steal:true,assault:true,plantEvidence:true,reputation:30,theftsThisInteraction:10});
 s.notify();await s.enter();
 expect(s.native.querySelector('[data-merchant-action="persuade"],[data-merchant-action="intimidate"],[data-merchant-action="pilfer-item"],[data-merchant-action="assault-selected"],[data-merchant-action="plant-item"],.nm-terms,.nm-options,.nm-roll-controls')).toBeNull();
 const before=(await s.repository.load())!.checksum;
 receive({name:'Persuadir a Mirna',correlationId:'obsolete-merchant-roll',total:30});await s.idle();
 expect(s.roll).not.toHaveBeenCalled();expect(s.runtime.saveShop).not.toHaveBeenCalled();expect(s.runtime.saveMonster).not.toHaveBeenCalled();
 expect(s.content.shops[0]!.interactions.commissionPercent).toBe(20);expect((await s.repository.load())!.checksum).toBe(before);
});
it('keeps unidentified item secrets out of cards, search and filter options',async()=>{
 const s=await fixture();const item=s.content.monsters[0]!.inventory[0]!;item.name='Reliquia secreta';item.description='Regla prohibida invisible';item.identification={identified:false,name:'Objeto antiguo',appearance:'Piedra polvorienta'};s.notify();await s.enter();
 expect(s.native.textContent).not.toContain('Reliquia secreta');expect(s.native.textContent).not.toContain('Regla prohibida invisible');
 const search=s.native.querySelector<HTMLInputElement>('[data-merchant-query]')!;search.focus();search.value='secreta';search.dispatchEvent(new Event('input',{bubbles:true}));expect(s.native.querySelector('.nm-item')).toBeNull();
 s.click('[data-filter-command="toggle"]');expect(s.native.querySelector('.nf-panel')!.textContent).not.toContain('Reliquia secreta');
});
it('retains open rules and clamps selected quantity after remote stock changes',async()=>{
 const s=await fixture();await s.enter();const rule=s.native.querySelector<HTMLDetailsElement>(`[data-merchant-detail="item:${stockId}"]`)!;rule.open=true;s.click('[data-merchant-quantity-step="1"]');s.click('[data-merchant-quantity-step="1"]');s.content.monsters[0]!.inventory[0]!.quantity=1;s.notify();
 await vi.waitFor(()=>expect(s.native.querySelector<HTMLInputElement>('[data-merchant-select-quantity]')!.max).toBe('1'));expect(s.native.querySelector<HTMLInputElement>('[data-merchant-select-quantity]')!.value).toBe('1');expect(s.native.querySelector<HTMLDetailsElement>(`[data-merchant-detail="item:${stockId}"]`)!.open).toBe(true);
});
