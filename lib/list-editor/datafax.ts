import { MUST_TAKE_ONE_OF, noHeavyWeapon } from "./constants";
import { byPosition, type Held, heldOf, isRidden } from "./held";
import { weaponName } from "./names";
import {
  type Catalogues,
  type OfferedDatafaxGroup,
  type OfferedDatafaxRow,
  type OfferedLoad,
} from "./types";
import { type Catalogue } from "@/lib/catalogue";
import { DASH, TIMES } from "@/lib/option-scope";
import { formatPoints } from "@/lib/points";
import { type DatafaxPick, type UnitTaken } from "@/lib/taken";

export type DatafaxRow = Catalogue["datafaxWeapons"][number];

export function datafaxRows(held: Held): DatafaxRow[] {
  const datafax = held.vehicle?.unit.datafaxes ?? null;
  return datafax
    ? byPosition(
        held.catalogue.datafaxWeapons.filter(
          (row) => row.datafax_id === datafax.id,
        ),
      )
    : [];
}

export const isFixed = (row: DatafaxRow) =>
  !row.optional && row.alternative === 0;

export const groupOf = (rows: DatafaxRow[], row: DatafaxRow) =>
  row.alternative === 0
    ? [row]
    : rows.filter(
        (other) =>
          other.alternative === row.alternative &&
          other.optional === row.optional,
      );

export const groupCap = (row: DatafaxRow) =>
  row.alternative === 0 ? 1 : (row.alternative_max ?? 1);

export const freeOf = (rows: DatafaxRow[], row: DatafaxRow) =>
  row.optional || row.alternative === 0
    ? undefined
    : groupOf(rows, row).find((member) => !member.points);

function newPick(row: DatafaxRow): DatafaxPick {
  const load = row.datafax_weapon_ammunition[0];
  return {
    rowId: row.id,
    ...(load ? { ammunitionId: load.id } : {}),
    ...(row.grant_mode === "add_or_replace"
      ? { fitted: "in_place" as const }
      : {}),
  };
}

export function settled(
  rows: DatafaxRow[],
  picks: DatafaxPick[],
): DatafaxPick[] {
  const missing = rows.filter((row) =>
    isFixed(row)
      ? row.datafax_weapon_ammunition.length > 1 &&
        !picks.some((pick) => pick.rowId === row.id)
      : freeOf(rows, row) === row &&
        !picks.some((pick) =>
          groupOf(rows, row).some((member) => member.id === pick.rowId),
        ),
  );
  return [...picks, ...missing.map(newPick)];
}

export function datafaxHeld(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  const rows = held ? datafaxRows(held) : [];
  return {
    rows,
    picks: settled(rows, unit.datafaxWeapons),
    ridden: held !== null && isRidden(held, unit),
  };
}

export const picksOf = (picks: DatafaxPick[], rowId: number) =>
  picks.filter((pick) => pick.rowId === rowId).length;

export function datafaxStep(
  rows: DatafaxRow[],
  picks: DatafaxPick[],
  unit: UnitTaken,
  rowId: number,
  by: 1 | -1,
  ridden = false,
): UnitTaken | null {
  const row = rows.find((each) => each.id === rowId);
  if (!row || isFixed(row) || (by > 0 && ridden && row.optional)) {
    return null;
  }
  const mine = picksOf(picks, rowId);
  if (by === -1) {
    const at = picks.map((pick) => pick.rowId).lastIndexOf(rowId);
    return mine === 0 || row === freeOf(rows, row)
      ? null
      : {
          ...unit,
          datafaxWeapons: settled(
            rows,
            picks.filter((_, index) => index !== at),
          ),
        };
  }
  const members = groupOf(rows, row);
  const inGroup = (pick: DatafaxPick) =>
    members.some((member) => member.id === pick.rowId);
  const cap = groupCap(row);
  if (cap === 1) {
    return mine > 0
      ? null
      : {
          ...unit,
          datafaxWeapons: [
            ...picks.filter((pick) => !inGroup(pick)),
            newPick(row),
          ],
        };
  }
  return picks.filter(inGroup).length < cap
    ? { ...unit, datafaxWeapons: [...picks, newPick(row)] }
    : null;
}

export function loadDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
  ammunitionId: number,
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const row = rows.find((each) => each.id === rowId);
  if (
    !row ||
    picksOf(picks, rowId) === 0 ||
    !row.datafax_weapon_ammunition.some((load) => load.id === ammunitionId)
  ) {
    return unit;
  }
  return {
    ...unit,
    datafaxWeapons: picks.map((pick) =>
      pick.rowId === rowId ? { ...pick, ammunitionId } : pick,
    ),
  };
}

