import type { CampaignLoreReader } from "../application/ports/campaign-lore-reader";
export type LoreProbe = { chapter: number; title: string; excerpt: string };
export async function loadLoreProbe(reader: CampaignLoreReader): Promise<LoreProbe | null> {
  const hit = (await reader.search("Custodio de Ejemplo", 30)).find(row => row.type === "chapter" && row.chapterNumber === 32);
  if (!hit) return null;
  const chapter = await reader.read("chapter", hit.id);
  if (chapter?.type !== "chapter" || chapter.chapterNumber !== 32) return null;
  const excerpt = chapter.contentMarkdown.split(/\n\s*\n/).map(part => part.trim()).find(part =>
    part.startsWith("En la parte de atrás se encontraron con") && part.includes("Custodio de Ejemplo") && !part.includes("PENDIENTE DE PRUEBA"));
  if (!excerpt || excerpt.length > 1800 || !chapter.title.trim() || chapter.title.length > 180) return null;
  return {chapter: 32, title: chapter.title, excerpt};
}
