import type { WordedItem } from "@/components/ItemWords";
import {
  type Catalogue,
  type SetCount,
  setCounts,
  setsOf,
  type RowRef,
  priceRow,
  upgradeTarget,
} from "@/lib/catalogue";
import { type CatalogueItem, itemName, wordedItem } from "@/lib/item-words";
import { magazineInitials } from "@/lib/magazine";
import {
  type OptionGroup,
  optionNeighbours,
  optionOrder,
} from "@/lib/option-order";
import {
  DASH,
  TIMES,
  type EquipmentOption,
  type SentenceProfile,
  hasLead,
  leadsAnyOf,
  sharesLead,
} from "@/lib/option-scope";
import {
  type CatalogueOption,
  equipmentOption,
  optionName,
} from "@/lib/option-words";
import { formatAllowance, formatOptionCost, formatPoints } from "@/lib/points";
import {
  type ListPrice,
  type PriceLine,
  type UnitPrice,
  BASIS,
  VEHICLE_CARD,
  WEAPON,
  cardPoints,
  grantsSomething,
  opensSection,
  priceList,
  pricedPerLocation,
  pricedPerWeapon,
  smallestSelection,
  vehicleCardRate,
  vehicleUnitOf,
  sum,
} from "@/lib/pricing";
import {
  isCharacterEntry,
  joinRows,
  leaderCount,
  leadsHalf,
  mountOption,
  commandOffer,
  type RequirementContext,
  rideAllowed,
  rowReaches,
  transportOption,
} from "@/lib/requirements";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import {
  type DatafaxPick,
  type ItemTaken,
  type OptionTaken,
  type SetTaken,
  type UnitTaken,
  type VehicleCardTaken,
  type WargearCardTaken,
  type WeaponPutDown,
} from "@/lib/taken";
import { type BandLimit, bandLimit, bandShares } from "@/lib/totals";

type Catalogues = ReadonlyMap<number, Catalogue>;
type Entry = Catalogue["entries"][number];
type Section = Catalogue["sections"][number];

const UPGRADE_BASES: ReadonlySet<number | null> = new Set([
  BASIS.perEntry,
  BASIS.perModel,
  BASIS.perBase,
  BASIS.perModelUpgrade,
]);

const ONE_MODEL_BASES: ReadonlySet<number | null> = new Set([
  BASIS.perModel,
  BASIS.perModelUpgrade,
]);

const PANEL_GROUPS: [OptionGroup, string][] = [
  ["wargear", "Wargear"],
  ["special", "Special"],
];

const QUANTITY_MODES: ReadonlySet<string | null> = new Set([
  "add",
  "replace",
  "crew",
]);

const OPTION_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "option",
  "mastery",
  "upgrade",
  "card_grant",
  "surcharge",
]);

const NO_PRICE = "No price held";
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
  held?: HeldCard[];
};

export type HeldCard = {
  cardId: number;
  card: string;
  unit: string;
  holders: UnitHolder[];
};

export type UnitHolder = { key: string; name: string };

export type BandGroup = {
  key: string;
  bandId: number | null;
  name: string;
  units: UnitTaken[];
  rides: UnitTaken[];
  gone: GoneUnit[];
  count: number;
  points: number;
  note: string | null;
  lines: OfferedLine[];
};

export type CountField = {
  profileId: number;
  label: string;
  min: number;
  max: number | null;
  value: number;
};

export type CountLine = {
  key: string;
  name: string;
  label: string;
  fewer: boolean;
  more: boolean;
};

export type ItemSlot = {
  itemId: number;
  viaOptionId: number;
  profileId?: number;
};

export type OfferedItem = {
  slot: ItemSlot;
  name: string;
  item: WordedItem;
  price: string | null;
  taken: boolean;
  open: boolean;
};

export type OfferedSection = { id: number; name: string; items: OfferedItem[] };

export type StartingWeapon = {
  rowId: number;
  name: string;
  carried: boolean;
  open: boolean;
  paired: { price: string | null; fewer: boolean; more: boolean } | null;
};

export type OfferedOption = {
  id: number;
  key: string;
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
  sections: OfferedSection[];
  starting: StartingWeapon[];
  character: { profiles: SentenceProfile[]; unitId: number } | null;
  inPlaceOf: string | null;
  keeps: string | null;
  splits: boolean;
  halves: OfferedHalf[] | null;
};

export type Half = "a" | "b";

export type OfferedHalf = {
  half: Half;
  label: string;
  cost: string | null;
  taken: boolean;
};

export type OfferedLoad = {
  id: number;
  name: string;
  price: string | null;
  taken: boolean;
};

export type OfferedDatafaxRow = {
  rowId: number;
  name: string;
  price: string | null;
  count: number;
  fixed: boolean;
  stepped: boolean;
  open: boolean;
  removable: boolean;
  loads: OfferedLoad[];
  addition: {
    label: string;
    words: string;
    price: string | null;
    taken: boolean;
  } | null;
};

export type OfferedDatafaxGroup = {
  key: string;
  head: string | null;
  rows: OfferedDatafaxRow[];
};

