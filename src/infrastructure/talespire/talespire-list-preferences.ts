import { SymbiotePreferences } from "../../ui/symbiote-preferences";
import type { TaleSpireBlobApi } from "./talespire-campaign-blob-store";

const NAMESPACE = "talespire-charsheet:list-preferences:v1";
const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

async function read(api: TaleSpireBlobApi): Promise<Record<string, unknown>> {
  const raw = await api.getBlob();
  const root: unknown = raw ? JSON.parse(raw) : {};
  if (!isRecord(root)) throw new Error("El almacenamiento global de preferencias no es un objeto JSON.");
  if (root[NAMESPACE] !== undefined && !isRecord(root[NAMESPACE])) throw new Error("Formato de preferencias de listas no reconocido.");
  return root;
}

/** Only list settings are mirrored to TaleSpire's client-local global blob.
 * Preserve other global data and never use the campaign blob for preferences. */
class TaleSpireListPreferences extends SymbiotePreferences {
  private readonly values = new Map<string, string | null>();
  private readonly dirty = new Map<string, string | null>();
  private writing: Promise<void> | null = null;

  constructor(private readonly api: TaleSpireBlobApi, private readonly fallback: SymbiotePreferences, root: Record<string, unknown>) {
    super(null);
    for (const [key, value] of Object.entries(root[NAMESPACE] ?? {})) {
      if (key.startsWith("next:lists:") && typeof value === "string") this.values.set(key, value);
    }
  }

  override get(key: string): string | null {
    return this.values.has(key) ? this.values.get(key) ?? null : this.fallback.get(key);
  }

  override set(key: string, value: string | null): void {
    this.fallback.set(key, value);
    if (!key.startsWith("next:lists:")) return;
    if (!this.values.has(key) || this.values.get(key) !== value) {
      this.values.set(key, value);
      this.dirty.set(key, value);
    }
    if (this.dirty.size) this.schedule();
  }

  private schedule(): void {
    if (this.writing) return;
    let failed = false;
    this.writing = Promise.resolve().then(async () => {
      while (this.dirty.size) {
        const changes = new Map(this.dirty);
        const root = await read(this.api);
        const saved = { ...root[NAMESPACE] as Record<string, unknown> | undefined };
        for (const [key, value] of changes) {
          if (value === null) delete saved[key]; else saved[key] = value;
        }
        root[NAMESPACE] = saved;
        await this.api.setBlob(JSON.stringify(root));
        for (const [key, value] of changes) if (this.dirty.get(key) === value) this.dirty.delete(key);
      }
    }).catch(error => { failed = true; console.warn("SYMBIOTE_LIST_PREFERENCES_NOT_SAVED", error); })
      .finally(() => {
        this.writing = null;
        if (!failed && this.dirty.size) this.schedule();
      });
  }

  override async flush(): Promise<void> {
    if (this.dirty.size) this.schedule();
    while (this.writing) await this.writing;
  }
}

export async function loadTaleSpireListPreferences(api: TaleSpireBlobApi | undefined, fallback: SymbiotePreferences): Promise<SymbiotePreferences> {
  if (!api) return fallback;
  try { return new TaleSpireListPreferences(api, fallback, await read(api)); }
  catch (error) {
    console.warn("SYMBIOTE_LIST_PREFERENCES_UNAVAILABLE", error);
    return fallback;
  }
}
