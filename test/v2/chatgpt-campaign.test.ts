import { describe, expect, it, vi } from "vitest";
import { answerFromCampaign, type CampaignTurn } from "../../src/ui/chatgpt-campaign";
import type { CampaignLoreReader, LoreIndexEntry, LoreDocument } from "../../src/application/ports/campaign-lore-reader";

const entry = (type: LoreIndexEntry["type"], id: number, title: string): LoreIndexEntry => ({type,id,title,aliases:[],chapterNumber:type === "chapter" ? id : null,sourceOrder:null,sourcePath:null});
function fixture() {
  const entries = [entry("chapter",23,"Ayuntamiento"),entry("chapter",32,"Casa Gremial"),entry("character",157,"Aethros"),entry("location",13,"Ciudad Alta"),entry("event",177,"Ignorado")];
  const reader = {
    loadIndex: vi.fn(async () => ({ entries })),
    read: vi.fn(async (type: string, id: number): Promise<LoreDocument | null> => {
      const hit = entries.find(e => e.type===type && e.id===id);
      return hit ? {...hit, contentMarkdown:"Evidencia de prueba para "+hit.title+"\n\n> **PENDIENTE DE PRUEBA:** prueba omitida",related:[]} : null;
    }),
    search: vi.fn(async (_query: string) => []),
  };
  return reader satisfies CampaignLoreReader;
}
describe("asesor de crónica", () => {
  it("parte del índice sin pasajes, atiende dos pedidos y solo cita fuentes recuperadas", async () => {
    const reader = fixture();
    const calls: CampaignTurn[] = [];
    const result = await answerFromCampaign(reader,"¿Era la misma persona?", async t => {
      calls.push(t);
      if(t.round===1) return {action:"retrieve",reads:[{key:"chapter:23",part:0},{key:"chapter:999",part:0}],searches:[]};
      if(t.round===2) return {action:"retrieve",reads:[{key:"chapter:23",part:0},{key:"chapter:32",part:0}],searches:[]};
      return {action:"answer",text:"La crónica los vincula.",citations:["chapter:23#0","chapter:999#0","chapter:32#0"]};
    });
    expect(calls[0]?.context).toEqual([]);
    expect(calls[0]?.index.map(x=>x.key)).toEqual(["chapter:23","chapter:32","character:157","location:13"]);
    expect(reader.read.mock.calls).toEqual([["chapter",23],["chapter",32]]);
    expect(result.sources.map(x=>x.ref)).toEqual(["chapter:23#0","chapter:32#0"]);
    expect(result.sources.every(x=>!x.text.includes("PENDIENTE"))).toBe(true);
  });
  it("se detiene al quinto pedido y no busca ni lee en la última vuelta", async () => {
    const reader=fixture();
    const model=vi.fn(async (t:CampaignTurn)=>({action:"retrieve",reads:[],searches:["búsqueda "+t.round]}));
    const result=await answerFromCampaign(reader,"¿Qué pasó?",model);
    expect(model).toHaveBeenCalledTimes(5);
    expect(model.mock.calls.map(x=>x[0].final)).toEqual([false,false,false,false,true]);
    expect(reader.search).toHaveBeenCalledTimes(4);
    expect(result.text).toMatch(/No pude confirmar/);
  });
  it("no acepta una respuesta que usa el índice sin obtener evidencia", async () => {
    const reader=fixture();
    const result=await answerFromCampaign(reader,"¿Qué pasó?",async()=>({action:"answer",text:"Inventado",citations:["chapter:23#0"]}));
    expect(result.text).not.toContain("Inventado");
    expect(result.sources).toEqual([]);
  });
  it("no pide otra vuelta después de cancelar", async () => {
    const reader=fixture(), ctrl=new AbortController();
    const model=vi.fn(async()=>{ctrl.abort();return {action:"retrieve",reads:[{key:"chapter:23",part:0}],searches:[]};});
    await expect(answerFromCampaign(reader,"¿Qué pasó?",model,{signal:ctrl.signal})).rejects.toMatchObject({name:"AbortError"});
    expect(model).toHaveBeenCalledTimes(1);
    expect(reader.read).not.toHaveBeenCalled();
  });
});
