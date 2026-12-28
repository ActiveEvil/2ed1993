import type { Database, Json } from "@/database.types";
import {
  type Catalogue,
  setCounts,
  setsOf,
  type RowRef,
  byId,
} from "@/lib/catalogue";
import type { ListPrice, PriceLine, UnitPrice } from "@/lib/pricing";
import { assertNoQueryErrors } from "@/lib/query-errors";
import { isCharacterEntry } from "@/lib/requirements";
import type { UnitTaken, VehicleCardTaken } from "@/lib/taken";
import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient<Database>;

const CONTEXT = "lib/saved-list";

const TOLERANCE = 1e-9;

export type SavedList = {
  id: string;
  armyListId: number;
  name: string;
  pointsLimit: number;
  mode: "strict" | "free";
  warningsMuted: boolean;
  includeWhiteDwarf: boolean;
  includeCitadelJournal: boolean;
  variantId: number | null;
  commanderUnitKey: string | null;
};

export type UnitSnapshot = { name: string; band: string; total: number };

export type ChoiceSnapshot = { name: string; price: number };

export type ChoiceKind =
  | "profile_count"
  | "unit_option"
  | "wargear_item"
  | "datafax_weapon"
  | "wargear_card"
  | "vehicle_card"
  | "vehicle_card_row"
  | "weapon_put_down";

export type SavedListRow = {
  id: string;
  army_list_id: number;
  name: string;
  points_limit: number;
  mode: "strict" | "free";
  warnings_muted: boolean;
  include_white_dwarf: boolean;
  include_citadel_journal: boolean;
  variant_id: number | null;
  commander_unit_id: string | null;
};

export type SavedUnitRow = {
  id: string;
  army_list_id: number;
  army_list_entry_id: number;
  grade_profile_id: number | null;
  vehicles: number | null;
  split: boolean;
  attached_to: string | null;
  attach_mode: "leads" | "must" | "may" | null;
  attach_half: "a" | "b" | null;
  given_name: string | null;
  affiliation_id: number | null;
  ally_id: number | null;
  squadron: number | null;
  position: number;
  snapshot: UnitSnapshot;
  mount_for: string | null;
  transport_for: string | null;
};

type ChoiceColumns = {
  unit_profile_id: number | null;
  unit_option_id: number | null;
  via_unit_option_id: number | null;
  wargear_item_id: number | null;
  datafax_weapon_id: number | null;
  datafax_weapon_ammunition_id: number | null;
  datafax_location_id: number | null;
  wargear_card_id: number | null;
  vehicle_card_id: number | null;
  models: number | null;
  vehicles: number | null;
  levels: number | null;
  half: "a" | "b" | "both" | null;
  holder: "model" | "team" | "crew" | "unit" | null;
  holders: number | null;
  fitted: "in_place" | "in_addition" | null;
  fitted_count: number | null;
  weapons: number | null;
  alternative: number | null;
  unit_profile_weapon_id: number | null;
};

export type SavedChoiceRow = ChoiceColumns & {
  id: string;
  unit_id: string;
  parent_id: string | null;
  kind: ChoiceKind;
  snapshot: ChoiceSnapshot;
};

export type SavedRows = {
  list: SavedListRow;
  units: SavedUnitRow[];
  choices: SavedChoiceRow[];
};

export type Evaluation = { at: string; total: number; breaches: number };

export type SaveDocument = Omit<SavedListRow, "warnings_muted"> & {
  evaluated_at: string | null;
  evaluated_total: number | null;
  breach_count: number | null;
  units: SavedUnitRow[];
  choices: SavedChoiceRow[];
};

export type Redirect = {
  table_name: string;
  old_id: number;
  new_id: number | null;
  reason: string;
};

export type GoneRow =
  | {
      unitId: string;
      choiceId?: undefined;
      snapshot: UnitSnapshot;
      reason?: string;
      row: SavedUnitRow;
    }
  | {
      unitId: string;
      choiceId: string;
      snapshot: ChoiceSnapshot;
      reason?: string;
      row: SavedChoiceRow;
      parentCard?: number;
    };

export type PriceNote = { unitKey: string; was: number; now: number };

const BLANK: ChoiceColumns = {
  unit_profile_id: null,
  unit_option_id: null,
  via_unit_option_id: null,
  wargear_item_id: null,
  datafax_weapon_id: null,
  datafax_weapon_ammunition_id: null,
  datafax_location_id: null,
  wargear_card_id: null,
  vehicle_card_id: null,
  models: null,
  vehicles: null,
  levels: null,
  half: null,
  holder: null,
  holders: null,
  fitted: null,
  fitted_count: null,
  weapons: null,
  alternative: null,
  unit_profile_weapon_id: null,
};

