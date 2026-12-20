import type { CampaignLoreReader, LoreEntryType } from "../application/ports/campaign-lore-reader";

export const MAX_CAMPAIGN_TURNS = 5;
const MAX_INDEX_CHARS = 100_000;
const MAX_CONTEXT_CHARS = 32_000;
const PASSAGE_CHARS = 5_000;
const allowed = new Set(["chapter", "character", "location"]);
const keyOf = (type: string, id: number) => type + ":" + id;
export type CampaignIndexItem = { key: string; title: string; aliases: string[]; chapterNumber: number | null };
export type CampaignPassage = { ref: string; title: string; chapterNumber: number | null; text: string; hasMore: boolean; related: string[] };
export type CampaignSearchResult = { query: string; matches: string[] };
export type CampaignPrior = { question: string; answer: string };
export type CampaignTurn = { previous?: CampaignPrior; question: string; round: number; final: boolean; index: CampaignIndexItem[]; context: CampaignPassage[]; searches: CampaignSearchResult[] };
export type CampaignAnswer = { text: string; sources: CampaignPassage[]; rounds: number };
export type CampaignModel = (turn: CampaignTurn) => Promise<unknown>;

type Action = { action: "answer"; text: string; citations: string[] } | { action: "retrieve"; reads: { key: string; part: number }[]; searches: string[] };
function parseAction(value: unknown): Action {
  if (!value || typeof value !== "object") throw new Error("ChatGPT no devolvió una instrucción válida.");
  const row = value as Record<string, unknown>;
  if (row.action === "answer" && typeof row.text === "string" && Array.isArray(row.citations)) {
    return { action: "answer", text: row.text.trim().slice(0, 5000), citations: row.citations.filter((x): x is string => typeof x === "string").slice(0, 12) };
  }
  if (row.action === "retrieve" && Array.isArray(row.reads) && Array.isArray(row.searches)) {
    const reads = row.reads.slice(0, 3).flatMap((x: unknown) => {
      if (!x || typeof x !== "object") return [];
      const { key, part } = x as Record<string, unknown>;
      return typeof key === "string" && /^([a-z]+):\d{1,15}$/.test(key) && typeof part === "number" && Number.isSafeInteger(part) && part >= 0 && part < 100 ? [{ key, part }] : [];
    });
    return { action: "retrieve", reads, searches: row.searches.slice(0, 2).flatMap((x: unknown) => typeof x === "string" && x.trim() ? [x.trim().slice(0, 120)] : []) };
  }
  throw new Error("ChatGPT no devolvió una instrucción válida.");
}

function passageAt(text: string, part: number): { text: string; hasMore: boolean } | null {
  // Don't treat editorial TODOs as evidence. Preserve normal paragraph breaks.
  const clean = text.split(/\n\s*\n/).filter(p => !/^\s*>\s*\*{0,2}PENDIENTE\b/i.test(p)).join("\n\n").trim();
  let rest = clean;
  for (let i = 0; rest && i <= part; i++) {
    const boundary = rest.lastIndexOf("\n\n", PASSAGE_CHARS);
    const end = rest.length <= PASSAGE_CHARS ? rest.length : boundary > PASSAGE_CHARS / 2 ? boundary : PASSAGE_CHARS;
    if (i === part) return { text: rest.slice(0, end).trim(), hasMore: !!rest.slice(end).trim() };
    rest = rest.slice(end).trimStart();
  }
  return null;
}

export async function answerFromCampaign(
  reader: CampaignLoreReader, question: string, model: CampaignModel,
  options: { signal?: AbortSignal; onRound?: (round: number) => void; previous?:CampaignPrior } = {},
): Promise<CampaignAnswer> {
  const normalized = question.trim();
  if (!normalized || normalized.length > 600) throw new Error("Escribí una pregunta de hasta 600 caracteres.");
  const check = () => options.signal?.throwIfAborted();
  check();
  const lore = await reader.loadIndex();
  check();
  const entries = new Map(lore.entries.filter(e => allowed.has(e.type)).map(e => [keyOf(e.type, e.id), e]));
  const index = Array.from(entries, ([key, e]) => ({ key, title: e.title, aliases: e.aliases, chapterNumber: e.chapterNumber }));
  if (!index.length) throw new Error("No hay capítulos, personajes ni lugares en la crónica de esta campaña.");
  if (JSON.stringify(index).length > MAX_INDEX_CHARS) throw new Error("El índice completo supera el límite de esta versión experimental.");
  const found = new Map<string, CampaignPassage>(), attempted = new Set<string>();
  const searched = new Map<string, CampaignSearchResult>();
  const docs = new Map<string, Awaited<ReturnType<CampaignLoreReader["read"]>>>();
  const noAnswer = (rounds: number): CampaignAnswer => ({ text: "No pude confirmar una respuesta con los pasajes disponibles.", sources: Array.from(found.values()).slice(0, 6), rounds });
  let contextChars = 0;
  for (let round = 1; round <= MAX_CAMPAIGN_TURNS; round++) {
    check();
    options.onRound?.(round);
    // The first turn contains the complete index and no retrieved texts.
    const action = parseAction(await model({ ...(options.previous?{previous:options.previous}:{}), question: normalized, round, final: round === MAX_CAMPAIGN_TURNS, index, context: [...found.values()], searches: [...searched.values()] }));
    check();
    if (action.action === "answer") {
      const sources = [...new Set(action.citations)].flatMap(cite => found.has(cite) ? [found.get(cite)!] : []);
      if (sources.length && action.text) return { text: action.text, sources, rounds: round };
      // An index is a directory, not evidence. Ask for passages before accepting a factual reply.
      if (round === 1 || (!sources.length && round < MAX_CAMPAIGN_TURNS)) {
        searched.set("sin_fuentes", { query: "La respuesta anterior no citó ningún pasaje válido: primero pedí evidencias.", matches: [] });
        continue;
      }
      return noAnswer(round);
    }
    if (round === MAX_CAMPAIGN_TURNS) return noAnswer(round);
    let changed = false;
    for (const {key, part} of action.reads) {
      const entry = entries.get(key);
      const ref = key + "#" + part;
      if (!entry || attempted.has(ref) || contextChars >= MAX_CONTEXT_CHARS) continue;
      attempted.add(ref);
      if (!docs.has(key)) docs.set(key, await reader.read(entry.type, entry.id));
      check();
      const doc = docs.get(key);
      if (!doc || doc.type !== entry.type || doc.id !== entry.id) continue;
      const partText = passageAt(doc.contentMarkdown, part);
      if (!partText || contextChars + partText.text.length > MAX_CONTEXT_CHARS) continue;
      contextChars += partText.text.length;
      found.set(ref, {ref, title: doc.title, chapterNumber: doc.chapterNumber, ...partText,
        related: doc.related.map(r => keyOf(r.type, r.id)).filter(r => entries.has(r)).slice(0, 20)});
      changed = true;
    }
    for (const query of action.searches) {
      if (searched.has(query)) continue;
      const hits = await reader.search(query, 10);
      check();
      searched.set(query, { query, matches: [...new Set(hits.map(h => keyOf(h.type as LoreEntryType, h.id)).filter(h => entries.has(h)))] });
      changed = true;
    }
    if (!changed) searched.set("sin_novedad", { query: "No se recuperaron datos nuevos en el pedido anterior. Usá otro ID válido o respondé citando las fuentes disponibles.", matches: [] });
  }
  return noAnswer(MAX_CAMPAIGN_TURNS);
}