export type DatafaxLine = {
  rowId: number;
  name: string;
  label: string;
  price: string;
  swapped: number;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type OptionPanel = {
  unitId: number;
  profiles: SentenceProfile[];
  sets: OfferedSets[];
  datafax: OfferedDatafaxGroup[];
  boughtBy: number | null;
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

export type SetControl = {
  profileId: number;
  alternative: number;
  name: string;
  single: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export type StartingLine = { key: string; label: string; set?: SetControl };

export type OfferedSet = {
  alternative: number;
  label: string;
  taken: boolean;
  open: boolean;
};

export type OfferedSets = {
  profileId: number;
  name: string;
  sets: OfferedSet[];
};

export type ItemLine = {
  key: string;
  slot: ItemSlot;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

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

const hasBlock = (unit: UnitTaken) =>
  unit.mountFor === undefined && unit.transportFor === undefined;

// LB-277
export function unitNumber(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): number | null {
  if (!hasBlock(unit)) {
    return null;
  }
  const name = unitName(catalogues, unit);
  const same = army.filter(
    (each) => hasBlock(each) && unitName(catalogues, each) === name,
  );
  const place = same.findIndex((each) => each.key === unit.key);
  return same.length > 1 && place >= 0 ? place + 1 : null;
}

export function defaultName(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string {
  const name = unitName(catalogues, unit);
  const number = unitNumber(catalogues, army, unit);
  return number === null ? name : `${name} ${number}`;
}

export const shownName = (
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string => unit.givenName ?? defaultName(catalogues, army, unit);

export const GIVEN_NAME_MAX = 60;

// LB-279
export function withGivenName(unit: UnitTaken, typed: string): UnitTaken {
  const givenName = typed.trim().slice(0, GIVEN_NAME_MAX).trimEnd();
  const rest = { ...unit };
  delete rest.givenName;
  return givenName === "" ? rest : { ...rest, givenName };
}

export function holderName(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string {
  const row = catalogues
    .get(unit.listId)
    ?.units.find((each) => each.id === entryOf(catalogues, unit)?.unit_id);
  const name = shownName(catalogues, army, unit);
  return row?.named_character ||
    unit.givenName !== undefined ||
    unitNumber(catalogues, army, unit) !== null
    ? name
    : `the ${name}`;
}

export const isGoneUnit = (row: GoneRow): row is GoneUnit =>
  row.choiceId === undefined;

export const isGoneChoice = (row: GoneRow): row is GoneChoice =>
  row.choiceId !== undefined;

export const priceLabel = (price: UnitPrice | undefined): string =>
  price?.complete ? formatPoints(price.total) : NO_PRICE;

function magazineOff(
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

export function countFields(
  catalogues: Catalogues,
  unit: UnitTaken,
): CountField[] {
  const entry = entryOf(catalogues, unit);
  const upgradedTo = new Set(
    (catalogues.get(unit.listId)?.unitOptions ?? [])
      .filter((option) => option.unit_id === entry?.unit_id)
      .map((option) => option.to_unit_profile_id),
  );
  const floor = ridingFloor(catalogues, unit);
  const others = (profileId: number) =>
    sum(Object.values(unit.models)) - (unit.models[profileId] ?? 0);
  return profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        profile.id in unit.models &&
        !upgradedTo.has(profile.id) &&
        (profile.models_max === null ||
          profile.models_max > profile.models_min),
    )
    .map((profile): CountField => {
      const min =
        profile.id === unit.grade
          ? Math.max(profile.models_min, 1)
          : profile.models_min;
      return {
        profileId: profile.id,
        label: profile.name,
        min:
          floor === null
            ? min
            : Math.min(min, Math.max(floor - others(profile.id), 0)),
        max: profile.models_max,
        value: unit.models[profile.id] ?? 0,
      };
    });
}

// LB-257
function ridingFloor(catalogues: Catalogues, unit: UnitTaken): number | null {
  const option = mountOption(catalogues, unit);
  if (
    !option ||
    !unit.options.some((taken) => taken.unitOptionId === option.id)
  ) {
    return null;
  }
  return (
    catalogues
      .get(unit.listId)
      ?.requirements.find(
        (row) =>
          row.kind === "unit_composition" &&
          row.mode === "min_models_when_mounted" &&
          row.entry_id === unit.entryId,
      )?.count ?? null
  );
}

function atFloor(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const floor = ridingFloor(catalogues, unit);
  let spare = floor === null ? 0 : sum(Object.values(unit.models)) - floor;
  if (spare <= 0) {
    return unit;
  }
  let next = unit;
  for (const field of [...countFields(catalogues, unit)].reverse()) {
    const cut = Math.min(spare, field.value - field.min);
    if (cut > 0) {
      next = withCount(next, field, field.value - cut);
      spare -= cut;
    }
  }
  return settleSets(catalogues, next);
}

function onFoot(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const short = countFields(catalogues, unit).filter(
    (field) => field.value < field.min,
  );
  return short.length === 0
    ? unit
    : settleSets(
        catalogues,
        short.reduce((held, field) => withCount(held, field, field.min), unit),
      );
}

const FIRST_BATTLE_PACK = "First battle pack";
const SECOND_BATTLE_PACK = "Second battle pack";

const HALVES: Half[] = ["a", "b"];

const BATTLE_PACKS: Record<Half, string> = {
  a: FIRST_BATTLE_PACK,
  b: SECOND_BATTLE_PACK,
};

// LB-270
export function battlePackLines(
  catalogues: Catalogues,
  unit: UnitTaken,
): string[] | null {
  if (!unit.split) {
    return null;
  }
  const profiles = profilesOf(catalogues, unit);
  let room = sum(profiles.map((profile) => unit.models[profile.id] ?? 0)) / 2;
  const first: string[] = [];
  const second: string[] = [];
  for (const profile of profiles) {
    const count = unit.models[profile.id] ?? 0;
    const into = Math.min(room, count);
    room -= into;
    if (into > 0) {
      first.push(`${profile.name} ${TIMES}${into}`);
    }
    if (count - into > 0) {
      second.push(`${profile.name} ${TIMES}${count - into}`);
    }
  }
  return [
    `${FIRST_BATTLE_PACK} ${DASH} ${first.join(", ")}`,
    `${SECOND_BATTLE_PACK} ${DASH} ${second.join(", ")}`,
  ];
}

export function modelsLine(
  catalogues: Catalogues,
  unit: UnitTaken,
): string | null {
  const entry = entryOf(catalogues, unit);
  if (entry?.points_basis_id === BASIS.seeDatafax) {
    return null;
  }
  const stepped = new Set(
    countFields(catalogues, unit).map((field) => field.profileId),
  );
  const line = profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        !stepped.has(profile.id) && (unit.models[profile.id] ?? 0) > 0,
    )
    .map((profile) => `${profile.name} ×${unit.models[profile.id]}`)
    .join(", ");
  return line === "" ? null : line;
}

const fieldKey = (field: CountField) => String(field.profileId);

export const countLines = (
  catalogues: Catalogues,
  unit: UnitTaken,
): CountLine[] =>
  countFields(catalogues, unit).map((field) => ({
    key: fieldKey(field),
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
  return { ...unit, models: { ...unit.models, [field.profileId]: clamped } };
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
    ? settleSets(catalogues, withCount(unit, field, field.value + by))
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

function profileName(catalogues: Catalogues, profileId: number): string {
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

type OptionKind = "whole" | "models" | "levels";

type Held = {
  catalogue: Catalogue;
  entry: Entry;
  options: CatalogueOption[];
  vehicle: ReturnType<typeof vehicleUnitOf>;
};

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
        vehicle: vehicleUnitOf(catalogue, entry, unit),
      }
    : null;
}

const alternatives = (a: CatalogueOption, b: CatalogueOption) =>
  a.alternative > 0 &&
  a.alternative === b.alternative &&
  a.option_group === b.option_group &&
  a.optional === b.optional;

// LB-281
const mayHold = (
  catalogue: Catalogue,
  entry: Entry | undefined,
  affiliationId: number | null,
) =>
  !affiliationId ||
  (entry !== undefined &&
    (entry.affiliation_id
      ? entry.affiliation_id === affiliationId
      : Boolean(entry.affiliation_label) &&
        catalogue.affiliations.some(
          (row) =>
            row.id === affiliationId && row.label === entry.affiliation_label,
        )));

const heldAffiliation = (entry: Entry, unit: UnitTaken) =>
  entry.affiliation_id || unit.affiliationId || null;

const ownAffiliations = (
  held: Held,
  unit: UnitTaken,
  beside?: CatalogueOption,
): number[] => [
  ...unit.options.flatMap((taken) => {
    const option = held.options.find((row) => row.id === taken.unitOptionId);
    return option?.affiliation_id && !(beside && alternatives(beside, option))
      ? [option.affiliation_id]
      : [];
  }),
  ...unit.items.flatMap((taken) => {
    const item = held.catalogue.items.find((row) => row.id === taken.itemId);
    return item?.affiliation_id ? [item.affiliation_id] : [];
  }),
];

// LB-282
function clashes(
  held: Held,
  unit: UnitTaken,
  affiliationId: number | null,
  beside?: CatalogueOption,
): boolean {
  const now = heldAffiliation(held.entry, unit);
  if (!affiliationId || now === null || now === affiliationId) {
    return false;
  }
  return !(
    beside !== undefined &&
    ownAffiliations(held, unit).length > 0 &&
    ownAffiliations(held, unit, beside).length === 0
  );
}

// LB-265
const splitsPack = (held: Held, option: CatalogueOption) =>
  !option.per_half &&
  option.option_group === "special" &&
  option.whole_unit &&
  held.options.some((each) => each.per_half) &&
  priceRow(held.catalogue, held.entry.id, option.id) === undefined &&
  !grantsSomething(option);

function isOffered(held: Held, option: CatalogueOption): boolean {
  if (opensSection(option) || option.option_group === "support") {
    return false;
  }
  const row = (member: CatalogueOption) =>
    priceRow(held.catalogue, held.entry.id, member.id);
  if (option.optional) {
    return (
      row(option) !== undefined ||
      grantsSomething(option) ||
      splitsPack(held, option)
    );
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

type Character = {
  upgradeId: number;
  fromProfileId: number | null;
  profileId: number;
  unitId: number;
};

type Opening = {
  option: CatalogueOption;
  profileId: number | undefined;
  character: Character | null;
  models: number;
  sections: { section: Section; items: CatalogueItem[] }[];
};

type Rule = {
  holder: ItemTaken["holder"];
  mode: "stepped" | "uniform" | "pooled";
  each: number;
  holders: number;
  models: number;
};

const sectionsOf = (catalogue: Catalogue, option: CatalogueOption) =>
  [...option.unit_option_categories]
    .sort((a, b) => a.position - b.position)
    .flatMap(({ wargear_category_id }) =>
      catalogue.sections.filter(
        (section) => section.id === wargear_category_id,
      ),
    );

const sectionItems = (catalogue: Catalogue, section: Section) =>
  catalogue.items.filter((item) => item.wargear_category_id === section.id);

const ofAbilities = (catalogue: Catalogue, section: Section) => {
  const items = sectionItems(catalogue, section);
  return (
    items.length > 0 && items.every((item) => item.special_rule_id !== null)
  );
};

const readsQuantity = (catalogue: Catalogue, option: CatalogueOption) =>
  option.quantity !== null &&
  (QUANTITY_MODES.has(option.grant_mode) ||
    (option.grant_mode === "take_any" &&
      sectionsOf(catalogue, option).every((section) =>
        ofAbilities(catalogue, section),
      )));

function itemOffered(
  catalogue: Catalogue,
  unit: UnitTaken,
  unitId: number,
  item: CatalogueItem,
): boolean {
  if (
    !mayHold(
      catalogue,
      catalogue.entries.find((entry) => entry.id === unit.entryId),
      item.affiliation_id,
    ) ||
    itemName(catalogue, item) === ""
  ) {
    return false;
  }
  const typeId =
    catalogue.units.find((row) => row.id === unitId)?.unit_type_id ?? null;
  const rows = catalogue.itemEligibility.filter(
    (row) => row.wargear_item_id === item.id,
  );
  const names = (row: (typeof rows)[number]) =>
    row.unit_id === unitId ||
    (row.unit_type_id !== null && row.unit_type_id === typeId);
  const only = rows.filter((row) => !row.excluded);
  return (
    (only.length === 0 || only.some(names)) &&
    !rows.some((row) => row.excluded && names(row))
  );
}

const opensNothing = (option: CatalogueOption) =>
  !opensSection(option) || option.option_group === "support" || option.per_half;

function openingOf(
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
  unitId: number,
  profileId: number | undefined,
  character: Character | null,
  excluded: ReadonlySet<number> = new Set(),
): Opening | null {
  if (opensNothing(option)) {
    return null;
  }
  const sections = sectionsOf(catalogue, option)
    .filter((section) => !excluded.has(section.id))
    .map((section) => ({
      section,
      items: sectionItems(catalogue, section)
        .filter((item) => itemOffered(catalogue, unit, unitId, item))
        .sort((a, b) => a.position - b.position),
    }))
    .filter((part) => part.items.length > 0);
  return sections.length === 0
    ? null
    : {
        option,
        profileId,
        character,
        models: modelsOpen(catalogue, unit, option),
        sections,
      };
}

function ownOpening(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): Opening | null {
  if (opensNothing(option)) {
    return null;
  }
  const models = openerModels(held, unit, option);
  const opening =
    option.whole_unit || models > 0
      ? openingOf(
          held.catalogue,
          unit,
          option,
          held.entry.unit_id,
          option.unit_profile_id ?? undefined,
          null,
        )
      : null;
  return opening && { ...opening, models };
}

function offeredByGroup(
  held: Held,
  unit: UnitTaken,
): Record<OptionGroup, EquipmentOption[]> {
  const offered = new Set(
    held.options
      .filter(
        (option) =>
          mayHold(held.catalogue, held.entry, option.affiliation_id) &&
          (isOffered(held, option) || ownOpening(held, unit, option) !== null),
      )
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

function inGroups(
  options: CatalogueOption[],
  groups: Record<OptionGroup, EquipmentOption[]>,
): CatalogueOption[] {
  return PANEL_GROUPS.flatMap(([group]) => groups[group]).flatMap(({ id }) =>
    options.filter((option) => option.id === id),
  );
}

const offered = (held: Held, unit: UnitTaken): CatalogueOption[] =>
  inGroups(held.options, offeredByGroup(held, unit));

const panelOrder = (catalogue: Catalogue, options: CatalogueOption[]) =>
  inGroups(
    options,
    optionOrder(options.map((option) => equipmentOption(catalogue, option))),
  );

function ownOpenings(
  catalogue: Catalogue,
  unit: UnitTaken,
  character: Character,
): Opening[] {
  return panelOrder(
    catalogue,
    catalogue.unitOptions.filter(
      (option) => option.unit_id === character.unitId,
    ),
  ).flatMap((option) => {
    const opening = openingOf(
      catalogue,
      unit,
      option,
      character.unitId,
      character.profileId,
      character,
    );
    return opening ? [opening] : [];
  });
}

function upgradesOf(held: Held, unit: UnitTaken): Character[] {
  return panelOrder(held.catalogue, held.options).flatMap(
    (option): Character[] => {
      const target =
        option.to_unit_profile_id !== null &&
        unit.options.some((taken) => taken.unitOptionId === option.id)
          ? upgradeTarget(held.catalogue, option.id)
          : null;
      if (!target || option.to_unit_profile_id === null) {
        return [];
      }
      return [
        {
          upgradeId: option.id,
          fromProfileId: option.unit_profile_id,
          profileId: option.to_unit_profile_id,
          unitId: target.unit_id,
        },
      ];
    },
  );
}

const charactersOf = (held: Held, unit: UnitTaken): Character[] =>
  upgradesOf(held, unit).filter(
    (character) => ownOpenings(held.catalogue, unit, character).length > 0,
  );

function openerModels(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const fewer = option.whole_unit
    ? 0
    : charactersOf(held, unit).filter(
        (character) =>
          option.unit_profile_id === null ||
          option.unit_profile_id === character.fromProfileId,
      ).length;
  return Math.max(modelsOpen(held.catalogue, unit, option) - fewer, 0);
}

function characterOpenings(
  held: Held,
  unit: UnitTaken,
  character: Character,
): Opening[] {
  const { catalogue } = held;
  const own = ownOpenings(catalogue, unit, character);
  const opened = new Set(
    own.flatMap((opening) =>
      sectionsOf(catalogue, opening.option).map((section) => section.id),
    ),
  );
  const shared = panelOrder(catalogue, held.options).flatMap((option) => {
    const opening =
      option.unit_profile_id === null &&
      !option.whole_unit &&
      sectionsOf(catalogue, option).every(
        (section) => section.limit_scope === "model",
      )
        ? openingOf(
            catalogue,
            unit,
            option,
            character.unitId,
            character.profileId,
            character,
            opened,
          )
        : null;
    return opening ? [opening] : [];
  });
  return [...own, ...shared];
}

function openingsOf(held: Held, unit: UnitTaken): Opening[] {
  return [
    ...offered(held, unit).flatMap((option) => {
      const opening = ownOpening(held, unit, option);
      return opening ? [opening] : [];
    }),
    ...charactersOf(held, unit).flatMap((character) =>
      characterOpenings(held, unit, character),
    ),
  ];
}

function kindOf(held: Held, option: CatalogueOption): OptionKind {
  const row = priceRow(held.catalogue, held.entry.id, option.id);
  if (row?.points_basis_id === BASIS.perMasteryLevel) {
    return "levels";
  }
  return option.whole_unit || (row?.points_percent ?? null) !== null
    ? "whole"
    : "models";
}

const allModels = (unit: UnitTaken, option: CatalogueOption) =>
  option.unit_profile_id !== null
    ? (unit.models[option.unit_profile_id] ?? 0)
    : Math.max(sum(Object.values(unit.models)), 1);

function modelsOpen(
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const models = allModels(unit, option);
  const pieces = replacedBy(option);
  const profile =
    option.unit_profile_id === null || option.whole_unit || pieces.length === 0
      ? undefined
      : profileRow(catalogue, option.unit_profile_id);
  if (!profile || setsOf(profile).length === 0) {
    return models;
  }
  return sum(
    setCounts(profile, unit)
      .filter((count) =>
        carries(kitOf(catalogue, profile, count.alternative), pieces),
      )
      .map((count) => count.models),
  );
}

const modelsCap = (
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
) => capFrom(modelsOpen(catalogue, unit, option), option);

function capFrom(open: number, option: CatalogueOption): number {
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

const countOf = (taken: OptionTaken, kind: OptionKind) =>
  kind === "models"
    ? (taken.models ?? 1)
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
    : kind === "levels"
      ? { ...taken, levels: count }
      : taken;

const optionIn = (held: Held | null, optionId: number) =>
  held?.options.find((option) => option.id === optionId);

function capOf(held: Held, unit: UnitTaken, option: CatalogueOption): number {
  const kind = kindOf(held, option);
  return kind === "levels"
    ? (held.entry.mastery_level_max ?? Number.POSITIVE_INFINITY)
    : kind === "models"
      ? modelsCap(held.catalogue, unit, option)
      : 1;
}

function mostOf(held: Held, unit: UnitTaken, option: CatalogueOption): number {
  const kind = kindOf(held, option);
  const cap = capOf(held, unit, option);
  if (kind === "levels" || kind === "whole") {
    return cap;
  }
  const room = modelsOpen(held.catalogue, unit, option);
  const others = sum(
    unit.options.map((taken) => {
      const other = held.options.find(
        (candidate) => candidate.id === taken.unitOptionId,
      );
      if (!other || other.id === option.id || !alternatives(option, other)) {
        return 0;
      }
      const otherKind = kindOf(held, other);
      return otherKind === "whole" ? room : countOf(taken, otherKind);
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
  if (clashes(held, unit, option.affiliation_id, option)) {
    return false;
  }
  const kind = kindOf(held, option);
  const taken = unit.options.find((each) => each.unitOptionId === option.id);
  if (kind === "whole") {
    return !taken;
  }
  const count = taken ? countOf(taken, kind) : 0;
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

const repeats = (opening: Opening, section: Section) =>
  opening.option.grant_mode === "take_any" &&
  !opening.option.whole_unit &&
  !section.distinct_items &&
  section.limit_scope === "model" &&
  (opening.character !== null || opening.models === 1) &&
  !opening.sections.some(
    (part) =>
      part.section.id === section.id &&
      part.items.every((item) => item.special_rule_id !== null),
  );

function ruleOf(unit: UnitTaken, opening: Opening, section: Section): Rule {
  const { option, character } = opening;
  const scope = section.limit_scope;
  if (scope === "unit") {
    return { holder: "unit", mode: "uniform", each: 1, holders: 1, models: 1 };
  }
  if (scope === "team" || scope === "crew" || option.grant_mode === "crew") {
    const each = option.quantity ?? 1;
    return {
      holder: scope === "team" || scope === "crew" ? scope : "model",
      mode: "pooled",
      each,
      holders: 1,
      models: each,
    };
  }
  if (option.whole_unit) {
    return {
      holder: "model",
      mode: "uniform",
      each: 1,
      holders: character ? 1 : allModels(unit, option),
      models: 1,
    };
  }
  if (repeats(opening, section)) {
    return {
      holder: "model",
      mode: "stepped",
      each: section.limit_max ?? Number.POSITIVE_INFINITY,
      holders: 1,
      models: 1,
    };
  }
  const each = character ? 1 : capFrom(opening.models, option);
  return { holder: "model", mode: "stepped", each, holders: 1, models: each };
}

const slotOf = (opening: Opening, itemId: number): ItemSlot => ({
  itemId,
  viaOptionId: opening.option.id,
  ...(opening.profileId === undefined ? {} : { profileId: opening.profileId }),
});

const inSlot = (taken: ItemTaken, opening: Opening) =>
  taken.viaOptionId === opening.option.id &&
  taken.profileId === opening.profileId;

const isSlot = (taken: ItemTaken, slot: ItemSlot) =>
  taken.itemId === slot.itemId &&
  taken.viaOptionId === slot.viaOptionId &&
  taken.profileId === slot.profileId;

const partOf = (opening: Opening, itemId: number) =>
  opening.sections.find((part) =>
    part.items.some((item) => item.id === itemId),
  );

const weightOf = (rule: Rule, taken: ItemTaken) =>
  rule.mode === "uniform" ? 1 : taken.holders;

function allowed(
  catalogue: Catalogue,
  unit: UnitTaken,
  opening: Opening,
  items: ItemTaken[],
): boolean {
  const rows = items.flatMap((taken) => {
    const part = inSlot(taken, opening)
      ? partOf(opening, taken.itemId)
      : undefined;
    return part
      ? [{ taken, part, rule: ruleOf(unit, opening, part.section) }]
      : [];
  });
  const total = (some: typeof rows) =>
    sum(some.map(({ taken, rule }) => weightOf(rule, taken)));
  const pooled = rows.filter(({ rule }) => rule.mode === "pooled");
  const counted = rows.filter(({ rule }) => rule.mode !== "pooled");
  if (rows.some(({ taken, rule }) => weightOf(rule, taken) > rule.each)) {
    return false;
  }
  if (pooled.length > 0 && total(pooled) > (opening.option.quantity ?? 1)) {
    return false;
  }
  for (const part of opening.sections) {
    const limit = part.section.limit_max;
    const some = counted.filter((row) => row.part === part);
    if (
      limit !== null &&
      some.length > 0 &&
      total(some) > some[0].rule.models * limit
    ) {
      return false;
    }
  }
  return (
    counted.length === 0 ||
    !readsQuantity(catalogue, opening.option) ||
    total(counted) <=
      Math.max(...counted.map(({ rule }) => rule.models)) *
        (opening.option.quantity ?? 0)
  );
}

function withHolders(
  items: ItemTaken[],
  slot: ItemSlot,
  holder: ItemTaken["holder"],
  holders: number,
): ItemTaken[] {
  if (holders < 1) {
    return items.filter((taken) => !isSlot(taken, slot));
  }
  return items.some((taken) => isSlot(taken, slot))
    ? items.map((taken) =>
        isSlot(taken, slot) ? { ...taken, holders } : taken,
      )
    : [
        ...items,
        {
          itemId: slot.itemId,
          holder,
          ...(slot.profileId === undefined
            ? {}
            : { profileId: slot.profileId }),
          holders,
          viaOptionId: slot.viaOptionId,
        },
      ];
}

function clearBeside(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  openersOnly: boolean,
): UnitTaken {
  const beside = new Set(
    held.options
      .filter(
        (other) =>
          other.id !== option.id &&
          alternatives(option, other) &&
          (!openersOnly || opensSection(other)),
      )
      .map((other) => other.id),
  );
  return beside.size === 0
    ? unit
    : {
        ...unit,
        options: unit.options.filter(
          (taken) => !beside.has(taken.unitOptionId),
        ),
        items: unit.items.filter((taken) => !beside.has(taken.viaOptionId)),
      };
}

function droppedProfiles(held: Held, unit: UnitTaken): Set<number> {
  const upgrades = held.options.filter(
    (option) =>
      option.to_unit_profile_id !== null &&
      upgradeTarget(held.catalogue, option.id) !== null,
  );
  const taken = (option: CatalogueOption) =>
    unit.options.some((each) => each.unitOptionId === option.id);
  const kept = new Set(
    upgrades.filter(taken).map((option) => option.to_unit_profile_id),
  );
  return new Set(
    upgrades.flatMap((option) =>
      option.to_unit_profile_id === null ||
      taken(option) ||
      kept.has(option.to_unit_profile_id)
        ? []
        : [option.to_unit_profile_id],
    ),
  );
}

function fullRows(held: Held, unit: UnitTaken): ItemTaken[] {
  return unit.items.filter((taken) => {
    const via = optionIn(held, taken.viaOptionId);
    return (
      via !== undefined &&
      !via.whole_unit &&
      (via.unit_profile_id === null ||
        taken.profileId === via.unit_profile_id) &&
      taken.holders > 1 &&
      taken.holders >= modelsOpen(held.catalogue, unit, via)
    );
  });
}

function movedItems(
  held: Held,
  unit: UnitTaken,
  openings: Opening[],
  full: ItemTaken[],
): ItemTaken[] {
  const characters = charactersOf(held, unit);
  const dropped = droppedProfiles(held, unit);
  const own = openings.filter(
    (opening) => opening.character === null && !opening.option.whole_unit,
  );
  const into = (candidates: Opening[], taken: ItemTaken) =>
    candidates.find((opening) => partOf(opening, taken.itemId));
  const items: ItemTaken[] = [];
  const put = (taken: ItemTaken, opening: Opening, holders: number) => {
    const slot = slotOf(opening, taken.itemId);
    const same = items.findIndex((each) => isSlot(each, slot));
    if (same === -1) {
      items.push(...withHolders([], slot, taken.holder, holders));
    } else {
      items[same] = { ...items[same], holders: items[same].holders + holders };
    }
  };
  const keep = (taken: ItemTaken) => {
    const same = items.findIndex((each) => isSlot(each, taken));
    if (same === -1) {
      items.push(taken);
    } else {
      items[same] = {
        ...items[same],
        holders: items[same].holders + taken.holders,
      };
    }
  };
  const intoCharacter = (character: Character, taken: ItemTaken) =>
    into(
      openings.filter(
        (opening) =>
          opening.character?.upgradeId === character.upgradeId &&
          opening.option.unit_id === character.unitId,
      ),
      taken,
    );
  for (const taken of unit.items) {
    const via = optionIn(held, taken.viaOptionId);
    const from = via?.unit_profile_id ?? null;
    const squadRow =
      via !== undefined &&
      !via.whole_unit &&
      (from === null || taken.profileId === from);
    const character =
      squadRow && from !== null && (unit.models[from] ?? 0) <= 1
        ? characters.find((each) => each.fromProfileId === from)
        : undefined;
    if (character) {
      const to = intoCharacter(character, taken);
      if (to) {
        put(taken, to, taken.holders);
      }
      continue;
    }
    const passed = full.some((each) => isSlot(taken, each))
      ? characters
          .filter((each) => from === null || each.fromProfileId === from)
          .map((each) => intoCharacter(each, taken))
          .find((opening) => opening !== undefined)
      : undefined;
    if (passed) {
      put(taken, passed, 1);
      keep({ ...taken, holders: taken.holders - 1 });
      continue;
    }
    if (taken.profileId !== undefined && dropped.has(taken.profileId)) {
      const old =
        held.options.find(
          (option) =>
            option.to_unit_profile_id === taken.profileId &&
            !unit.options.some((each) => each.unitOptionId === option.id),
        )?.unit_profile_id ?? null;
      const to =
        into(
          own.filter(
            (opening) => old !== null && opening.option.unit_profile_id === old,
          ),
          taken,
        ) ??
        into(
          own.filter((opening) => opening.option.unit_profile_id === null),
          taken,
        );
      const part = to && partOf(to, taken.itemId);
      if (to && part) {
        put(taken, to, repeats(to, part.section) ? taken.holders : 1);
      }
      continue;
    }
    keep(taken);
  }
  return items;
}

function reconcileItems(
  catalogues: Catalogues,
  unit: UnitTaken,
  full: ItemTaken[] = [],
): UnitTaken {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return unit;
  }
  const openings = openingsOf(held, unit);
  const kept: ItemTaken[] = [];
  for (const taken of movedItems(held, unit, openings, full)) {
    const opening = openings.find((each) => inSlot(taken, each));
    const part = opening && partOf(opening, taken.itemId);
    if (!opening || !part) {
      kept.push(taken);
      continue;
    }
    const rule = ruleOf(unit, opening, part.section);
    let holders = rule.mode === "uniform" ? rule.holders : taken.holders;
    while (
      holders >= 1 &&
      !allowed(held.catalogue, unit, opening, [...kept, { ...taken, holders }])
    ) {
      holders = rule.mode === "uniform" ? 0 : holders - 1;
    }
    if (holders >= 1) {
      kept.push({ ...taken, holders });
    }
  }
  const own = new Set(
    held.options.filter(opensSection).map((option) => option.id),
  );
  const via = [
    ...new Set(
      kept.map((taken) => taken.viaOptionId).filter((id) => own.has(id)),
    ),
  ];
  return trimPutDown({
    ...unit,
    options: [
      ...unit.options.filter(
        (taken) =>
          !own.has(taken.unitOptionId) || via.includes(taken.unitOptionId),
      ),
      ...via
        .filter(
          (id) => !unit.options.some((taken) => taken.unitOptionId === id),
        )
        .map((id) => ({ unitOptionId: id })),
    ],
    items: kept,
  });
}

function locate(openings: Opening[], unit: UnitTaken, slot: ItemSlot) {
  for (const opening of openings) {
    const part =
      opening.option.id === slot.viaOptionId &&
      opening.profileId === slot.profileId
        ? partOf(opening, slot.itemId)
        : undefined;
    if (part) {
      return { opening, rule: ruleOf(unit, opening, part.section) };
    }
  }
  return null;
}

function itemStep(
  held: Held,
  openings: Opening[],
  unit: UnitTaken,
  slot: ItemSlot,
  by: 1 | -1,
  holding: boolean,
): UnitTaken | null {
  const found = locate(openings, unit, slot);
  if (!found) {
    return null;
  }
  const { opening, rule } = found;
  const taken = unit.items.find((each) => isSlot(each, slot));
  const count = taken?.holders ?? 0;
  if (by < 0) {
    return taken && !(holding && count <= 1)
      ? {
          ...unit,
          items: withHolders(
            unit.items,
            slot,
            rule.holder,
            rule.mode === "uniform" ? 0 : count - 1,
          ),
        }
      : null;
  }
  const next = rule.mode === "uniform" ? rule.holders : count + 1;
  if (
    (taken && rule.mode === "uniform") ||
    next < 1 ||
    clashes(
      held,
      unit,
      held.catalogue.items.find((item) => item.id === slot.itemId)
        ?.affiliation_id ?? null,
    )
  ) {
    return null;
  }
  const start =
    taken || opening.character
      ? unit
      : clearBeside(held, unit, opening.option, false);
  const items = withHolders(start.items, slot, rule.holder, next);
  if (allowed(held.catalogue, unit, opening, items)) {
    return { ...start, items };
  }
  if (holding || rule.mode === "pooled") {
    return null;
  }
  for (const donor of [...start.items].reverse()) {
    const part = inSlot(donor, opening)
      ? partOf(opening, donor.itemId)
      : undefined;
    if (!part || isSlot(donor, slot)) {
      continue;
    }
    const donorRule = ruleOf(unit, opening, part.section);
    const moved = withHolders(
      items,
      donor,
      donor.holder,
      donorRule.mode === "uniform" ? 0 : donor.holders - 1,
    );
    if (allowed(held.catalogue, unit, opening, moved)) {
      return { ...start, items: moved };
    }
  }
  return null;
}

export function stepItem(
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const next =
    held && itemStep(held, openingsOf(held, unit), unit, slot, by, holding);
  return next ? reconcileItems(catalogues, next) : unit;
}

export const takeItem = (
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
): UnitTaken =>
  unit.items.some((taken) => isSlot(taken, slot))
    ? unit
    : stepItem(catalogues, unit, slot, 1);

export const removeItem = (
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
): UnitTaken =>
  reconcileItems(catalogues, {
    ...unit,
    items: unit.items.filter((taken) => !isSlot(taken, slot)),
  });

export const dropOption = (
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
): UnitTaken => reconcileItems(catalogues, removeOption(unit, optionId));

const putsDown = (option: CatalogueOption) =>
  option.grant_mode === "add_or_replace" &&
  opensSection(option) &&
  !option.whole_unit &&
  option.unit_profile_id !== null;

function startingRows(catalogue: Catalogue, option: CatalogueOption) {
  const profile =
    option.unit_profile_id === null
      ? undefined
      : profileRow(catalogue, option.unit_profile_id);
  const categoryOf = (id: number | null) =>
    catalogue.weapons.find((row) => row.id === id)?.category_id ?? null;
  const sections = new Set(
    option.unit_option_categories.map((row) => row.wargear_category_id),
  );
  const offered = new Set(
    catalogue.items
      .filter((item) => sections.has(item.wargear_category_id))
      .map((item) => categoryOf(item.weapon_id))
      .filter((category) => category !== null),
  );
  return profile
    ? byPosition(
        profile.unit_profile_weapons.filter((row) => {
          const category = categoryOf(row.weapon_id);
          return (
            row.alternative === profile.default_alternative &&
            category !== null &&
            offered.has(category)
          );
        }),
      )
    : [];
}

const standIns = (unit: UnitTaken, optionId: number) =>
  sum(
    unit.items
      .filter((taken) => taken.viaOptionId === optionId)
      .map((taken) => taken.holders),
  );

const putDownVia = (unit: UnitTaken, optionId: number) =>
  (unit.putDown ?? []).filter((each) => each.viaOptionId === optionId);

function withPutDown(unit: UnitTaken, putDown: WeaponPutDown[]): UnitTaken {
  const next: UnitTaken = { ...unit, putDown };
  if (putDown.length === 0) {
    delete next.putDown;
  }
  return next;
}

function trimPutDown(unit: UnitTaken): UnitTaken {
  const putDown = unit.putDown ?? [];
  const kept: WeaponPutDown[] = [];
  for (const each of putDown) {
    if (
      kept.filter((other) => other.viaOptionId === each.viaOptionId).length <
      standIns(unit, each.viaOptionId)
    ) {
      kept.push(each);
    }
  }
  return kept.length === putDown.length ? unit : withPutDown(unit, kept);
}

const putDown = (
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  rowId: number,
): UnitTaken | null =>
  putsDown(option) &&
  startingRows(held.catalogue, option).some((row) => row.id === rowId) &&
  !(unit.putDown ?? []).some((each) => each.rowId === rowId) &&
  putDownVia(unit, option.id).length < standIns(unit, option.id)
    ? withPutDown(unit, [
        ...(unit.putDown ?? []),
        { rowId, viaOptionId: option.id },
      ])
    : null;

export function putDownWeapon(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  rowId: number,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  return (held && option && putDown(held, unit, option, rowId)) || unit;
}

export const takeBackWeapon = (unit: UnitTaken, rowId: number): UnitTaken =>
  (unit.putDown ?? []).some((each) => each.rowId === rowId)
    ? withPutDown(
        unit,
        (unit.putDown ?? []).filter((each) => each.rowId !== rowId),
      )
    : unit;

function pairedItem(
  openings: Opening[],
  option: CatalogueOption,
  weaponId: number,
): ItemSlot | null {
  const opening = openings.find(
    (each) => each.character === null && each.option.id === option.id,
  );
  const item = opening?.sections
    .flatMap((part) => part.items)
    .find((each) => each.weapon_id === weaponId && each.armour_id === null);
  return opening && item ? slotOf(opening, item.id) : null;
}

function startingStep(
  held: Held,
  openings: Opening[],
  unit: UnitTaken,
  option: CatalogueOption,
  rowId: number,
  by: 1 | -1,
): { next: UnitTaken; settles: boolean } | null {
  const row = putsDown(option)
    ? startingRows(held.catalogue, option).find((each) => each.id === rowId)
    : undefined;
  const slot = row && pairedItem(openings, option, row.weapon_id);
  if (!slot) {
    return null;
  }
  const down = (unit.putDown ?? []).some((each) => each.rowId === rowId);
  const taken = unit.items.some((each) => isSlot(each, slot));
  if (by > 0 ? !down : taken) {
    const next = itemStep(held, openings, unit, slot, by, false);
    return next && { next, settles: true };
  }
  const next =
    by > 0
      ? takeBackWeapon(unit, rowId)
      : down
        ? null
        : putDown(held, unit, option, rowId);
  return next && { next, settles: false };
}

export function stepStarting(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  rowId: number,
  by: 1 | -1,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  const step =
    held &&
    option &&
    startingStep(held, openingsOf(held, unit), unit, option, rowId, by);
  if (!step) {
    return unit;
  }
  return step.settles ? reconcileItems(catalogues, step.next) : step.next;
}

function inRuns(
  profiles: SentenceProfile[],
  rows: OfferedOption[],
): OfferedOption[] {
  const fits = (row: OfferedOption) =>
    row.choice === null &&
    row.sections.length === 0 &&
    leadsAnyOf(profiles, row.option);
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

const weaponName = (catalogue: Catalogue, id: number | null) =>
  id === null
    ? null
    : (catalogue.weapons.find((row) => row.id === id)?.name ?? null);

const armourName = (catalogue: Catalogue, id: number | null) =>
  id === null
    ? null
    : (catalogue.armour.find((row) => row.id === id)?.name ?? null);

function inPlaceOf(
  catalogue: Catalogue,
  option: CatalogueOption,
): string | null {
  const names = [
    weaponName(catalogue, option.replaces_weapon_id),
    armourName(catalogue, option.replaces_armour_id),
  ].filter((name): name is string => name !== null);
  return names.length === 0 ? null : names.join(", ");
}

const withPlace = (label: string, place: string | null) =>
  place === null ? label : `${label}, in place of ${place}`;

function keptWeapon(held: Held, option: CatalogueOption): number | null {
  if (
    option.grant_mode !== "add" ||
    option.weapon_id === null ||
    option.replaces_weapon_id !== null ||
    option.unit_profile_id === null ||
    opensSection(option)
  ) {
    return null;
  }
  const neighbour = held.options.find(
    (other) =>
      other.id !== option.id &&
      alternatives(option, other) &&
      other.unit_profile_id === option.unit_profile_id &&
      other.replaces_weapon_id !== null,
  );
  return neighbour?.replaces_weapon_id ?? null;
}

function keptBeside(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): string | null {
  const weapon = keptWeapon(held, option);
  const profile =
    weapon === null || option.unit_profile_id === null
      ? undefined
      : profileRow(held.catalogue, option.unit_profile_id);
  if (weapon === null || !profile) {
    return null;
  }
  const carried = setCounts(profile, unit).some(
    (count) =>
      count.models > 0 &&
      carries(kitOf(held.catalogue, profile, count.alternative), [
        { kind: "weapon", id: weapon },
      ]),
  );
  return carried ? weaponName(held.catalogue, weapon) : null;
}

type DatafaxRow = Catalogue["datafaxWeapons"][number];

function datafaxRows(held: Held): DatafaxRow[] {
  const datafax = held.vehicle?.unit.datafaxes ?? null;
  return datafax
    ? byPosition(
        held.catalogue.datafaxWeapons.filter(
          (row) => row.datafax_id === datafax.id,
        ),
      )
    : [];
}

const isFixed = (row: DatafaxRow) => !row.optional && row.alternative === 0;

const groupOf = (rows: DatafaxRow[], row: DatafaxRow) =>
  row.alternative === 0
    ? [row]
    : rows.filter(
        (other) =>
          other.alternative === row.alternative &&
          other.optional === row.optional,
      );

const groupCap = (row: DatafaxRow) =>
  row.alternative === 0 ? 1 : (row.alternative_max ?? 1);

const freeOf = (rows: DatafaxRow[], row: DatafaxRow) =>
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

function settled(rows: DatafaxRow[], picks: DatafaxPick[]): DatafaxPick[] {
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

function datafaxHeld(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  const rows = held ? datafaxRows(held) : [];
  return { rows, picks: settled(rows, unit.datafaxWeapons) };
}

const picksOf = (picks: DatafaxPick[], rowId: number) =>
  picks.filter((pick) => pick.rowId === rowId).length;

function datafaxStep(
  rows: DatafaxRow[],
  picks: DatafaxPick[],
  unit: UnitTaken,
  rowId: number,
  by: 1 | -1,
): UnitTaken | null {
  const row = rows.find((each) => each.id === rowId);
  if (!row || isFixed(row)) {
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

export function stepDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
  by: 1 | -1,
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const next = datafaxStep(rows, picks, unit, rowId, by);
  return next ? withFittings(catalogues, next) : unit;
}

export function dropDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const row = rows.find((each) => each.id === rowId);
  return !row || picksOf(picks, rowId) === 0 || row === freeOf(rows, row)
    ? unit
    : withFittings(catalogues, {
        ...unit,
        datafaxWeapons: settled(
          rows,
          picks.filter((pick) => pick.rowId !== rowId),
        ),
      });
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

const replacedRow = (rows: DatafaxRow[], row: DatafaxRow) =>
  rows.find((each) => each.id === row.replaces_datafax_weapon_id);

const keptAlongside = (catalogue: Catalogue, replaced: DatafaxRow) =>
  `carried as well as the ${datafaxName(catalogue, replaced)}${replaced.quantity > 1 ? "s" : ""}`;

const datafaxName = (catalogue: Catalogue, row: DatafaxRow) =>
  row.name_as_printed ?? weaponName(catalogue, row.weapon_id) ?? "";

const datafaxText = (
  catalogue: Catalogue,
  row: DatafaxRow,
  quantity = row.quantity,
) =>
  quantity > 1
    ? `${quantity} ${TIMES} ${datafaxName(catalogue, row)}`
    : datafaxName(catalogue, row);

function datafaxOffer(
  catalogues: Catalogues,
  held: Held,
  unit: UnitTaken,
): OfferedDatafaxGroup[] {
  const { catalogue } = held;
  const { rows, picks } = datafaxHeld(catalogues, unit);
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
    open: datafaxStep(rows, picks, unit, row.id, 1) !== null,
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
      groups.push({ key, head: headOf(row), rows: [offer(row)] });
    }
  }
  return groups;
}

export function datafaxLines(
  catalogues: Catalogues,
  unit: UnitTaken,
  price: UnitPrice | undefined,
): { fixed: string | null; taken: DatafaxLine[] } {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return { fixed: null, taken: [] };
  }
  const { catalogue } = held;
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const pickOf = (row: DatafaxRow) =>
    picks.find((pick) => pick.rowId === row.id);
  const withLoad = (text: string, row: DatafaxRow) => {
    const pick = pickOf(row);
    const load = row.datafax_weapon_ammunition.find(
      (each) => each.id === pick?.ammunitionId,
    );
    return load?.weapon_profiles
      ? `${text} (${load.weapon_profiles.name})`
      : text;
  };
  const inPlace = (row: DatafaxRow) =>
    picks.filter(
      (pick) =>
        pick.fitted !== "in_addition" &&
        rows.find((each) => each.id === pick.rowId)
          ?.replaces_datafax_weapon_id === row.id,
    ).length;
  const onFixedLine = (row: DatafaxRow) =>
    isFixed(row) || (!row.points && picksOf(picks, row.id) > 0);
  const bolter = heavyBolter(held, unit);
  const mounted = bolter?.mounted ?? 0;
  const swapOf = (row: DatafaxRow) =>
    bolter && row.id === bolter.row.id ? Math.min(bolter.swapped, mounted) : 0;
  const flamer =
    catalogue.vehicleCards.find((card) => card.id === VEHICLE_CARD.heavyFlamer)
      ?.name ?? "";
  const swapLines = (price?.lines ?? []).filter(
    (line) =>
      line.key === "vehicle_card" &&
      line.rows.some(
        (ref) =>
          ref.table === "vehicle_cards" && ref.id === VEHICLE_CARD.heavyFlamer,
      ),
  );
  const fixed = rows
    .filter((row) => row.built_in_of === null && onFixedLine(row))
    .flatMap((parent) => {
      const swap = swapOf(parent);
      const pair = swap > 0 && bolter?.linked;
      const left = parent.quantity - inPlace(parent) - (pair ? 0 : swap);
      return [
        ...(pair
          ? [flamer]
          : left > 0
            ? [withLoad(datafaxText(catalogue, parent, left), parent)]
            : []),
        ...rows
          .filter((row) => row.built_in_of === parent.id && onFixedLine(row))
          .map((row) => withLoad(datafaxText(catalogue, row), row)),
      ];
    });
  const counted = (text: string, count: number) =>
    count > 1 ? `${text} ${TIMES}${count}` : text;
  const priced = (lines: PriceLine[]) =>
    lines.length === 0
      ? NO_PRICE
      : formatPoints(sum(lines.map((line) => line.amount)));
  const swapSteps = (swap: number, stepped: boolean) => ({
    swapped: swap,
    stepped,
    more: swap < mounted,
    holdFewer: swap > 1,
    holdMore: swap < mounted,
  });
  const bought = (row: DatafaxRow) =>
    Boolean(row.points) && picksOf(picks, row.id) > 0;
  const taken = rows
    .filter(
      (row) =>
        bought(row) ||
        (swapOf(row) > 0 && !bolter?.linked && row.built_in_of === null),
    )
    .map((row): DatafaxLine => {
      const swap = swapOf(row);
      if (!bought(row)) {
        return {
          rowId: row.id,
          name: flamer,
          label: counted(flamer, swap),
          price: priced(swapLines),
          ...swapSteps(swap, mounted > 1),
        };
      }
      const picked = picksOf(picks, row.id);
      const name = datafaxName(catalogue, row);
      const replaced = replacedRow(rows, row);
      const place = !replaced
        ? ""
        : pickOf(row)?.fitted === "in_addition"
          ? `, ${keptAlongside(catalogue, replaced)}`
          : `, in place of ${datafaxName(catalogue, replaced)}`;
      const lines = (price?.lines ?? []).filter(
        (line) =>
          line.key === "datafax_weapon" &&
          line.rows.some(
            (ref) => ref.table === "datafax_weapons" && ref.id === row.id,
          ),
      );
      const kept = (mounted - swap) * (bolter?.linked ? row.quantity : 1);
      return {
        rowId: row.id,
        name: swap > 0 ? flamer : name,
        label: [
          ...(swap === 0
            ? [counted(withLoad(name, row), picked * row.quantity)]
            : [
                ...(kept > 0 ? [counted(withLoad(name, row), kept)] : []),
                counted(flamer, swap),
              ]),
          ...rows
            .filter((child) => child.built_in_of === row.id && isFixed(child))
            .map((child) =>
              counted(datafaxName(catalogue, child), picked * child.quantity),
            ),
        ]
          .join(", ")
          .concat(place),
        price: priced(swap > 0 ? [...lines, ...swapLines] : lines),
        ...(swap > 0
          ? swapSteps(swap, mounted > 1)
          : {
              swapped: 0,
              stepped: groupCap(row) > 1,
              more: datafaxStep(rows, picks, unit, row.id, 1) !== null,
              holdFewer: false,
              holdMore: false,
            }),
      };
    });
  return { fixed: fixed.length > 0 ? fixed.join(", ") : null, taken };
}

export function optionPanel(
  catalogues: Catalogues,
  unit: UnitTaken,
): OptionPanel | null {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return null;
  }
  const { catalogue } = held;
  const byGroup = offeredByGroup(held, unit);
  const profiles = profilesOf(catalogues, unit);
  const openings = openingsOf(held, unit);
  const basisName = (id: number | null) =>
    catalogue.pointsBases.find((basis) => basis.id === id) ?? null;
  const reachesOne = (option: CatalogueOption) =>
    option.models_max === 1 ||
    (option.unit_profile_id !== null &&
      profiles.find((profile) => profile.id === option.unit_profile_id)
        ?.models_max === 1) ||
    profiles.every((profile) => profile.models_max === 1);
  const sectionsFor = (
    opening?: Opening,
    paired: number[] = [],
  ): OfferedSection[] =>
    opening
      ? opening.sections.map(({ section, items }) => ({
          id: section.id,
          name: section.category,
          items: items
            .filter((item) => !paired.includes(item.id))
            .map((item) => {
              const slot = slotOf(opening, item.id);
              return {
                slot,
                name: itemName(catalogue, item),
                item: catalogue.itemEligibility.some(
                  (row) => row.wargear_item_id === item.id,
                )
                  ? { ...wordedItem(catalogue, item), restriction: null }
                  : wordedItem(catalogue, item),
                price: item.points === null ? null : formatPoints(item.points),
                taken: unit.items.some((taken) => isSlot(taken, slot)),
                open: itemStep(held, openings, unit, slot, 1, false) !== null,
              };
            }),
        }))
      : [];
  const startingOf = (option: CatalogueOption): StartingWeapon[] => {
    const room = putDownVia(unit, option.id).length < standIns(unit, option.id);
    return startingRows(catalogue, option).map((row) => {
      const carried = !(unit.putDown ?? []).some(
        (each) => each.rowId === row.id,
      );
      const slot = pairedItem(openings, option, row.weapon_id);
      const points =
        slot && catalogue.items.find((item) => item.id === slot.itemId)?.points;
      return {
        rowId: row.id,
        name: weaponText(catalogue, row),
        carried,
        open: !carried || room,
        paired: slot
          ? {
              price:
                !carried || points === null || points === undefined
                  ? null
                  : formatPoints(points),
              fewer:
                startingStep(held, openings, unit, option, row.id, -1) !== null,
              more:
                startingStep(held, openings, unit, option, row.id, 1) !== null,
            }
          : null,
      };
    });
  };
  const pairedOf = (option: CatalogueOption) =>
    putsDown(option)
      ? startingRows(catalogue, option).flatMap((row) => {
          const slot = pairedItem(openings, option, row.weapon_id);
          return slot ? [slot.itemId] : [];
        })
      : [];
  const characterRows = (character: Character): OfferedOption[] => {
    const own = [
      ...(catalogue.units.find((row) => row.id === character.unitId)
        ?.unit_profiles ?? []),
    ].sort((a, b) => a.position - b.position);
    return openings
      .filter((opening) => opening.character?.upgradeId === character.upgradeId)
      .map((opening) => {
        const option = equipmentOption(catalogue, opening.option);
        return {
          id: opening.option.id,
          key: `${character.upgradeId}-${opening.option.id}`,
          name: optionName(catalogue, opening.option),
          cost: null,
          taken: unit.items.some((taken) => inSlot(taken, opening)),
          open: false,
          choice: null,
          run: null,
          byName: false,
          option,
          previous: null,
          members: [option],
          sections: sectionsFor(opening),
          starting: [],
          character: { profiles: own, unitId: character.unitId },
          inPlaceOf: inPlaceOf(catalogue, opening.option),
          keeps: null,
          splits: false,
          halves: null,
        };
      });
  };
  const characters = charactersOf(held, unit);
  const groups = PANEL_GROUPS.map(([key, label]) => ({
    key,
    label,
    options: byGroup[key].flatMap((option): OfferedOption[] => {
      const source = optionIn(held, option.id);
      if (!source) {
        return [];
      }
      const opening = openings.find(
        (each) => each.character === null && each.option.id === option.id,
      );
      const row = priceRow(catalogue, held.entry.id, option.id);
      const target = row ? null : upgradeTarget(catalogue, option.id);
      const { previous, members } = optionNeighbours(byGroup[key], option);
      const cost = (
        points: number | null,
        percent: number | null,
        basisId: number | null,
      ) =>
        percent === null &&
        points !== null &&
        ONE_MODEL_BASES.has(basisId) &&
        reachesOne(source)
          ? formatPoints(points)
          : formatOptionCost({
              points,
              points_percent: percent,
              points_bases: basisName(basisId),
            });
      const splits = splitsPack(held, source);
      const takenAs = unit.options.find(
        (each) => each.unitOptionId === option.id,
      );
      const halves: OfferedHalf[] | null =
        source.per_half && unit.split
          ? (["a", "b"] as const).map((half) => ({
              half,
              label: BATTLE_PACKS[half],
              cost:
                row &&
                row.points !== null &&
                row.points_percent === null &&
                row.points_basis_id === BASIS.perEntry
                  ? formatPoints(row.points / 2)
                  : null,
              taken: halvesOf(takenAs).includes(half),
            }))
          : null;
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
          key: String(option.id),
          name: optionName(catalogue, source),
          cost: opening
            ? null
            : row
              ? cost(row.points, row.points_percent, row.points_basis_id)
              : target && UPGRADE_BASES.has(target.points_basis_id)
                ? cost(target.points, null, target.points_basis_id)
                : null,
          taken: splits ? Boolean(unit.split) : takenAs !== undefined,
          open: splits ? true : opening ? false : canStepUp(held, unit, source),
          choice: byName
            ? members[0] === option
              ? ("first" as const)
              : ("member" as const)
            : choice,
          run: null,
          byName,
          option:
            keptWeapon(held, source) !== null &&
            keptBeside(held, unit, source) === null
              ? { ...option, note: null }
              : option,
          previous,
          members,
          sections: sectionsFor(opening, pairedOf(source)),
          starting: opening && putsDown(source) ? startingOf(source) : [],
          character: null,
          inPlaceOf: opening ? inPlaceOf(catalogue, source) : null,
          keeps: keptBeside(held, unit, source),
          splits,
          halves,
        },
      ];
    }),
  }))
    .filter((group) => group.options.length > 0)
    .map((group) => ({
      ...group,
      options: inRuns(profiles, group.options).flatMap((row) => [
        row,
        ...characters
          .filter((character) => character.upgradeId === row.id)
          .flatMap(characterRows),
      ]),
    }));
  const sets = offeredSets(catalogues, unit);
  const datafax = datafaxOffer(catalogues, held, unit);
  const boughtBy = held.vehicle?.viaOptionId ?? null;
  const shown =
    (sets.length > 0 || (datafax.length > 0 && boughtBy === null)) &&
    !groups.some((group) => group.key === "wargear")
      ? [
          {
            key: PANEL_GROUPS[0][0],
            label: PANEL_GROUPS[0][1],
            options: [] as OfferedOption[],
          },
          ...groups,
        ]
      : groups;
  return shown.length === 0
    ? null
    : {
        unitId: held.entry.unit_id,
        profiles,
        sets,
        datafax,
        boughtBy,
        groups: shown,
      };
}

export function hasOptionPanel(
  catalogues: Catalogues,
  unit: UnitTaken,
): boolean {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return false;
  }
  const byGroup = offeredByGroup(held, unit);
  return (
    PANEL_GROUPS.some(([key]) =>
      byGroup[key].some((option) => optionIn(held, option.id) !== undefined),
    ) ||
    offeredSets(catalogues, unit).length > 0 ||
    ((held.vehicle?.viaOptionId ?? null) === null &&
      datafaxOffer(catalogues, held, unit).length > 0)
  );
}

export function inPanelOrder(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  const putDown = unit.putDown ?? [];
  if (!held || (unit.options.length < 2 && putDown.length < 2)) {
    return unit;
  }
  const order = offered(held, unit).map((option) => option.id);
  const rank = (optionId: number) => {
    const index = order.indexOf(optionId);
    return index === -1 ? order.length : index;
  };
  const rows = profilesOf(catalogues, unit).flatMap((profile) =>
    byPosition(profile.unit_profile_weapons).map((row) => row.id),
  );
  const sorted = {
    ...unit,
    options: [...unit.options].sort(
      (a, b) => rank(a.unitOptionId) - rank(b.unitOptionId),
    ),
  };
  return putDown.length < 2
    ? sorted
    : {
        ...sorted,
        putDown: [...putDown].sort(
          (a, b) =>
            rank(a.viaOptionId) - rank(b.viaOptionId) ||
            rows.indexOf(a.rowId) - rows.indexOf(b.rowId),
        ),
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
    (by > 0 && clashes(held, unit, option.affiliation_id, option))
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

const halvesOf = (taken: OptionTaken | undefined): Half[] =>
  !taken
    ? []
    : taken.half === "a" || taken.half === "b"
      ? [taken.half]
      : ["a", "b"];

const heldHalf = (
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

export const itemKey = (slot: ItemSlot): string =>
  `${slot.viaOptionId}-${slot.profileId ?? ""}-${slot.itemId}`;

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
        const rule = ruleOf(unit, opening, section);
        const words = itemName(held.catalogue, item);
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
              taken.holders > 1 ? `${name} ×${taken.holders}` : name,
              inPlaceOf(held.catalogue, opening.option),
            ),
            price:
              item.points === null
                ? NO_PRICE
                : formatPoints(item.points * taken.holders),
            stepped,
            more:
              stepped &&
              itemStep(held, openings, unit, slot, 1, false) !== null,
            holdFewer: stepped && taken.holders > 1,
            holdMore:
              stepped && itemStep(held, openings, unit, slot, 1, true) !== null,
          },
        ];
      }),
    ),
  );
}

type Profile = Catalogue["units"][number]["unit_profiles"][number];
type Piece = { kind: "weapon" | "armour"; id: number; text: string };
type Kit = { weapons: Piece[]; armour: Piece[]; cards: string[] };
type Holder = {
  lineId: number;
  name: string;
  kit: Kit;
  models: number;
  profileId: number;
  set: number;
  split: boolean;
  control?: SetControl;
};

const byPosition = <T extends { position: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.position - b.position);

const weaponText = (
  catalogue: Catalogue,
  row: Profile["unit_profile_weapons"][number],
) => {
  const name = weaponName(catalogue, row.weapon_id) ?? "";
  return row.quantity > 1 ? `${row.quantity} ${TIMES} ${name}` : name;
};

const profileRow = (catalogue: Catalogue, id: number) =>
  catalogue.units
    .flatMap((row) => row.unit_profiles)
    .find((row) => row.id === id);

function kitOf(
  catalogue: Catalogue,
  profile: Profile,
  set = profile.default_alternative,
): Kit {
  const armour = (row: Profile["unit_profile_armour"][number]): Piece => {
    const name = armourName(catalogue, row.armour_id) ?? "";
    return {
      kind: "armour",
      id: row.armour_id,
      text: row.save_override ? `${name} (${row.save_override})` : name,
    };
  };
  return {
    weapons: [
      ...byPosition(
        profile.unit_profile_weapons.filter((row) => row.alternative === set),
      ).map((row): Piece => ({
        kind: "weapon",
        id: row.weapon_id,
        text: weaponText(catalogue, row),
      })),
      ...byPosition(
        profile.unit_profile_armour.filter(
          (row) => row.alternative !== 0 && row.alternative === set,
        ),
      ).map(armour),
    ],
    armour: byPosition(
      profile.unit_profile_armour.filter((row) => row.alternative === 0),
    ).map(armour),
    cards: byPosition(profile.unit_profile_wargear_cards).map(
      (row) =>
        catalogue.wargearCards.find((card) => card.id === row.wargear_card_id)
          ?.name ?? "",
    ),
  };
}

const replacedBy = (option: CatalogueOption) => [
  ...(option.replaces_weapon_id === null
    ? []
    : [{ kind: "weapon" as const, id: option.replaces_weapon_id }]),
  ...option.unit_option_replaced_weapons.map((row) => ({
    kind: "weapon" as const,
    id: row.weapon_id,
  })),
  ...(option.replaces_armour_id === null
    ? []
    : [{ kind: "armour" as const, id: option.replaces_armour_id }]),
];

const carries = (kit: Kit, pieces: { kind: string; id: number }[]) =>
  pieces.some((piece) =>
    [...kit.weapons, ...kit.armour].some(
      (each) => each.kind === piece.kind && each.id === piece.id,
    ),
  );

function withSets(unit: UnitTaken, sets: SetTaken[]): UnitTaken {
  const next: UnitTaken = { ...unit, sets };
  if (sets.length === 0) {
    delete next.sets;
  }
  return next;
}

function reconcileSets(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  if (!unit.sets) {
    return unit;
  }
  const kept = profilesOf(catalogues, unit).flatMap((profile) => {
    const [, ...chosen] = setCounts(profile, unit);
    return chosen.map((count) => ({ profileId: profile.id, ...count }));
  });
  const order = (taken: SetTaken) =>
    (unit.sets ?? []).findIndex(
      (each) =>
        each.profileId === taken.profileId &&
        each.alternative === taken.alternative,
    );
  return withSets(
    unit,
    kept.sort((a, b) => order(a) - order(b)),
  );
}

function setStep(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
): { profile: Profile; counts: SetCount[]; single: boolean } | null {
  const profile = profilesOf(catalogues, unit).find(
    (row) => row.id === profileId,
  );
  if (
    !profile ||
    alternative === profile.default_alternative ||
    !setsOf(profile).includes(alternative) ||
    (unit.models[profileId] ?? 0) < 1
  ) {
    return null;
  }
  return {
    profile,
    counts: setCounts(profile, unit),
    single: profile.models_max === 1,
  };
}

function withoutStranded(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return unit;
  }
  const items = unit.items.filter((taken) => {
    const option = optionIn(held, taken.viaOptionId);
    const profile =
      option &&
      !option.whole_unit &&
      option.unit_profile_id !== null &&
      taken.profileId === option.unit_profile_id &&
      replacedBy(option).length > 0
        ? profileRow(held.catalogue, option.unit_profile_id)
        : undefined;
    return (
      !option ||
      !profile ||
      setsOf(profile).length === 0 ||
      modelsOpen(held.catalogue, unit, option) > 0
    );
  });
  return items.length === unit.items.length ? unit : { ...unit, items };
}

const settleSets = (catalogues: Catalogues, unit: UnitTaken) =>
  reconcileItems(
    catalogues,
    withoutStranded(
      catalogues,
      reconcileOptions(catalogues, reconcileSets(catalogues, unit)),
    ),
  );

function nextSets(
  unit: UnitTaken,
  profileId: number,
  change: (taken: SetTaken[]) => SetTaken[],
): SetTaken[] {
  const own = (unit.sets ?? []).filter((each) => each.profileId === profileId);
  const others = (unit.sets ?? []).filter(
    (each) => each.profileId !== profileId,
  );
  return [...others, ...change(own)].filter((each) => each.models > 0);
}

function setMore(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
  holding: boolean,
) {
  const found = setStep(catalogues, unit, profileId, alternative);
  if (!found) {
    return null;
  }
  const { counts, single } = found;
  const [standing, ...chosen] = counts;
  const count =
    chosen.find((each) => each.alternative === alternative)?.models ?? 0;
  if (single) {
    return count > 0
      ? null
      : nextSets(unit, profileId, () => [
          { profileId, alternative, models: 1 },
        ]);
  }
  const bump = (taken: SetTaken[]) =>
    taken.some((each) => each.alternative === alternative)
      ? taken.map((each) =>
          each.alternative === alternative
            ? { ...each, models: count + 1 }
            : each,
        )
      : [
          ...taken.filter((each) =>
            chosen.some((other) => other.alternative === each.alternative),
          ),
          { profileId, alternative, models: 1 },
        ];
  if (standing.models > 0) {
    return nextSets(unit, profileId, bump);
  }
  if (holding) {
    return null;
  }
  const donor = [...(unit.sets ?? [])]
    .reverse()
    .find(
      (each) =>
        each.profileId === profileId &&
        each.alternative !== alternative &&
        chosen.some(
          (other) => other.alternative === each.alternative && other.models > 0,
        ),
    );
  if (!donor) {
    return null;
  }
  return nextSets(unit, profileId, (taken) =>
    bump(taken).map((each) =>
      each.alternative === donor.alternative
        ? { ...each, models: each.models - 1 }
        : each,
    ),
  );
}

export function stepSet(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  if (by > 0) {
    const sets = setMore(catalogues, unit, profileId, alternative, holding);
    return sets ? settleSets(catalogues, withSets(unit, sets)) : unit;
  }
  const found = setStep(catalogues, unit, profileId, alternative);
  const count =
    found?.counts.find((each) => each.alternative === alternative)?.models ?? 0;
  if (!found || count < 1 || (holding && count <= 1)) {
    return unit;
  }
  return settleSets(
    catalogues,
    withSets(
      unit,
      nextSets(unit, profileId, (taken) =>
        taken.map((each) =>
          each.alternative === alternative
            ? { ...each, models: count - 1 }
            : each,
        ),
      ),
    ),
  );
}

export function removeSet(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
): UnitTaken {
  if (!setStep(catalogues, unit, profileId, alternative)) {
    return unit;
  }
  return settleSets(
    catalogues,
    withSets(
      unit,
      nextSets(unit, profileId, (taken) =>
        taken.filter((each) => each.alternative !== alternative),
      ),
    ),
  );
}

function setControl(
  catalogues: Catalogues,
  unit: UnitTaken,
  profile: Profile,
  alternative: number,
  label: string,
): SetControl | undefined {
  const found = setStep(catalogues, unit, profile.id, alternative);
  if (!found) {
    return undefined;
  }
  const count =
    found.counts.find((each) => each.alternative === alternative)?.models ?? 0;
  return {
    profileId: profile.id,
    alternative,
    name: `${profile.name} with ${label}`,
    single: found.single,
    more: setMore(catalogues, unit, profile.id, alternative, false) !== null,
    holdFewer: count > 1,
    holdMore: setMore(catalogues, unit, profile.id, alternative, true) !== null,
  };
}

const setLabel = (kit: Kit) =>
  kit.weapons.map((piece) => piece.text).join(", ");

function offeredSets(catalogues: Catalogues, unit: UnitTaken): OfferedSets[] {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue) {
    return [];
  }
  return profilesOf(catalogues, unit).flatMap((profile) => {
    const sets = setsOf(profile).filter(
      (set) => set !== profile.default_alternative,
    );
    if (sets.length === 0 || (unit.models[profile.id] ?? 0) < 1) {
      return [];
    }
    const counts = setCounts(profile, unit);
    return [
      {
        profileId: profile.id,
        name: profile.name,
        sets: sets.map((alternative) => {
          const taken = counts.some(
            (each, index) =>
              index > 0 && each.alternative === alternative && each.models > 0,
          );
          return {
            alternative,
            label: setLabel(kitOf(catalogue, profile, alternative)),
            taken,
            open:
              !taken &&
              setMore(catalogues, unit, profile.id, alternative, false) !==
                null,
          };
        }),
      },
    ];
  });
}

export function startingLines(
  catalogues: Catalogues,
  unit: UnitTaken,
): StartingLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const { catalogue } = held;
  const profiles = profilesOf(catalogues, unit);
  const countTaken = (option: CatalogueOption, taken: OptionTaken) =>
    takenCount(held, unit, option, taken);
  const grants = cardGrants(held);
  const granted = (holder: Holder) =>
    holder.lineId === holder.profileId
      ? grants
          .filter(
            (option) => grantProfile(profiles, option) === holder.profileId,
          )
          .map((option) => cardName(catalogue, option.wargear_card_id))
      : [];
  const upgrades = held.options.flatMap((option) => {
    const taken = unit.options.find((each) => each.unitOptionId === option.id);
    const to =
      option.to_unit_profile_id === null
        ? undefined
        : profileRow(catalogue, option.to_unit_profile_id);
    return taken && to
      ? [{ option, to, count: countTaken(option, taken) }]
      : [];
  });
  const holders: Holder[] = profiles.flatMap((profile) => {
    const pool = setCounts(profile, unit)
      .filter((each) => each.models > 0)
      .map((each) => ({ ...each }));
    if (pool.length === 0) {
      return [];
    }
    const split = pool.length > 1;
    const control = (alternative: number, kit: Kit) =>
      alternative === profile.default_alternative
        ? undefined
        : setControl(catalogues, unit, profile, alternative, setLabel(kit));
    const upgraded: Holder[] = [];
    for (const upgrade of upgrades.filter(
      (each) => each.option.unit_profile_id === profile.id,
    )) {
      const gear =
        upgrade.to.unit_profile_weapons.length +
          upgrade.to.unit_profile_armour.length +
          upgrade.to.unit_profile_wargear_cards.length >
        0;
      let need = upgrade.count;
      for (const each of pool) {
        const take = Math.min(need, each.models);
        if (take <= 0) {
          continue;
        }
        each.models -= take;
        need -= take;
        const own = kitOf(catalogue, profile, each.alternative);
        upgraded.push({
          lineId: upgrade.to.id,
          name: upgrade.to.name,
          kit: !gear
            ? own
            : setsOf(upgrade.to).includes(each.alternative)
              ? kitOf(catalogue, upgrade.to, each.alternative)
              : kitOf(catalogue, upgrade.to),
          models: take,
          profileId: profile.id,
          set: each.alternative,
          split,
          control: control(each.alternative, own),
        });
      }
    }
    return [
      ...pool
        .filter((each) => each.models > 0)
        .sort((a, b) =>
          a.alternative === profile.default_alternative
            ? -1
            : b.alternative === profile.default_alternative
              ? 1
              : a.alternative - b.alternative,
        )
        .map((each): Holder => {
          const kit = kitOf(catalogue, profile, each.alternative);
          return {
            lineId: profile.id,
            name: profile.name,
            kit,
            models: each.models,
            profileId: profile.id,
            set: each.alternative,
            split,
            control: control(each.alternative, kit),
          };
        }),
      ...upgraded,
    ];
  });

  const replaced = new Map<string, number>();
  const keyOf = (holder: Holder, piece: { kind: string; id: number }) =>
    `${holder.lineId}:${holder.set}:${piece.kind}:${piece.id}`;
  const carriers = (piece: { kind: string; id: number }) =>
    holders.filter((holder) => carries(holder.kit, [piece]));
  const give = (
    option: CatalogueOption,
    profileId: number | null,
    count: number,
  ) => {
    for (const piece of replacedBy(option)) {
      const carrying = carriers(piece);
      if (option.whole_unit) {
        for (const holder of carrying) {
          const key = keyOf(holder, piece);
          replaced.set(key, (replaced.get(key) ?? 0) + holder.models);
        }
        continue;
      }
      const reached =
        profileId !== null
          ? carrying.filter((holder) => holder.lineId === profileId)
          : new Set(carrying.map((holder) => holder.lineId)).size === 1
            ? carrying
            : [];
      let left = count;
      for (const holder of reached) {
        const key = keyOf(holder, piece);
        const used = replaced.get(key) ?? 0;
        const take = Math.min(Math.max(holder.models - used, 0), left);
        if (take > 0) {
          replaced.set(key, used + take);
          left -= take;
        }
      }
      const last = reached.at(-1);
      if (left > 0 && last) {
        const key = keyOf(last, piece);
        replaced.set(key, (replaced.get(key) ?? 0) + left);
      }
    }
  };
  for (const taken of unit.options) {
    const option = optionIn(held, taken.unitOptionId);
    if (option && !opensSection(option)) {
      give(option, option.unit_profile_id, countTaken(option, taken));
    }
  }
  for (const item of unit.items) {
    const option = catalogue.unitOptions.find(
      (each) => each.id === item.viaOptionId,
    );
    if (option) {
      give(option, item.profileId ?? option.unit_profile_id, item.holders);
    }
  }
  for (const each of unit.putDown ?? []) {
    for (const profile of profiles) {
      const row = profile.unit_profile_weapons.find(
        (candidate) => candidate.id === each.rowId,
      );
      const holder =
        row &&
        holders.find(
          (candidate) =>
            candidate.lineId === profile.id &&
            candidate.set === row.alternative,
        );
      if (row && holder) {
        const key = keyOf(holder, { kind: "weapon", id: row.weapon_id });
        replaced.set(key, (replaced.get(key) ?? 0) + 1);
      }
    }
  }

  const carried = (holder: Holder, pieces: Piece[]) =>
    pieces
      .filter(
        (piece) => (replaced.get(keyOf(holder, piece)) ?? 0) < holder.models,
      )
      .map((piece) => piece.text);
  const named = profiles.length > 1 || holders.length > 1;
  const cardsNamed =
    profiles.length > 1 ||
    new Set(holders.map((holder) => holder.lineId)).size > 1;
  const led = (
    holder: Holder,
    words: string[],
    counted = false,
    lead = named,
  ) =>
    lead
      ? `${holder.name}${counted && holder.split ? ` ×${holder.models}` : ""} ${DASH} ${words.join(", ")}`
      : words.join(", ");
  const lines = (
    kind: string,
    words: (holder: Holder) => string[],
    counted: boolean,
  ): StartingLine[] => {
    const rows = holders
      .map((holder) => ({ holder, words: words(holder) }))
      .filter((row) => row.words.length > 0);
    const shared =
      rows.length > 0 &&
      rows.length === holders.length &&
      rows.every((row) => !counted || !row.holder.control) &&
      rows.every((row) => row.words.join(", ") === rows[0].words.join(", "));
    if (shared) {
      return [{ key: kind, label: rows[0].words.join(", ") }];
    }
    const seen = new Set<string>();
    return rows.flatMap((row, index) => {
      const label = led(row.holder, row.words, counted);
      if (!counted && seen.has(label)) {
        return [];
      }
      seen.add(label);
      return [
        {
          key: `${kind}-${index}`,
          label,
          ...(counted && row.holder.control ? { set: row.holder.control } : {}),
        },
      ];
    });
  };
  const carded = new Set<number>();
  return [
    ...lines("weapons", (holder) => carried(holder, holder.kit.weapons), true),
    ...lines("armour", (holder) => carried(holder, holder.kit.armour), false),
    ...holders.flatMap((holder, index) => {
      const cards = [...holder.kit.cards, ...granted(holder)];
      if (cards.length === 0 || carded.has(holder.lineId)) {
        return [];
      }
      carded.add(holder.lineId);
      return [
        {
          key: `cards-${index}`,
          label: led(holder, cards, false, cardsNamed),
        },
      ];
    }),
  ];
}

const ANY_ARMY = 1;
const TERMINATOR_ARMOUR = 10;
const MAGAZINES = ["White Dwarf", "Citadel Journal"];

const WARGEAR_CARDS = "Wargear cards";

type Card = Catalogue["wargearCards"][number];
type Deck = Catalogue["availabilities"][number];

export type OfferedCard = {
  cardId: number;
  name: string;
  source: string | null;
  price: string | null;
  taken: boolean;
  open: boolean;
  why: string | null;
  heldBy: UnitHolder[];
};

export type OfferedCardGroup = {
  profileId: number;
  label: string;
  limit: number;
  decks: { id: number; name: string; cards: OfferedCard[] }[];
};

export type CardLine = {
  key: string;
  profileId: number;
  cardId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
  heldBy: UnitHolder[];
};

type CardHolder = {
  profile: Profile;
  unitId: number;
  own: boolean;
  models: number;
  limit: number;
  held: number[];
  room: number;
};

type CardGroup = { holder: CardHolder; cards: { card: Card; deck: Deck }[] };

function takenCount(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  taken: OptionTaken,
): number {
  const kind = kindOf(held, option);
  return kind === "whole"
    ? modelsOpen(held.catalogue, unit, option)
    : countOf(taken, kind);
}

const cardName = (catalogue: Catalogue, id: number | null) =>
  catalogue.wargearCards.find((card) => card.id === id)?.name ?? "";

const isCardGrant = (option: CatalogueOption) =>
  !option.optional &&
  option.alternative === 0 &&
  (option.wargear_card_id ?? null) !== null;

const cardGrants = (held: Held) => byPosition(held.options.filter(isCardGrant));

const grantProfile = (profiles: Profile[], option: CatalogueOption) =>
  option.unit_profile_id ??
  (
    profiles.find((profile) => (profile.wargear_cards_max ?? 0) > 0) ??
    profiles[0]
  )?.id ??
  null;

const cardSource = (card: Card) =>
  MAGAZINES.some((name) => card.origin.startsWith(name)) ? card.origin : null;

const takenCards = (unit: UnitTaken, profileId: number) =>
  (unit.wargearCards ?? []).filter((taken) => taken.profileId === profileId);

const cardsUsed = (unit: UnitTaken, profileId: number) =>
  sum(takenCards(unit, profileId).map((taken) => taken.holders ?? 1));

function cardHolders(held: Held, unit: UnitTaken): CardHolder[] {
  const { catalogue } = held;
  const profiles = byPosition(
    catalogue.units.find((row) => row.id === held.entry.unit_id)
      ?.unit_profiles ?? [],
  );
  const grants = cardGrants(held);
  const moved = (
    profileId: number,
    side: "unit_profile_id" | "to_unit_profile_id",
  ) =>
    sum(
      held.options
        .filter(
          (option) =>
            option[side] === profileId &&
            option.to_unit_profile_id !== null &&
            (side === "unit_profile_id" ||
              profiles.some((each) => each.id === option.to_unit_profile_id)),
        )
        .map((option) => {
          const taken = unit.options.find(
            (each) => each.unitOptionId === option.id,
          );
          return taken ? takenCount(held, unit, option, taken) : 0;
        }),
    );
  const modelsOf = (profile: Profile) =>
    Math.max(
      (unit.models[profile.id] ?? 0) +
        moved(profile.id, "to_unit_profile_id") -
        moved(profile.id, "unit_profile_id"),
      0,
    );
  const holder = (
    profile: Profile,
    unitId: number,
    own: boolean,
    models: number,
  ): CardHolder => {
    const granted = own
      ? grants
          .filter((option) => grantProfile(profiles, option) === profile.id)
          .map((option) => option.wargear_card_id ?? 0)
      : [];
    const starting = profile.unit_profile_wargear_cards;
    const limit = profile.wargear_cards_max ?? 0;
    const fixed =
      granted.length +
      starting.filter((row) => row.counts_towards_limit).length;
    return {
      profile,
      unitId,
      own,
      models,
      limit,
      held: [...granted, ...starting.map((row) => row.wargear_card_id)],
      room: Math.max(limit - fixed, 0) * models,
    };
  };
  return [
    ...profiles.map((profile) =>
      holder(profile, held.entry.unit_id, true, modelsOf(profile)),
    ),
    ...upgradesOf(held, unit).flatMap((character) => {
      const profile = profileRow(catalogue, character.profileId);
      const option = optionIn(held, character.upgradeId);
      const taken = unit.options.find(
        (each) => each.unitOptionId === character.upgradeId,
      );
      return profile && option && taken
        ? [
            holder(
              profile,
              character.unitId,
              false,
              takenCount(held, unit, option, taken),
            ),
          ]
        : [];
    }),
  ];
}

type CardCounts = Map<number, { count: number; holders: UnitHolder[] }>;

export const cardAllowance = (card: Card): number =>
  card.rarity === "Unique"
    ? 1
    : card.rarity === "Rare"
      ? sum(card.wargear_card_printings.map((printing) => printing.copies))
      : Infinity;

export function cardsHeld(
  catalogues: Catalogues,
  army: UnitTaken[],
): CardCounts {
  const counts: CardCounts = new Map();
  for (const unit of army) {
    const held = heldOf(catalogues, unit);
    if (!held) {
      continue;
    }
    const holder = { key: unit.key, name: holderName(catalogues, army, unit) };
    const add = (cardId: number, by: number) => {
      const card = held.catalogue.wargearCards.find(
        (each) => each.id === cardId,
      );
      if (!card || by < 1 || card.rarity === "Uncommon") {
        return;
      }
      const at = counts.get(cardId) ?? { count: 0, holders: [] };
      counts.set(cardId, {
        count: at.count + by,
        holders: at.holders.some((each) => each.key === unit.key)
          ? at.holders
          : [...at.holders, holder],
      });
    };
    for (const taken of unit.wargearCards ?? []) {
      add(taken.cardId, taken.holders ?? 1);
    }
    for (const option of cardGrants(held)) {
      add(option.wargear_card_id ?? 0, 1);
    }
    for (const each of cardHolders(held, unit)) {
      for (const row of each.profile.unit_profile_wargear_cards) {
        add(row.wargear_card_id, each.models);
      }
    }
  }
  return counts;
}

const withUnit = (army: UnitTaken[], unit: UnitTaken): UnitTaken[] =>
  army.some((each) => each.key === unit.key)
    ? army.map((each) => (each.key === unit.key ? unit : each))
    : [...army, unit];

const atCount = (counts: CardCounts, card: Card, adding: number) =>
  (counts.get(card.id)?.count ?? 0) + adding > cardAllowance(card);

function heldCards(
  catalogues: Catalogues,
  unit: UnitTaken,
  army: UnitTaken[],
): HeldCard[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const grants = cardGrants(held);
  if (grants.length === 0) {
    return [];
  }
  const counts = cardsHeld(catalogues, army);
  const name = holderName(catalogues, army, unit);
  const subject = name.charAt(0).toUpperCase() + name.slice(1);
  return grants.flatMap((option) => {
    const card = held.catalogue.wargearCards.find(
      (each) => each.id === option.wargear_card_id,
    );
    return card && atCount(counts, card, 1)
      ? [
          {
            cardId: card.id,
            card: card.name,
            unit: subject,
            holders: counts.get(card.id)?.holders ?? [],
          },
        ]
      : [];
  });
}

function hasMastery(held: Held, unit: UnitTaken, holder: CardHolder) {
  return (
    (holder.profile.mastery_level ?? 0) > 0 ||
    (holder.own &&
      unit.options.some((taken) => {
        const option = optionIn(held, taken.unitOptionId);
        return (
          option !== undefined &&
          kindOf(held, option) === "levels" &&
          (taken.levels ?? 1) >= 1
        );
      }))
  );
}

function wearsTerminatorArmour(
  held: Held,
  unit: UnitTaken,
  holder: CardHolder,
): boolean {
  const { catalogue } = held;
  const { profile } = holder;
  const sets = holder.own
    ? setCounts(profile, unit)
        .filter((count) => count.models > 0)
        .map((count) => count.alternative)
    : [profile.default_alternative];
  const reaches = (profileId: number | null) =>
    profileId === null ? holder.own : profileId === profile.id;
  return (
    profile.unit_profile_armour.some(
      (row) =>
        row.armour_id === TERMINATOR_ARMOUR &&
        (row.alternative === 0 || sets.includes(row.alternative)),
    ) ||
    unit.options.some((taken) => {
      const option = optionIn(held, taken.unitOptionId);
      return (
        option?.armour_id === TERMINATOR_ARMOUR &&
        reaches(option.unit_profile_id)
      );
    }) ||
    unit.items.some((taken) => {
      const gives =
        catalogue.items.find((item) => item.id === taken.itemId)?.armour_id ===
          TERMINATOR_ARMOUR ||
        catalogue.itemComponents.some(
          (part) =>
            part.wargear_item_id === taken.itemId &&
            part.armour_id === TERMINATOR_ARMOUR,
        );
      return (
        gives &&
        reaches(
          taken.profileId ??
            optionIn(held, taken.viaOptionId)?.unit_profile_id ??
            null,
        )
      );
    })
  );
}

function cardAdmits(catalogue: Catalogue, card: Card, unitId: number) {
  const typeId =
    catalogue.units.find((row) => row.id === unitId)?.unit_type_id ?? null;
  const rows = catalogue.cardEligibility.filter(
    (row) => row.wargear_card_id === card.id,
  );
  const names = (row: (typeof rows)[number]) =>
    row.unit_id === unitId ||
    (row.unit_type_id !== null && row.unit_type_id === typeId);
  return (
    !rows.some((row) => row.excluded && names(row)) &&
    (card.restriction === null ||
      rows.some((row) => !row.excluded && names(row)))
  );
}

function heldElsewhere(catalogue: Catalogue, unitId: number): Set<number> {
  return new Set([
    ...catalogue.unitOptions
      .filter((option) => option.unit_id !== unitId && isCardGrant(option))
      .map((option) => option.wargear_card_id ?? 0),
    ...catalogue.units
      .filter((row) => row.id !== unitId)
      .flatMap((row) => row.unit_profiles)
      .flatMap((profile) =>
        profile.unit_profile_wargear_cards.map((row) => row.wargear_card_id),
      ),
  ]);
}

const decksOf = (catalogue: Catalogue): Deck[] =>
  catalogue.availabilities
    .filter(
      (deck) => deck.id === ANY_ARMY || catalogue.listDecks.includes(deck.id),
    )
    .sort(
      (a, b) =>
        Number(b.id === ANY_ARMY) - Number(a.id === ANY_ARMY) ||
        a.position - b.position,
    );

function cardGroups(held: Held, list: SavedList, unit: UnitTaken): CardGroup[] {
  const { catalogue } = held;
  const decks = decksOf(catalogue);
  return cardHolders(held, unit)
    .filter((holder) => holder.models > 0 && holder.room > 0)
    .map((holder) => {
      const strict =
        list.mode === "strict"
          ? heldElsewhere(catalogue, holder.unitId)
          : new Set<number>();
      const mastery = hasMastery(held, unit, holder);
      const armour = wearsTerminatorArmour(held, unit, holder);
      const cards = catalogue.wargearCards.flatMap((card) => {
        const deck = decks.find((each) =>
          card.wargear_cards_availabilities.some(
            (row) => row.availability_id === each.id,
          ),
        );
        return deck &&
          cardAdmits(catalogue, card, holder.unitId) &&
          (!card.needs_mastery || mastery) &&
          (!card.needs_terminator_armour || armour) &&
          !holder.held.includes(card.id) &&
          !(card.rarity === "Unique" && strict.has(card.id))
          ? [{ card, deck }]
          : [];
      });
      return { holder, cards };
    });
}

export function cardOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[] = [unit],
): OfferedCardGroup[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const { catalogue } = held;
  const counts = cardsHeld(catalogues, withUnit(army, unit));
  const named =
    cardHolders(held, unit).filter(
      (holder) => holder.limit > 0 && holder.models > 0,
    ).length > 1;
  return cardGroups(held, list, unit).map(({ holder, cards }) => {
    const { profile } = holder;
    const taken = takenCards(unit, profile.id);
    const full = cardsUsed(unit, profile.id) >= holder.room;
    return {
      profileId: profile.id,
      label: named ? `${profile.name} ${DASH} ${WARGEAR_CARDS}` : WARGEAR_CARDS,
      limit: holder.limit,
      decks: decksOf(catalogue)
        .map((deck) => ({
          id: deck.id,
          name: deck.name,
          cards: cards
            .filter((each) => each.deck.id === deck.id)
            .map(({ card }) => card)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((card): OfferedCard => {
              const source = cardSource(card);
              const off = magazineOff(list, source);
              const points = cardPoints(catalogue, card.id);
              const isTaken = taken.some((each) => each.cardId === card.id);
              const counted =
                !isTaken && !full && off === null && atCount(counts, card, 1);
              return {
                cardId: card.id,
                name: card.name,
                source,
                price: typeof points === "number" ? formatPoints(points) : null,
                taken: isTaken,
                open: !isTaken && !full && off === null && !counted,
                why: off && `${off.option} is off.`,
                heldBy: counted
                  ? (counts.get(card.id)?.holders ?? []).filter(
                      (holder) => holder.key !== unit.key,
                    )
                  : [],
              };
            }),
        }))
        .filter((deck) => deck.cards.length > 0),
    };
  });
}

function withCardHolders(
  unit: UnitTaken,
  profileId: number,
  cardId: number,
  holders: number,
): UnitTaken {
  const same = (taken: WargearCardTaken) =>
    taken.cardId === cardId && taken.profileId === profileId;
  const row = { cardId, profileId, ...(holders > 1 ? { holders } : {}) };
  const held = unit.wargearCards ?? [];
  return withCards(
    unit,
    holders < 1
      ? held.filter((taken) => !same(taken))
      : held.some(same)
        ? held.map((taken) => (same(taken) ? row : taken))
        : [...held, row],
  );
}

function withCards(unit: UnitTaken, cards: WargearCardTaken[]): UnitTaken {
  const next: UnitTaken = { ...unit, wargearCards: cards };
  if (cards.length === 0) {
    delete next.wargearCards;
  }
  return next;
}

export function stepCard(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  profileId: number,
  cardId: number,
  by: 1 | -1,
  holding = false,
  army: UnitTaken[] = [unit],
): UnitTaken {
  const taken = takenCards(unit, profileId).find(
    (each) => each.cardId === cardId,
  );
  const count = taken ? (taken.holders ?? 1) : 0;
  if (by < 0) {
    return taken && !(holding && count <= 1)
      ? withCardHolders(unit, profileId, cardId, count - 1)
      : unit;
  }
  const held = heldOf(catalogues, unit);
  const group =
    held &&
    cardGroups(held, list, unit).find(
      (each) => each.holder.profile.id === profileId,
    );
  const offered = group?.cards.find((each) => each.card.id === cardId);
  return group &&
    offered &&
    count < group.holder.models &&
    cardsUsed(unit, profileId) < group.holder.room &&
    magazineOff(list, cardSource(offered.card)) === null &&
    !atCount(cardsHeld(catalogues, withUnit(army, unit)), offered.card, 1)
    ? withCardHolders(unit, profileId, cardId, count + 1)
    : unit;
}

export const removeCard = (
  unit: UnitTaken,
  profileId: number,
  cardId: number,
): UnitTaken => withCardHolders(unit, profileId, cardId, 0);

export function reconcileCards(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const taken = unit.wargearCards ?? [];
  if (!held || taken.length === 0) {
    return unit;
  }
  const groups = cardGroups(held, list, unit);
  const left = new Map(
    groups.map((group) => [group.holder.profile.id, group.holder.room]),
  );
  const kept: WargearCardTaken[] = [];
  for (const each of taken) {
    const group = groups.find(
      (candidate) => candidate.holder.profile.id === each.profileId,
    );
    if (
      !group ||
      !group.cards.some((offered) => offered.card.id === each.cardId) ||
      kept.some(
        (other) =>
          other.cardId === each.cardId && other.profileId === each.profileId,
      )
    ) {
      continue;
    }
    const holders = Math.min(
      each.holders ?? 1,
      group.holder.models,
      left.get(each.profileId) ?? 0,
    );
    if (holders >= 1) {
      left.set(each.profileId, (left.get(each.profileId) ?? 0) - holders);
      kept.push({
        cardId: each.cardId,
        profileId: each.profileId,
        ...(holders > 1 ? { holders } : {}),
      });
    }
  }
  const same =
    kept.length === taken.length &&
    kept.every(
      (each, index) =>
        each.cardId === taken[index].cardId &&
        each.profileId === taken[index].profileId &&
        (each.holders ?? 1) === (taken[index].holders ?? 1),
    );
  return same ? unit : withCards(unit, kept);
}

export const cardKey = (profileId: number, cardId: number): string =>
  `card-${profileId}-${cardId}`;

export function cardLines(
  catalogues: Catalogues,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[] = [unit],
): CardLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const holders = cardHolders(held, unit);
  const counts = cardsHeld(catalogues, withUnit(army, unit));
  return (unit.wargearCards ?? []).map((taken): CardLine => {
    const name = cardName(held.catalogue, taken.cardId);
    const holder = holders.find((each) => each.profile.id === taken.profileId);
    const count = taken.holders ?? 1;
    const card = held.catalogue.wargearCards.find(
      (each) => each.id === taken.cardId,
    );
    const stepped = (holder?.models ?? 0) > 1;
    const room =
      stepped &&
      holder !== undefined &&
      count < holder.models &&
      cardsUsed(unit, taken.profileId) < holder.room;
    const counted = card !== undefined && atCount(counts, card, 1);
    const more = room && !counted;
    const lines = (price?.lines ?? []).filter(
      (line) =>
        line.key === "wargear_card" &&
        line.rows.some(
          (row) => row.table === "wargear_cards" && row.id === taken.cardId,
        ) &&
        line.rows.some(
          (row) => row.table === "unit_profiles" && row.id === taken.profileId,
        ),
    );
    return {
      key: cardKey(taken.profileId, taken.cardId),
      profileId: taken.profileId,
      cardId: taken.cardId,
      name,
      label: count > 1 ? `${name} ×${count}` : name,
      price:
        lines.length === 0
          ? NO_PRICE
          : formatPoints(sum(lines.map((line) => line.amount))),
      stepped,
      more,
      holdFewer: stepped && count > 1,
      holdMore: more,
      heldBy:
        room && counted
          ? (counts.get(taken.cardId)?.holders ?? []).filter(
              (each) => each.key !== unit.key,
            )
          : [],
    };
  });
}

const VEHICLE_CARDS = "Vehicle cards";

type VehicleCard = Catalogue["vehicleCards"][number];

export type OfferedVehicleCard = {
  cardId: number;
  name: string;
  source: string | null;
  price: string | null;
  taken: boolean;
  open: boolean;
  why: string | null;
  remark: string | null;
  locations: OfferedLocation[];
};

export type OfferedLocation = {
  id: number;
  name: string;
  price: string;
  fitted: boolean;
  open: boolean;
};

export type VehicleCardOffer = {
  label: string;
  decks: { id: number; name: string; cards: OfferedVehicleCard[] }[];
};

export type VehicleCardLine = {
  key: string;
  cardId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

function vehicleOf(held: Held) {
  const unit = held.vehicle?.unit;
  return unit?.datafaxes ? { unit, datafax: unit.datafaxes } : null;
}

const webLocations = (held: Held) =>
  byPosition(vehicleOf(held)?.datafax.datafax_locations ?? []).filter(
    (row) => row.damage_chart_id !== null,
  );

const carriedCards = (held: Held): number[] =>
  byPosition(
    held.catalogue.units.find((row) => row.id === held.entry.unit_id)
      ?.unit_profiles ?? [],
  ).flatMap((profile) =>
    byPosition(profile.unit_profile_vehicle_cards).map(
      (row) => row.vehicle_card_id,
    ),
  );

function vehicleAdmitted(
  catalogue: Catalogue,
  card: VehicleCard,
  unit: { id: number; unit_type_id: number | null },
) {
  if (!card.narrower_than_deck) {
    return true;
  }
  const rows = catalogue.vehicleCardEligibility.filter(
    (row) =>
      row.vehicle_card_id === card.id &&
      (row.unit_id === unit.id ||
        (row.unit_type_id !== null && row.unit_type_id === unit.unit_type_id)),
  );
  return rows.length > 0 && rows.every((row) => !row.excluded);
}

function fittingCards(
  held: Held,
  unit: UnitTaken,
): { card: VehicleCard; deckId: number }[] {
  const { catalogue } = held;
  const vehicle = vehicleOf(held);
  if (!vehicle) {
    return [];
  }
  const own = vehicle.datafax.vehicle_card_availability_id;
  const carried = carriedCards(held);
  const bolter = heavyBolter(held, unit);
  return catalogue.vehicleCards.flatMap((card) => {
    const holds = (deckId: number | null) =>
      card.vehicle_cards_availabilities.some(
        (row) => row.availability_id === deckId,
      );
    const deckId = holds(own) ? own : holds(ANY_ARMY) ? ANY_ARMY : null;
    return deckId !== null &&
      vehicleCardRate(catalogue, unit, card) !== null &&
      vehicleAdmitted(catalogue, card, vehicle.unit) &&
      (!fitsBolter(card.id) || bolter !== null) &&
      (!pricedPerLocation(card) || webLocations(held).length > 0) &&
      !carried.includes(card.id)
      ? [{ card, deckId }]
      : [];
  });
}

const vehicleCardSource = (card: VehicleCard) =>
  MAGAZINES.some((name) => card.origin.startsWith(name)) ? card.origin : null;

const vehicleCardsOn = (unit: UnitTaken, cardId: number) =>
  (unit.vehicleCards ?? []).find((taken) => taken.cardId === cardId);

const needMet = (unit: UnitTaken, card: VehicleCard) =>
  card.needs_vehicle_card_id === null ||
  vehicleCardsOn(unit, card.needs_vehicle_card_id) !== undefined;

const fitsBolter = (cardId: number) =>
  cardId === VEHICLE_CARD.heavyFlamer || cardId === VEHICLE_CARD.ammoFeed;

const fittedOn = (unit: UnitTaken, cardId: number, rowId: number) => {
  const row = vehicleCardsOn(unit, cardId)?.rows?.find(
    (each) => each.rowId === rowId,
  );
  return row ? (row.weapons ?? 1) : 0;
};

type HeavyBolter = {
  row: DatafaxRow;
  linked: boolean;
  mounted: number;
  swapped: number;
  fed: number;
};

function heavyBolter(held: Held, unit: UnitTaken): HeavyBolter | null {
  const rows = datafaxRows(held);
  const row = rows.find(
    (each) =>
      each.weapon_id === WEAPON.heavyBolter && each.built_in_of === null,
  );
  if (!row) {
    return null;
  }
  const linked = row.linked_group !== null;
  const times = isFixed(row)
    ? 1
    : picksOf(settled(rows, unit.datafaxWeapons), row.id);
  return {
    row,
    linked,
    mounted: times * (linked ? 1 : row.quantity),
    swapped: fittedOn(unit, VEHICLE_CARD.heavyFlamer, row.id),
    fed: fittedOn(unit, VEHICLE_CARD.ammoFeed, row.id),
  };
}

function swapRemark(catalogue: Catalogue, bolter: HeavyBolter, to: string) {
  const from = datafaxName(catalogue, bolter.row);
  if (bolter.linked) {
    return `The Twin-Linked ${from}s become one ${to} at no cost.`;
  }
  return bolter.row.quantity > 1
    ? `Each ${from} swapped becomes a ${to}.`
    : `The ${from} becomes a ${to}.`;
}

const roomFor = (bolter: HeavyBolter | null, cardId: number) =>
  !bolter
    ? 0
    : cardId === VEHICLE_CARD.heavyFlamer
      ? bolter.mounted
      : bolter.mounted - Math.min(bolter.swapped, bolter.mounted);

const fittedCard = (
  cardId: number,
  rowId: number,
  weapons: number,
): VehicleCardTaken => ({
  cardId,
  rows: [{ rowId, ...(weapons > 1 ? { weapons } : {}) }],
});

function withFittings(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const cards = unit.vehicleCards ?? [];
  if (!cards.some((taken) => fitsBolter(taken.cardId))) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const bolter = held ? heavyBolter(held, unit) : null;
  const swapped = Math.min(
    bolter?.swapped ?? 0,
    roomFor(bolter, VEHICLE_CARD.heavyFlamer),
  );
  const fed = Math.min(bolter?.fed ?? 0, (bolter?.mounted ?? 0) - swapped);
  const next = cards.flatMap((taken): VehicleCardTaken[] => {
    if (!fitsBolter(taken.cardId)) {
      return [taken];
    }
    const weapons = taken.cardId === VEHICLE_CARD.heavyFlamer ? swapped : fed;
    if (!bolter || weapons <= 0) {
      return [];
    }
    const [only] = taken.rows ?? [];
    return [
      taken.rows?.length === 1 &&
      taken.count === undefined &&
      only.rowId === bolter.row.id &&
      (only.weapons ?? 1) === weapons
        ? taken
        : fittedCard(taken.cardId, bolter.row.id, weapons),
    ];
  });
  return next.length === cards.length &&
    next.every((each, index) => each === cards[index])
    ? unit
    : withVehicleCards(unit, next);
}

export function vehicleCardOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): VehicleCardOffer | null {
  const held = heldOf(catalogues, unit);
  const fitting = held ? fittingCards(held, unit) : [];
  if (!held || fitting.length === 0) {
    return null;
  }
  const { catalogue } = held;
  const bolter = heavyBolter(held, unit);
  return {
    label: VEHICLE_CARDS,
    decks: [...catalogue.availabilities]
      .sort(
        (a, b) =>
          Number(b.id === ANY_ARMY) - Number(a.id === ANY_ARMY) ||
          a.position - b.position,
      )
      .map((deck) => ({
        id: deck.id,
        name: deck.name,
        cards: fitting
          .filter((each) => each.deckId === deck.id)
          .map(({ card }) => card)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((card): OfferedVehicleCard => {
            const source = vehicleCardSource(card);
            const off = magazineOff(list, source);
            const rate = vehicleCardRate(catalogue, unit, card);
            const taken = vehicleCardsOn(unit, card.id) !== undefined;
            const freePair =
              card.id === VEHICLE_CARD.heavyFlamer && bolter?.linked === true;
            return {
              cardId: card.id,
              name: card.name,
              source,
              price:
                rate === null || pricedPerLocation(card)
                  ? null
                  : "points" in rate
                    ? formatPoints(freePair ? 0 : rate.points)
                    : `+${rate.percent}%`,
              taken,
              open:
                !taken &&
                off === null &&
                needMet(unit, card) &&
                (!fitsBolter(card.id) || roomFor(bolter, card.id) > 0),
              why: off && `${off.option} is off.`,
              remark:
                card.id === VEHICLE_CARD.heavyFlamer && bolter
                  ? swapRemark(catalogue, bolter, card.name)
                  : null,
              locations: pricedPerLocation(card)
                ? webLocations(held).map((row) => {
                    const fitted =
                      vehicleCardsOn(unit, card.id)?.locations?.includes(
                        row.id,
                      ) ?? false;
                    return {
                      id: row.id,
                      name: row.name,
                      price: formatPoints(card.points),
                      fitted,
                      open: fitted || (off === null && needMet(unit, card)),
                    };
                  })
                : [],
            };
          }),
      }))
      .filter((deck) => deck.cards.length > 0),
  };
}

function withVehicleCards(
  unit: UnitTaken,
  cards: VehicleCardTaken[],
): UnitTaken {
  const next: UnitTaken = { ...unit, vehicleCards: cards };
  if (cards.length === 0) {
    delete next.vehicleCards;
  }
  return next;
}

export function stepVehicleCard(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  cardId: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const taken = vehicleCardsOn(unit, cardId);
  const held = heldOf(catalogues, unit);
  const bolter = held ? heavyBolter(held, unit) : null;
  const fitted = !taken
    ? 0
    : fitsBolter(cardId)
      ? fittedOn(unit, cardId, bolter?.row.id ?? 0)
      : (taken.count ?? 1);
  const counted = (count: number): VehicleCardTaken =>
    fitsBolter(cardId)
      ? fittedCard(cardId, bolter?.row.id ?? 0, count)
      : { cardId, ...(count > 1 ? { count } : {}) };
  const set = (count: number) =>
    withFittings(
      catalogues,
      withVehicleCards(
        unit,
        taken
          ? (unit.vehicleCards ?? []).map((each) =>
              each === taken ? counted(count) : each,
            )
          : [...(unit.vehicleCards ?? []), counted(count)],
      ),
    );
  if (by < 0) {
    if (!taken || (holding && fitted <= 1)) {
      return unit;
    }
    return fitted <= 1
      ? removeVehicleCard(catalogues, unit, cardId)
      : set(fitted - 1);
  }
  const card = held
    ? fittingCards(held, unit).find((each) => each.card.id === cardId)?.card
    : undefined;
  if (
    !card ||
    magazineOff(list, vehicleCardSource(card)) !== null ||
    !needMet(unit, card)
  ) {
    return unit;
  }
  if (!pricedPerWeapon(card)) {
    return taken || pricedPerLocation(card) ? unit : set(1);
  }
  return fitsBolter(cardId) && fitted >= roomFor(bolter, cardId)
    ? unit
    : set(fitted + 1);
}

export function fitLocation(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  cardId: number,
  locationId: number,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const card = held
    ? fittingCards(held, unit).find((each) => each.card.id === cardId)?.card
    : undefined;
  if (!held || !card || !pricedPerLocation(card)) {
    return unit;
  }
  const offered = webLocations(held).map((row) => row.id);
  if (!offered.includes(locationId)) {
    return unit;
  }
  const taken = vehicleCardsOn(unit, cardId);
  const fitted = taken?.locations ?? [];
  const adding = !fitted.includes(locationId);
  if (
    adding &&
    (magazineOff(list, vehicleCardSource(card)) !== null ||
      !needMet(unit, card))
  ) {
    return unit;
  }
  const locations = offered.filter((id) =>
    id === locationId ? adding : fitted.includes(id),
  );
  if (locations.length === 0) {
    return removeVehicleCard(catalogues, unit, cardId);
  }
  const cards = unit.vehicleCards ?? [];
  return withVehicleCards(
    unit,
    taken
      ? cards.map((each) => (each === taken ? { cardId, locations } : each))
      : [...cards, { cardId, locations }],
  );
}

export function removeVehicleCard(
  catalogues: Catalogues,
  unit: UnitTaken,
  cardId: number,
): UnitTaken {
  const cards = catalogues.get(unit.listId)?.vehicleCards ?? [];
  const needs = (taken: VehicleCardTaken) =>
    cards.find((card) => card.id === taken.cardId)?.needs_vehicle_card_id ===
    cardId;
  return withVehicleCards(
    unit,
    (unit.vehicleCards ?? []).filter(
      (taken) => taken.cardId !== cardId && !needs(taken),
    ),
  );
}

export function reconcileDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
): UnitTaken {
  if (unit.datafaxWeapons.length === 0) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const rows = held ? datafaxRows(held) : [];
  const kept = unit.datafaxWeapons.filter((pick) =>
    rows.some((row) => row.id === pick.rowId),
  );
  return kept.length === unit.datafaxWeapons.length
    ? unit
    : { ...unit, datafaxWeapons: kept };
}

export function reconcileVehicleCards(
  catalogues: Catalogues,
  unit: UnitTaken,
): UnitTaken {
  const taken = unit.vehicleCards ?? [];
  if (taken.length === 0) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const fitting = held ? fittingCards(held, unit) : [];
  let kept = taken.filter(
    (each, index) =>
      fitting.some(({ card }) => card.id === each.cardId) &&
      taken.findIndex((other) => other.cardId === each.cardId) === index,
  );
  const offered = held ? webLocations(held).map((row) => row.id) : [];
  kept = kept.flatMap((each): VehicleCardTaken[] => {
    const card = fitting.find(({ card }) => card.id === each.cardId)?.card;
    if (!card || !pricedPerLocation(card)) {
      return [each];
    }
    const locations = offered.filter((id) => each.locations?.includes(id));
    if (locations.length === 0) {
      return [];
    }
    const settledAlready =
      each.count === undefined &&
      each.rows === undefined &&
      each.locations?.length === locations.length &&
      each.locations.every((id, index) => id === locations[index]);
    return [settledAlready ? each : { cardId: each.cardId, locations }];
  });
  for (;;) {
    const met = kept.filter((each) => {
      const need = fitting.find(({ card }) => card.id === each.cardId)?.card
        .needs_vehicle_card_id;
      return need === null || kept.some((other) => other.cardId === need);
    });
    if (met.length === kept.length) {
      break;
    }
    kept = met;
  }
  return withFittings(
    catalogues,
    kept.length === taken.length &&
      kept.every((each, index) => each === taken[index])
      ? unit
      : withVehicleCards(unit, kept),
  );
}

export function vehicleCardLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
): { carried: string | null; taken: VehicleCardLine[] } {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return { carried: null, taken: [] };
  }
  const cards = held.catalogue.vehicleCards;
  const nameOf = (cardId: number) =>
    cards.find((card) => card.id === cardId)?.name ?? "";
  const bolter = heavyBolter(held, unit);
  const feeds = roomFor(bolter, VEHICLE_CARD.ammoFeed);
  return {
    carried: carriedCards(held).map(nameOf).join(", ") || null,
    taken: (unit.vehicleCards ?? [])
      .filter((taken) => taken.cardId !== VEHICLE_CARD.heavyFlamer)
      .map((taken): VehicleCardLine => {
        const card = cards.find((each) => each.id === taken.cardId);
        const name = card?.name ?? "";
        const fed = taken.cardId === VEHICLE_CARD.ammoFeed;
        const counted = card !== undefined && pricedPerWeapon(card);
        const fitted = !counted
          ? 1
          : fed
            ? Math.max(bolter?.fed ?? 1, 1)
            : (taken.count ?? 1);
        const more = counted && (!fed || fitted < feeds);
        const fittedTo =
          card !== undefined && pricedPerLocation(card)
            ? webLocations(held)
                .filter((row) => taken.locations?.includes(row.id))
                .map((row) => row.name)
            : [];
        const lines = (price?.lines ?? []).filter(
          (line) =>
            (line.key === "vehicle_card" ||
              line.key === "vehicle_card_percent") &&
            line.rows.some(
              (row) => row.table === "vehicle_cards" && row.id === taken.cardId,
            ),
        );
        return {
          key: `vehicle-card-${taken.cardId}`,
          cardId: taken.cardId,
          name,
          label:
            fittedTo.length > 0
              ? `${name} (${fittedTo.join(", ")})`
              : fitted > 1
                ? `${name} ${TIMES}${fitted}`
                : name,
          price:
            lines.length === 0
              ? NO_PRICE
              : formatPoints(sum(lines.map((line) => line.amount))),
          stepped: counted && (!fed || feeds > 1),
          more,
          holdFewer: fitted > 1,
          holdMore: more,
        };
      }),
  };
}

