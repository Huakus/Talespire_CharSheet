import { z } from "zod";

export const MerchantStateSchema = z.enum(["active", "unconscious", "dead"]);

export const MerchantInteractionSchema = z.object({
  interaction: z.boolean(),
  barter: z.boolean(),
  loot: z.boolean(),
  commissionPercent: z.number().finite().min(0).max(100),
  fundsCopper: z.number().int().nonnegative(),
  state: MerchantStateSchema,
});

export type MerchantState = z.infer<typeof MerchantStateSchema>;
export type MerchantInteraction = z.infer<typeof MerchantInteractionSchema>;

export const DEFAULT_MERCHANT_INTERACTION: MerchantInteraction = {
  interaction: true,
  barter: true,
  loot: false,
  commissionPercent: 20,
  fundsCopper: 10_000,
  state: "active",
};

export function normalizeMerchantInteraction(value: unknown): MerchantInteraction {
  const source = value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const integer = (key: keyof MerchantInteraction, fallback = 0): number => {
    const parsed = Number(source[key] ?? fallback);
    return Number.isSafeInteger(parsed) ? parsed : fallback;
  };
  const enabled = (key: keyof MerchantInteraction, fallback: boolean): boolean =>
    source[key] === undefined ? fallback : source[key] === true || source[key] === "true" || source[key] === 1;
  const state = MerchantStateSchema.safeParse(source.state);
  return MerchantInteractionSchema.parse({
    interaction: enabled("interaction", true),
    barter: enabled("barter", true),
    loot: enabled("loot", false),
    commissionPercent: Math.min(100, Math.max(0, Number(source.commissionPercent ?? 20) || 0)),
    fundsCopper: Math.max(0, integer("fundsCopper", 10_000)),
    state: state.success ? state.data : "active",
  });
}

function normalized(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z]/g, "");
}

const COPPER_BY_UNIT: Record<string, number> = {
  cp: 1, pc: 1, copper: 1, copperpiece: 1, copperpieces: 1, cobres: 1,
  sp: 10, pp: 10, silver: 10, silverpiece: 10, silverpieces: 10, plata: 10,
  ep: 50, pe: 50, electrum: 50, electrumpiece: 50, electrumpieces: 50, electro: 50,
  gp: 100, po: 100, gold: 100, goldpiece: 100, goldpieces: 100, oro: 100,
  platinum: 1_000, ppl: 1_000, platinumpiece: 1_000, platinumpieces: 1_000, platino: 1_000,
};

export function inventoryCostInCopper(cost: { quantity: number; unit: string }): number {
  return Math.max(0, Math.round(cost.quantity * (COPPER_BY_UNIT[normalized(cost.unit)] ?? 1)));
}

export interface MerchantBarterTotals {
  buySubtotalCopper: number;
  sellSubtotalCopper: number;
  netBaseCopper: number;
  commissionCopper: number;
  characterCurrencyDeltaCopper: number;
  merchantCurrencyDeltaCopper: number;
}

export function merchantBarterTotals(
  buySubtotalCopper: number,
  sellSubtotalCopper: number,
  commissionPercent: number,
): MerchantBarterTotals {
  const buys = Math.max(0, Math.trunc(buySubtotalCopper));
  const sales = Math.max(0, Math.trunc(sellSubtotalCopper));
  const netBaseCopper = buys - sales;
  const rate = Math.min(100, Math.max(0, Number(commissionPercent) || 0)) / 100;
  const commissionCopper = Math.round(Math.abs(netBaseCopper) * rate);
  const characterCurrencyDeltaCopper = netBaseCopper > 0
    ? -(netBaseCopper + commissionCopper)
    : netBaseCopper < 0
      ? Math.abs(netBaseCopper) - commissionCopper
      : 0;
  return {
    buySubtotalCopper: buys,
    sellSubtotalCopper: sales,
    netBaseCopper,
    commissionCopper,
    characterCurrencyDeltaCopper,
    merchantCurrencyDeltaCopper: -characterCurrencyDeltaCopper,
  };
}

export function merchantCanBeLooted(interaction: MerchantInteraction): boolean {
  return interaction.interaction && interaction.loot && interaction.state !== "active";
}
