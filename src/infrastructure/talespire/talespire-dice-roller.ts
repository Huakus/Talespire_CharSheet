import type {
  DiceRollRequest,
  DiceRollResult,
  DiceRoller,
} from "../../application/ports/dice-roller";
import { normalizeDiceExpression } from "../../domain/dice/dice-expression";
import { resolveAbilityCheckRoll, validateAbilityCheckRoll } from "../../domain/dice/ability-check-roll";

export interface TaleSpireDiceApi {
  putDiceInTray(
    rolls: { name: string; roll: string }[],
    quietResults: boolean,
  ): Promise<unknown>;
  evaluateDiceResultsGroup?(group: unknown): Promise<number>;
  sendDiceResult?(groups: unknown[], rollId: string): Promise<unknown>;
}

export interface TaleSpireResolvedRoll {
  combatantId?:string;
  name: string;
  total: number;
  characterId?: string;
  correlationId?: string;
  purpose?: "initiative";
  encounterId?: string;
  initiativeEpoch?: number;
  detail?: string;
}

export class TaleSpireDiceRoller implements DiceRoller {
  private readonly pending = new Map<string, DiceRollRequest>();
  private readonly listeners = new Set<(result: TaleSpireResolvedRoll) => void>();
  private readonly cancellationListeners = new Set<(correlationId: string) => void>();

  constructor(private readonly api: TaleSpireDiceApi) {}