export function fitDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
  fitted: "in_place" | "in_addition",
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const row = rows.find((each) => each.id === rowId);
  return !row ||
    row.grant_mode !== "add_or_replace" ||
    picksOf(picks, rowId) === 0
    ? unit
    : {
        ...unit,
        datafaxWeapons: picks.map((pick) =>
          pick.rowId === rowId ? { ...pick, fitted } : pick,
        ),
      };
}

export const replacedRow = (rows: DatafaxRow[], row: DatafaxRow) =>
  rows.find((each) => each.id === row.replaces_datafax_weapon_id);

export const keptAlongside = (catalogue: Catalogue, replaced: DatafaxRow) =>
  `carried as well as the ${datafaxName(catalogue, replaced)}${replaced.quantity > 1 ? "s" : ""}`;

export const datafaxName = (catalogue: Catalogue, row: DatafaxRow) =>
  row.name_as_printed ?? weaponName(catalogue, row.weapon_id) ?? "";

export const datafaxText = (
  catalogue: Catalogue,
  row: DatafaxRow,
  quantity = row.quantity,
) =>
  quantity > 1
    ? `${quantity} ${TIMES} ${datafaxName(catalogue, row)}`
    : datafaxName(catalogue, row);

export function datafaxOffer(
  catalogues: Catalogues,
  held: Held,
  unit: UnitTaken,
): OfferedDatafaxGroup[] {
  const { catalogue } = held;
  const { rows, picks, ridden } = datafaxHeld(catalogues, unit);
  const vehicle = held.vehicle?.unit.name ?? "";
  const headOf = (row: DatafaxRow) => {
    const cap = groupCap(row);
    if (!row.optional) {
      return cap > 1 ? `Must take ${cap} of` : MUST_TAKE_ONE_OF;
    }
    return cap > 1 ? `Up to ${cap} of` : `${vehicle} ${DASH} one of`;
  };
  const loadsOf = (row: DatafaxRow): OfferedLoad[] => {
    const pick = picks.find((each) => each.rowId === row.id);
    return pick && row.datafax_weapon_ammunition.length > 1
      ? row.datafax_weapon_ammunition.map((load) => {
          const more = (load.points ?? row.points ?? 0) - (row.points ?? 0);
          return {
            id: load.id,
            name: load.weapon_profiles?.name ?? "",
            price: more > 0 ? `+${formatPoints(more)}` : null,
            taken: pick.ammunitionId === load.id,
          };
        })
      : [];
  };
  const additionOf = (row: DatafaxRow) => {
    const pick = picks.find((each) => each.rowId === row.id);
    const replaced = replacedRow(rows, row);
    if (row.grant_mode !== "add_or_replace" || !pick || !replaced) {
      return null;
    }
    const words = keptAlongside(catalogue, replaced);
    return {
      label: `${words.charAt(0).toUpperCase()}${words.slice(1)}`,
      words,
      price: row.add_points ? `+${formatPoints(row.add_points)}` : null,
      taken: pick.fitted === "in_addition",
    };
  };
  const offer = (row: DatafaxRow): OfferedDatafaxRow => ({
    rowId: row.id,
    name: datafaxText(catalogue, row),
    price: row.points ? formatPoints(row.points) : null,
    count: picksOf(picks, row.id),
    fixed: isFixed(row),
    stepped: groupCap(row) > 1,
    open: datafaxStep(rows, picks, unit, row.id, 1, ridden) !== null,
    removable:
      !isFixed(row) && picksOf(picks, row.id) > 0 && row !== freeOf(rows, row),
    loads: loadsOf(row),
    addition: additionOf(row),
  });
  const groups: OfferedDatafaxGroup[] = [];
  for (const row of rows) {
    if (row.alternative === 0) {
      if (row.optional || row.datafax_weapon_ammunition.length > 1) {
        groups.push({
          key: `datafax-${row.id}`,
          head: null,
          reason: null,
          rows: [offer(row)],
        });
      }
      continue;
    }
    const key = `datafax-${row.optional ? "may" : "must"}-${row.alternative}`;
    const group = groups.find((each) => each.key === key);
    if (group) {
      group.rows.push(offer(row));
    } else {
      groups.push({
        key,
        head: headOf(row),
        reason: ridden && row.optional ? noHeavyWeapon(vehicle) : null,
        rows: [offer(row)],
      });
    }
  }
  return groups;
}
