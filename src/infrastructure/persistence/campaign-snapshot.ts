import { z } from "zod";
import {
  CampaignV2Schema,
  type CampaignV2,
} from "../../domain/character/character-v2";
import { checksumJson } from "../../shared/hash";
import { cloneJson } from "../../shared/json";
import { JsonObjectSchema } from "../../shared/json";
import { characterColorForId } from "../../domain/character/create-character";
import {
  CampaignRepositoryConflictError,
  CampaignRepositoryCorruptionError,
  type CampaignSnapshot,
  type SaveExpectation,
} from "../../application/ports/campaign-repository";
import { migrateLegacyCampaignSpellClasses } from "./legacy-spell-class-migration";

export const CampaignEnvelopeSchema = z.object({
  format: z.literal("talespire-toolset-campaign-v2"),
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
  campaign: JsonObjectSchema,
});

export type CampaignEnvelope = z.infer<typeof CampaignEnvelopeSchema>;

// Keep one validated envelope as text, rather than retaining another full object graph.
// Every caller still gets its own mutable snapshot. A different byte changes the cache key.
let decodedEnvelope: {raw:string; snapshot:string} | undefined;
const MAX_CACHED_ENVELOPE_LENGTH = 5_000_000;

export async function createCampaignSnapshot(
  input: CampaignV2,
): Promise<CampaignSnapshot> {
  const campaign = CampaignV2Schema.parse(input);
  return {
    campaign: cloneJson(campaign),
    checksum: await checksumJson(campaign),
  };
}

export async function decodeCampaignEnvelope(
  raw: string,
): Promise<CampaignSnapshot> {
  if (decodedEnvelope?.raw===raw) return JSON.parse(decodedEnvelope.snapshot) as CampaignSnapshot;
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch (error) {
    throw new CampaignRepositoryCorruptionError(
      "Stored campaign is not valid JSON",
      { cause: error },
    );
  }

  const parsed = CampaignEnvelopeSchema.safeParse(input);
  if (!parsed.success) {
    throw new CampaignRepositoryCorruptionError(
      `Stored campaign envelope is invalid: ${parsed.error.issues[0]?.message ?? "unknown error"}`,
    );
  }

  const storedChecksum = await checksumJson(parsed.data.campaign);
  if (storedChecksum !== parsed.data.checksum) {
    throw new CampaignRepositoryCorruptionError(
      `Stored campaign checksum mismatch: declared ${parsed.data.checksum}, calculated ${storedChecksum}`,
    );
  }

  const migratedCampaign = migrateLegacyCampaignSpellClasses(parsed.data.campaign);
  const normalized = CampaignV2Schema.safeParse(migratedCampaign);
  if (!normalized.success) {
    const issue = normalized.error.issues[0];
    const location = issue?.path.length ? `${issue.path.join(".")}: ` : "";
    throw new CampaignRepositoryCorruptionError(
      `Stored campaign is invalid: ${location}${issue?.message ?? "unknown error"}`,
    );
  }
  const rawCharacters = migratedCampaign.characters;
  const rawCharacterMap = rawCharacters !== null && rawCharacters !== undefined && !Array.isArray(rawCharacters) && typeof rawCharacters === "object"
    ? rawCharacters
    : {};
  const campaign = CampaignV2Schema.parse({
    ...normalized.data,
    characters: Object.fromEntries(Object.entries(normalized.data.characters).map(([id, character]) => {
      const rawCharacter = rawCharacterMap[id];
      const hadColor = rawCharacter !== null && rawCharacter !== undefined && !Array.isArray(rawCharacter) && typeof rawCharacter === "object" && typeof rawCharacter.color === "string";
      return [id, hadColor ? character : { ...character, color: characterColorForId(id) }];
    })),
  });
  const actualChecksum = await checksumJson(campaign);

  const snapshot = {
    campaign: cloneJson(campaign),
    checksum: actualChecksum,
  };
  decodedEnvelope=raw.length<=MAX_CACHED_ENVELOPE_LENGTH?{raw,snapshot:JSON.stringify(snapshot)}:undefined;
  return snapshot;
}

export function encodeCampaignEnvelope(snapshot: CampaignSnapshot): string {
  const envelope: CampaignEnvelope = {
    format: "talespire-toolset-campaign-v2",
    checksum: snapshot.checksum,
    campaign: snapshot.campaign,
  };
  return JSON.stringify(envelope);
}

export function assertSaveExpectation(
  expectation: SaveExpectation,
  current: CampaignSnapshot | null,
): void {
  if (expectation.kind === "empty") {
    if (current !== null) {
      throw new CampaignRepositoryConflictError("empty", current.checksum);
    }
    return;
  }

  if (current?.checksum !== expectation.checksum) {
    throw new CampaignRepositoryConflictError(
      expectation.checksum,
      current?.checksum ?? null,
    );
  }
}