const LINE_KEYS: Record<ChoiceKind, PriceLine["key"][]> = {
  profile_count: ["models"],
  unit_option: ["option", "mastery", "upgrade", "card_grant", "surcharge"],
  wargear_item: ["item"],
  datafax_weapon: ["datafax_weapon"],
  wargear_card: ["wargear_card"],
  vehicle_card: ["vehicle_card", "vehicle_card_percent"],
  vehicle_card_row: [],
  weapon_put_down: [],
};

const UNIT_TABLES: [string, string][] = [
  ["army_list_id", "army_lists"],
  ["army_list_entry_id", "army_list_entries"],
  ["grade_profile_id", "unit_profiles"],
  ["affiliation_id", "affiliations"],
  ["ally_id", "army_list_allies"],
];

const CHOICE_TABLES: [string, string][] = [
  ["unit_profile_id", "unit_profiles"],
  ["unit_option_id", "unit_options"],
  ["via_unit_option_id", "unit_options"],
  ["wargear_item_id", "wargear_items"],
  ["datafax_weapon_id", "datafax_weapons"],
  ["datafax_weapon_ammunition_id", "datafax_weapon_ammunition"],
  ["datafax_location_id", "datafax_locations"],
  ["wargear_card_id", "wargear_cards"],
  ["vehicle_card_id", "vehicle_cards"],
  ["unit_profile_weapon_id", "unit_profile_weapons"],
];

const LIST_TABLES: [string, string][] = [
  ["army_list_id", "army_lists"],
  ["variant_id", "army_list_requirements"],
];

type ChoiceDraft = {
  kind: ChoiceKind;
  ref: RowRef;
  parent?: number;
  columns: Partial<ChoiceColumns>;
};

const ref = (table: string, id: number): RowRef => ({ table, id });

function cardDrafts(taken: VehicleCardTaken, parent: number): ChoiceDraft[] {
  return [
    {
      kind: "vehicle_card",
      ref: ref("vehicle_cards", taken.cardId),
      columns: {
        vehicle_card_id: taken.cardId,
        vehicles: taken.vehicles ?? null,
        fitted_count: taken.count ?? null,
      },
    },
    ...(taken.rows ?? []).map((row): ChoiceDraft => ({
      kind: "vehicle_card_row",
      ref: ref("datafax_weapons", row.rowId),
      parent,
      columns: {
        datafax_weapon_id: row.rowId,
        weapons: row.weapons ?? null,
      },
    })),
    ...(taken.locations ?? []).map((id): ChoiceDraft => ({
      kind: "vehicle_card_row",
      ref: ref("datafax_locations", id),
      parent,
      columns: { datafax_location_id: id },
    })),
  ];
}

function profileDrafts(
  unit: UnitTaken,
  catalogue: Catalogue | undefined,
  profileId: number,
  count: number,
): ChoiceDraft[] {
  const profile = catalogue?.units
    .flatMap((row) => row.unit_profiles)
    .find((row) => row.id === profileId);
  const draft = (models: number, alternative: number | null): ChoiceDraft => ({
    kind: "profile_count",
    ref: ref("unit_profiles", profileId),
    columns: { unit_profile_id: profileId, models, alternative },
  });
  if (!profile || setsOf(profile).length === 0) {
    return [draft(count, null)];
  }
  return setCounts(profile, unit)
    .filter((each) => each.models > 0)
    .map((each) => draft(each.models, each.alternative));
}

