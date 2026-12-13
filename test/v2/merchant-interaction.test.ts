import {describe,expect,it} from 'vitest';
import {inventoryCostInCopper,merchantBarterTotals,merchantCanBeLooted,normalizeMerchantInteraction} from '../../src/domain/commerce/merchant-interaction';
import {reconcileShopInventory} from '../../src/domain/gm/gm-global-content';
import {CampaignContentPayloadSchema,serializeShopContentPayload} from '../../src/domain/content/content-payload';
import {createTestCampaign,createTestCharacter} from '../fixtures/native-campaign';
import {CharacterV2Schema} from '../../src/domain/character/character-v2';
import {createCampaignSnapshot,encodeCampaignEnvelope,decodeCampaignEnvelope} from '../../src/infrastructure/persistence/campaign-snapshot';

describe('commerce and loot without automated social challenges',()=>{
  it('uses only availability, trade, loot, commission, funds and NPC state',()=>{
    expect(normalizeMerchantInteraction({})).toEqual({interaction:true,barter:true,loot:false,commissionPercent:20,fundsCopper:10000,state:'active'});
    expect(normalizeMerchantInteraction({commissionPercent:150,fundsCopper:-1})).toMatchObject({commissionPercent:100,fundsCopper:0});
  });
  it('ignores legacy social settings and never carries them into new saved shops',()=>{
    const legacy={interaction:true,barter:true,loot:true,commissionPercent:17,fundsCopper:1234,state:'dead',negotiation:true,intimidation:true,steal:true,assault:true,plantEvidence:true,reputation:99,difficulty:20,negotiationStep:5,intimidationReputationLoss:2,theftsThisInteraction:10,assaultMaxItems:3,assaultMaxWeight:20};
    const payload=serializeShopContentPayload({name:'Tienda guardada',npcId:'npc',categories:{},interactions:legacy as ReturnType<typeof normalizeMerchantInteraction>});
    // Old content is readable, but only the active settings reach a new payload.
    expect(CampaignContentPayloadSchema.parse({...payload,interactions:legacy})).toMatchObject({kind:'shop',interactions:{commissionPercent:17}});
    expect(payload.interactions).toEqual({interaction:true,barter:true,loot:true,commissionPercent:17,fundsCopper:1234,state:'dead'});
  });
  it('keeps historical character data readable without activating any historical suspicion counters',async()=>{
    const fresh=createTestCharacter();expect(fresh.commerce).toEqual({suspicionByMerchant:{}});
    const legacy=CharacterV2Schema.parse({...fresh,commerce:{suspicionByMerchant:{mirna:3}}});
    const original=await createCampaignSnapshot(createTestCampaign({character:legacy}));
    const restored=await decodeCampaignEnvelope(encodeCampaignEnvelope(original));
    expect(restored.checksum).toBe(original.checksum);
    expect(restored.campaign.characters[legacy.id]!.commerce).toEqual({suspicionByMerchant:{mirna:3}});
  });
  it('only permits looting an enabled unconscious or dead NPC',()=>{
    expect(merchantCanBeLooted(normalizeMerchantInteraction({loot:true,state:'active'}))).toBe(false);
    expect(merchantCanBeLooted(normalizeMerchantInteraction({loot:true,state:'unconscious'}))).toBe(true);
    expect(merchantCanBeLooted(normalizeMerchantInteraction({loot:true,state:'dead'}))).toBe(true);
    expect(merchantCanBeLooted(normalizeMerchantInteraction({interaction:false,loot:true,state:'dead'}))).toBe(false);
  });
  it('keeps the linked inventory and registered categories consistent',()=>{
    expect(reconcileShopInventory({Armas:['Daga','Espada'],Objetos:['Cuerda']},['Daga','Daga','Cuerda','Gema'])).toEqual({Armas:['Daga'],Objetos:['Cuerda'],Inventario:['Daga','Gema']});
  });
  it('converts registered costs without an independent per-item commission path',()=>{
    expect(inventoryCostInCopper({quantity:2,unit:'gp'})).toBe(200);
    expect(inventoryCostInCopper({quantity:3,unit:'sp'})).toBe(30);
  });
  it('applies the configured commission only to the difference of a mixed exchange',()=>{
    expect(merchantBarterTotals(1000,600,20)).toEqual({buySubtotalCopper:1000,sellSubtotalCopper:600,netBaseCopper:400,commissionCopper:80,characterCurrencyDeltaCopper:-480,merchantCurrencyDeltaCopper:480});
    expect(merchantBarterTotals(600,1000,20)).toMatchObject({characterCurrencyDeltaCopper:320,merchantCurrencyDeltaCopper:-320});
    expect(merchantBarterTotals(1000,1000,20)).toMatchObject({commissionCopper:0,characterCurrencyDeltaCopper:0});
  });
});
