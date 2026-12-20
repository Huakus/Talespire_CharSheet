import { expect, it, vi } from "vitest";
import { loadLoreProbe } from "../../src/ui/chatgpt-lore-probe";
const excerpt = "En la parte de atrás se encontraron con **Custodio de Ejemplo**. Dos viajeros se quedaron.";
const fixture = () => ({
  search: vi.fn().mockResolvedValue([{ type: "event", chapterNumber: 32, id: 77 }, { type: "chapter", chapterNumber: 32, id: 99 }]),
  read: vi.fn().mockResolvedValue({ type: "chapter", chapterNumber: 32, title: "Sala de Ejemplo", contentMarkdown: "INTRO\n\n"+excerpt+"\n\n> **PENDIENTE DE PRUEBA:** no enviar\n\nOTRO PÁRRAFO" }),
  loadIndex: vi.fn(),
});
it("passes only the selected paragraph and real chapter source", async () => {
  const reader = fixture();
  expect(await loadLoreProbe(reader)).toEqual({ chapter: 32, title: "Sala de Ejemplo", excerpt });
  expect(reader.read).toHaveBeenCalledExactlyOnceWith("chapter", 99);
  expect(reader.loadIndex).not.toHaveBeenCalled();
});
it("does not read an inaccessible or unmatched chapter or use unrelated text", async () => {
  const reader = fixture();
  reader.search.mockResolvedValueOnce([{type:"chapter", chapterNumber: 31, id: 31}]);
  expect(await loadLoreProbe(reader)).toBeNull();
  expect(reader.read).not.toHaveBeenCalled();
  reader.read.mockResolvedValueOnce(null);
  expect(await loadLoreProbe(reader)).toBeNull();
  reader.read.mockResolvedValueOnce({ type: "chapter", chapterNumber: 32, title: "Otro", contentMarkdown: excerpt + " ".repeat(20) + "x".repeat(1800) });
  expect(await loadLoreProbe(reader)).toBeNull();
});
