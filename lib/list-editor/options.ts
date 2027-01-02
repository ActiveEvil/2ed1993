import { BATTLE_PACKS, NO_PRICE, OPTION_LINE_KEYS } from "./constants";
import {
  alternatives,
  canStepUp,
  capOf,
  clashes,
  counted,
  countOf,
  donorOf,
  type Held,
  heldOf,
  isOffered,
  kindOf,
  lacksNeeded,
  modelsOpen,
  mostOf,
  offered,
  openingsOf,
  optionIn,
  type OptionKind,
  profileName,
} from "./held";
import {
  clearBeside,
  fullRows,
  heldAlone,
  heldWith,
  inPlaceOf,
  isSlot,
  itemKey,
  itemStep,
  neededSlot,
  reconcileItems,
  ruleOf,
  slotOf,
  withPlace,
} from "./items";
import {
  type Catalogues,
  type Half,
  type ItemLine,
  type TakenLine,
} from "./types";
import { priceRow } from "@/lib/catalogue";
import { itemName } from "@/lib/item-words";
import { DASH } from "@/lib/option-scope";
import { type CatalogueOption, optionName } from "@/lib/option-words";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, opensSection, sum } from "@/lib/pricing";
import { type OptionTaken, type UnitTaken } from "@/lib/taken";

export const dropOption = (
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
): UnitTaken => reconcileItems(catalogues, removeOption(unit, optionId));

export function reconcileOptions(
  catalogues: Catalogues,
  unit: UnitTaken,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  if (!held || unit.options.length === 0) {
    return unit;
  }
  const kept: OptionTaken[] = [];
  for (const taken of unit.options) {
    const option = optionIn(held, taken.unitOptionId);
    const kind = option && kindOf(held, option);
    if (!option || !kind || kind === "whole" || !isOffered(held, option)) {
      kept.push(taken);
      continue;
    }
    const count = Math.min(
      countOf(taken, kind),
      mostOf(held, { ...unit, options: kept }, option),
    );
    if (count >= 1) {
      kept.push(counted(taken, kind, count));
    }
  }
  return { ...unit, options: kept };
}

export const removeOption = (unit: UnitTaken, optionId: number): UnitTaken => ({
  ...unit,
  options: unit.options.filter((taken) => taken.unitOptionId !== optionId),
});

const withOptionCount = (
  unit: UnitTaken,
  optionId: number,
  kind: OptionKind,
  count: number,
): UnitTaken =>
  count < 1
    ? removeOption(unit, optionId)
    : unit.options.some((each) => each.unitOptionId === optionId)
      ? {
          ...unit,
          options: unit.options.map((each) =>
            each.unitOptionId === optionId ? counted(each, kind, count) : each,
          ),
        }
      : {
          ...unit,
          options: [
            ...unit.options,
            counted({ unitOptionId: optionId }, kind, count),
          ],
        };

function stepIn(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  by: 1 | -1,
  holding: boolean,
): UnitTaken {
  const optionId = option.id;
  const kind = kindOf(held, option);
  const taken = unit.options.find((each) => each.unitOptionId === optionId);
  const count = !taken ? 0 : kind === "whole" ? 1 : countOf(taken, kind);
  if (by < 0) {
    return taken && !(holding && count <= 1)
      ? withOptionCount(unit, optionId, kind, count - 1)
      : unit;
  }
  if (kind === "whole") {
    return taken
      ? unit
      : {
          ...unit,
          options: [
            ...unit.options.filter((each) => {
              const other = optionIn(held, each.unitOptionId);
              return !other || !alternatives(option, other);
            }),
            { unitOptionId: optionId },
          ],
        };
  }
  if (count < mostOf(held, unit, option)) {
    return withOptionCount(unit, optionId, kind, count + 1);
  }
  if (holding) {
    return unit;
  }
  const donor = donorOf(held, unit, option);
  const from = donor && optionIn(held, donor.unitOptionId);
  if (!donor || !from || count >= capOf(held, unit, option)) {
    return unit;
  }
  const fromKind = kindOf(held, from);
  return withOptionCount(
    withOptionCount(unit, from.id, fromKind, countOf(donor, fromKind) - 1),
    optionId,
    kind,
    count + 1,
  );
}

export function stepOption(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  if (
    !held ||
    !option ||
    (by > 0 &&
      (clashes(held, unit, option.affiliation_id, option) ||
        lacksNeeded(held, unit, option)))
  ) {
    return unit;
  }
  const start =
    by > 0 && !unit.options.some((each) => each.unitOptionId === optionId)
      ? clearBeside(held, unit, option, true)
      : unit;
  const next = stepIn(held, start, option, by, holding);
  const upgrading =
    option.to_unit_profile_id !== null &&
    !unit.options.some((each) => each.unitOptionId === optionId);
  return next === start
    ? unit
    : reconcileItems(catalogues, next, upgrading ? fullRows(held, unit) : []);
}

export const halvesOf = (taken: OptionTaken | undefined): Half[] =>
  !taken
    ? []
    : taken.half === "a" || taken.half === "b"
      ? [taken.half]
      : ["a", "b"];

export const heldHalf = (
  unit: UnitTaken,
  option: CatalogueOption,
  taken: OptionTaken,
) =>
  option.per_half && unit.split && (taken.half === "a" || taken.half === "b")
    ? taken.half
    : null;

