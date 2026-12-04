import {
  type EquipmentOption,
  type SentenceProfile,
  hasLead,
  leadsAnyOf,
  sharesLead,
} from "@/components/OptionSentence";
import type { Catalogue } from "@/lib/catalogue";
import { magazineInitials } from "@/lib/magazine";
import {
  type OptionGroup,
  optionNeighbours,
  optionOrder,
} from "@/lib/option-order";
import {
  type CatalogueOption,
  equipmentOption,
  optionName,
} from "@/lib/option-words";
import { formatAllowance, formatOptionCost, formatPoints } from "@/lib/points";
import {
  type ListPrice,
  type OptionTaken,
  type PriceLine,
  type RowRef,
  type UnitPrice,
  type UnitTaken,
  grantsSomething,
  opensSection,
  priceList,
  priceRow,
  smallestSelection,
  upgradeTarget,
} from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";

type Catalogues = ReadonlyMap<number, Catalogue>;
type Entry = Catalogue["entries"][number];

const BASIS_PER_ENTRY = 1;
const BASIS_PER_MODEL = 2;
const BASIS_PER_BASE = 3;
const BASIS_SEE_DATAFAX = 4;
const BASIS_PER_MODEL_UPGRADE = 5;
const BASIS_PER_MASTERY_LEVEL = 6;

const UPGRADE_BASES: ReadonlySet<number | null> = new Set([
  BASIS_PER_ENTRY,
  BASIS_PER_MODEL,
  BASIS_PER_BASE,
  BASIS_PER_MODEL_UPGRADE,
]);

const PANEL_GROUPS: [OptionGroup, string][] = [
  ["wargear", "Wargear"],
  ["special", "Special"],
];

const OPTION_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "option",
  "mastery",
  "upgrade",
  "card_grant",
  "surcharge",
]);

export const NO_PRICE = "No price held";
export const MUST_TAKE_ONE_OF = "Must take one of";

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

export type CountLine = {
  key: string;
  entry: boolean;
  name: string;
  label: string;
  fewer: boolean;
  more: boolean;
};

export type OfferedOption = {
  id: number;
  name: string;
  cost: string | null;
  taken: boolean;
  open: boolean;
  choice: "first" | "member" | null;
  run: "first" | "member" | null;
  byName: boolean;
  option: EquipmentOption;
  previous: EquipmentOption | null;
  members: EquipmentOption[];
};

export type OptionPanel = {
  unitId: number;
  profiles: SentenceProfile[];
  groups: { key: OptionGroup; label: string; options: OfferedOption[] }[];
};

export type TakenLine = {
  optionId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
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
  const placeOf = (unit: UnitTaken) =>
    entryOf(catalogues, unit)?.position ?? Number.MAX_SAFE_INTEGER;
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
    const live = units
      .filter((unit) =>
        bandId !== null && unit.listId === list.armyListId
          ? entryOf(catalogues, unit)?.unit_category_id === bandId
          : bandNameOf(unit) === name,
      )
      .sort(
        (a, b) =>
          Number(a.listId !== list.armyListId) -
            Number(b.listId !== list.armyListId) ||
          a.listId - b.listId ||
          placeOf(a) - placeOf(b),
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

export function countFields(
  catalogues: Catalogues,
  unit: UnitTaken,
): CountField[] {
  const entry = entryOf(catalogues, unit);
  const bought: CountField[] =
    entry && entry.squadron_max !== null
      ? [
          {
            kind: "vehicles",
            label: unitName(catalogues, unit),
            min: 1,
            max: entry.squadron_max,
            value: unit.vehicles ?? 1,
          },
        ]
      : [];
  return [
    ...bought,
    ...profilesOf(catalogues, unit)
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
      })),
  ];
}

export function modelsLine(
  catalogues: Catalogues,
  unit: UnitTaken,
): string | null {
  const entry = entryOf(catalogues, unit);
  if (entry?.points_basis_id === BASIS_SEE_DATAFAX) {
    return null;
  }
  const stepped = new Set(
    countFields(catalogues, unit).map((field) => field.profileId),
  );
  const each = entry && entry.squadron_max !== null ? (unit.vehicles ?? 1) : 1;
  const line = profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        !stepped.has(profile.id) && (unit.models[profile.id] ?? 0) > 0,
    )
    .map((profile) => `${profile.name} ×${unit.models[profile.id] * each}`)
    .join(", ");
  return line === "" ? null : line;
}

const fieldKey = (field: CountField) =>
  field.profileId === undefined ? field.kind : String(field.profileId);

