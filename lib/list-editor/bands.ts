import { heldCards } from "./cards";
import { choicesLine } from "./choices";
import { NO_PRICE } from "./constants";
import { datafaxRows, settled } from "./datafax";
import { heldOf } from "./held";
import {
  entryOf,
  isGoneChoice,
  isGoneUnit,
  magazineOff,
  priceLabel,
} from "./names";
import { riderOf, ridesOf } from "./squads";
import { type BandGroup, type Catalogues, type OfferedLine } from "./types";
import { formatAllowance, formatPoints } from "@/lib/points";
import {
  type ListPrice,
  BASIS,
  priceList,
  smallestSelection,
  sum,
} from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";
import { type BandLimit, bandLimit, bandShares } from "@/lib/totals";

export function offeredLines(
  catalogues: Catalogues,
  list: SavedList,
  bandId: number,
  army: UnitTaken[] = [],
): OfferedLine[] {
  const catalogue = catalogues.get(list.armyListId);
  if (!catalogue) {
    return [];
  }
  const priced = (unit: UnitTaken) =>
    priceLabel(priceList(catalogues, [unit]).units[0]);
  return catalogue.entries
    .filter(
      (entry) =>
        entry.unit_category_id === bandId &&
        entry.points_basis_id !== BASIS.perModelUpgrade &&
        !entry.profile_reference_only &&
        !entry.requires_rider,
    )
    .sort((a, b) => a.position - b.position)
    .map((entry): OfferedLine => {
      const unit = catalogue.units.find((row) => row.id === entry.unit_id);
      const selection = smallestSelection(catalogue, entry.id);
      const disabled = magazineOff(list, unit?.source ?? null);
      const held = selection[0]
        ? heldCards(catalogues, selection[0], army)
        : [];
      return {
        entryId: entry.id,
        name: unit?.name ?? "",
        source: unit?.source ?? null,
        allowance: formatAllowance(entry.allowance_min, entry.allowance_max),
        ...(entry.points_basis_id === null
          ? {
              grades: selection.map((taken) => ({
                profileId: taken.grade ?? 0,
                name:
                  unit?.unit_profiles.find(
                    (profile) => profile.id === taken.grade,
                  )?.name ?? "",
                price: priced(taken),
              })),
            }
          : { price: selection[0] ? priced(selection[0]) : NO_PRICE }),
        ...(disabled ? { disabled } : {}),
        ...(held.length > 0 ? { held } : {}),
      };
    });
}

export function unitToAdd(
  catalogues: Catalogues,
  list: SavedList,
  entryId: number,
  grade: number | undefined,
  key: string,
  army: UnitTaken[] = [],
): UnitTaken | null {
  const catalogue = catalogues.get(list.armyListId);
  const unit = catalogue
    ? smallestSelection(catalogue, entryId).find(
        (taken) => taken.grade === grade,
      )
    : undefined;
  if (!unit || heldCards(catalogues, unit, army).length > 0) {
    return null;
  }
  const held = heldOf(catalogues, unit);
  return {
    ...unit,
    key,
    datafaxWeapons: held
      ? settled(datafaxRows(held), unit.datafaxWeapons)
      : unit.datafaxWeapons,
  };
}

const figure = (value: number) => value.toLocaleString("en-GB");

export function bandNote(
  count: number,
  points: number,
  priced: boolean,
  limit: BandLimit | null = null,
) {
  const held = limit
    ? `${figure(points)} of ${limit.kind} ${figure(limit.points)} points`
    : formatPoints(points);
  if (count === 0) {
    return points > 0 && priced ? held : null;
  }
  return `${count} ${count === 1 ? "unit" : "units"} · ${priced ? held : "not priced"}`;
}

