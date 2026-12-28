import { cardName } from "./cards";
import { datafaxHeld, datafaxName, freeOf, groupCap, groupOf } from "./datafax";
import { alternatives, heldOf, offered, ownOpening, profileName } from "./held";
import { weaponName } from "./names";
import { type Catalogues } from "./types";
import { type RowRef, byId } from "@/lib/catalogue";
import { itemName } from "@/lib/item-words";
import { type CatalogueOption, optionName } from "@/lib/option-words";
import { opensSection, sum } from "@/lib/pricing";
import { type UnitTaken } from "@/lib/taken";

export const choicesLine = (count: number) =>
  `${count} ${count === 1 ? "choice is" : "choices are"} not yet made`;

function toMake(
  catalogues: Catalogues,
  unit: UnitTaken,
): { count: number; weapons: boolean } {
  const held = heldOf(catalogues, unit);
  const compulsory = held
    ? offered(held, unit).filter((option) => !option.optional)
    : [];
  const together = (a: CatalogueOption, b: CatalogueOption) =>
    a === b || alternatives(a, b);
  const armed = (option: CatalogueOption) =>
    opensSection(option)
      ? held !== null &&
        (ownOpening(held, unit, option)?.sections ?? []).every((part) =>
          part.items.every((item) => item.weapon_id !== null),
        )
      : option.weapon_id !== null;
  const firsts = compulsory.filter(
    (option, index) =>
      compulsory.findIndex((other) => together(option, other)) === index,
  );
  let count = 0;
  let weapons = true;
  for (const first of firsts) {
    const members = compulsory.filter((other) => together(first, other));
    const chosen = unit.options.filter((taken) =>
      members.some((member) => member.id === taken.unitOptionId),
    );
    const left = chosen.length > 0 ? 0 : 1;
    count += left;
    if (left > 0 && !members.every(armed)) {
      weapons = false;
    }
  }
  const { rows, picks } = datafaxHeld(catalogues, unit);
  for (const row of rows) {
    const members = groupOf(rows, row);
    if (row.optional || row.alternative === 0 || members[0] !== row) {
      continue;
    }
    if (!freeOf(rows, row)) {
      const chosen = picks.filter((pick) =>
        members.some((member) => member.id === pick.rowId),
      ).length;
      count += Math.max(groupCap(row) - chosen, 0);
    }
  }
  return { count, weapons };
}

export const choicesToMake = (catalogues: Catalogues, unit: UnitTaken) =>
  toMake(catalogues, unit).count;

export const listChoicesToMake = (catalogues: Catalogues, units: UnitTaken[]) =>
  sum(units.map((unit) => choicesToMake(catalogues, unit)));

export function toMakeLine(
  catalogues: Catalogues,
  unit: UnitTaken,
): string | null {
  const { count, weapons } = toMake(catalogues, unit);
  if (count === 0) {
    return null;
  }
  return weapons
    ? `${count} ${count === 1 ? "weapon is" : "weapons are"} not yet chosen.`
    : `${choicesLine(count)}.`;
}

export function choiceName(catalogues: Catalogues, ref: RowRef): string {
  if (ref.table === "unit_profiles") {
    return profileName(catalogues, ref.id);
  }
  if (ref.table === "unit_options") {
    for (const catalogue of catalogues.values()) {
      const option = byId(catalogue, "unitOptions", ref.id);
      if (option) {
        return optionName(catalogue, option);
      }
    }
  }
  if (ref.table === "datafax_locations") {
    for (const catalogue of catalogues.values()) {
      const row = catalogue.units
        .flatMap((candidate) => candidate.datafaxes?.datafax_locations ?? [])
        .find((candidate) => candidate.id === ref.id);
      if (row) {
        return row.name;
      }
    }
  }
  if (ref.table === "unit_profile_weapons") {
    for (const catalogue of catalogues.values()) {
      const row = catalogue.units
        .flatMap((candidate) => candidate.unit_profiles)
        .flatMap((profile) => profile.unit_profile_weapons)
        .find((candidate) => candidate.id === ref.id);
      if (row) {
        return weaponName(catalogue, row.weapon_id) ?? "";
      }
    }
  }
  if (ref.table === "wargear_cards") {
    for (const catalogue of catalogues.values()) {
      if (byId(catalogue, "wargearCards", ref.id)) {
        return cardName(catalogue, ref.id);
      }
    }
  }
  if (ref.table === "vehicle_cards") {
    for (const catalogue of catalogues.values()) {
      const card = byId(catalogue, "vehicleCards", ref.id);
      if (card) {
        return card.name;
      }
    }
  }
  if (ref.table === "wargear_items") {
    for (const catalogue of catalogues.values()) {
      const item = byId(catalogue, "items", ref.id);
      if (item) {
        return itemName(catalogue, item);
      }
    }
  }
  if (ref.table === "datafax_weapons") {
    for (const catalogue of catalogues.values()) {
      const row = catalogue.datafaxWeapons.find(
        (candidate) => candidate.id === ref.id,
      );
      if (row) {
        return datafaxName(catalogue, row);
      }
    }
  }
  return "";
}