export type PanelPairs = {
  options: Map<number, TakenLine>;
  items: Map<string, ItemLine>;
  cards: Map<string, CardLine>;
  vehicleCards: Map<number, VehicleCardLine>;
};

export function panelPairs(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[] = [unit],
): PanelPairs {
  const aboveOne = <Line extends { holdFewer: boolean }>(lines: Line[]) =>
    lines.filter((line) => line.holdFewer);
  return {
    options: new Map(
      aboveOne(takenLines(catalogues, unit, undefined)).map((line) => [
        line.optionId,
        line,
      ]),
    ),
    items: new Map(
      aboveOne(itemLines(catalogues, unit)).map((line) => [line.key, line]),
    ),
    cards: new Map(
      aboveOne(cardLines(catalogues, unit, undefined, army)).map((line) => [
        line.key,
        line,
      ]),
    ),
    vehicleCards: new Map(
      aboveOne([
        ...datafaxLines(catalogues, unit, undefined)
          .taken.filter((line) => line.swapped > 0)
          .map((line): VehicleCardLine => ({
            key: `vehicle-card-${VEHICLE_CARD.heavyFlamer}`,
            cardId: VEHICLE_CARD.heavyFlamer,
            name: line.name,
            label: line.label,
            price: line.price,
            stepped: line.stepped,
            more: line.more,
            holdFewer: line.holdFewer,
            holdMore: line.holdMore,
          })),
        ...vehicleCardLines(catalogues, list, unit, undefined).taken,
      ]).map((line) => [line.cardId, line]),
    ),
  };
}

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