// LB-265, LB-268
export function splitPack(
  catalogues: Catalogues,
  unit: UnitTaken,
  on: boolean,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  if (!held || Boolean(unit.split) === on) {
    return unit;
  }
  const perHalf = (taken: OptionTaken) =>
    optionIn(held, taken.unitOptionId)?.per_half === true;
  if (on) {
    return {
      ...unit,
      split: true,
      options: unit.options.map((taken) =>
        perHalf(taken) ? { ...taken, half: "both" } : taken,
      ),
    };
  }
  const joined: UnitTaken = {
    ...unit,
    options: unit.options.flatMap((taken) => {
      if (!perHalf(taken)) {
        return [taken];
      }
      if (taken.half === "a" || taken.half === "b") {
        return [];
      }
      const whole = { ...taken };
      delete whole.half;
      return [whole];
    }),
  };
  delete joined.split;
  return joined;
}

// LB-266
export function stepHalf(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  half: Half,
  on: boolean,
): UnitTaken {
  const option = optionIn(heldOf(catalogues, unit), optionId);
  if (!option?.per_half || !unit.split) {
    return unit;
  }
  const taken = unit.options.find((each) => each.unitOptionId === optionId);
  const halves = new Set(halvesOf(taken));
  if (halves.has(half) === on) {
    return unit;
  }
  if (on) {
    halves.add(half);
  } else {
    halves.delete(half);
  }
  if (halves.size === 0) {
    return removeOption(unit, optionId);
  }
  const next: OptionTaken["half"] = halves.size === 2 ? "both" : [...halves][0];
  return taken
    ? {
        ...unit,
        options: unit.options.map((each) =>
          each.unitOptionId === optionId ? { ...each, half: next } : each,
        ),
      }
    : {
        ...unit,
        options: [...unit.options, { unitOptionId: optionId, half: next }],
      };
}

export const takeOption = (
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
): UnitTaken =>
  unit.options.some((taken) => taken.unitOptionId === optionId)
    ? unit
    : stepOption(catalogues, unit, optionId, 1);

export function takenLines(
  catalogues: Catalogues,
  unit: UnitTaken,
  price: UnitPrice | undefined,
): TakenLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  return offered(held, unit).flatMap((option): TakenLine[] => {
    const taken = unit.options.find((each) => each.unitOptionId === option.id);
    if (!taken || opensSection(option)) {
      return [];
    }
    const kind = kindOf(held, option);
    const row = priceRow(held.catalogue, held.entry.id, option.id);
    const given =
      option.weapon_id !== null ||
      option.armour_id !== null ||
      option.wargear_card_id !== null;
    const count =
      kind === "whole"
        ? given && (row?.points_percent ?? null) === null
          ? modelsOpen(held.catalogue, unit, option) * (option.quantity ?? 1)
          : 1
        : countOf(taken, kind);
    const name = optionName(held.catalogue, option);
    const half = heldHalf(unit, option, taken);
    const shown = half ? count / 2 : count;
    const lines = (price?.lines ?? []).filter(
      (line) =>
        OPTION_LINE_KEYS.has(line.key) &&
        line.rows.some(
          (row) => row.table === "unit_options" && row.id === option.id,
        ),
    );
    return [
      {
        optionId: option.id,
        name,
        label: withPlace(
          `${shown > 1 ? `${name} ×${shown}` : name}${
            half ? `, ${BATTLE_PACKS[half].toLowerCase()}` : ""
          }`,
          inPlaceOf(held.catalogue, option),
        ),
        price:
          lines.length === 0
            ? NO_PRICE
            : formatPoints(sum(lines.map((line) => line.amount))),
        stepped: kind !== "whole" && capOf(held, unit, option) > 1,
        more: kind !== "whole" && canStepUp(held, unit, option),
        holdFewer: kind !== "whole" && count > 1,
        holdMore: kind !== "whole" && count < mostOf(held, unit, option),
      },
    ];
  });
}

export function itemLines(catalogues: Catalogues, unit: UnitTaken): ItemLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const openings = openingsOf(held, unit);
  return openings.flatMap((opening) =>
    opening.sections.flatMap(({ section, items }) =>
      items.flatMap((item): ItemLine[] => {
        const slot = slotOf(opening, item.id);
        const taken = unit.items.find((each) => isSlot(each, slot));
        if (!taken) {
          return [];
        }
        const needed = neededSlot(held, openings, opening, item.id);
        const paired =
          needed &&
          heldWith(held, openings, unit, needed) <=
            (unit.items.find((each) => isSlot(each, needed))?.holders ?? 0)
            ? held.catalogue.items.find((each) => each.id === needed.itemId)
            : undefined;
        const holders = paired
          ? taken.holders
          : heldAlone(held, openings, unit, slot);
        if (holders < 1) {
          return [];
        }
        const rule = ruleOf(unit, opening, section);
        const own = itemName(held.catalogue, item);
        const words = paired
          ? `${own}, ${itemName(held.catalogue, paired)}`
          : own;
        const points =
          paired && item.points !== null && paired.points !== null
            ? item.points + paired.points
            : paired
              ? null
              : item.points;
        const name =
          slot.profileId === undefined
            ? words
            : `${profileName(catalogues, slot.profileId)} ${DASH} ${words}`;
        const stepped = rule.mode !== "uniform" && rule.each > 1;
        return [
          {
            key: itemKey(slot),
            slot,
            name,
            label: withPlace(
              holders > 1 ? `${name} ×${holders}` : name,
              inPlaceOf(held.catalogue, opening.option),
            ),
            price: points === null ? NO_PRICE : formatPoints(points * holders),
            stepped,
            more:
              stepped &&
              itemStep(held, openings, unit, slot, 1, false) !== null,
            holdFewer: stepped && holders > 1,
            holdMore:
              stepped && itemStep(held, openings, unit, slot, 1, true) !== null,
          },
        ];
      }),
    ),
  );
}