function choiceDrafts(
  unit: UnitTaken,
  catalogue: Catalogue | undefined,
): ChoiceDraft[] {
  const drafts: ChoiceDraft[] = [
    ...Object.entries(unit.models)
      .filter(([, count]) => count > 0)
      .flatMap(([profileId, count]) =>
        profileDrafts(unit, catalogue, Number(profileId), count),
      ),
    ...unit.options.map((taken): ChoiceDraft => ({
      kind: "unit_option",
      ref: ref("unit_options", taken.unitOptionId),
      columns: {
        unit_option_id: taken.unitOptionId,
        models: taken.models ?? null,
        vehicles: taken.vehicles ?? null,
        levels: taken.levels ?? null,
        half: taken.half ?? null,
      },
    })),
    ...unit.items.map((taken): ChoiceDraft => ({
      kind: "wargear_item",
      ref: ref("wargear_items", taken.itemId),
      columns: {
        wargear_item_id: taken.itemId,
        holder: taken.holder,
        holders: taken.holders,
        via_unit_option_id: taken.viaOptionId,
        unit_profile_id: taken.profileId ?? null,
      },
    })),
    ...unit.datafaxWeapons.map((pick): ChoiceDraft => ({
      kind: "datafax_weapon",
      ref: ref("datafax_weapons", pick.rowId),
      columns: {
        datafax_weapon_id: pick.rowId,
        datafax_weapon_ammunition_id: pick.ammunitionId ?? null,
        fitted: pick.fitted ?? null,
        vehicles: pick.vehicles ?? null,
      },
    })),
    ...(unit.wargearCards ?? []).map((taken): ChoiceDraft => ({
      kind: "wargear_card",
      ref: ref("wargear_cards", taken.cardId),
      columns: {
        wargear_card_id: taken.cardId,
        unit_profile_id: taken.profileId,
        holders: taken.holders ?? null,
      },
    })),
    ...(unit.putDown ?? []).map((each): ChoiceDraft => ({
      kind: "weapon_put_down",
      ref: ref("unit_profile_weapons", each.rowId),
      columns: {
        unit_profile_weapon_id: each.rowId,
        via_unit_option_id: each.viaOptionId,
      },
    })),
  ];
  for (const taken of unit.vehicleCards ?? []) {
    drafts.push(...cardDrafts(taken, drafts.length));
  }
  return drafts;
}

function takes(
  draft: ChoiceDraft,
  line: PriceLine,
  catalogue: Catalogue,
): boolean {
  if (!LINE_KEYS[draft.kind].includes(line.key)) {
    return false;
  }
  if (draft.kind === "profile_count") {
    return line.rows.some(
      (row) =>
        row.table === "army_list_entry_options" &&
        catalogue.entryOptions.some(
          (option) =>
            option.id === row.id && option.unit_profile_id === draft.ref.id,
        ),
    );
  }
  return line.rows.some(
    (row) => row.table === draft.ref.table && row.id === draft.ref.id,
  );
}

export function choicePrices(
  unit: UnitTaken,
  price: UnitPrice,
  catalogue: Catalogue,
): number[] {
  const taken = new Set<number>();
  return choiceDrafts(unit, catalogue).map((draft) => {
    const index = price.lines.findIndex(
      (line, position) => !taken.has(position) && takes(draft, line, catalogue),
    );
    if (index === -1) {
      return 0;
    }
    taken.add(index);
    return price.lines[index].amount;
  });
}

function unitSnapshot(
  unit: UnitTaken,
  catalogue: Catalogue | undefined,
  total: number,
): UnitSnapshot {
  const entry = byId(catalogue, "entries", unit.entryId);
  return {
    name: byId(catalogue, "units", entry?.unit_id)?.name ?? "",
    band: byId(catalogue, "bands", entry?.unit_category_id)?.category ?? "",
    total,
  };
}

function placedWith(
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  unit: UnitTaken,
): UnitTaken {
  const key = unit.mountFor ?? unit.transportFor;
  const rider =
    key === undefined ? undefined : units.find((each) => each.key === key);
  return rider && isCharacterEntry(catalogues, rider) ? rider : unit;
}

function choiceRows(
  unit: UnitTaken,
  price: UnitPrice | undefined,
  catalogue: Catalogue | undefined,
  nameOf: (ref: RowRef) => string,
): SavedChoiceRow[] {
  const drafts = choiceDrafts(unit, catalogue);
  const amounts =
    price && catalogue ? choicePrices(unit, price, catalogue) : [];
  const ids = drafts.map(() => crypto.randomUUID());
  return drafts.map((draft, index) => ({
    ...BLANK,
    ...draft.columns,
    id: ids[index],
    unit_id: unit.key,
    parent_id: draft.parent === undefined ? null : ids[draft.parent],
    kind: draft.kind,
    snapshot: { name: nameOf(draft.ref), price: amounts[index] ?? 0 },
  }));
}