  subscribe(listener: (result: TaleSpireResolvedRoll) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  subscribeCancellations(listener: (correlationId: string) => void): () => void {
    this.cancellationListeners.add(listener);
    return () => this.cancellationListeners.delete(listener);
  }

  async roll(request: DiceRollRequest): Promise<DiceRollResult> {
    validateAbilityCheckRoll(request);
    const suffix = request.mode === "advantage"
      ? " (Ventaja)"
      : request.mode === "disadvantage"
        ? " (Desventaja)"
        : "";
    const publicName = request.visibility === "total" ? request.name.replace(/\d*d\d+(?:[+-]\d+)?|[+-]\s*\d+/gi, "").trim() || "Tirada de criatura" : request.name;
    const rolls = request.expressions.flatMap((expression, index) => {
      const roll = {
        name: `${publicName}${request.expressions.length > 1 ? ` ${index + 1}` : ""}${suffix}`,
        roll: normalizeDiceExpression(expression),
      };
      return request.mode === "normal" || !expression.toLowerCase().includes("d20")
        ? [roll]
        : [roll, { ...roll }];
    });
    const submitted = await this.api.putDiceInTray(rolls, true);
    const rollId = typeof submitted === "string"
      ? submitted
      : submitted !== null && typeof submitted === "object" && typeof Reflect.get(submitted, "rollId") === "string"
        ? String(Reflect.get(submitted, "rollId"))
        : null;
    if (rollId) this.pending.set(rollId, request);
    return {
      kind: "submitted",
      summary: `${request.name} enviado a la bandeja de TaleSpire.`,
      totals: [],
    };
  }

  async handleRollEvent(event: unknown): Promise<void> {
    if (event === null || typeof event !== "object") return;
    const kind = Reflect.get(event, "kind");
    const payload = Reflect.get(event, "payload");
    if (payload === null || typeof payload !== "object") return;
    const rollId = Reflect.get(payload, "rollId");
    if (kind === "rollRemoved" && typeof rollId === "string") {
      const request = this.pending.get(rollId);
      this.pending.delete(rollId);
      if (request?.correlationId) this.cancellationListeners.forEach((listener) => listener(request.correlationId!));
      return;
    }
    if (kind !== "rollResults") return;
    const groups = Reflect.get(payload, "resultsGroups");
    if (typeof rollId !== "string" || !Array.isArray(groups)) return;
    const request = this.pending.get(rollId);
    if (!request) return;
    this.pending.delete(rollId);
    const totals = await Promise.all(groups.map((group) => this.evaluateGroup(group)));
    const resolvedGroups = this.resolveGroups(request, groups, totals);
    const total = resolveAbilityCheckRoll(request, resolvedGroups.totals)[0];
    if (total !== undefined && Number.isFinite(total)) {
      const resolved = { name: request.name, total,
        detail: groups.map((group, i) => `${request.name}${groups.length > 1 ? ` ${i + 1}` : ""}: ${describeResult(group && typeof group === "object" ? Reflect.get(group, "result") : group)} = ${totals[i]}`).join(" · "),
        ...(request.purpose ? { purpose: request.purpose } : {}),
        ...(request.encounterId ? { encounterId: request.encounterId } : {}),
        ...(request.initiativeEpoch === undefined ? {} : { initiativeEpoch: request.initiativeEpoch }),
        ...(request.characterId ? { characterId: request.characterId } : {}),
        ...(request.combatantId?{combatantId:request.combatantId}:{}),
        ...(request.correlationId ? { correlationId: request.correlationId } : {}),
      };
      this.listeners.forEach((listener) => listener(resolved));
    }
    if (Reflect.get(payload, "gmOnly") === true) return;
    const publicGroups = request.visibility === "total"
      ? resolvedGroups.totals.map((value, index) => ({ name: `${request.name.replace(/\d*d\d+(?:[+-]\d+)?|[+-]\s*\d+/gi, "").trim() || "Tirada de criatura"}${request.expressions.length > 1 ? ` ${index + 1}` : ""}`, result: { value } }))
      : resolvedGroups.groups;
    await this.api.sendDiceResult?.(publicGroups, rollId);
  }

  private resolveGroups(
    request: DiceRollRequest,
    groups: unknown[],
    totals: number[],
  ): { groups: unknown[]; totals: number[] } {
    if (request.mode === "normal") return { groups, totals };
    const resolvedGroups: unknown[] = [];
    const resolvedTotals: number[] = [];
    let cursor = 0;
    for (const expression of request.expressions) {
      const candidateCount = expression.toLowerCase().includes("d20") ? 2 : 1;
      const candidateGroups = groups.slice(cursor, cursor + candidateCount);
      const candidateTotals = totals.slice(cursor, cursor + candidateCount);
      cursor += candidateCount;
      if (!candidateGroups.length) continue;
      const selectedIndex = candidateTotals.reduce((selected, total, index) => {
        const selectedTotal = candidateTotals[selected];
        if (selectedTotal === undefined) return index;
        return request.mode === "advantage"
          ? total > selectedTotal ? index : selected
          : total < selectedTotal ? index : selected;
      }, 0);
      resolvedGroups.push(candidateGroups[selectedIndex]);
      resolvedTotals.push(candidateTotals[selectedIndex] ?? 0);
    }
    return { groups: resolvedGroups, totals: resolvedTotals };
  }

  private async evaluateGroup(group: unknown): Promise<number> {
    if (this.api.evaluateDiceResultsGroup) return this.api.evaluateDiceResultsGroup(group);
    if (group === null || typeof group !== "object") return 0;
    return this.evaluateResult(Reflect.get(group, "result"));
  }

  private evaluateResult(result: unknown): number {
    if (result === null || typeof result !== "object") return 0;
    const value = Reflect.get(result, "value");
    if (typeof value === "number") return value;
    const rolled = Reflect.get(result, "results");
    if (Array.isArray(rolled)) return rolled.reduce<number>((sum, entry) => sum + (Number(entry) || 0), 0);
    const operands = Reflect.get(result, "operands");
    if (!Array.isArray(operands)) return 0;
    const values = operands.map((operand) => this.evaluateResult(operand));
    return Reflect.get(result, "operator") === "-"
      ? (values[0] ?? 0) - values.slice(1).reduce((sum, entry) => sum + entry, 0)
      : values.reduce((sum, entry) => sum + entry, 0);
  }
}

function describeResult(input: unknown): string {
  if (!input || typeof input !== "object") return "resultado de TaleSpire";
  const dice = Reflect.get(input, "results"), kind = Reflect.get(input, "kind");
  if (Array.isArray(dice)) return `${String(kind ?? "dados")}[${dice.join(", ")}]`;
  const value = Reflect.get(input, "value");
  if (typeof value === "number") return String(value);
  const operands = Reflect.get(input, "operands");
  return Array.isArray(operands) ? `(${operands.map(describeResult).join(` ${String(Reflect.get(input, "operator"))} `)})` : "resultado de TaleSpire";
}