const BLOCK_LABELS = [
  "Weapons",
  "Armour",
  "Wargear",
  "Vehicle",
  "Special",
  "Support",
] as const;

export type BlockLabel = (typeof BLOCK_LABELS)[number];

const STARTING_LABELS: Record<string, BlockLabel> = {
  weapons: "Weapons",
  armour: "Armour",
  cards: "Wargear",
};

const GROUP_LABELS: Record<string, BlockLabel> = {
  wargear: "Wargear",
  special: "Special",
  support: "Support",
};

export type BlockLine = (
  | { kind: "starting"; key: string; line: StartingLine }
  | { kind: "plain"; key: string; label: string }
  | { kind: "option"; key: string; line: TakenLine }
  | { kind: "datafax"; key: string; line: DatafaxLine }
  | { kind: "item"; key: string; line: ItemLine }
  | { kind: "card"; key: string; line: CardLine }
  | { kind: "vehicleCard"; key: string; line: VehicleCardLine }
  | { kind: "ride"; key: string; line: RideLine }
  | { kind: "mountOption"; key: string; line: MountOptionLine }
  | { kind: "mountApart"; key: string; line: MountApartLine }
  | { kind: "joins"; key: string; line: NonNullable<JoinLines["joins"]> }
  | { kind: "joined"; key: string; line: NonNullable<JoinLines["joined"]> }
) & { of?: string; indent?: number };