export function toSaveDocument(
  list: SavedList,
  units: UnitTaken[],
  gone: GoneRow[],
  prices: ListPrice,
  catalogues: ReadonlyMap<number, Catalogue>,
  nameOf: (ref: RowRef) => string,
  evaluation: Evaluation | null = null,
): SaveDocument {
  const priceOf = new Map(prices.units.map((price) => [price.unitKey, price]));
  const goneRows = gone.flatMap((row) =>
    row.choiceId === undefined ? [row.row] : [],
  );
  const written = new Set([
    ...units.map((unit) => unit.key),
    ...goneRows.map((row) => row.id),
  ]);
  const tie = (id: string | null) =>
    id !== null && written.has(id) ? id : null;
  const goneUnits = goneRows.map((row): SavedUnitRow => ({
    ...row,
    attached_to: tie(row.attached_to),
    attach_mode: tie(row.attached_to) === null ? null : row.attach_mode,
    attach_half: tie(row.attached_to) === null ? null : row.attach_half,
    mount_for: tie(row.mount_for),
    transport_for: tie(row.transport_for),
  }));
  const liveChoices = units.flatMap((unit) =>
    choiceRows(
      unit,
      priceOf.get(unit.key),
      catalogues.get(unit.listId),
      nameOf,
    ),
  );
  const goneChoiceIds = new Set(
    gone.flatMap((row) => (row.choiceId === undefined ? [] : [row.choiceId])),
  );
  const goneChoices = gone.flatMap((row): SavedChoiceRow[] => {
    if (row.choiceId === undefined || !written.has(row.unitId)) {
      return [];
    }
    const parent = row.row.parent_id;
    if (parent === null || goneChoiceIds.has(parent)) {
      return [row.row];
    }
    const card = liveChoices.find(
      (choice) =>
        choice.unit_id === row.unitId &&
        choice.kind === "vehicle_card" &&
        choice.vehicle_card_id === row.parentCard,
    );
    return card ? [{ ...row.row, parent_id: card.id }] : [];
  });
  return {
    id: list.id,
    army_list_id: list.armyListId,
    name: list.name,
    points_limit: list.pointsLimit,
    mode: list.mode,
    include_white_dwarf: list.includeWhiteDwarf,
    include_citadel_journal: list.includeCitadelJournal,
    variant_id: list.variantId,
    commander_unit_id: list.commanderUnitKey,
    evaluated_at: evaluation?.at ?? null,
    evaluated_total: evaluation?.total ?? null,
    breach_count: evaluation?.breaches ?? null,
    units: [
      ...units.map((unit, position): SavedUnitRow => {
        const host = tie(unit.attachedTo?.unitKey ?? null);
        return {
          id: unit.key,
          army_list_id: unit.listId,
          army_list_entry_id: unit.entryId,
          grade_profile_id: unit.grade ?? null,
          vehicles: unit.vehicles ?? null,
          split: unit.split ?? false,
          attached_to: host,
          attach_mode: host === null ? null : (unit.attachedTo?.mode ?? null),
          attach_half: host === null ? null : (unit.attachedTo?.half ?? null),
          given_name: unit.givenName ?? null,
          affiliation_id: unit.affiliationId ?? null,
          ally_id: unit.allyId ?? null,
          squadron: unit.squadron ?? null,
          position,
          snapshot: {
            ...unitSnapshot(
              unit,
              catalogues.get(unit.listId),
              priceOf.get(unit.key)?.total ?? 0,
            ),
            band: unitSnapshot(
              placedWith(catalogues, units, unit),
              catalogues.get(placedWith(catalogues, units, unit).listId),
              0,
            ).band,
          },
          mount_for: tie(unit.mountFor ?? null),
          transport_for: tie(unit.transportFor ?? null),
        };
      }),
      ...goneUnits,
    ],
    choices: [...liveChoices, ...goneChoices],
  };
}

type Followed = { id: number } | { reason: string };

type Resolved<Row> = { row: Row; moved: boolean } | { reason: string };

function follower(redirects: Redirect[]) {
  const byOld = new Map(
    redirects.map((redirect) => [
      `${redirect.table_name}:${redirect.old_id}`,
      redirect,
    ]),
  );
  return (table: string, id: number): Followed => {
    const passed = new Set([id]);
    let current = id;
    for (;;) {
      const redirect = byOld.get(`${table}:${current}`);
      if (!redirect) {
        return { id: current };
      }
      if (redirect.new_id === null || passed.has(redirect.new_id)) {
        return { reason: redirect.reason };
      }
      current = redirect.new_id;
      passed.add(current);
    }
  };
}

function resolve<Row extends object>(
  row: Row,
  tables: [string, string][],
  follow: (table: string, id: number) => Followed,
): Resolved<Row> {
  const next = { ...row } as Record<string, unknown>;
  let moved = false;
  for (const [column, table] of tables) {
    const id = next[column];
    if (typeof id !== "number") {
      continue;
    }
    const end = follow(table, id);
    if ("reason" in end) {
      return end;
    }
    if (end.id !== id) {
      next[column] = end.id;
      moved = true;
    }
  }
  return { row: next as Row, moved };
}

type Given<T> = { [K in keyof T]?: NonNullable<T[K]> };