export function bandGroups(
  catalogues: Catalogues,
  list: SavedList,
  units: UnitTaken[],
  gone: GoneRow[],
  prices: ListPrice,
): BandGroup[] {
  const bands = [...(catalogues.get(list.armyListId)?.bands ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const priceOf = new Map(prices.units.map((price) => [price.unitKey, price]));
  const bandNameOf = (unit: UnitTaken) => {
    const entry = entryOf(catalogues, unit);
    return (
      catalogues
        .get(unit.listId)
        ?.bands.find((band) => band.id === entry?.unit_category_id)?.category ??
      ""
    );
  };
  const placeOf = (unit: UnitTaken) =>
    entryOf(catalogues, unit)?.position ?? Number.MAX_SAFE_INTEGER;
  const goneUnits = gone.filter(isGoneUnit);
  const host = catalogues.get(list.armyListId);
  const shares = host && bandShares(host, units, prices, list.variantId);
  const shareOf = (unit: UnitTaken, bandId: number | null) =>
    shares?.get(unit.key)?.get(bandId ?? undefined);
  const names = new Set(bands.map((band) => band.category));
  const strays = [
    ...new Set(
      [
        ...units.map(bandNameOf),
        ...goneUnits.map((row) => row.snapshot.band),
      ].filter((name) => !names.has(name)),
    ),
  ];

  const group = (
    key: string,
    bandId: number | null,
    name: string,
  ): BandGroup => {
    const inBand = (unit: UnitTaken) =>
      bandId !== null && unit.listId === list.armyListId
        ? entryOf(catalogues, unit)?.unit_category_id === bandId
        : bandNameOf(unit) === name;
    const live = units
      .filter((unit) => !riderOf(units, unit) && inBand(unit))
      .sort(
        (a, b) =>
          Number(a.listId !== list.armyListId) -
            Number(b.listId !== list.armyListId) ||
          a.listId - b.listId ||
          placeOf(a) - placeOf(b),
      );
    const lost = goneUnits.filter((row) => row.snapshot.band === name);
    const count = live.length + lost.length;
    const counted = units.filter(
      (unit) =>
        shareOf(unit, bandId) !== undefined &&
        (bandId !== null || inBand(unit)),
    );
    const points =
      sum(counted.map((unit) => shareOf(unit, bandId) ?? 0)) +
      sum(lost.map((row) => row.snapshot.total));
    const priced =
      lost.length > 0 ||
      counted.some((unit) => priceOf.get(unit.key)?.complete);
    return {
      key,
      bandId,
      name,
      units: live,
      rides: units.filter((unit) => {
        const rider = riderOf(units, unit);
        return rider !== undefined && live.includes(rider);
      }),
      gone: lost,
      count,
      points,
      note: bandNote(
        count,
        points,
        priced,
        host && bandId !== null
          ? bandLimit(host, bandId, list.pointsLimit, list.variantId)
          : null,
      ),
      lines: [],
    };
  };

  const groups = [
    ...bands.map((band) => group(`band-${band.id}`, band.id, band.category)),
    ...strays.map((name) => group(`stray-${name}`, null, name)),
  ];
  const army = orderForSaving(groups);
  return groups
    .map((band) =>
      band.bandId === null
        ? band
        : {
            ...band,
            lines: offeredLines(catalogues, list, band.bandId, army),
          },
    )
    .filter(
      (band) => band.count > 0 || band.points > 0 || band.lines.length > 0,
    );
}

export const orderForSaving = (groups: BandGroup[]): UnitTaken[] =>
  groups.flatMap((group) =>
    group.units.flatMap((unit) => [unit, ...ridesOf(group.rides, unit.key)]),
  );

export function listTotal(prices: ListPrice, gone: GoneRow[]): number {
  const goneUnitIds = new Set(gone.filter(isGoneUnit).map((row) => row.unitId));
  return (
    prices.total +
    sum(gone.filter(isGoneUnit).map((row) => row.snapshot.total)) +
    sum(
      gone
        .filter(isGoneChoice)
        .filter((row) => !goneUnitIds.has(row.unitId))
        .map((row) => row.snapshot.price),
    )
  );
}

// LB-127 · Later (3)
export const somethingToSave = (
  unsaved: boolean,
  priceChanges: number,
  moved: number,
): boolean => unsaved || priceChanges > 0 || moved > 0;

export function summaryLine(
  list: SavedList,
  prices: ListPrice,
  gone: GoneRow[],
  toMake = 0,
  unnominated = false,
  muted = 0,
): string {
  const unpriced = prices.units.filter((price) => !price.complete).length;
  const line = `${listTotal(prices, gone).toLocaleString("en-GB")} of ${list.pointsLimit.toLocaleString("en-GB")} points`;
  const sentences = [
    line,
    ...(unpriced === 0
      ? []
      : [`${unpriced} ${unpriced === 1 ? "unit" : "units"} not priced`]),
    ...(toMake === 0 ? [] : [choicesLine(toMake)]),
    ...(unnominated ? ["No Commander nominated"] : []),
    ...(muted === 0
      ? []
      : [`${muted} ${muted === 1 ? "warning" : "warnings"} muted`]),
  ];
  return sentences.length === 1
    ? line
    : sentences.map((sentence) => `${sentence}.`).join(" ");
}
