import {expect,it,vi} from 'vitest';
import {createTestCampaign} from '../fixtures/native-campaign';
import {CampaignV2Schema} from '../../src/domain/character/character-v2';
import {createCampaignSnapshot,decodeCampaignEnvelope,encodeCampaignEnvelope} from '../../src/infrastructure/persistence/campaign-snapshot';
import {CampaignRepositoryCorruptionError,CampaignRepositoryConflictError} from '../../src/application/ports/campaign-repository';
import {BlobCampaignRepository,CampaignStorageVerificationError,V2_CAMPAIGN_BLOB_PROPERTY} from '../../src/infrastructure/persistence/blob-campaign-repository';
import {JsonObjectSchema} from '../../src/shared/json';

it('reuses validation only for byte-identical envelopes and returns independent mutable snapshots',async()=>{
  const saved=await createCampaignSnapshot(createTestCampaign({id:'cached-decode'}));
  const raw=encodeCampaignEnvelope(saved);
  const validate=vi.spyOn(CampaignV2Schema,'safeParse');
  try {
    const first=await decodeCampaignEnvelope(raw);
    expect(validate).toHaveBeenCalledTimes(1);validate.mockClear();
    first.campaign.revision=999;
    first.campaign.characters[Object.keys(first.campaign.characters)[0]!]!.name='Mutated';
    const second=await decodeCampaignEnvelope(raw);
    expect(second).toEqual(saved);expect(validate).not.toHaveBeenCalled();
    second.campaign.revision=888;
    expect(await decodeCampaignEnvelope(raw)).toEqual(saved);
    const changed=structuredClone(saved.campaign);changed.revision++;
    const changedRaw=encodeCampaignEnvelope(await createCampaignSnapshot(changed));validate.mockClear();
    expect((await decodeCampaignEnvelope(changedRaw)).campaign.revision).toBe(1);
    expect(validate).toHaveBeenCalledTimes(1);
    const tampered=JSON.parse(changedRaw);tampered.campaign.revision=50;
    await expect(decodeCampaignEnvelope(JSON.stringify(tampered))).rejects.toBeInstanceOf(CampaignRepositoryCorruptionError);
    await expect(decodeCampaignEnvelope(changedRaw.slice(0,-1))).rejects.toBeInstanceOf(CampaignRepositoryCorruptionError);
    expect((await decodeCampaignEnvelope(changedRaw)).campaign.revision).toBe(1);
  } finally {validate.mockRestore();}
});

it('still detects a failed write and a conflicting external save after warming the blob cache',async()=>{
  const initial=await createCampaignSnapshot(createTestCampaign({id:'cached-blob-write-guards'}));
  const wrap=(snapshot:typeof initial)=>JSON.stringify({[V2_CAMPAIGN_BLOB_PROPERTY]:JSON.parse(encodeCampaignEnvelope(snapshot))});
  let raw=wrap(initial);
  const repository=new BlobCampaignRepository({getBlob:async()=>raw,setBlob:async()=>{}});
  await repository.load();await repository.load();
  const changed=structuredClone(initial.campaign);changed.revision=1;
  await expect(repository.save(changed,{kind:'checksum',checksum:initial.checksum})).rejects.toBeInstanceOf(CampaignStorageVerificationError);
  expect((await repository.load())!.checksum).toBe(initial.checksum);
  const external=structuredClone(initial.campaign);external.revision=2;
  const saved=await createCampaignSnapshot(external);raw=wrap(saved);
  await expect(repository.save(changed,{kind:'checksum',checksum:initial.checksum})).rejects.toBeInstanceOf(CampaignRepositoryConflictError);
  expect((await repository.load())!.checksum).toBe(saved.checksum);
});

it('reuses the validated blob wrapper but rereads storage, detects external changes and preserves unrelated data on save',async()=>{
  const saved=await createCampaignSnapshot(createTestCampaign({id:'cached-blob'}));
  let raw=JSON.stringify({legacy:{value:'keep'},[V2_CAMPAIGN_BLOB_PROPERTY]:JSON.parse(encodeCampaignEnvelope(saved))});
  const store={getBlob:vi.fn(async()=>raw),setBlob:vi.fn(async(value:string)=>{raw=value;})};
  const repository=new BlobCampaignRepository(store);
  const validate=vi.spyOn(JsonObjectSchema,'safeParse');
  try {
    const first=(await repository.load())!;expect(validate).toHaveBeenCalled();validate.mockClear();
    first.campaign.revision=99;
    expect(await repository.load()).toEqual(saved);expect(validate).not.toHaveBeenCalled();
    expect(store.getBlob).toHaveBeenCalledTimes(2);
    const next=structuredClone(saved.campaign);next.revision++;
    await repository.save(next,{kind:'checksum',checksum:saved.checksum});
    expect((await repository.load())!.campaign.revision).toBe(1);
    expect(JSON.parse(raw).legacy).toEqual({value:'keep'});
    expect((await repository.getStorageUsage()).usedBytes).toBe(new TextEncoder().encode(raw).byteLength);
    const valid=raw;
    const tampered=JSON.parse(raw);tampered[V2_CAMPAIGN_BLOB_PROPERTY].campaign.revision=50;raw=JSON.stringify(tampered);
    await expect(repository.load()).rejects.toBeInstanceOf(CampaignRepositoryCorruptionError);
    raw=valid;expect((await repository.load())!.campaign.revision).toBe(1);
    raw='not valid JSON';await expect(repository.load()).rejects.toBeInstanceOf(CampaignRepositoryCorruptionError);
    raw=JSON.stringify({legacy:{changed:true}});expect(await repository.load()).toBeNull();
  } finally {validate.mockRestore();}
});