export type BlockGroup = { label: BlockLabel; lines: BlockLine[] };

export type OfferedRide = {
  kind: "mount" | "transport";
  entryId: number;
  name: string;
  source: string | null;
  price: string;
  rideKey: string | null;
  open: boolean;
  remark: string | null;
  disabled?: OfferedLine["disabled"];
};

export type OnFoot = {
  holder: UnitHolder;
  battlePack: string | null;
  never: boolean;
};

export type RideOffer = {
  head: string | null;
  rides: OfferedRide[];
  onFoot: OnFoot | null;
};

export type RideLine = {
  rideKey: string;
  name: string;
  label: string;
  price: string;
  stepped: false;
  more: false;
  holdFewer: false;
  holdMore: false;
};

const tieOf = (unit: UnitTaken) => unit.mountFor ?? unit.transportFor;

const rideKind = (unit: UnitTaken) =>
  unit.mountFor !== undefined ? "mount" : "transport";

export const ridesOf = (army: UnitTaken[], riderKey: string): UnitTaken[] =>
  army.filter((unit) => tieOf(unit) === riderKey);

const riderOf = (army: UnitTaken[], unit: UnitTaken) => {
  const key = tieOf(unit);
  return key === undefined ? undefined : army.find((each) => each.key === key);
};

function rideUnit(
  catalogues: Catalogues,
  rider: UnitTaken,
  entryId: number,
  kind: OfferedRide["kind"],
  key: string,
): UnitTaken | null {
  const catalogue = catalogues.get(rider.listId);
  const base = catalogue ? smallestSelection(catalogue, entryId)[0] : undefined;
  if (!base) {
    return null;
  }
  const first = Object.keys(base.models)[0];
  const bare: UnitTaken = {
    ...base,
    key,
    models:
      base.vehicles === undefined && first !== undefined
        ? { [Number(first)]: 1 }
        : base.models,
    ...(kind === "mount"
      ? { mountFor: rider.key }
      : { transportFor: rider.key }),
  };
  const held = heldOf(catalogues, bare);
  return held
    ? { ...bare, datafaxWeapons: settled(datafaxRows(held), []) }
    : bare;
}

