// @vitest-environment happy-dom
import {it, expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {performance} from 'node:perf_hooks';
import {createPlayer} from '../../src/ui/next/next-views';
import {CampaignApplication} from '../../src/application/campaign/campaign-application';
import {InMemoryCampaignRepository} from '../../src/infrastructure/persistence/in-memory-campaign-repository';
import {createCharacter} from '../../src/domain/character/create-character';
import {CampaignV2Schema} from '../../src/domain/character/character-v2';
import {PHB_SPELLS} from '../../src/domain/character/phb-spells';
import {createCampaignSnapshot,encodeCampaignEnvelope,decodeCampaignEnvelope} from '../../src/infrastructure/persistence/campaign-snapshot';
import {playCharacter} from '../../src/ui/localized-spells';
import {BlobCampaignRepository,V2_CAMPAIGN_BLOB_PROPERTY} from '../../src/infrastructure/persistence/blob-campaign-repository';

it('measures synthetic runtime work without using campaign storage',async()=>{
  const stamp='2026-12-12T15:00:00.000Z',id='chr_'+ '1'.repeat(32);
  const c=createCharacter(id,'Prueba de rendimiento',stamp);
  c.combat.hitPoints={current:30,maximum:30,temporary:0};c.spellcasting.ability='intelligence';
  c.spellcasting.slots['1']={maximum:4,used:0};
  c.spellcasting.spells=Object.values(PHB_SPELLS).slice(0,120).map((definition,i)=>({id:'spl_'+i.toString(16).padStart(32,'0'),order:i,name:definition.name,level:definition.level,prepared:true,definition,casting:null,effect:{active:false,description:''}}));
  const custom=Object.values(PHB_SPELLS).map((definition,i)=>({...definition,name:'Camp '+i,catalog:{contentKey:'bench:'+i,origin:'gm' as const,revision:0,tags:[]}}));
  const campaign=CampaignV2Schema.parse({schemaVersion:2,id:'cmp_'+'2'.repeat(32),revision:0,characters:{[id]:c},metadata:{createdAt:stamp,updatedAt:stamp}});
  const repository=new InMemoryCampaignRepository();await repository.save(campaign,{kind:'empty'});
  const root=document.createElement('div');document.body.append(root);
  const app=createPlayer(root,new CampaignApplication(repository),{storageLabel:'Synthetic',diceRoller:{roll:async()=>({kind:'rolled',totals:[10],summary:'10'})},loadCustomContent:async()=>({spells:custom,equipment:[],monsters:[],shops:[]})});
  await app.start();root.querySelector<HTMLButtonElement>('[data-next-section="spells"]')!.click();
  const timings:number[]=[];
  for(const query of ['a','','ar','','e','','o','','a','']){
    const input=root.querySelector<HTMLInputElement>('[data-next-spell-query]')!;input.value=query;
    const start=performance.now();input.dispatchEvent(new Event('input',{bubbles:true}));timings.push(performance.now()-start);
  }
  expect(root.querySelectorAll('[data-next-spell-card]')).toHaveLength(120);
  const start=performance.now();for(let i=0;i<100;i++)playCharacter(c,custom);const projectMs=performance.now()-start;
  app.stop();root.remove();
  const large=structuredClone(campaign);
  for(let i=2;i<=20;i++){const key='chr_'+i.toString(16).padStart(32,'0');large.characters[key]={...structuredClone(c),id:key};}
  const raw=encodeCampaignEnvelope(await createCampaignSnapshot(large));
  const decode:number[]=[];for(let i=0;i<5;i++){const start=performance.now();await decodeCampaignEnvelope(raw);decode.push(performance.now()-start);}
  const blob=JSON.stringify({[V2_CAMPAIGN_BLOB_PROPERTY]:JSON.parse(raw)});
  const blobs=new BlobCampaignRepository({getBlob:async()=>blob,setBlob:async()=>{throw new Error('Read-only benchmark');}});
  const blobLoad:number[]=[];for(let i=0;i<5;i++){const start=performance.now();await blobs.load();blobLoad.push(performance.now()-start);}
  const result={spellCount:120,customCount:custom.length,filterMs:timings,filterMedianMs:[...timings].sort((a,b)=>a-b)[5],project100Ms:projectMs,campaignBytes:Buffer.byteLength(raw),decodeMs:decode,blobLoadMs:blobLoad};
  const output=process.env.RUNTIME_BENCHMARK_OUTPUT??'.tmp/runtime-benchmark.json';
  mkdirSync(dirname(output),{recursive:true});
  writeFileSync(output,JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
},120000);
