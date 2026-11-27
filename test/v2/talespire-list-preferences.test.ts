import { expect, it, vi } from "vitest";
import { loadTaleSpireListPreferences } from "../../src/infrastructure/talespire/talespire-list-preferences";
import { SymbiotePreferences } from "../../src/ui/symbiote-preferences";
import { rememberListPreferences, restoreListPreferences } from "../../src/ui/next/next-filter-preferences";
import { defaultListFilters } from "../../src/ui/next/next-list-filters";

it("restores every list after a fresh browser session and preserves other global data", async () => {
  let blob = JSON.stringify({ unrelated: { value: 42 } });
  const api = { getBlob: async () => blob, setBlob: vi.fn(async (value: string) => { blob = value; }) };
  const preferences = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
  const defaults = () => defaultListFilters([{ id: "level" }, { id: "school" }]);
  const selected = { open: true, query: "escudo", criteria: [
    { id: "school", direction: "desc" as const, values: ["abjuracion", "evocacion"] },
    { id: "level", direction: "asc" as const, values: [] },
  ] };
  for (const scope of ["actions", "spells", "equipment"]) rememberListPreferences(preferences, `next:lists:player:campaign-a:${scope}`, selected);
  preferences.set("auth:email", "private@example.invalid");
  await preferences.flush();
  expect(JSON.parse(blob).unrelated).toEqual({ value: 42 });
  expect(blob).not.toContain("private@example.invalid");
  const restarted = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
  for (const scope of ["actions", "spells", "equipment"]) {
    expect(restoreListPreferences(restarted, `next:lists:player:campaign-a:${scope}`, defaults())).toEqual(selected);
    expect(restoreListPreferences(restarted, `next:lists:player:campaign-b:${scope}`, defaults())).toEqual(defaults());
    expect(restoreListPreferences(restarted, `next:lists:gm:campaign-a:${scope}`, defaults())).toEqual(defaults());
  }
  const writes = api.setBlob.mock.calls.length;
  rememberListPreferences(preferences, "next:lists:player:campaign-a:spells", selected);
  await preferences.flush();
  expect(api.setBlob).toHaveBeenCalledTimes(writes);
});

it("serializes edits made while a write is in flight without losing the last filter configuration", async () => {
  let blob: string | null = null;
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const api = { getBlob: async () => blob, setBlob: vi.fn(async (value: string) => { await gate; blob = value; }) };
  const preferences = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
  preferences.set("next:lists:player:campaign:actions", "first");
  await vi.waitFor(() => expect(api.setBlob).toHaveBeenCalledOnce());
  preferences.set("next:lists:player:campaign:actions", "last");
  preferences.set("next:lists:player:campaign:spells", "other list");
  release(); await preferences.flush();
  const reopened = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
  expect(reopened.get("next:lists:player:campaign:actions")).toBe("last");
  expect(reopened.get("next:lists:player:campaign:spells")).toBe("other list");
});

it("keeps unfamiliar global storage intact and falls back without blocking the sheet", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    for (const blob of ["legacy data", "[]", '{"talespire-charsheet:list-preferences:v1":42}']) {
      const api = { getBlob: async () => blob, setBlob: vi.fn(async () => {}) };
      const fallback = new SymbiotePreferences(null);
      expect(await loadTaleSpireListPreferences(api, fallback)).toBe(fallback);
      expect(api.setBlob).not.toHaveBeenCalled();
    }
  } finally { warn.mockRestore(); }
});

it("retains local choices and retries a failed write at the next flush", async () => {
  let blob: string | null = null;
  const api = { getBlob: async () => blob, setBlob: vi.fn(async (value: string) => { blob = value; }) };
  api.setBlob.mockRejectedValueOnce(new Error("write failed"));
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const preferences = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
    preferences.set("next:lists:player:campaign:actions", "selected");
    await preferences.flush();
    expect(preferences.get("next:lists:player:campaign:actions")).toBe("selected");
    expect(warn).toHaveBeenCalled();
    await preferences.flush();
    const reopened = await loadTaleSpireListPreferences(api, new SymbiotePreferences(null));
    expect(reopened.get("next:lists:player:campaign:actions")).toBe("selected");
  } finally { warn.mockRestore(); }
});