const given = <T extends object>(fields: T) =>
  Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== null),
  ) as Given<T>;

const carried = (row: SavedChoiceRow): GoneRow => ({
  unitId: row.unit_id,
  choiceId: row.id,
  snapshot: row.snapshot,
  row,
});

const underCard = (row: SavedChoiceRow, kept: SavedChoiceRow[]): GoneRow => ({
  unitId: row.unit_id,
  choiceId: row.id,
  snapshot: row.snapshot,
  row,
  parentCard:
    kept.find((choice) => choice.id === row.parent_id)?.vehicle_card_id ??
    undefined,
});

function unitFromRows(
  row: SavedUnitRow,
  choices: SavedChoiceRow[],
  defaults?: ReadonlyMap<number, number>,
): UnitTaken {
  const of = (kind: ChoiceKind) =>
    choices.filter((choice) => choice.kind === kind);
  const models: Record<number, number> = {};
  for (const choice of of("profile_count")) {
    const profileId = choice.unit_profile_id!;
    models[profileId] = (models[profileId] ?? 0) + (choice.models ?? 0);
  }
  const sets = of("profile_count")
    .filter(
      (choice) =>
        defaults !== undefined &&
        choice.alternative !== null &&
        choice.alternative !== defaults.get(choice.unit_profile_id!),
    )
    .map((choice) => ({
      profileId: choice.unit_profile_id!,
      alternative: choice.alternative!,
      models: choice.models ?? 0,
    }))
    .sort((a, b) => a.profileId - b.profileId || a.alternative - b.alternative);
  const wargearCards = of("wargear_card").map((choice) => ({
    cardId: choice.wargear_card_id!,
    profileId: choice.unit_profile_id!,
    ...given({ holders: choice.holders }),
  }));
  const vehicleCards = of("vehicle_card").map((choice) => {
    const under = of("vehicle_card_row").filter(
      (candidate) => candidate.parent_id === choice.id,
    );
    const rows = under.filter(
      (candidate) => candidate.datafax_location_id === null,
    );
    const locations = under
      .flatMap((candidate) => candidate.datafax_location_id ?? [])
      .sort((a, b) => a - b);
    return {
      cardId: choice.vehicle_card_id!,
      ...given({ vehicles: choice.vehicles, count: choice.fitted_count }),
      ...(rows.length > 0
        ? {
            rows: rows.map((candidate) => ({
              rowId: candidate.datafax_weapon_id!,
              ...given({ weapons: candidate.weapons }),
            })),
          }
        : {}),
      ...(locations.length > 0 ? { locations } : {}),
    };
  });
  const putDown = of("weapon_put_down").map((choice) => ({
    rowId: choice.unit_profile_weapon_id!,
    viaOptionId: choice.via_unit_option_id!,
  }));
  return {
    key: row.id,
    listId: row.army_list_id,
    entryId: row.army_list_entry_id,
    models,
    options: of("unit_option").map((choice) => ({
      unitOptionId: choice.unit_option_id!,
      ...given({
        models: choice.models,
        vehicles: choice.vehicles,
        levels: choice.levels,
        half: choice.half,
      }),
    })),
    items: of("wargear_item").map((choice) => ({
      itemId: choice.wargear_item_id!,
      holder: choice.holder!,
      holders: choice.holders!,
      viaOptionId: choice.via_unit_option_id!,
      ...given({ profileId: choice.unit_profile_id }),
    })),
    datafaxWeapons: of("datafax_weapon").map((choice) => ({
      rowId: choice.datafax_weapon_id!,
      ...given({
        ammunitionId: choice.datafax_weapon_ammunition_id,
        fitted: choice.fitted,
        vehicles: choice.vehicles,
      }),
    })),
    ...given({
      grade: row.grade_profile_id,
      vehicles: row.vehicles,
      mountFor: row.mount_for,
      transportFor: row.transport_for,
      allyId: row.ally_id,
      squadron: row.squadron,
      affiliationId: row.affiliation_id,
      givenName: row.given_name,
    }),
    ...(row.split ? { split: true } : {}),
    ...(row.attached_to !== null && row.attach_mode !== null
      ? {
          attachedTo: {
            unitKey: row.attached_to,
            mode: row.attach_mode,
            ...(row.attach_half ? { half: row.attach_half } : {}),
          },
        }
      : {}),
    ...(wargearCards.length > 0 ? { wargearCards } : {}),
    ...(vehicleCards.length > 0 ? { vehicleCards } : {}),
    ...(sets.length > 0 ? { sets } : {}),
    ...(putDown.length > 0 ? { putDown } : {}),
  };
}