// LB-283
const affiliationRemark = (catalogue: Catalogue, entry: Entry) => {
  const name = entry.affiliation_id
    ? catalogue.affiliations.find((row) => row.id === entry.affiliation_id)
        ?.name
    : undefined;
  return name === undefined ? null : `${name} only`;
};

// LB-282
export function reconcileAffiliations(
  catalogues: Catalogues,
  army: UnitTaken[],
): UnitTaken[] {
  const next = army.map((unit) => {
    const held = heldOf(catalogues, unit);
    const value =
      held && !held.entry.affiliation_id && held.entry.affiliation_label
        ? [
            ...ownAffiliations(held, unit),
            ...ridesOf(army, unit.key).flatMap((ride) => {
              const id = entryOf(catalogues, ride)?.affiliation_id;
              return id ? [id] : [];
            }),
          ].find((id) => mayHold(held.catalogue, held.entry, id))
        : undefined;
    if (value === unit.affiliationId) {
      return unit;
    }
    const rest = { ...unit };
    delete rest.affiliationId;
    return value === undefined ? rest : { ...rest, affiliationId: value };
  });
  return next.some((unit, index) => unit !== army[index]) ? next : army;
}

export function rideOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): RideOffer | null {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue || tieOf(unit) !== undefined) {
    return null;
  }
  const character = isCharacterEntry(catalogues, unit);
  const travel = character ? undefined : transportOption(catalogues, unit);
  if (!character && !travel) {
    return null;
  }
  const taken = ridesOf(army, unit.key);
  const foot = character ? ledOnFoot(catalogues, list, unit, army) : null;
  const own = entryOf(catalogues, unit);
  const led =
    unit.attachedTo?.mode === "leads"
      ? army.find((each) => each.key === unit.attachedTo?.unitKey)
      : undefined;
  const ledEntry = led && entryOf(catalogues, led);
  // BF-52: a character with no clan of its own rides as the mob it leads
  const follows = own && !own.affiliation_id && !own.affiliation_label;
  const now = !own
    ? null
    : follows
      ? led && ledEntry
        ? heldAffiliation(ledEntry, led)
        : null
      : heldAffiliation(own, unit);
  const rides = catalogue.entries
    .filter(
      (entry) =>
        entry.id !== unit.entryId &&
        !entry.profile_reference_only &&
        (entry.mount_scope ? character : Boolean(entry.transport_scope)) &&
        (follows
          ? !entry.affiliation_id || entry.affiliation_id === now
          : mayHold(catalogue, own, entry.affiliation_id)),
    )
    .sort(
      (a, b) =>
        Number(!a.mount_scope) - Number(!b.mount_scope) ||
        a.position - b.position,
    )
    .flatMap((entry): OfferedRide[] => {
      const kind = entry.mount_scope ? "mount" : "transport";
      const probe = rideUnit(catalogues, unit, entry.id, kind, "probe");
      if (!probe || !rideAllowed(catalogues, probe, unit, kind)) {
        return [];
      }
      const row = catalogue.units.find((each) => each.id === entry.unit_id);
      const disabled = magazineOff(list, row?.source ?? null);
      return [
        {
          kind,
          entryId: entry.id,
          name: row?.name ?? "",
          source: row?.source ?? null,
          price: priceLabel(priceList(catalogues, [probe]).units[0]),
          rideKey: taken.find((ride) => ride.entryId === entry.id)?.key ?? null,
          open:
            !disabled &&
            !taken.some((ride) => rideKind(ride) === kind) &&
            !(kind === "mount" && foot) &&
            (!entry.affiliation_id ||
              now === null ||
              now === entry.affiliation_id),
          remark: affiliationRemark(catalogue, entry),
          ...(disabled ? { disabled } : {}),
        },
      ];
    });
  return rides.length === 0
    ? null
    : {
        head:
          travel?.note && !travel.note.includes("<")
            ? inEditor(travel.note)
            : null,
        rides,
        onFoot: rides.some((ride) => ride.kind === "mount") ? foot : null,
      };
}

export function takeRide(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  riderKey: string,
  entryId: number,
  key: string,
): UnitTaken[] {
  const rider = army.find((unit) => unit.key === riderKey);
  const line = rider
    ? rideOffer(catalogues, list, rider, army)?.rides.find(
        (ride) => ride.entryId === entryId,
      )
    : undefined;
  if (!rider || !line || !line.open || line.rideKey !== null) {
    return army;
  }
  const ride = rideUnit(catalogues, rider, entryId, line.kind, key);
  if (!ride) {
    return army;
  }
  const travel =
    line.kind === "transport" ? transportOption(catalogues, rider) : undefined;
  const last = army.findLastIndex(
    (unit) => unit.key === riderKey || tieOf(unit) === riderKey,
  );
  return [
    ...army
      .slice(0, last + 1)
      .map((unit) =>
        unit.key === riderKey &&
        travel &&
        !unit.options.some((taken) => taken.unitOptionId === travel.id)
          ? { ...unit, options: [...unit.options, { unitOptionId: travel.id }] }
          : unit,
      ),
    ride,
    ...army.slice(last + 1),
  ];
}

export function dropRide(
  catalogues: Catalogues,
  army: UnitTaken[],
  rideKey: string,
): UnitTaken[] {
  const ride = army.find((unit) => unit.key === rideKey);
  const rider = ride ? riderOf(army, ride) : undefined;
  if (!ride || !rider) {
    return army;
  }
  const rest = army.filter((unit) => unit.key !== rideKey);
  const travel =
    rideKind(ride) === "transport" &&
    !rest.some((unit) => unit.transportFor === rider.key)
      ? transportOption(catalogues, rider)
      : undefined;
  return travel
    ? rest.map((unit) =>
        unit.key === rider.key ? removeOption(unit, travel.id) : unit,
      )
    : rest;
}

export const withoutUnit = (army: UnitTaken[], key: string): UnitTaken[] =>
  army
    .filter((unit) => unit.key !== key && tieOf(unit) !== key)
    .map((unit) => (unit.attachedTo?.unitKey === key ? detached(unit) : unit));

const detached = (unit: UnitTaken): UnitTaken => {
  const rest = { ...unit };
  delete rest.attachedTo;
  return rest;
};

const LEADS_ONE_OF = "Leads one of";

const JOINS_ONE_OF = "Joins one of";

type JoinMode = NonNullable<UnitTaken["attachedTo"]>["mode"];

export type JoinRow = {
  unitKey: string;
  name: string;
  holder: UnitHolder;
  mode: JoinMode;
  taken: boolean;
  open: boolean;
  heldBy: { led: UnitHolder[]; joined: UnitHolder[] } | null;
  half: Half | null;
  battlePack: string | null;
};

export type JoinOffer = {
  head: string | null;
  rows: JoinRow[];
  none: string | null;
};

// LB-285
const commanders = (
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): string[] =>
  commandOffer(catalogues, army, {
    hostListId: list.armyListId,
    variantId: list.variantId,
    includeWhiteDwarf: list.includeWhiteDwarf,
  }).nominees.map((unit) => unit.key);

export function reconcileCommander(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  commander: string | null,
): string | null {
  const keys = commanders(catalogues, list, army);
  if (commander !== null && keys.includes(commander)) {
    return commander;
  }
  return keys.length === 1 ? keys[0] : null;
}

// LB-287
export function commanderOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  commander: string | null,
): { taken: boolean; name: string } | null {
  const keys = commanders(catalogues, list, army);
  return keys.length > 1 && keys.includes(unit.key)
    ? { taken: commander === unit.key, name: shownName(catalogues, army, unit) }
    : null;
}

export const unnominated = (
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  commander: string | null,
): boolean =>
  commander === null && commanders(catalogues, list, army).length > 1;

const joinContext = (list: SavedList): RequirementContext => ({
  hostListId: list.armyListId,
  variantId: list.variantId,
});

const attachedTo = (army: UnitTaken[], target: UnitTaken, except: string) =>
  army.filter(
    (unit) => unit.key !== except && unit.attachedTo?.unitKey === target.key,
  );

// LB-277 · Later
const holdersOf = (
  catalogues: Catalogues,
  army: UnitTaken[],
  units: UnitTaken[],
) =>
  units.map((unit) => ({
    key: unit.key,
    name: shownName(catalogues, army, unit),
  }));

// LB-262, LB-264
export function joinOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): JoinOffer | null {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue || tieOf(unit) !== undefined) {
    return null;
  }
  const context = joinContext(list);
  const rows = joinRows(catalogue, unit, context);
  if (rows.length === 0) {
    return null;
  }
  const leads = rows.some((row) => row.mode === "leads");
  const offered = army.flatMap((other): JoinRow[] => {
    if (
      other.key === unit.key ||
      other.listId !== unit.listId ||
      tieOf(other) !== undefined
    ) {
      return [];
    }
    const reaching = rows.filter((row) =>
      rowReaches(catalogue, row, other.entryId),
    );
    if (reaching.length === 0) {
      return [];
    }
    const name = shownName(catalogues, army, other);
    const holder = {
      key: other.key,
      name: shownName(catalogues, army, other),
    };
    const others = attachedTo(army, other, unit.key);
    const holders = {
      led: holdersOf(
        catalogues,
        army,
        others.filter((each) => each.attachedTo?.mode === "leads"),
      ),
      joined: holdersOf(
        catalogues,
        army,
        others.filter((each) => each.attachedTo?.mode !== "leads"),
      ),
    };
    const free = unit.attachedTo === undefined;
    const has = (mode: JoinMode) => reaching.some((row) => row.mode === mode);
    // LB-269, LB-271
    if (other.split && has("leads")) {
      const mine =
        unit.attachedTo?.unitKey === other.key ? leadsHalf(unit) : null;
      return HALVES.map((half): JoinRow => {
        const leaders = others.filter(
          (each) =>
            each.attachedTo?.mode === "leads" && leadsHalf(each) === half,
        );
        const led = leaderCount(
          catalogue,
          other,
          army.filter((each) => each.key !== unit.key),
          context,
          half,
        );
        return {
          unitKey: other.key,
          name,
          holder,
          mode: "leads",
          taken: mine === half,
          open: mine === half || (free && led === 0),
          heldBy:
            mine !== half && led > 0
              ? { led: holdersOf(catalogues, army, leaders), joined: [] }
              : null,
          half,
          battlePack: BATTLE_PACKS[half],
        };
      });
    }
    if (unit.attachedTo?.unitKey === other.key) {
      return [
        {
          unitKey: other.key,
          name,
          holder,
          mode: unit.attachedTo.mode,
          taken: true,
          open: true,
          heldBy: null,
          half: null,
          battlePack: null,
        },
      ];
    }
    const led = leaderCount(catalogue, other, army, context);
    const row = (mode: JoinMode, open: boolean, cause: boolean): JoinRow => ({
      unitKey: other.key,
      name,
      holder,
      mode,
      taken: false,
      open: free && open,
      heldBy: cause ? holders : null,
      half: null,
      battlePack: null,
    });
    if (has("leads") && led === 0) {
      return [row("leads", true, false)];
    }
    if (has("must")) {
      // LB-69
      const counts = reaching
        .filter((each) => each.mode === "must" && each.count !== null)
        .map((each) => Number(each.count));
      const same = others.filter(
        (each) =>
          each.entryId === unit.entryId && each.attachedTo?.mode === "must",
      ).length;
      const full = counts.length > 0 && same >= Math.min(...counts);
      return [row("must", !full, full)];
    }
    if (has("may")) {
      return [row("may", true, false)];
    }
    return [row("leads", false, true)];
  });
  const targets = new Set(rows.map((row) => row.target_entry_id));
  const single =
    rows.every((row) => row.target_set_id === null) && targets.size === 1
      ? [...targets][0]
      : null;
  const singleName =
    single === null
      ? null
      : catalogue.units.find(
          (each) =>
            each.id ===
            catalogue.entries.find((entry) => entry.id === single)?.unit_id,
        )?.name;
  return {
    head: offered.length === 1 ? null : leads ? LEADS_ONE_OF : JOINS_ONE_OF,
    rows: offered,
    none:
      offered.length > 0
        ? null
        : singleName
          ? `No ${singleName} in the army.`
          : `No unit to ${leads ? "lead" : "join"} in the army.`,
  };
}

export function joinUnit(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  unitKey: string,
  targetKey: string,
  half: Half | null = null,
): UnitTaken[] {
  const unit = army.find((each) => each.key === unitKey);
  const row = unit
    ? joinOffer(catalogues, list, unit, army)?.rows.find(
        (each) => each.unitKey === targetKey && each.half === half,
      )
    : undefined;
  if (!unit || !row || row.taken || !row.open) {
    return army;
  }
  return reconcileRides(
    catalogues,
    list,
    army.map((each) =>
      each.key === unitKey
        ? {
            ...each,
            attachedTo: {
              unitKey: targetKey,
              mode: row.mode,
              ...(half ? { half } : {}),
            },
          }
        : each,
    ),
  );
}

export const leaveUnit = (army: UnitTaken[], unitKey: string): UnitTaken[] =>
  army.map((unit) => (unit.key === unitKey ? detached(unit) : unit));

