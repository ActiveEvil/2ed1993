import type { Catalogue } from "@/lib/catalogue";
import { magazineInitials } from "@/lib/magazine";
import { formatAllowance, formatPoints } from "@/lib/points";
import {
  type ListPrice,
  type UnitPrice,
  type UnitTaken,
  priceList,
  smallestSelection,
} from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";

type Catalogues = ReadonlyMap<number, Catalogue>;

const BASIS_SEE_DATAFAX = 4;
const BASIS_PER_MODEL_UPGRADE = 5;

export const NO_PRICE = "No price held";

export type GoneUnit = Extract<GoneRow, { choiceId?: undefined }>;
export type GoneChoice = Extract<GoneRow, { choiceId: string }>;

export type OfferedGrade = { profileId: number; name: string; price: string };

export type OfferedLine = {
  entryId: number;
  name: string;
  source: string | null;
  allowance: string | null;
  price?: string;
  grades?: OfferedGrade[];
  disabled?: { initials: string; option: string };
};

export type BandGroup = {
  key: string;
  bandId: number | null;
  name: string;
  units: UnitTaken[];
  gone: GoneUnit[];
  count: number;
  points: number;
  note: string | null;
  lines: OfferedLine[];
};

export type CountField = {
  kind: "profile" | "vehicles";
  profileId?: number;
  label: string;
  min: number;
  max: number | null;
  value: number;
};

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

const entryOf = (catalogues: Catalogues, unit: UnitTaken) =>
  catalogues
    .get(unit.listId)
    ?.entries.find((entry) => entry.id === unit.entryId);

const profilesOf = (catalogues: Catalogues, unit: UnitTaken) => {
  const entry = entryOf(catalogues, unit);
  const profiles =
    catalogues.get(unit.listId)?.units.find((row) => row.id === entry?.unit_id)
      ?.unit_profiles ?? [];
  return [...profiles].sort((a, b) => a.position - b.position);
};

export const unitName = (catalogues: Catalogues, unit: UnitTaken): string =>
  catalogues
    .get(unit.listId)
    ?.units.find((row) => row.id === entryOf(catalogues, unit)?.unit_id)
    ?.name ?? "";

export const isGoneUnit = (row: GoneRow): row is GoneUnit =>
  row.choiceId === undefined;

export const isGoneChoice = (row: GoneRow): row is GoneChoice =>
  row.choiceId !== undefined;

export const priceLabel = (price: UnitPrice | undefined): string =>
  price?.complete ? formatPoints(price.total) : NO_PRICE;

export function magazineOff(
  list: SavedList,
  source: string | null,
): { initials: string; option: string } | null {
  if (source === null) {
    return null;
  }
  const initials = magazineInitials(source);
  const journal = initials === "CJ";
  if (journal ? list.includeCitadelJournal : list.includeWhiteDwarf) {
    return null;
  }
  return {
    initials,
    option: journal
      ? "Include Citadel Journal material"
      : "Include White Dwarf material",
  };
}

export function offeredLines(
  catalogues: Catalogues,
  list: SavedList,
  bandId: number,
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
        entry.points_basis_id !== BASIS_PER_MODEL_UPGRADE &&
        !entry.profile_reference_only,
    )
    .sort((a, b) => a.position - b.position)
    .map((entry): OfferedLine => {
      const unit = catalogue.units.find((row) => row.id === entry.unit_id);
      const selection = smallestSelection(catalogue, entry.id);
      const disabled = magazineOff(list, unit?.source ?? null);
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
      };
    });
}

export function unitToAdd(
  catalogues: Catalogues,
  list: SavedList,
  entryId: number,
  grade: number | undefined,
  key: string,
): UnitTaken | null {
  const catalogue = catalogues.get(list.armyListId);
  const unit = catalogue
    ? smallestSelection(catalogue, entryId).find(
        (taken) => taken.grade === grade,
      )
    : undefined;
  return unit ? { ...unit, key } : null;
}