export function fromSavedRows(
  rows: SavedRows,
  redirects: Redirect[],
): {
  list: SavedList;
  units: UnitTaken[];
  updated: Set<string>;
  gone: GoneRow[];
  rows: { units: SavedUnitRow[]; choices: SavedChoiceRow[] };
} {
  const follow = follower(redirects);
  const updated = new Set<string>();
  const gone: GoneRow[] = [];
  const units: UnitTaken[] = [];
  const resolvedUnits: SavedUnitRow[] = [];
  const resolvedChoices: SavedChoiceRow[] = [];

  const ordered = [...rows.units].sort((a, b) => a.position - b.position);
  for (const saved of ordered) {
    const own = rows.choices.filter((choice) => choice.unit_id === saved.id);
    const unit = resolve(saved, UNIT_TABLES, follow);
    if ("reason" in unit) {
      gone.push(
        {
          unitId: saved.id,
          snapshot: saved.snapshot,
          reason: unit.reason,
          row: saved,
        },
        ...own.map(carried),
      );
      continue;
    }
    let moved = unit.moved;
    const kept: SavedChoiceRow[] = [];
    const lostCards = new Set<string>();
    for (const choice of own.filter((row) => row.parent_id === null)) {
      const resolved = resolve(choice, CHOICE_TABLES, follow);
      if ("reason" in resolved) {
        gone.push({ ...carried(choice), reason: resolved.reason });
        lostCards.add(choice.id);
        continue;
      }
      moved = moved || resolved.moved;
      kept.push(resolved.row);
    }
    for (const choice of own.filter((row) => row.parent_id !== null)) {
      if (lostCards.has(choice.parent_id ?? "")) {
        gone.push(carried(choice));
        continue;
      }
      const resolved = resolve(choice, CHOICE_TABLES, follow);
      if ("reason" in resolved) {
        gone.push({
          ...underCard(choice, kept),
          reason: resolved.reason,
        });
        continue;
      }
      moved = moved || resolved.moved;
      kept.push(resolved.row);
    }
    if (moved) {
      updated.add(saved.id);
    }
    units.push(unitFromRows(unit.row, kept));
    resolvedUnits.push(unit.row);
    resolvedChoices.push(...kept);
  }

  const list = resolve(rows.list, LIST_TABLES, follow);
  const row = "reason" in list ? rows.list : list.row;
  return {
    list: {
      id: row.id,
      armyListId: row.army_list_id,
      name: row.name,
      pointsLimit: row.points_limit,
      mode: row.mode,
      warningsMuted: row.warnings_muted,
      includeWhiteDwarf: row.include_white_dwarf,
      includeCitadelJournal: row.include_citadel_journal,
      variantId: row.variant_id,
      commanderUnitKey: row.commander_unit_id,
    },
    units,
    updated,
    gone,
    rows: { units: resolvedUnits, choices: resolvedChoices },
  };
}