export function reconcileJoins(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): UnitTaken[] {
  const context = joinContext(list);
  const fits = (unit: UnitTaken) => {
    const tie = unit.attachedTo;
    const catalogue = catalogues.get(unit.listId);
    const target = tie && army.find((each) => each.key === tie.unitKey);
    return (
      !tie ||
      (catalogue !== undefined &&
        target !== undefined &&
        target.listId === unit.listId &&
        joinRows(catalogue, unit, context).some(
          (row) =>
            row.mode === tie.mode && rowReaches(catalogue, row, target.entryId),
        ))
    );
  };
  const fitted = army.every(fits)
    ? army
    : army.map((unit) => (fits(unit) ? unit : detached(unit)));
  // LB-269, LB-272
  const settled = (unit: UnitTaken): UnitTaken => {
    const tie = unit.attachedTo;
    const target = tie && fitted.find((each) => each.key === tie.unitKey);
    if (!tie || !target || tie.mode !== "leads") {
      return unit;
    }
    if (target.split) {
      return tie.half ? unit : { ...unit, attachedTo: { ...tie, half: "a" } };
    }
    if (tie.half === undefined) {
      return unit;
    }
    const first = fitted.some(
      (each) =>
        each.key !== unit.key &&
        each.attachedTo?.unitKey === target.key &&
        each.attachedTo.mode === "leads" &&
        each.attachedTo.half !== "b",
    );
    return tie.half === "b" && first
      ? detached(unit)
      : { ...unit, attachedTo: { unitKey: tie.unitKey, mode: tie.mode } };
  };
  const next = fitted.map(settled);
  return next.every((unit, index) => unit === fitted[index]) ? fitted : next;
}

export type JoinLines = {
  joins: {
    verb: "Leading" | "Attached to";
    target: UnitHolder;
    label: string | null;
    battlePack?: string;
  } | null;
  joined: {
    label: string | null;
    led: UnitHolder[];
    joined: UnitHolder[];
  } | null;
  packs?: { half: Half; label: string; led: UnitHolder[]; joined: [] }[];
};

const joinLabel = (
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  target: UnitTaken,
) => {
  const catalogue = catalogues.get(unit.listId);
  return (
    (catalogue &&
      joinRows(catalogue, unit, joinContext(list)).find(
        (row) =>
          row.mode === "leads" &&
          row.label !== null &&
          rowReaches(catalogue, row, target.entryId),
      )?.label) ??
    null
  );
};

// LB-262, LB-263
export function joinLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): JoinLines {
  const tie = unit.attachedTo;
  const target = tie && army.find((each) => each.key === tie.unitKey);
  const here = attachedTo(army, unit, unit.key);
  const leaders = here.filter((each) => each.attachedTo?.mode === "leads");
  // LB-269 · Later (2), LB-271
  if (unit.split) {
    const rest = here.filter((each) => each.attachedTo?.mode !== "leads");
    return {
      joins: null,
      joined:
        rest.length > 0
          ? { label: null, led: [], joined: holdersOf(catalogues, army, rest) }
          : null,
      packs: HALVES.flatMap((half) => {
        const led = leaders.filter((each) => leadsHalf(each) === half);
        return led.length > 0
          ? [
              {
                half,
                label: BATTLE_PACKS[half],
                led: holdersOf(catalogues, army, led),
                joined: [] as [],
              },
            ]
          : [];
      }),
    };
  }
  return {
    joins:
      tie && target
        ? {
            verb: tie.mode === "leads" ? "Leading" : "Attached to",
            target: {
              key: target.key,
              name: shownName(catalogues, army, target),
            },
            label:
              tie.mode === "leads"
                ? joinLabel(catalogues, list, unit, target)
                : null,
            ...(tie.mode === "leads" && target.split
              ? { battlePack: BATTLE_PACKS[leadsHalf(unit)].toLowerCase() }
              : {}),
          }
        : null,
    joined:
      here.length > 0
        ? {
            label:
              leaders
                .map((leader) => joinLabel(catalogues, list, leader, unit))
                .find((label) => label !== null) ?? null,
            led: holdersOf(catalogues, army, leaders),
            joined: holdersOf(
              catalogues,
              army,
              here.filter((each) => each.attachedTo?.mode !== "leads"),
            ),
          }
        : null,
  };
}

export function blockPrice(
  prices: ReadonlyMap<string, UnitPrice>,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitPrice | undefined {
  const own = prices.get(unit.key);
  const rides = ridesOf(army, unit.key).flatMap(
    (ride) => prices.get(ride.key) ?? [],
  );
  return own && rides.length > 0
    ? {
        ...own,
        total: own.total + sum(rides.map((price) => price.total)),
        complete: own.complete && rides.every((price) => price.complete),
      }
    : own;
}

const RIDE_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "entry",
  "models",
  "datafax",
  "grade",
  "ride_replaced",
]);

function rideLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): [BlockLabel, BlockLine][] {
  const squad = !isCharacterEntry(catalogues, unit);
  return ridesOf(army, unit.key).flatMap((ride): [BlockLabel, BlockLine][] => {
    if (squad && ride.mountFor !== undefined) {
      return [];
    }
    const held = heldOf(catalogues, ride);
    const label: BlockLabel = held && vehicleOf(held) ? "Vehicle" : "Special";
    const price = prices.get(ride.key);
    const own = (price?.lines ?? []).filter((line) =>
      RIDE_LINE_KEYS.has(line.key),
    );
    const name = unitName(catalogues, ride);
    return [
      [
        label,
        {
          kind: "ride",
          key: `ride-${ride.key}`,
          line: {
            rideKey: ride.key,
            name,
            label: name,
            price:
              own.length === 0
                ? NO_PRICE
                : formatPoints(sum(own.map((line) => line.amount))),
            stepped: false,
            more: false,
            holdFewer: false,
            holdMore: false,
          },
        },
      ],
      ...blockGroups(catalogues, list, ride, price, [ride]).flatMap((group) =>
        group.lines.map((line): [BlockLabel, BlockLine] => [
          label,
          { ...line, key: `ride-${ride.key}-${line.key}`, of: ride.key },
        ]),
      ),
    ];
  });
}

// LB-256
const BOUGHT = " bought from Support";

const inEditor = (note: string) => note.replace(BOUGHT, "");

export type MountOptionLine = {
  name: string;
  label: string;
  price: string | null;
};

export type MountApartLine = {
  name: string;
  label: string;
  price: string | null;
};

export type MountGroup = {
  key: string;
  mountKey: string;
  name: string;
  apart: boolean;
  offer: VehicleCardOffer | null;
};

export type MountLine = {
  key: string;
  entryId: number;
  name: string;
  label: string;
  price: string | null;
  stepped: boolean;
  fewer: boolean;
  more: boolean;
};

export type CountedLoad = {
  id: number;
  name: string;
  price: string | null;
  count: number;
  more: boolean;
};

export type CountedRow = {
  rowId: number;
  name: string;
  price: string | null;
  count: number;
  free: boolean;
  more: boolean;
  loads: CountedLoad[];
};

export type CountedGroup = {
  key: string;
  head: string | null;
  rows: CountedRow[];
};

export type MountOffer = {
  optionId: number;
  name: string;
  option: EquipmentOption;
  profiles: SentenceProfile[];
  unitId: number;
  cost: string | null;
  taken: boolean;
  open: boolean;
  mounts: MountLine[];
  groups: MountGroup[];
  weapons: CountedGroup[];
  halves: OfferedHalf[] | null;
};

type Squad = { held: Held; option: CatalogueOption; kinds: Entry[] };

const mountsIn = (unit: UnitTaken) =>
  unit.vehicles ?? sum(Object.values(unit.models));

const withMounts = (unit: UnitTaken, count: number): UnitTaken =>
  unit.vehicles !== undefined
    ? { ...unit, vehicles: count }
    : {
        ...unit,
        models: Object.fromEntries(
          Object.keys(unit.models)
            .slice(0, 1)
            .map((id) => [Number(id), count]),
        ),
      };

function squadOf(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): Squad | null {
  const held = heldOf(catalogues, unit);
  if (
    !held ||
    tieOf(unit) !== undefined ||
    isCharacterEntry(catalogues, unit)
  ) {
    return null;
  }
  const option = mountOption(catalogues, unit);
  if (!option || !option.optional) {
    return null;
  }
  const kinds = held.catalogue.entries
    .filter(
      (entry) =>
        entry.id !== unit.entryId &&
        entry.mount_scope &&
        !entry.profile_reference_only,
    )
    .sort((a, b) => a.position - b.position)
    .filter((entry) => {
      const probe = rideUnit(catalogues, unit, entry.id, "mount", "probe");
      const row = held.catalogue.units.find(
        (each) => each.id === entry.unit_id,
      );
      return (
        mayHold(held.catalogue, held.entry, entry.affiliation_id) &&
        probe !== null &&
        rideAllowed(catalogues, probe, unit, "mount") &&
        !magazineOff(list, row?.source ?? null)
      );
    });
  return kinds.length === 0 ? null : { held, option, kinds };
}

const isRiding = (squad: Squad, unit: UnitTaken) =>
  unit.options.some((taken) => taken.unitOptionId === squad.option.id);

const mountClashes = (squad: Squad, unit: UnitTaken) =>
  clashes(
    squad.held,
    unit,
    squad.option.affiliation_id || squad.kinds[0].affiliation_id || null,
  );

const ridingHalf = (squad: Squad, unit: UnitTaken): Half | null => {
  const taken = unit.options.find(
    (each) => each.unitOptionId === squad.option.id,
  );
  return taken ? heldHalf(unit, squad.option, taken) : null;
};

// LB-273
function ledOnFoot(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): OnFoot | null {
  const tie = unit.attachedTo;
  const target = tie && army.find((each) => each.key === tie.unitKey);
  if (!tie || !target || tie.mode !== "leads") {
    return null;
  }
  const squad = squadOf(catalogues, list, target);
  if (squad && isRiding(squad, target)) {
    const half = ridingHalf(squad, target);
    if (half === null || half === leadsHalf(unit)) {
      return null;
    }
  }
  return {
    holder: { key: target.key, name: shownName(catalogues, army, target) },
    battlePack: target.split
      ? BATTLE_PACKS[leadsHalf(unit)].toLowerCase()
      : null,
    never: squad === null,
  };
}

// LB-273: a leader's mount goes when the unit led is on foot
export function reconcileRides(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): UnitTaken[] {
  const onFoot = new Set(
    army
      .filter(
        (unit) =>
          isCharacterEntry(catalogues, unit) &&
          ledOnFoot(catalogues, list, unit, army) !== null,
      )
      .map((unit) => unit.key),
  );
  return army.some(
    (unit) => unit.mountFor !== undefined && onFoot.has(unit.mountFor),
  )
    ? army.filter(
        (unit) => unit.mountFor === undefined || !onFoot.has(unit.mountFor),
      )
    : army;
}

// LB-84: one battle pack rides on five
const mountTarget = (squad: Squad, unit: UnitTaken) =>
  sum(Object.values(unit.models)) / (ridingHalf(squad, unit) ? 2 : 1);

const squadMounts = (army: UnitTaken[], unit: UnitTaken) =>
  army.filter((each) => each.mountFor === unit.key);

// LB-255
const isApart = (mount: UnitTaken) => (mount.vehicleCards ?? []).length > 0;

const countedMounts = (army: UnitTaken[], unit: UnitTaken) =>
  squadMounts(army, unit).filter((mount) => !isApart(mount));

// LB-253, LB-254, LB-259
function countedRows(catalogues: Catalogues, mount: UnitTaken) {
  const held = heldOf(catalogues, mount);
  const rows = held ? datafaxRows(held) : [];
  return {
    held,
    rows,
    stepped: rows.filter(
      (row) =>
        row.built_in_of === null && !isFixed(row) && freeOf(rows, row) !== row,
    ),
  };
}

const carriedBy = (pick: DatafaxPick, mount: UnitTaken) =>
  pick.vehicles ?? mountsIn(mount);

const takenOn = (mount: UnitTaken, ids: number[]) =>
  sum(
    mount.datafaxWeapons
      .filter((pick) => ids.includes(pick.rowId))
      .map((pick) => carriedBy(pick, mount)),
  );

const sharing = (stepped: DatafaxRow[], row: DatafaxRow) =>
  (row.alternative === 0
    ? [row]
    : stepped.filter(
        (other) =>
          other.alternative === row.alternative &&
          other.optional === row.optional,
      )
  ).map((each) => each.id);

const sharedGroups = (stepped: DatafaxRow[]) =>
  stepped.reduce<number[][]>(
    (groups, row) =>
      groups.some((ids) => ids.includes(row.id))
        ? groups
        : [...groups, sharing(stepped, row)],
    [],
  );

function limitRows(
  catalogues: Catalogues,
  unit: UnitTaken,
  entryId: number,
  rowId?: number,
) {
  return (catalogues.get(unit.listId)?.requirements ?? []).filter(
    (item) =>
      item.kind === "mount" &&
      item.mode === "squads" &&
      item.target_datafax_weapon_id !== null &&
      (rowId === undefined || item.target_datafax_weapon_id === rowId) &&
      item.count !== null &&
      item.target_entry_id === unit.entryId &&
      item.entry_id === entryId,
  );
}

// LB-83
function overLimit(
  army: UnitTaken[],
  unit: UnitTaken,
  item: { entry_id: number | null; count: number | null },
  rowId: number,
): number {
  const carriers = squadMounts(army, unit).filter(
    (mount) => mount.entryId === item.entry_id,
  );
  const allowed = Math.floor(sum(carriers.map(mountsIn)) / Number(item.count));
  const picked = sum(
    carriers.flatMap((mount) =>
      mount.datafaxWeapons
        .filter((pick) => pick.rowId === rowId)
        .map((pick) => carriedBy(pick, mount)),
    ),
  );
  return picked - allowed;
}

function roomOn(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
  mount: UnitTaken,
  row: DatafaxRow,
): number {
  const { stepped } = countedRows(catalogues, mount);
  return Math.min(
    mountsIn(mount) - takenOn(mount, sharing(stepped, row)),
    ...limitRows(catalogues, unit, mount.entryId, row.id).map(
      (item) => -overLimit(army, unit, item, row.id),
    ),
  );
}

function cutFromEnd(
  mount: UnitTaken,
  ids: number[],
  over: number,
): DatafaxPick[] {
  let left = over;
  const picks = [...mount.datafaxWeapons];
  for (let at = picks.length - 1; at >= 0 && left > 0; at -= 1) {
    const pick = picks[at];
    if (!ids.includes(pick.rowId)) {
      continue;
    }
    const cut = Math.min(carriedBy(pick, mount), left);
    left -= cut;
    const kept = carriedBy(pick, mount) - cut;
    if (kept === 0) {
      picks.splice(at, 1);
    } else {
      picks[at] = { ...pick, vehicles: kept };
    }
  }
  return picks;
}

function pinned(catalogues: Catalogues, mount: UnitTaken): UnitTaken {
  const ids = countedRows(catalogues, mount).stepped.map((row) => row.id);
  const loose = (pick: DatafaxPick) =>
    ids.includes(pick.rowId) && pick.vehicles === undefined;
  return mount.datafaxWeapons.some(loose)
    ? {
        ...mount,
        datafaxWeapons: mount.datafaxWeapons.map((pick) =>
          loose(pick) ? { ...pick, vehicles: mountsIn(mount) } : pick,
        ),
      }
    : mount;
}

// LB-260
function joined(
  catalogues: Catalogues,
  into: UnitTaken,
  from: UnitTaken,
): DatafaxPick[] {
  const ids = countedRows(catalogues, from).stepped.map((row) => row.id);
  return from.datafaxWeapons
    .filter((pick) => ids.includes(pick.rowId))
    .reduce((picks, pick) => {
      const count = carriedBy(pick, from);
      const at = picks.findIndex(
        (each) =>
          each.rowId === pick.rowId && each.ammunitionId === pick.ammunitionId,
      );
      return at < 0
        ? [...picks, { ...pick, vehicles: count }]
        : picks.map((each, index) =>
            index === at
              ? { ...each, vehicles: carriedBy(each, into) + count }
              : each,
          );
    }, into.datafaxWeapons);
}