export function bandNote(count: number, points: number, priced: boolean) {
  if (count === 0) {
    return null;
  }
  return `${count} ${count === 1 ? "unit" : "units"} · ${priced ? formatPoints(points) : "not priced"}`;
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
  const goneUnits = gone.filter(isGoneUnit);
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
    lines: OfferedLine[],
  ): BandGroup => {
    const live = units.filter((unit) =>
      bandId !== null && unit.listId === list.armyListId
        ? entryOf(catalogues, unit)?.unit_category_id === bandId
        : bandNameOf(unit) === name,
    );
    const lost = goneUnits.filter((row) => row.snapshot.band === name);
    const count = live.length + lost.length;
    const points =
      sum(live.map((unit) => priceOf.get(unit.key)?.total ?? 0)) +
      sum(lost.map((row) => row.snapshot.total));
    const priced =
      lost.length > 0 || live.some((unit) => priceOf.get(unit.key)?.complete);
    return {
      key,
      bandId,
      name,
      units: live,
      gone: lost,
      count,
      points,
      note: bandNote(count, points, priced),
      lines,
    };
  };

  return [
    ...bands.map((band) =>
      group(
        `band-${band.id}`,
        band.id,
        band.category,
        offeredLines(catalogues, list, band.id),
      ),
    ),
    ...strays.map((name) => group(`stray-${name}`, null, name, [])),
  ].filter((band) => band.count > 0 || band.lines.length > 0);
}

export const orderForSaving = (groups: BandGroup[]): UnitTaken[] =>
  groups.flatMap((group) => group.units);

export function modelsLine(
  catalogues: Catalogues,
  unit: UnitTaken,
): string | null {
  if (entryOf(catalogues, unit)?.points_basis_id === BASIS_SEE_DATAFAX) {
    return null;
  }
  const line = profilesOf(catalogues, unit)
    .filter((profile) => (unit.models[profile.id] ?? 0) > 0)
    .map((profile) => `${profile.name} ×${unit.models[profile.id]}`)
    .join(", ");
  return line === "" ? null : line;
}

export function countFields(
  catalogues: Catalogues,
  unit: UnitTaken,
): CountField[] {
  const entry = entryOf(catalogues, unit);
  const fields = profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        profile.id in unit.models &&
        (profile.models_max === null ||
          profile.models_max > profile.models_min),
    )
    .map((profile): CountField => ({
      kind: "profile",
      profileId: profile.id,
      label: profile.name,
      min:
        profile.id === unit.grade
          ? Math.max(profile.models_min, 1)
          : profile.models_min,
      max: profile.models_max,
      value: unit.models[profile.id] ?? 0,
    }));
  if (entry && entry.squadron_max !== null) {
    fields.push({
      kind: "vehicles",
      label: "Vehicles",
      min: 1,
      max: entry.squadron_max,
      value: unit.vehicles ?? 1,
    });
  }
  return fields;
}

export function withCount(
  unit: UnitTaken,
  field: CountField,
  value: number,
): UnitTaken {
  const whole = Number.isFinite(value) ? Math.round(value) : field.min;
  const clamped = Math.min(
    Math.max(whole, field.min),
    field.max ?? Number.POSITIVE_INFINITY,
  );
  return field.kind === "profile" && field.profileId !== undefined
    ? { ...unit, models: { ...unit.models, [field.profileId]: clamped } }
    : { ...unit, vehicles: clamped };
}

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

export function summaryLine(
  list: SavedList,
  prices: ListPrice,
  gone: GoneRow[],
): string {
  const unpriced = prices.units.filter((price) => !price.complete).length;
  const line = `${listTotal(prices, gone).toLocaleString("en-GB")} of ${list.pointsLimit.toLocaleString("en-GB")} points`;
  return unpriced === 0
    ? line
    : `${line}. ${unpriced} ${unpriced === 1 ? "unit" : "units"} not priced.`;
}

export function profileName(catalogues: Catalogues, profileId: number): string {
  for (const catalogue of catalogues.values()) {
    for (const unit of catalogue.units) {
      const profile = unit.unit_profiles.find((row) => row.id === profileId);
      if (profile) {
        return profile.name;
      }
    }
  }
  return "";
}