export function checkAgainstCatalogue(
  rows: { units: SavedUnitRow[]; choices: SavedChoiceRow[] },
  catalogues: ReadonlyMap<number, Catalogue>,
): { units: UnitTaken[]; gone: GoneRow[]; updated: string[] } {
  const gone: GoneRow[] = [];
  const units: UnitTaken[] = [];
  const updated: string[] = [];
  for (const saved of rows.units) {
    const own = rows.choices.filter((choice) => choice.unit_id === saved.id);
    const catalogue = catalogues.get(saved.army_list_id);
    if (
      !catalogue ||
      !catalogue.entries.some((entry) => entry.id === saved.army_list_entry_id)
    ) {
      gone.push(
        { unitId: saved.id, snapshot: saved.snapshot, row: saved },
        ...own.map(carried),
      );
      continue;
    }
    const idsOf = (list: { id: number }[]) =>
      new Set(list.map((row) => row.id));
    const profileRows = new Map(
      catalogue.units.flatMap((candidate) =>
        candidate.unit_profiles.map((profile) => [profile.id, profile]),
      ),
    );
    const profiles = new Set(profileRows.keys());
    const weapons = idsOf(catalogue.datafaxWeapons);
    const locations = new Set(
      catalogue.units.flatMap((candidate) =>
        (candidate.datafaxes?.datafax_locations ?? []).map((row) => row.id),
      ),
    );
    const present: Record<ChoiceKind, (choice: SavedChoiceRow) => boolean> = {
      profile_count: (choice) => profiles.has(choice.unit_profile_id!),
      unit_option: (choice) =>
        idsOf(catalogue.unitOptions).has(choice.unit_option_id!),
      wargear_item: (choice) =>
        idsOf(catalogue.items).has(choice.wargear_item_id!),
      datafax_weapon: (choice) => weapons.has(choice.datafax_weapon_id!),
      wargear_card: (choice) =>
        idsOf(catalogue.wargearCards).has(choice.wargear_card_id!),
      vehicle_card: (choice) =>
        idsOf(catalogue.vehicleCards).has(choice.vehicle_card_id!),
      vehicle_card_row: (choice) =>
        choice.datafax_location_id === null
          ? weapons.has(choice.datafax_weapon_id!)
          : locations.has(choice.datafax_location_id),
      weapon_put_down: (choice) =>
        idsOf(catalogue.unitOptions).has(choice.via_unit_option_id!) &&
        [...profileRows.values()].some((profile) =>
          profile.unit_profile_weapons.some(
            (row) => row.id === choice.unit_profile_weapon_id,
          ),
        ),
    };
    const kept: SavedChoiceRow[] = [];
    const lostCards = new Set<string>();
    for (const choice of own.filter((row) => row.parent_id === null)) {
      if (present[choice.kind](choice)) {
        kept.push(choice);
      } else {
        gone.push(carried(choice));
        lostCards.add(choice.id);
      }
    }
    for (const choice of own.filter((row) => row.parent_id !== null)) {
      if (lostCards.has(choice.parent_id ?? "")) {
        gone.push(carried(choice));
      } else if (present[choice.kind](choice)) {
        kept.push(choice);
      } else {
        gone.push(underCard(choice, kept));
      }
    }
    let moved = false;
    const held = kept.map((choice) => {
      const profile =
        choice.kind === "profile_count" && choice.alternative !== null
          ? profileRows.get(choice.unit_profile_id!)
          : undefined;
      if (
        !profile ||
        choice.alternative === profile.default_alternative ||
        setsOf(profile).includes(choice.alternative!)
      ) {
        return choice;
      }
      moved = true;
      return { ...choice, alternative: null };
    });
    if (moved) {
      updated.push(saved.id);
    }
    units.push(
      unitFromRows(
        saved,
        held,
        new Map(
          [...profileRows].map(([id, profile]) => [
            id,
            profile.default_alternative,
          ]),
        ),
      ),
    );
  }
  return { units, gone, updated };
}

export function priceNotes(
  units: UnitTaken[],
  prices: ListPrice,
  snapshots: ReadonlyMap<string, { total: number }>,
): PriceNote[] {
  return units.flatMap((unit) => {
    const was = snapshots.get(unit.key)?.total;
    const now = prices.units.find((price) => price.unitKey === unit.key)?.total;
    return was !== undefined &&
      now !== undefined &&
      Math.abs(now - was) > TOLERANCE
      ? [{ unitKey: unit.key, was, now }]
      : [];
  });
}

const UNIT_COLUMNS =
  "id, army_list_id, army_list_entry_id, grade_profile_id, vehicles, split, attached_to, attach_mode, attach_half, given_name, affiliation_id, ally_id, squadron, position, snapshot, mount_for, transport_for";

const CHOICE_COLUMNS =
  "id, unit_id, parent_id, kind, unit_profile_id, unit_option_id, via_unit_option_id, wargear_item_id, datafax_weapon_id, datafax_weapon_ammunition_id, datafax_location_id, wargear_card_id, vehicle_card_id, models, vehicles, levels, half, holder, holders, fitted, fitted_count, weapons, alternative, unit_profile_weapon_id, snapshot";

const loadRedirects = (client: Client) =>
  client
    .from("catalogue_redirects")
    .select("table_name, old_id, new_id, reason");

export type LoadedList = {
  rows: SavedRows;
  redirects: Redirect[];
  savedAt: string;
  shareToken?: string | null;
};