export const countLines = (
  catalogues: Catalogues,
  unit: UnitTaken,
): CountLine[] =>
  countFields(catalogues, unit).map((field) => ({
    key: fieldKey(field),
    entry: field.kind === "vehicles",
    name: field.label,
    label: `${field.label} ×${field.value}`,
    fewer: field.value > field.min,
    more: field.max === null || field.value < field.max,
  }));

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

export function stepCount(
  catalogues: Catalogues,
  unit: UnitTaken,
  key: string,
  by: 1 | -1,
): UnitTaken {
  const field = countFields(catalogues, unit).find(
    (candidate) => fieldKey(candidate) === key,
  );
  return field
    ? reconcileOptions(catalogues, withCount(unit, field, field.value + by))
    : unit;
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

const choicesLine = (count: number) =>
  `${count} ${count === 1 ? "choice" : "choices"} not yet made`;

export function summaryLine(
  list: SavedList,
  prices: ListPrice,
  gone: GoneRow[],
  toMake = 0,
): string {
  const unpriced = prices.units.filter((price) => !price.complete).length;
  const line = `${listTotal(prices, gone).toLocaleString("en-GB")} of ${list.pointsLimit.toLocaleString("en-GB")} points`;
  const sentences = [
    line,
    ...(unpriced === 0
      ? []
      : [`${unpriced} ${unpriced === 1 ? "unit" : "units"} not priced`]),
    ...(toMake === 0 ? [] : [choicesLine(toMake)]),
  ];
  return sentences.length === 1
    ? line
    : sentences.map((sentence) => `${sentence}.`).join(" ");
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

type OptionKind = "whole" | "models" | "vehicles" | "levels";

type Held = { catalogue: Catalogue; entry: Entry; options: CatalogueOption[] };

function heldOf(catalogues: Catalogues, unit: UnitTaken): Held | null {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  return catalogue && entry
    ? {
        catalogue,
        entry,
        options: catalogue.unitOptions.filter(
          (option) => option.unit_id === entry.unit_id,
        ),
      }
    : null;
}

const alternatives = (a: CatalogueOption, b: CatalogueOption) =>
  a.alternative > 0 &&
  a.alternative === b.alternative &&
  a.option_group === b.option_group &&
  a.optional === b.optional;

function isOffered(held: Held, option: CatalogueOption): boolean {
  if (
    opensSection(option) ||
    option.option_group === "support" ||
    option.per_half
  ) {
    return false;
  }
  const row = (member: CatalogueOption) =>
    priceRow(held.catalogue, held.entry.id, member.id);
  if (option.optional) {
    return row(option) !== undefined || grantsSomething(option);
  }
  return (
    option.alternative > 0 &&
    held.options
      .filter((member) => alternatives(option, member))
      .every((member) => {
        const price = row(member);
        return (
          price !== undefined &&
          (price.points_percent !== null || Boolean(price.points))
        );
      })
  );
}

function offeredByGroup(held: Held): Record<OptionGroup, EquipmentOption[]> {
  const offered = new Set(
    held.options
      .filter((option) => isOffered(held, option))
      .map((option) => option.id),
  );
  const ordered = optionOrder(
    held.options.map((option) => equipmentOption(held.catalogue, option)),
  );
  const kept = (group: OptionGroup) =>
    ordered[group].filter((option) => offered.has(option.id));
  return {
    wargear: kept("wargear"),
    special: kept("special"),
    support: kept("support"),
  };
}

function offered(held: Held): CatalogueOption[] {
  const groups = offeredByGroup(held);
  return PANEL_GROUPS.flatMap(([group]) => groups[group]).flatMap(({ id }) =>
    held.options.filter((option) => option.id === id),
  );
}

function kindOf(held: Held, option: CatalogueOption): OptionKind {
  const row = priceRow(held.catalogue, held.entry.id, option.id);
  if (row?.points_basis_id === BASIS_PER_MASTERY_LEVEL) {
    return "levels";
  }
  if (
    !option.optional &&
    held.entry.points_basis_id === BASIS_PER_ENTRY &&
    held.entry.squadron_max !== null
  ) {
    return "vehicles";
  }
  return option.whole_unit || (row?.points_percent ?? null) !== null
    ? "whole"
    : "models";
}

const modelsOpen = (unit: UnitTaken, option: CatalogueOption) =>
  option.unit_profile_id !== null
    ? (unit.models[option.unit_profile_id] ?? 0)
    : Math.max(sum(Object.values(unit.models)), 1);

function modelsCap(unit: UnitTaken, option: CatalogueOption): number {
  const open = modelsOpen(unit, option);
  if (option.models_max === null) {
    return open;
  }
  return Math.min(
    open,
    option.models_per === null
      ? option.models_max
      : option.models_max * Math.max(Math.floor(open / option.models_per), 1),
  );
}

const countOf = (unit: UnitTaken, taken: OptionTaken, kind: OptionKind) =>
  kind === "models"
    ? (taken.models ?? 1)
    : kind === "vehicles"
      ? (taken.vehicles ?? unit.vehicles ?? 1)
      : kind === "levels"
        ? (taken.levels ?? 1)
        : 1;

const counted = (
  taken: OptionTaken,
  kind: OptionKind,
  count: number,
): OptionTaken =>
  kind === "models"
    ? { ...taken, models: count }
    : kind === "vehicles"
      ? { ...taken, vehicles: count }
      : kind === "levels"
        ? { ...taken, levels: count }
        : taken;

const optionIn = (held: Held | null, optionId: number) =>
  held?.options.find((option) => option.id === optionId);

function capOf(held: Held, unit: UnitTaken, option: CatalogueOption): number {
  const kind = kindOf(held, option);
  return kind === "levels"
    ? (held.entry.mastery_level_max ?? Number.POSITIVE_INFINITY)
    : kind === "vehicles"
      ? (unit.vehicles ?? 1)
      : kind === "models"
        ? modelsCap(unit, option)
        : 1;
}

function mostOf(held: Held, unit: UnitTaken, option: CatalogueOption): number {
  const kind = kindOf(held, option);
  const cap = capOf(held, unit, option);
  if (kind === "levels" || kind === "whole") {
    return cap;
  }
  const room =
    kind === "vehicles" ? (unit.vehicles ?? 1) : modelsOpen(unit, option);
  const others = sum(
    unit.options.map((taken) => {
      const other = held.options.find(
        (candidate) => candidate.id === taken.unitOptionId,
      );
      if (!other || other.id === option.id || !alternatives(option, other)) {
        return 0;
      }
      const otherKind = kindOf(held, other);
      return otherKind === "whole" ? room : countOf(unit, taken, otherKind);
    }),
  );
  return Math.max(Math.min(cap, room - others), 0);
}

function donorOf(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): OptionTaken | undefined {
  return [...unit.options].reverse().find((taken) => {
    const other = optionIn(held, taken.unitOptionId);
    return (
      other !== undefined &&
      other.id !== option.id &&
      alternatives(option, other) &&
      kindOf(held, other) !== "whole"
    );
  });
}

function canStepUp(held: Held, unit: UnitTaken, option: CatalogueOption) {
  const kind = kindOf(held, option);
  const taken = unit.options.find((each) => each.unitOptionId === option.id);
  if (kind === "whole") {
    return !taken;
  }
  const count = taken ? countOf(unit, taken, kind) : 0;
  return (
    count < mostOf(held, unit, option) ||
    (count < capOf(held, unit, option) &&
      donorOf(held, unit, option) !== undefined)
  );
}

export function optionMost(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
): number {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  return held && option ? mostOf(held, unit, option) : 0;
}

function inRuns(
  profiles: SentenceProfile[],
  rows: OfferedOption[],
): OfferedOption[] {
  const fits = (row: OfferedOption) =>
    row.choice === null && leadsAnyOf(profiles, row.option);
  const joined = (a?: OfferedOption, b?: OfferedOption) =>
    a !== undefined &&
    b !== undefined &&
    fits(a) &&
    fits(b) &&
    sharesLead(profiles, a.option, b.option);
  return rows.map((row, index) => ({
    ...row,
    run: joined(rows[index - 1], row)
      ? "member"
      : joined(row, rows[index + 1])
        ? "first"
        : null,
  }));
}

export function optionPanel(
  catalogues: Catalogues,
  unit: UnitTaken,
): OptionPanel | null {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return null;
  }
  const byGroup = offeredByGroup(held);
  const profiles = profilesOf(catalogues, unit);
  const basisName = (id: number | null) =>
    held.catalogue.pointsBases.find((basis) => basis.id === id) ?? null;
  const groups = PANEL_GROUPS.map(([key, label]) => ({
    key,
    label,
    options: byGroup[key].flatMap((option): OfferedOption[] => {
      const source = optionIn(held, option.id);
      if (!source) {
        return [];
      }
      const row = priceRow(held.catalogue, held.entry.id, option.id);
      const target = row ? null : upgradeTarget(held.catalogue, option.id);
      const { previous, members } = optionNeighbours(byGroup[key], option);
      const byName =
        members.length > 1 && members.every((member) => !member.optional);
      const choice =
        members.length > 1 &&
        hasLead(profiles, members[0]) &&
        members.every((member) => sharesLead(profiles, members[0], member))
          ? members[0] === option
            ? ("first" as const)
            : ("member" as const)
          : null;
      return [
        {
          id: option.id,
          name: optionName(held.catalogue, source),
          cost: row
            ? formatOptionCost({
                points: row.points,
                points_percent: row.points_percent,
                points_bases: basisName(row.points_basis_id),
              })
            : target && UPGRADE_BASES.has(target.points_basis_id)
              ? formatOptionCost({
                  points: target.points,
                  points_percent: null,
                  points_bases: basisName(target.points_basis_id),
                })
              : null,
          taken: unit.options.some((each) => each.unitOptionId === option.id),
          open: canStepUp(held, unit, source),
          choice: byName
            ? members[0] === option
              ? ("first" as const)
              : ("member" as const)
            : choice,
          run: null,
          byName,
          option,
          previous,
          members,
        },
      ];
    }),
  }))
    .filter((group) => group.options.length > 0)
    .map((group) => ({ ...group, options: inRuns(profiles, group.options) }));
  return groups.length === 0
    ? null
    : {
        unitId: held.entry.unit_id,
        profiles,
        groups,
      };
}

export function inPanelOrder(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  if (!held || unit.options.length < 2) {
    return unit;
  }
  const order = offered(held).map((option) => option.id);
  const rank = (taken: OptionTaken) => {
    const index = order.indexOf(taken.unitOptionId);
    return index === -1 ? order.length : index;
  };
  return {
    ...unit,
    options: [...unit.options].sort((a, b) => rank(a) - rank(b)),
  };
}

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
      countOf(unit, taken, kind),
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

export function stepOption(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  if (!held || !option) {
    return unit;
  }
  const kind = kindOf(held, option);
  const taken = unit.options.find((each) => each.unitOptionId === optionId);
  const count = !taken ? 0 : kind === "whole" ? 1 : countOf(unit, taken, kind);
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
    withOptionCount(
      unit,
      from.id,
      fromKind,
      countOf(unit, donor, fromKind) - 1,
    ),
    optionId,
    kind,
    count + 1,
  );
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
  return offered(held).flatMap((option): TakenLine[] => {
    const taken = unit.options.find((each) => each.unitOptionId === option.id);
    if (!taken) {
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
          ? modelsOpen(unit, option) * (option.quantity ?? 1)
          : 1
        : countOf(unit, taken, kind);
    const name = optionName(held.catalogue, option);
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
        label: count > 1 ? `${name} ×${count}` : name,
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

function toMake(
  catalogues: Catalogues,
  unit: UnitTaken,
): { count: number; weapons: boolean } {
  const held = heldOf(catalogues, unit);
  const compulsory = held
    ? offered(held).filter((option) => !option.optional)
    : [];
  const firsts = compulsory.filter(
    (option, index) =>
      compulsory.findIndex((other) => alternatives(option, other)) === index,
  );
  let count = 0;
  let weapons = true;
  for (const first of firsts) {
    const members = compulsory.filter((other) => alternatives(first, other));
    const battery = held !== null && kindOf(held, first) === "vehicles";
    const chosen = unit.options.filter((taken) =>
      members.some((member) => member.id === taken.unitOptionId),
    );
    const left = battery
      ? Math.max(
          (unit.vehicles ?? 1) -
            sum(chosen.map((taken) => countOf(unit, taken, "vehicles"))),
          0,
        )
      : chosen.length > 0
        ? 0
        : 1;
    count += left;
    if (left > 0 && members.some((member) => member.weapon_id === null)) {
      weapons = false;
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
    ? `${count} ${count === 1 ? "weapon" : "weapons"} not yet chosen.`
    : `${choicesLine(count)}.`;
}

export function choiceName(catalogues: Catalogues, ref: RowRef): string {
  if (ref.table === "unit_profiles") {
    return profileName(catalogues, ref.id);
  }
  if (ref.table === "unit_options") {
    for (const catalogue of catalogues.values()) {
      const option = catalogue.unitOptions.find((row) => row.id === ref.id);
      if (option) {
        return optionName(catalogue, option);
      }
    }
  }
  return "";
}