function regathered(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitTaken[] {
  const kept = new Map<number, UnitTaken>();
  const gone = new Set<string>();
  for (const mount of countedMounts(army, unit)) {
    const first = kept.get(mount.entryId);
    if (!first) {
      kept.set(mount.entryId, pinned(catalogues, mount));
      continue;
    }
    kept.set(
      mount.entryId,
      withMounts(
        { ...first, datafaxWeapons: joined(catalogues, first, mount) },
        mountsIn(first) + mountsIn(mount),
      ),
    );
    gone.add(mount.key);
  }
  const byKey = new Map([...kept.values()].map((mount) => [mount.key, mount]));
  const moved =
    gone.size > 0 ||
    army.some((each) => byKey.has(each.key) && byKey.get(each.key) !== each);
  return moved
    ? army.flatMap((each) =>
        gone.has(each.key) ? [] : [byKey.get(each.key) ?? each],
      )
    : army;
}

function fitted(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitTaken[] {
  let held = army;
  const swap = (mount: UnitTaken, picks: DatafaxPick[]) => {
    held = held.map((each) =>
      each.key === mount.key ? { ...each, datafaxWeapons: picks } : each,
    );
  };
  for (const mount of countedMounts(held, unit)) {
    const { stepped } = countedRows(catalogues, mount);
    let current = mount;
    for (const ids of sharedGroups(stepped)) {
      const over = takenOn(current, ids) - mountsIn(current);
      if (over > 0) {
        current = {
          ...current,
          datafaxWeapons: cutFromEnd(current, ids, over),
        };
      }
    }
    if (current !== mount) {
      swap(mount, current.datafaxWeapons);
    }
  }
  const entries = [...new Set(squadMounts(held, unit).map((m) => m.entryId))];
  for (const entryId of entries) {
    for (const item of limitRows(catalogues, unit, entryId)) {
      const rowId = Number(item.target_datafax_weapon_id);
      let over = overLimit(held, unit, item, rowId);
      const counted = countedMounts(held, unit).filter(
        (mount) => mount.entryId === entryId,
      );
      for (const mount of counted) {
        if (over <= 0) {
          break;
        }
        const before = takenOn(mount, [rowId]);
        swap(mount, cutFromEnd(mount, [rowId], over));
        over -= before;
      }
      const apart = squadMounts(held, unit)
        .filter((mount) => mount.entryId === entryId && isApart(mount))
        .reverse();
      for (const mount of apart) {
        if (over <= 0) {
          break;
        }
        if (takenOn(mount, [rowId]) > 0) {
          const dropped = dropDatafax(catalogues, mount, rowId);
          held = held.map((each) => (each.key === mount.key ? dropped : each));
          over -= 1;
        }
      }
    }
  }
  return held;
}

export function stepCountedWeapon(
  catalogues: Catalogues,
  army: UnitTaken[],
  squadKey: string,
  rowId: number,
  ammunitionId: number | null,
  by: 1 | -1,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const mount = unit && countedMounts(army, unit)[0];
  if (!unit || !mount) {
    return army;
  }
  const row = countedRows(catalogues, mount).stepped.find(
    (each) => each.id === rowId,
  );
  const loads = row?.datafax_weapon_ammunition ?? [];
  const load =
    loads.length > 1
      ? loads.find((each) => each.id === ammunitionId)
      : loads[0];
  if (!row || (loads.length > 1 && !load)) {
    return army;
  }
  const same = (pick: DatafaxPick) =>
    pick.rowId === rowId && pick.ammunitionId === load?.id;
  const at = mount.datafaxWeapons.findIndex(same);
  const count = at < 0 ? 0 : carriedBy(mount.datafaxWeapons[at], mount);
  if (by > 0 ? roomOn(catalogues, army, unit, mount, row) <= 0 : count === 0) {
    return army;
  }
  const picks =
    at < 0
      ? [
          ...mount.datafaxWeapons,
          { rowId, ...(load ? { ammunitionId: load.id } : {}), vehicles: 1 },
        ]
      : count + by === 0
        ? mount.datafaxWeapons.filter((_, index) => index !== at)
        : mount.datafaxWeapons.map((pick, index) =>
            index === at ? { ...pick, vehicles: count + by } : pick,
          );
  return army.map((each) =>
    each.key === mount.key ? { ...each, datafaxWeapons: picks } : each,
  );
}

function countedOffer(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): CountedGroup[] {
  const mount = countedMounts(army, unit)[0];
  if (!mount) {
    return [];
  }
  const { held, rows, stepped } = countedRows(catalogues, mount);
  if (!held) {
    return [];
  }
  const vehicle = held.vehicle?.unit.name ?? "";
  const rowOf = (row: DatafaxRow): CountedRow => {
    const free = freeOf(rows, row) === row;
    const room = free ? 0 : roomOn(catalogues, army, unit, mount, row);
    const picks = mount.datafaxWeapons.filter((pick) => pick.rowId === row.id);
    return {
      rowId: row.id,
      name: datafaxText(held.catalogue, row),
      price: row.points ? formatPoints(row.points) : null,
      count: free
        ? mountsIn(mount) - takenOn(mount, sharing(stepped, row))
        : takenOn(mount, [row.id]),
      free,
      more: room > 0,
      loads:
        row.datafax_weapon_ammunition.length > 1
          ? row.datafax_weapon_ammunition.map((load) => {
              const more = (load.points ?? row.points ?? 0) - (row.points ?? 0);
              return {
                id: load.id,
                name: load.weapon_profiles?.name ?? "",
                price: more > 0 ? `+${formatPoints(more)}` : null,
                count: sum(
                  picks
                    .filter((pick) => pick.ammunitionId === load.id)
                    .map((pick) => carriedBy(pick, mount)),
                ),
                more: room > 0,
              };
            })
          : [],
    };
  };
  const groups: CountedGroup[] = [];
  for (const row of rows) {
    if (row.built_in_of !== null || isFixed(row)) {
      continue;
    }
    if (row.alternative === 0) {
      groups.push({ key: `counted-${row.id}`, head: null, rows: [rowOf(row)] });
      continue;
    }
    const key = `counted-${row.optional ? "may" : "must"}-${row.alternative}`;
    const group = groups.find((each) => each.key === key);
    if (group) {
      group.rows.push(rowOf(row));
    } else {
      groups.push({
        key,
        head: row.optional ? `${vehicle} ${DASH} one of` : MUST_TAKE_ONE_OF,
        rows: [rowOf(row)],
      });
    }
  }
  return groups;
}

function countedLines(
  catalogues: Catalogues,
  mount: UnitTaken,
  price: UnitPrice | undefined,
): { fixed: string | null; taken: DatafaxLine[] } {
  const { held, rows, stepped } = countedRows(catalogues, mount);
  if (!held) {
    return { fixed: null, taken: [] };
  }
  const { catalogue } = held;
  const all = mountsIn(mount);
  const fixed = rows
    .filter((row) => row.built_in_of === null)
    .flatMap((row) => {
      if (isFixed(row)) {
        return [datafaxText(catalogue, row)];
      }
      if (freeOf(rows, row) !== row) {
        return [];
      }
      const left = all - takenOn(mount, sharing(stepped, row));
      const text = datafaxText(catalogue, row);
      return left <= 0 ? [] : [left < all ? `${text} ${TIMES}${left}` : text];
    });
  const taken = stepped.flatMap((row): DatafaxLine[] => {
    const picks = mount.datafaxWeapons.filter((pick) => pick.rowId === row.id);
    const count = takenOn(mount, [row.id]);
    if (count === 0) {
      return [];
    }
    const name = datafaxText(catalogue, row);
    const loads =
      row.datafax_weapon_ammunition.length > 1
        ? row.datafax_weapon_ammunition.flatMap((load) => {
            const loaded = sum(
              picks
                .filter((pick) => pick.ammunitionId === load.id)
                .map((pick) => carriedBy(pick, mount)),
            );
            const loadName = load.weapon_profiles?.name ?? "";
            return loaded === 0
              ? []
              : [count === 1 ? loadName : `${loaded} ${loadName}`];
          })
        : [];
    const amount = sum(
      (price?.lines ?? [])
        .filter(
          (line) =>
            line.key === "datafax_weapon" &&
            line.rows.some(
              (ref) => ref.table === "datafax_weapons" && ref.id === row.id,
            ),
        )
        .map((line) => line.amount),
    );
    return [
      {
        rowId: row.id,
        name,
        label: `${count > 1 ? `${name} ${TIMES}${count}` : name}${loads.length > 0 ? ` (${loads.join(", ")})` : ""}`,
        price: amount === 0 ? NO_PRICE : formatPoints(amount),
        swapped: 0,
        stepped: false,
        more: false,
        holdFewer: false,
        holdMore: false,
      },
    ];
  });
  return { fixed: fixed.length > 0 ? fixed.join(", ") : null, taken };
}

const placedAfter = (
  army: UnitTaken[],
  riderKey: string,
  unit: UnitTaken,
): UnitTaken[] => {
  const last = army.findLastIndex(
    (each) => each.key === riderKey || tieOf(each) === riderKey,
  );
  return [...army.slice(0, last + 1), unit, ...army.slice(last + 1)];
};

function inStep(
  catalogues: Catalogues,
  squad: Squad,
  unit: UnitTaken,
  army: UnitTaken[],
  keyOf: () => string,
): UnitTaken[] {
  const mounts = squadMounts(army, unit);
  let spare = sum(mounts.map(mountsIn)) - mountTarget(squad, unit);
  if (mounts.length === 0 || spare === 0) {
    return army;
  }
  if (spare < 0) {
    const first = squad.kinds[0];
    const held = mounts.find(
      (mount) => mount.entryId === first.id && !isApart(mount),
    );
    if (held) {
      return army.map((each) =>
        each.key === held.key ? withMounts(each, mountsIn(each) - spare) : each,
      );
    }
    const made = rideUnit(catalogues, unit, first.id, "mount", keyOf());
    return made ? placedAfter(army, unit.key, withMounts(made, -spare)) : army;
  }
  const place = (mount: UnitTaken) =>
    squad.kinds.findIndex((entry) => entry.id === mount.entryId);
  const order = (mount: UnitTaken) => mounts.indexOf(mount);
  const left = new Map<string, number>();
  for (const mount of [...mounts].sort(
    (a, b) =>
      Number(isApart(a)) - Number(isApart(b)) ||
      (isApart(a) ? order(b) - order(a) : place(a) - place(b)),
  )) {
    const cut = Math.min(spare, mountsIn(mount));
    left.set(mount.key, mountsIn(mount) - cut);
    spare -= cut;
  }
  return army.flatMap((each) => {
    const count = left.get(each.key);
    return count === undefined
      ? [each]
      : count === 0
        ? []
        : [withMounts(each, count)];
  });
}

// LB-247
export function reconcileMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  keyOf: () => string,
): UnitTaken[] {
  return army.reduce((held, each) => {
    const unit = held.find((candidate) => candidate.key === each.key);
    if (!unit || squadMounts(held, unit).length === 0) {
      return held;
    }
    const squad = squadOf(catalogues, list, unit);
    return squad && isRiding(squad, unit)
      ? fitted(
          catalogues,
          inStep(
            catalogues,
            squad,
            unit,
            regathered(catalogues, held, unit),
            keyOf,
          ),
          unit,
        )
      : held;
  }, army);
}

// LB-255
export function setMountApart(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  mountKey: string,
  cardId: number,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  const counted =
    unit && countedMounts(army, unit).find((mount) => mount.key === mountKey);
  if (!unit || !squad || !isRiding(squad, unit) || !counted) {
    return army;
  }
  const made = rideUnit(catalogues, unit, counted.entryId, "mount", keyOf());
  const carded =
    made && stepVehicleCard(catalogues, list, withMounts(made, 1), cardId, 1);
  if (!carded || !isApart(carded)) {
    return army;
  }
  const left = mountsIn(counted) - 1;
  let staying = pinned(catalogues, counted);
  let leaving = carded;
  // LB-261
  for (const ids of sharedGroups(countedRows(catalogues, counted).stepped)) {
    if (takenOn(staying, ids) <= left) {
      continue;
    }
    const last = staying.datafaxWeapons.findLast((pick) =>
      ids.includes(pick.rowId),
    );
    if (!last) {
      continue;
    }
    staying = { ...staying, datafaxWeapons: cutFromEnd(staying, ids, 1) };
    const armed = stepDatafax(catalogues, leaving, last.rowId, 1);
    leaving =
      last.ammunitionId === undefined
        ? armed
        : loadDatafax(catalogues, armed, last.rowId, last.ammunitionId);
  }
  return placedAfter(
    army.flatMap((each) =>
      each.key !== counted.key
        ? [each]
        : left === 0
          ? []
          : [withMounts(staying, left)],
    ),
    squadKey,
    leaving,
  );
}

export function takeMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (!unit || !squad || isRiding(squad, unit) || mountClashes(squad, unit)) {
    return army;
  }
  const riding = atFloor(catalogues, {
    ...unit,
    options: [...unit.options, { unitOptionId: squad.option.id }],
  });
  const made = rideUnit(
    catalogues,
    riding,
    squad.kinds[0].id,
    "mount",
    keyOf(),
  );
  return made
    ? placedAfter(
        army.map((each) => (each.key === squadKey ? riding : each)),
        squadKey,
        withMounts(made, mountTarget(squad, riding)),
      )
    : army;
}

// LB-266, LB-84
export function stepMountHalf(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  half: Half,
  on: boolean,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (!unit || !squad || !unit.split || !squad.option.per_half) {
    return army;
  }
  const stepped = stepHalf(catalogues, unit, squad.option.id, half, on);
  if (stepped === unit) {
    return army;
  }
  if (!isRiding(squad, stepped)) {
    return dropMounts(catalogues, list, army, squadKey);
  }
  const next = army.map((each) => (each.key === squadKey ? stepped : each));
  if (!isRiding(squad, unit)) {
    const made = rideUnit(
      catalogues,
      stepped,
      squad.kinds[0].id,
      "mount",
      keyOf(),
    );
    return made
      ? placedAfter(
          next,
          squadKey,
          withMounts(made, mountTarget(squad, stepped)),
        )
      : army;
  }
  return reconcileRides(
    catalogues,
    list,
    fitted(
      catalogues,
      inStep(catalogues, squad, stepped, next, keyOf),
      stepped,
    ),
  );
}

// LB-268
export function splitSquad(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  on: boolean,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  if (!unit) {
    return army;
  }
  const squad = squadOf(catalogues, list, unit);
  const held =
    !on && squad && ridingHalf(squad, unit) !== null
      ? dropMounts(catalogues, list, army, squadKey)
      : army;
  return reconcileJoins(
    catalogues,
    list,
    held.map((each) =>
      each.key === squadKey ? splitPack(catalogues, each, on) : each,
    ),
  );
}

// LB-248
export function stepMount(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  entryId: number,
  by: 1 | -1,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (
    !unit ||
    !squad ||
    !isRiding(squad, unit) ||
    !squad.kinds.some((entry) => entry.id === entryId)
  ) {
    return army;
  }
  const mounts = squadMounts(army, unit);
  const of = (id: number) => mounts.find((mount) => mount.entryId === id);
  const other = squad.kinds.find(
    (entry) => entry.id !== entryId && (by < 0 || of(entry.id)),
  );
  const giver = of(by > 0 ? (other?.id ?? 0) : entryId);
  const to = by > 0 ? entryId : other?.id;
  if (!giver || to === undefined) {
    return army;
  }
  const taker = of(to);
  const made = taker
    ? undefined
    : rideUnit(catalogues, unit, to, "mount", keyOf());
  if (!taker && !made) {
    return army;
  }
  const moved = army.flatMap((each) =>
    each.key === giver.key
      ? mountsIn(each) === 1
        ? []
        : [withMounts(each, mountsIn(each) - 1)]
      : each.key === taker?.key
        ? [withMounts(each, mountsIn(each) + 1)]
        : [each],
  );
  return made ? placedAfter(moved, unit.key, made) : moved;
}

export function dropMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  return squad
    ? reconcileRides(
        catalogues,
        list,
        army
          .filter((each) => each.mountFor !== squadKey)
          .map((each) =>
            each.key === squadKey
              ? onFoot(catalogues, removeOption(each, squad.option.id))
              : each,
          ),
      )
    : army;
}

function mountLines(
  catalogues: Catalogues,
  squad: Squad,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
  every = false,
): MountLine[] {
  const mounts = countedMounts(army, unit);
  const stepped = squad.kinds.length > 1;
  const all = sum(mounts.map(mountsIn));
  return squad.kinds.flatMap((entry): MountLine[] => {
    const held = mounts.filter((mount) => mount.entryId === entry.id);
    const count = sum(held.map(mountsIn));
    const one =
      count === 0
        ? rideUnit(catalogues, unit, entry.id, "mount", "probe")
        : held[0];
    if (!one || (count === 0 && !(every && stepped))) {
      return [];
    }
    const name = unitName(catalogues, one);
    if (count === 0) {
      return [
        {
          key: `mount-${entry.id}`,
          entryId: entry.id,
          name,
          label: name,
          price: priceLabel(priceList(catalogues, [one]).units[0]),
          stepped,
          fewer: false,
          more: all > 0,
        },
      ];
    }
    const amount = sum(
      held.flatMap((mount) =>
        (prices.get(mount.key)?.lines ?? [])
          .filter((line) => RIDE_LINE_KEYS.has(line.key))
          .map((line) => line.amount),
      ),
    );
    return [
      {
        key: `mount-${entry.id}`,
        entryId: entry.id,
        name,
        label: count > 1 ? `${name} ${TIMES}${count}` : name,
        price: amount === 0 ? null : formatPoints(amount),
        stepped,
        fewer: stepped,
        more: stepped && count < all,
      },
    ];
  });
}

export function mountOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): MountOffer | null {
  const squad = squadOf(catalogues, list, unit);
  if (!squad) {
    return null;
  }
  const { held, option } = squad;
  const row = priceRow(held.catalogue, held.entry.id, option.id);
  const taken = isRiding(squad, unit);
  const one = rideUnit(catalogues, unit, squad.kinds[0].id, "mount", "probe");
  const each = one && priceList(catalogues, [one]).units[0];
  const rate = row
    ? row
    : each?.complete
      ? {
          points: each.total,
          points_percent: null,
          points_basis_id: BASIS.perModelUpgrade,
        }
      : null;
  return {
    optionId: option.id,
    name: optionName(held.catalogue, option),
    option: equipmentOption(held.catalogue, {
      ...option,
      note: option.note === null ? null : inEditor(option.note),
    }),
    profiles: profilesOf(catalogues, unit),
    unitId: held.entry.unit_id,
    cost: rate
      ? formatOptionCost({
          points: rate.points,
          points_percent: rate.points_percent,
          points_bases:
            held.catalogue.pointsBases.find(
              (basis) => basis.id === rate.points_basis_id,
            ) ?? null,
        })
      : null,
    taken,
    open: taken || !mountClashes(squad, unit),
    mounts:
      taken && squad.kinds.length > 1
        ? mountLines(catalogues, squad, unit, army, prices, true)
        : [],
    groups:
      taken && squad.kinds.length === 1
        ? mountGroups(catalogues, list, unit, army)
        : [],
    weapons:
      taken && squad.kinds.length === 1
        ? countedOffer(catalogues, army, unit)
        : [],
    halves:
      option.per_half && unit.split
        ? (["a", "b"] as const).map((half) => ({
            half,
            label: BATTLE_PACKS[half],
            cost: each?.complete
              ? formatPoints((each.total * sum(Object.values(unit.models))) / 2)
              : null,
            taken: halvesOf(
              unit.options.find((each) => each.unitOptionId === option.id),
            ).includes(half),
          }))
        : null,
  };
}

function mountGroups(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): MountGroup[] {
  const mounts = squadMounts(army, unit).sort(
    (a, b) => Number(isApart(a)) - Number(isApart(b)),
  );
  return mounts.flatMap((mount): MountGroup[] => {
    const name = unitName(catalogues, mount);
    const key = `mount-${mount.key}`;
    if (isApart(mount)) {
      const cards = heldOf(catalogues, mount)?.catalogue.vehicleCards ?? [];
      const names = (mount.vehicleCards ?? []).map(
        (taken) => cards.find((card) => card.id === taken.cardId)?.name ?? "",
      );
      return [
        {
          key,
          mountKey: mount.key,
          name: `${name} with ${names.join(", ")}`,
          apart: true,
          offer: null,
        },
      ];
    }
    const offer = vehicleCardOffer(catalogues, list, withMounts(mount, 1));
    const count = mountsIn(mount);
    return offer
      ? [
          {
            key,
            mountKey: mount.key,
            name: count > 1 ? `${name} ${TIMES}${count}` : name,
            apart: false,
            offer,
          },
        ]
      : [];
  });
}

function mountBlockLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): [BlockLabel, BlockLine][] {
  const squad = squadOf(catalogues, list, unit);
  if (!squad || !isRiding(squad, unit)) {
    return [];
  }
  const own = (price?.lines ?? []).filter(
    (line) =>
      OPTION_LINE_KEYS.has(line.key) &&
      line.rows.some(
        (row) => row.table === "unit_options" && row.id === squad.option.id,
      ),
  );
  const mounts = squadMounts(army, unit);
  const counted = mounts.filter((mount) => !isApart(mount));
  const apart = mounts.filter(isApart);
  const all = sum(mounts.map(mountsIn));
  const share = all === 0 ? 0 : sum(own.map((line) => line.amount)) / all;
  const ridden = (held: UnitTaken[]) =>
    sum(
      held.flatMap((mount) =>
        (prices.get(mount.key)?.lines ?? [])
          .filter((line) => RIDE_LINE_KEYS.has(line.key))
          .map((line) => line.amount),
      ),
    );
  const amount = share * sum(counted.map(mountsIn)) + ridden(counted);
  const lines = mountLines(catalogues, squad, unit, army, prices);
  const half = ridingHalf(squad, unit);
  const first = mounts[0] && heldOf(catalogues, mounts[0]);
  const label: BlockLabel = first && vehicleOf(first) ? "Vehicle" : "Special";
  return [
    [
      label,
      {
        kind: "mountOption",
        key: `mount-option-${squad.option.id}`,
        line: {
          name: optionName(squad.held.catalogue, squad.option),
          label: `${
            lines.length > 0
              ? lines.map((line) => line.label).join(", ")
              : mounts[0]
                ? unitName(catalogues, mounts[0])
                : ""
          }${half ? `, ${BATTLE_PACKS[half].toLowerCase()}` : ""}`,
          price: amount === 0 ? null : formatPoints(amount),
        },
      },
    ],
    ...lines.flatMap((line): [BlockLabel, BlockLine][] => {
      const mount = counted.find((each) => each.entryId === line.entryId);
      if (mount && countedRows(catalogues, mount).rows.length > 0) {
        const own = countedLines(catalogues, mount, prices.get(mount.key));
        return [
          ...(own.fixed === null
            ? []
            : [
                [
                  label,
                  {
                    kind: "plain",
                    key: `${line.key}-datafax-fixed`,
                    label: own.fixed,
                  },
                ] satisfies [BlockLabel, BlockLine],
              ]),
          ...own.taken.map((taken): [BlockLabel, BlockLine] => [
            label,
            {
              kind: "datafax",
              key: `${line.key}-datafax-${taken.rowId}`,
              line: taken,
              of: mount.key,
            },
          ]),
        ];
      }
      return (
        mount ? blockGroups(catalogues, list, mount, undefined, [mount]) : []
      ).flatMap((group) =>
        group.lines.flatMap((each): [BlockLabel, BlockLine][] =>
          each.kind === "plain" || each.kind === "datafax"
            ? [
                [
                  label,
                  {
                    kind: "plain",
                    key: `${line.key}-${each.key}`,
                    label: each.kind === "plain" ? each.label : each.line.label,
                  },
                ],
              ]
            : [],
        ),
      );
    }),
    ...apart.flatMap((mount): [BlockLabel, BlockLine][] => {
      const price = share + ridden([mount]);
      return [
        [
          label,
          {
            kind: "mountApart",
            key: `mount-apart-${mount.key}`,
            line: {
              name: unitName(catalogues, mount),
              label: unitName(catalogues, mount),
              price: price === 0 ? null : formatPoints(price),
            },
          },
        ],
        ...blockGroups(catalogues, list, mount, prices.get(mount.key), [
          mount,
        ]).flatMap((group) =>
          group.lines.map((each): [BlockLabel, BlockLine] => [
            label,
            {
              ...each,
              key: `mount-apart-${mount.key}-${each.key}`,
              of: mount.key,
              indent: 1,
            },
          ]),
        ),
      ];
    }),
  ];
}

// LB-262 · Later
const joinBlockLines = (
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): [BlockLabel, BlockLine][] => {
  const { joins, joined, packs } = joinLines(catalogues, list, unit, army);
  return [
    ...(packs ?? []).map(
      (pack) =>
        [
          "Special",
          { kind: "joined", key: `joined-${pack.half}`, line: pack },
        ] satisfies [BlockLabel, BlockLine],
    ),
    ...(joins
      ? [
          ["Special", { kind: "joins", key: "joins", line: joins }] satisfies [
            BlockLabel,
            BlockLine,
          ],
        ]
      : []),
    ...(joined
      ? [
          [
            "Special",
            { kind: "joined", key: "joined", line: joined },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
  ];
};

export function blockGroups(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[] = [unit],
  prices: ReadonlyMap<string, UnitPrice> = new Map(),
  commander: string | null = null,
): BlockGroup[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const groupOf = (optionId: number): BlockLabel =>
    GROUP_LABELS[
      held.catalogue.unitOptions.find((option) => option.id === optionId)
        ?.option_group ?? ""
    ] ?? "Wargear";
  const datafax = datafaxLines(catalogues, unit, price);
  const vehicleCards = vehicleCardLines(catalogues, list, unit, price);
  const bought = held.vehicle?.viaOptionId ?? null;
  const options = takenLines(catalogues, unit, price);
  const placed: [BlockLabel, BlockLine][] = [
    ...startingLines(catalogues, unit).map((line): [BlockLabel, BlockLine] => [
      STARTING_LABELS[line.key.split("-")[0]] ?? "Wargear",
      { kind: "starting", key: `starting-${line.key}`, line },
    ]),
    ...options
      .filter((line) => line.optionId === bought)
      .map((line): [BlockLabel, BlockLine] => [
        "Vehicle",
        { kind: "option", key: `option-${line.optionId}`, line },
      ]),
    ...(datafax.fixed
      ? [
          [
            bought === null ? "Weapons" : "Vehicle",
            { kind: "plain", key: "datafax-fixed", label: datafax.fixed },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
    ...(vehicleCards.carried
      ? [
          [
            "Vehicle",
            {
              kind: "plain",
              key: "vehicle-cards-carried",
              label: vehicleCards.carried,
            },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
    ...options
      .filter((line) => line.optionId !== bought)
      .map((line): [BlockLabel, BlockLine] => [
        groupOf(line.optionId),
        { kind: "option", key: `option-${line.optionId}`, line },
      ]),
    ...datafax.taken.map((line): [BlockLabel, BlockLine] => [
      bought === null ? "Wargear" : "Vehicle",
      { kind: "datafax", key: `datafax-${line.rowId}`, line },
    ]),
    ...itemLines(catalogues, unit).map((line): [BlockLabel, BlockLine] => [
      groupOf(line.slot.viaOptionId),
      { kind: "item", key: `item-${line.key}`, line },
    ]),
    ...cardLines(catalogues, unit, price, army).map(
      (line): [BlockLabel, BlockLine] => [
        "Wargear",
        { kind: "card", key: `card-${line.key}`, line },
      ],
    ),
    ...vehicleCards.taken.map((line): [BlockLabel, BlockLine] => [
      "Vehicle",
      { kind: "vehicleCard", key: line.key, line },
    ]),
    ...rideLines(catalogues, list, unit, army, prices),
    ...mountBlockLines(catalogues, list, unit, price, army, prices),
    ...joinBlockLines(catalogues, list, unit, army),
    ...(commander === unit.key
      ? [
          [
            "Special",
            { kind: "plain", key: "commander", label: "Commands the army." },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
  ];
  return BLOCK_LABELS.map((label) => ({
    label,
    lines: placed.filter(([at]) => at === label).map(([, line]) => line),
  })).filter((group) => group.lines.length > 0);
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
  return "";
}
