import { type Half } from "./types";
import { type OptionGroup } from "@/lib/option-order";
import { type PriceLine, BASIS } from "@/lib/pricing";

export const UPGRADE_BASES: ReadonlySet<number | null> = new Set([
  BASIS.perEntry,
  BASIS.perModel,
  BASIS.perBase,
  BASIS.perModelUpgrade,
]);

export const ONE_MODEL_BASES: ReadonlySet<number | null> = new Set([
  BASIS.perModel,
  BASIS.perModelUpgrade,
]);

export const PANEL_GROUPS: [OptionGroup, string][] = [
  ["wargear", "Wargear"],
  ["special", "Special"],
];

export const QUANTITY_MODES: ReadonlySet<string | null> = new Set([
  "add",
  "replace",
  "crew",
]);

export const OPTION_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "option",
  "mastery",
  "upgrade",
  "card_grant",
  "surcharge",
]);

export const NO_PRICE = "Not priced";

export const MUST_TAKE_ONE_OF = "Must take one of";

// LB-317
export const noOtherItems = (armour: string) =>
  `A character in ${armour} takes no other items from the wargear list.`;

// LB-317
export const noHeavyWeapon = (unit: string) =>
  `A character takes the gunner's place, and the ${unit} then carries no heavy weapon.`;

export const FIRST_BATTLE_PACK = "First battle pack";

export const SECOND_BATTLE_PACK = "Second battle pack";

export const HALVES: Half[] = ["a", "b"];

export const BATTLE_PACKS: Record<Half, string> = {
  a: FIRST_BATTLE_PACK,
  b: SECOND_BATTLE_PACK,
};

// LB-256
export const BOUGHT = " bought from Support";