export async function loadSavedList(
  client: Client,
  id: string,
): Promise<LoadedList | null> {
  const [list, units, redirects] = await Promise.all([
    client
      .from("saved_lists")
      .select(
        "id, army_list_id, name, points_limit, mode, warnings_muted, include_white_dwarf, include_citadel_journal, variant_id, commander_unit_id, share_token, created_at, updated_at",
      )
      .eq("id", id)
      .maybeSingle(),
    client
      .from("saved_list_units")
      .select(UNIT_COLUMNS)
      .eq("list_id", id)
      .order("position"),
    loadRedirects(client),
  ]);

  assertNoQueryErrors(CONTEXT, list.error, units.error, redirects.error);

  if (!list.data) {
    return null;
  }

  const unitIds = (units.data ?? []).map((unit) => unit.id);
  const choices =
    unitIds.length > 0
      ? await client
          .from("saved_list_choices")
          .select(CHOICE_COLUMNS)
          .in("unit_id", unitIds)
      : { data: [], error: null };

  assertNoQueryErrors(CONTEXT, choices.error);

  const { created_at, updated_at, share_token, ...listRow } = list.data;

  return {
    rows: {
      list: listRow as SavedListRow,
      units: (units.data ?? []) as unknown as SavedUnitRow[],
      choices: (choices.data ?? []) as unknown as SavedChoiceRow[],
    },
    redirects: redirects.data ?? [],
    savedAt: updated_at ?? created_at,
    shareToken: share_token,
  };
}

export function rowsFromShared(
  shared: Json,
  token: string,
): Pick<LoadedList, "rows" | "savedAt"> | null {
  if (shared === null) return null;

  const { list, units, choices, saved_at } = shared as unknown as {
    list: Omit<SavedListRow, "id">;
    units: SavedUnitRow[];
    choices: SavedChoiceRow[];
    saved_at: string;
  };

  return {
    rows: { list: { ...list, id: token }, units, choices },
    savedAt: saved_at,
  };
}

export async function loadSharedList(
  client: Client,
  token: string,
): Promise<LoadedList | null> {
  const [shared, redirects] = await Promise.all([
    client.rpc("shared_list", { p_token: token }),
    loadRedirects(client),
  ]);

  assertNoQueryErrors(CONTEXT, shared.error, redirects.error);

  const read = rowsFromShared(shared.data, token);

  return read && { ...read, redirects: redirects.data ?? [] };
}

export type ListFaction = {
  id: number;
  faction_id: number;
  parent_faction_id: number | null;
};

export const alliedLists = (
  hostListId: number,
  units: Pick<SavedUnitRow, "army_list_id">[],
  allies: Pick<
    Catalogue["allies"][number],
    "ally_army_list_id" | "ally_faction_id"
  >[],
  lists: ListFaction[],
): number[] => {
  const named = new Set(units.map((unit) => unit.army_list_id));
  return lists
    .filter(
      (list) =>
        list.id !== hostListId &&
        named.has(list.id) &&
        allies.some(
          (ally) =>
            ally.ally_army_list_id === list.id ||
            (ally.ally_faction_id !== null &&
              (ally.ally_faction_id === list.faction_id ||
                ally.ally_faction_id === list.parent_faction_id)),
        ),
    )
    .map((list) => list.id);
};

export async function loadAlliedLists(
  client: Client,
  hostListId: number,
  units: Pick<SavedUnitRow, "army_list_id">[],
  allies: Parameters<typeof alliedLists>[2],
): Promise<number[]> {
  if (units.every((unit) => unit.army_list_id === hostListId)) return [];

  const { data, error } = await client
    .from("army_lists")
    .select("id, faction_id, factions!inner(parent_faction_id)");

  assertNoQueryErrors(CONTEXT, error);

  return alliedLists(
    hostListId,
    units,
    allies,
    (data ?? []).map((list) => ({
      id: list.id,
      faction_id: list.faction_id,
      parent_faction_id: list.factions.parent_faction_id,
    })),
  );
}

const SAVED_SINCE = "SL001";

export class SavedSinceError extends Error {}

export async function saveList(
  client: Client,
  document: SaveDocument,
  base?: string,
): Promise<string> {
  const { data, error } = await client.rpc("save_list", {
    p_list: base === undefined ? document : { ...document, base },
  });

  if (error?.code === SAVED_SINCE) {
    throw new SavedSinceError(`${CONTEXT}: ${error.message}`, { cause: error });
  }

  assertNoQueryErrors(CONTEXT, error);

  if (data === null) {
    throw new Error(`${CONTEXT}: save_list returned nothing`);
  }

  return data;
}

// LB-291
export async function muteWarnings(
  client: Client,
  listId: string,
  muted: boolean,
): Promise<void> {
  const { error } = await client
    .from("saved_lists")
    .update({ warnings_muted: muted })
    .eq("id", listId)
    .neq("warnings_muted", muted);

  assertNoQueryErrors(CONTEXT, error);

  const { data, error: unread } = await client
    .from("saved_lists")
    .select("warnings_muted")
    .eq("id", listId)
    .single();

  assertNoQueryErrors(CONTEXT, unread);

  if (data?.warnings_muted !== muted) {
    throw new Error(`${CONTEXT}: the mute was not written`);
  }
}
