import type { Catalogue, RowRef } from "@/lib/catalogue";
import type { ListPrice, PriceLine, UnitPrice } from "@/lib/pricing";
import {
  type ChoiceKind,
  type GoneRow,
  type Redirect,
  type SaveDocument,
  type SavedChoiceRow,
  type SavedList,
  type SavedUnitRow,
  alliedLists,
  checkAgainstCatalogue,
  choicePrices,
  fromSavedRows,
  priceNotes,
  rowsFromShared,
  toSaveDocument,
} from "@/lib/saved-list";
import { isShareToken, newShareToken } from "@/lib/share-link";
import type { UnitTaken } from "@/lib/taken";
import { pricingCases } from "@/scripts/builder/pricing-cases";

export type SavedListCase = {
  id: string;
  label: string;
  source: string;
  run: () => string[];
};

const unit = (
  key: string,
  listId: number,
  entryId: number,
  rest: Partial<UnitTaken> = {},
): UnitTaken => ({
  key,
  listId,
  entryId,
  models: {},
  options: [],
  items: [],
  datafaxWeapons: [],
  ...rest,
});

const pricingUnits = (id: string): UnitTaken[] =>
  pricingCases.find((pricingCase) => pricingCase.id === id)?.units ?? [];

export const nameOf = (row: RowRef) => `${row.table} ${row.id}`;

export const listOf = (
  armyListId: number,
  commanderUnitKey: string | null = null,
): SavedList => ({
  id: "list",
  armyListId,
  name: "Case",
  pointsLimit: 1500,
  mode: "strict",
  warningsMuted: false,
  includeWhiteDwarf: false,
  includeCitadelJournal: false,
  variantId: null,
  commanderUnitKey,
});

const price = (
  unitKey: string,
  total: number,
  lines: PriceLine[] = [],
): UnitPrice => ({
  unitKey,
  lines,
  total,
  complete: true,
  unpriced: [],
  pending: [],
});

const pricesOf = (units: UnitTaken[]): ListPrice => ({
  units: units.map((taken, index) => price(taken.key, 100 + index)),
  total: 0,
  complete: true,
});

function stubCatalogue(listId: number, units: UnitTaken[]): Catalogue {
  const own = units.filter((taken) => taken.listId === listId);
  return {
    list: { id: listId },
    bands: [{ id: 1, category: "Band" }],
    entries: own.map((taken) => ({
      id: taken.entryId,
      unit_id: taken.entryId,
      unit_category_id: 1,
    })),
    units: own.map((taken) => ({
      id: taken.entryId,
      name: `Unit ${taken.entryId}`,
      unit_profiles: [],
    })),
    entryOptions: [],
    unitOptions: [],
    items: [],
    datafaxWeapons: [],
    wargearCards: [],
    vehicleCards: [],
  } as unknown as Catalogue;
}

const stubCatalogues = (units: UnitTaken[]) =>
  new Map(
    [...new Set(units.map((taken) => taken.listId))].map((listId) => [
      listId,
      stubCatalogue(listId, units),
    ]),
  );

const build = (
  units: UnitTaken[],
  gone: GoneRow[] = [],
  list: SavedList = listOf(units[0]?.listId ?? 1),
): SaveDocument =>
  toSaveDocument(
    list,
    units,
    gone,
    pricesOf(units),
    stubCatalogues(units),
    nameOf,
  );

const read = (
  document: SaveDocument,
  redirects: Redirect[] = [],
  warnings_muted = false,
) =>
  fromSavedRows(
    {
      list: { ...document, warnings_muted },
      units: document.units,
      choices: document.choices,
    },
    redirects,
  );

const redirect = (
  table_name: string,
  old_id: number,
  new_id: number | null,
  reason = "moved",
): Redirect => ({ table_name, old_id, new_id, reason });

export function differences(
  got: unknown,
  wanted: unknown,
  path = "",
): string[] {
  if (
    typeof got !== "object" ||
    typeof wanted !== "object" ||
    got === null ||
    wanted === null
  ) {
    return Object.is(got, wanted)
      ? []
      : [
          `${path || "value"}: expected ${JSON.stringify(wanted)}, got ${JSON.stringify(got)}`,
        ];
  }
  if (Array.isArray(got) !== Array.isArray(wanted)) {
    return [`${path || "value"}: one is a list and the other is not`];
  }
  const a = got as Record<string, unknown>;
  const b = wanted as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(
    (key) => a[key] !== undefined || b[key] !== undefined,
  );
  return keys.flatMap((key) =>
    differences(a[key], b[key], path ? `${path}.${key}` : key),
  );
}

const QUANTITY_COLUMNS = [
  "unit_profile_id",
  "unit_option_id",
  "via_unit_option_id",
  "wargear_item_id",
  "datafax_weapon_id",
  "datafax_weapon_ammunition_id",
  "wargear_card_id",
  "vehicle_card_id",
  "models",
  "vehicles",
  "levels",
  "half",
  "holder",
  "holders",
  "fitted",
  "fitted_count",
  "weapons",
] as const;

type ExpectedChoice = {
  unit: string;
  kind: ChoiceKind;
  parent?: number;
  set: Partial<Record<(typeof QUANTITY_COLUMNS)[number], number | string>>;
};

function choiceProblems(
  choices: SavedChoiceRow[],
  expected: ExpectedChoice[],
): string[] {
  const problems: string[] = [];
  if (choices.length !== expected.length) {
    problems.push(`expected ${expected.length} choices, got ${choices.length}`);
  }
  expected.forEach((wanted, index) => {
    const got = choices[index];
    if (!got) {
      return;
    }
    const at = `choice ${index} (${wanted.kind})`;
    if (got.kind !== wanted.kind || got.unit_id !== wanted.unit) {
      problems.push(`${at}: got ${got.kind} under ${got.unit_id}`);
    }
    const parent =
      wanted.parent === undefined ? null : (choices[wanted.parent]?.id ?? "");
    if (got.parent_id !== parent) {
      problems.push(`${at}: parent_id ${got.parent_id}`);
    }
    for (const column of QUANTITY_COLUMNS) {
      const want = wanted.set[column] ?? null;
      if (got[column] !== want) {
        problems.push(`${at}: ${column} expected ${want}, got ${got[column]}`);
      }
    }
  });
  return problems;
}

const unitProblems = (
  units: SavedUnitRow[],
  expected: Omit<SavedUnitRow, "snapshot">[],
): string[] =>
  differences(
    units.map((row) => ({ ...row, snapshot: undefined })),
    expected,
    "units",
  );

const unitColumns = (
  id: string,
  position: number,
  army_list_id: number,
  army_list_entry_id: number,
  rest: Partial<SavedUnitRow> = {},
): Omit<SavedUnitRow, "snapshot"> => ({
  id,
  army_list_id,
  army_list_entry_id,
  grade_profile_id: null,
  vehicles: null,
  split: false,
  attached_to: null,
  attach_mode: null,
  attach_half: null,
  given_name: null,
  affiliation_id: null,
  ally_id: null,
  squadron: null,
  position,
  mount_for: null,
  transport_for: null,
  ...rest,
});

const KINDS_UNITS: UnitTaken[] = [
  ...pricingUnits("a"),
  ...pricingUnits("b"),
  ...pricingUnits("aa-i"),
  ...pricingUnits("y-i"),
  ...pricingUnits("q-i").map((taken) => ({ ...taken, key: "predator-q" })),
];

const KINDS_CHOICES: ExpectedChoice[] = [
  {
    unit: "inquisitor",
    kind: "profile_count",
    set: { unit_profile_id: 3, models: 1 },
  },
  {
    unit: "inquisitor",
    kind: "unit_option",
    set: { unit_option_id: 7, levels: 1 },
  },
  { unit: "inquisitor", kind: "unit_option", set: { unit_option_id: 6 } },
  { unit: "inquisitor", kind: "unit_option", set: { unit_option_id: 553 } },
  {
    unit: "inquisitor",
    kind: "wargear_item",
    set: {
      wargear_item_id: 5,
      holder: "model",
      holders: 1,
      via_unit_option_id: 6,
      unit_profile_id: 3,
    },
  },
  {
    unit: "inquisitor",
    kind: "wargear_item",
    set: {
      wargear_item_id: 53,
      holder: "model",
      holders: 1,
      via_unit_option_id: 553,
      unit_profile_id: 3,
    },
  },
  { unit: "predator", kind: "datafax_weapon", set: { datafax_weapon_id: 3 } },
  {
    unit: "leman-russ",
    kind: "datafax_weapon",
    set: { datafax_weapon_id: 30, datafax_weapon_ammunition_id: 21 },
  },
  {
    unit: "chaplain",
    kind: "profile_count",
    set: { unit_profile_id: 17, models: 1 },
  },
  {
    unit: "chaplain",
    kind: "wargear_card",
    set: { wargear_card_id: 9, unit_profile_id: 17 },
  },
  {
    unit: "predator-q",
    kind: "datafax_weapon",
    set: { datafax_weapon_id: 5 },
  },
  { unit: "predator-q", kind: "vehicle_card", set: { vehicle_card_id: 2 } },
  {
    unit: "predator-q",
    kind: "vehicle_card_row",
    parent: 11,
    set: { datafax_weapon_id: 5, weapons: 2 },
  },
];

const ZERO_COUNT_UNITS: UnitTaken[] = [
  unit("zero-count", 3, 64, { grade: 3, models: { 3: 1, 4: 0 } }),
];

const TIES_UNITS: UnitTaken[] = [
  ...pricingUnits("d-iii"),
  ...pricingUnits("f"),
  ...pricingUnits("k-i"),
  unit("carrier", 14, 395, { vehicles: 1, transportFor: "evil-sunz" }),
  unit("ally", 5, 21, {
    vehicles: 2,
    allyId: 7,
    squadron: 2,
    affiliationId: 4,
  }),
];

const TIES_LIST = listOf(11, "csm-champion");

const TIES_UNIT_COLUMNS = [
  unitColumns("csm-terminators", 0, 11, 108),
  unitColumns("csm-champion", 1, 11, 103, {
    attached_to: "csm-terminators",
    attach_mode: "leads",
  }),
  unitColumns("evil-sunz", 2, 14, 375),
  unitColumns("warbikes", 3, 14, 395, {
    vehicles: 10,
    mount_for: "evil-sunz",
  }),
  unitColumns("blood-claws", 4, 12, 225, { split: true }),
  unitColumns("carrier", 5, 14, 395, {
    vehicles: 1,
    transport_for: "evil-sunz",
  }),
  unitColumns("ally", 6, 5, 21, {
    vehicles: 2,
    ally_id: 7,
    squadron: 2,
    affiliation_id: 4,
  }),
];

const choiceOf = (row: GoneRow | undefined) =>
  row?.choiceId === undefined ? undefined : row.row;

const withOption = unit("with-option", 11, 108, {
  models: { 139: 5 },
  options: [{ unitOptionId: 87 }, { unitOptionId: 269 }],
});

const withdrawn = () =>
  read(build([withOption]), [redirect("unit_options", 87, null, "withdrawn")]);

const entryGone = () =>
  read(build([withOption, ...pricingUnits("b")]), [
    redirect("army_list_entries", 108, null, "deleted"),
  ]);

const missingOption = () => {
  const catalogue = {
    ...stubCatalogue(11, [withOption]),
    units: [{ id: 108, name: "Unit 108", unit_profiles: [{ id: 139 }] }],
    unitOptions: [{ id: 269 }],
  } as unknown as Catalogue;
  return checkAgainstCatalogue(
    read(build([withOption])).rows,
    new Map([[11, catalogue]]),
  );
};

const inSets = unit("in-sets", 11, 108, {
  models: { 139: 10 },
  sets: [
    { profileId: 139, alternative: 1, models: 1 },
    { profileId: 139, alternative: 2, models: 4 },
  ],
});

const setCatalogue = (sets: number[]) =>
  ({
    ...stubCatalogue(11, [inSets]),
    units: [
      {
        id: 108,
        name: "Unit 108",
        unit_profiles: [
          {
            id: 139,
            default_alternative: 0,
            unit_profile_weapons: sets.map((alternative) => ({ alternative })),
            unit_profile_armour: [],
          },
        ],
      },
    ],
  }) as unknown as Catalogue;

const putDownUnit = unit("put-down", 11, 108, {
  models: { 139: 1 },
  options: [{ unitOptionId: 1 }],
  items: [
    {
      itemId: 358,
      holder: "model",
      holders: 1,
      viaOptionId: 1,
      profileId: 139,
    },
  ],
  putDown: [{ rowId: 13900, viaOptionId: 1 }],
});

const putDownCatalogue = (rows: number[]) =>
  ({
    ...stubCatalogue(11, [putDownUnit]),
    units: [
      {
        id: 108,
        name: "Unit 108",
        unit_profiles: [
          {
            id: 139,
            default_alternative: 0,
            unit_profile_weapons: rows.map((id) => ({ id, alternative: 0 })),
            unit_profile_armour: [],
          },
        ],
      },
    ],
    unitOptions: [{ id: 1 }],
    items: [{ id: 358 }],
  }) as unknown as Catalogue;

const putDownDocument = () =>
  toSaveDocument(
    listOf(11),
    [putDownUnit],
    [],
    pricesOf([putDownUnit]),
    new Map([[11, putDownCatalogue([13900, 13901])]]),
    nameOf,
  );

const webbed = unit("dreadnought", 13, 300, {
  vehicleCards: [{ cardId: 29, locations: [47, 50] }],
});

const webCatalogue = (locations: number[]) =>
  ({
    ...stubCatalogue(13, [webbed]),
    units: [
      {
        id: 300,
        name: "Unit 300",
        unit_profiles: [],
        datafaxes: { datafax_locations: locations.map((id) => ({ id })) },
      },
    ],
    vehicleCards: [{ id: 29 }],
  }) as unknown as Catalogue;

const roundTrip = (
  label: string,
  units: UnitTaken[],
  list: SavedList,
  wanted: UnitTaken[] = units,
): string[] => {
  const result = read(build(units, [], list));
  return [
    ...differences(result.units, wanted, `${label} units`),
    ...differences(result.list, list, `${label} list`),
    ...(result.updated.size > 0 ? [`${label}: updated not empty`] : []),
    ...(result.gone.length > 0 ? [`${label}: gone not empty`] : []),
  ];
};

export const savedListCases: SavedListCase[] = [
  {
    id: "sl-1",
    label: "each of the seven kinds",
    source: "pricing cases a, b, aa-i, y-i, q-i",
    run: () => {
      const document = build(KINDS_UNITS);
      return [
        ...choiceProblems(document.choices, KINDS_CHOICES),
        ...unitProblems(document.units, [
          unitColumns("inquisitor", 0, 3, 64, { grade_profile_id: 3 }),
          unitColumns("predator", 1, 5, 21, { vehicles: 1 }),
          unitColumns("leman-russ", 2, 1, 203, { vehicles: 1 }),
          unitColumns("chaplain", 3, 5, 6, { grade_profile_id: 17 }),
          unitColumns("predator-q", 4, 5, 21, { vehicles: 1 }),
        ]),
        ...differences(
          document.units[0]?.snapshot,
          { name: "Unit 64", band: "Band", total: 100 },
          "unit snapshot",
        ),
        ...differences(
          document.choices[1]?.snapshot,
          { name: "unit_options 7", price: 0 },
          "choice snapshot",
        ),
      ];
    },
  },
  {
    id: "sl-2",
    label: "a profile with a count of 0 writes no row",
    source: "brief",
    run: () =>
      choiceProblems(build(ZERO_COUNT_UNITS).choices, [
        {
          unit: "zero-count",
          kind: "profile_count",
          set: { unit_profile_id: 3, models: 1 },
        },
      ]),
  },
  {
    id: "sl-3",
    label: "ties, ally, squadron, affiliation and commander",
    source: "pricing cases d-iii, f, k-i; LB-38, LB-39",
    run: () => {
      const document = build(TIES_UNITS, [], TIES_LIST);
      const half = document.choices.find(
        (choice) => choice.unit_option_id === 277,
      );
      return [
        ...unitProblems(document.units, TIES_UNIT_COLUMNS),
        ...(document.commander_unit_id === "csm-champion"
          ? []
          : [`commander_unit_id ${document.commander_unit_id}`]),
        ...(half?.half === "a" && half.unit_id === "blood-claws"
          ? []
          : ["option 277 not on half a under blood-claws"]),
      ];
    },
  },
  {
    id: "sl-4",
    label: "round trip of sl-1 to sl-3 with no redirects",
    source: "brief",
    run: () => [
      ...roundTrip("sl-1", KINDS_UNITS, listOf(3)),
      ...roundTrip("sl-2", ZERO_COUNT_UNITS, listOf(3), [
        { ...ZERO_COUNT_UNITS[0], models: { 3: 1 } },
      ]),
      ...roundTrip("sl-3", TIES_UNITS, TIES_LIST),
    ],
  },
  {
    id: "sl-5",
    label: "an option redirected 87 to 90",
    source: "LB-2",
    run: () => {
      const result = read(build([withOption]), [
        redirect("unit_options", 87, 90),
      ]);
      return [
        ...differences(
          result.units,
          [
            {
              ...withOption,
              options: [{ unitOptionId: 90 }, { unitOptionId: 269 }],
            },
          ],
          "units",
        ),
        ...(result.updated.has("with-option") ? [] : ["unit not in updated"]),
        ...(result.gone.length > 0 ? ["gone not empty"] : []),
      ];
    },
  },
  {
    id: "sl-6",
    label: "an entry redirected 21 to 30 to 31",
    source: "LB-2",
    run: () => {
      const result = read(build(pricingUnits("b")), [
        redirect("army_list_entries", 21, 30),
        redirect("army_list_entries", 30, 31),
      ]);
      return [
        ...(result.units[0]?.entryId === 31
          ? []
          : [`entry ${result.units[0]?.entryId}`]),
        ...(result.updated.has("predator") ? [] : ["unit not in updated"]),
      ];
    },
  },
  {
    id: "sl-7",
    label: "a chain 40 to 41 to 40",
    source: "brief",
    run: () => {
      const result = read(build([unit("looped", 5, 40)]), [
        redirect("army_list_entries", 40, 41, "first"),
        redirect("army_list_entries", 41, 40, "second"),
      ]);
      return [
        ...(result.units.length > 0 ? ["unit not gone"] : []),
        ...(result.gone.length === 1 && result.gone[0].reason === "second"
          ? []
          : [`gone ${JSON.stringify(result.gone.map((row) => row.reason))}`]),
        ...(result.updated.size > 0 ? ["updated not empty"] : []),
      ];
    },
  },
  {
    id: "sl-8",
    label: "an option redirected 87 to nothing",
    source: "LB-42, LB-43",
    run: () => {
      const result = withdrawn();
      return [
        ...differences(
          result.units,
          [{ ...withOption, options: [{ unitOptionId: 269 }] }],
          "units",
        ),
        ...(result.gone.length === 1 &&
        result.gone[0].reason === "withdrawn" &&
        result.gone[0].unitId === "with-option" &&
        choiceOf(result.gone[0])?.unit_option_id === 87
          ? []
          : ["expected one gone option, reason withdrawn"]),
      ];
    },
  },
  {
    id: "sl-9",
    label: "an entry redirected to nothing",
    source: "LB-42, LB-43",
    run: () => {
      const result = entryGone();
      const rows = result.gone.filter((row) => row.unitId === "with-option");
      return [
        ...differences(result.units, pricingUnits("b"), "units"),
        ...(rows.length === 4 && result.gone.length === 4
          ? []
          : [`expected the unit and its 3 choices gone, got ${rows.length}`]),
        ...(rows.filter((row) => row.choiceId === undefined).length === 1 &&
        rows.find((row) => row.choiceId === undefined)?.reason === "deleted"
          ? []
          : ["expected one gone unit row, reason deleted"]),
      ];
    },
  },
  {
    id: "sl-10",
    label: "a vehicle card redirected to nothing",
    source: "LB-42, LB-43",
    run: () => {
      const units = pricingUnits("q-i");
      const result = read(build(units), [
        redirect("vehicle_cards", 2, null, "deleted"),
      ]);
      return [
        ...differences(
          result.units,
          units.map((taken) => ({ ...taken, vehicleCards: undefined })),
          "units",
        ),
        ...differences(
          result.gone.map((row) => [choiceOf(row)?.kind, row.reason]),
          [
            ["vehicle_card", "deleted"],
            ["vehicle_card_row", undefined],
          ],
          "gone",
        ),
        ...(choiceOf(result.gone[1])?.parent_id === result.gone[0]?.choiceId
          ? []
          : ["the gone row is not under the gone card"]),
      ];
    },
  },
  {
    id: "sl-11",
    label: "sl-8 saved again",
    source: "LB-130",
    run: () => {
      const result = withdrawn();
      const document = build(result.units, result.gone);
      const written = document.choices.filter(
        (choice) => choice.unit_option_id === 87,
      );
      return [
        ...(written.length === 1 ? [] : [`${written.length} rows for 87`]),
        ...differences(written[0], result.gone[0]?.row, "gone option"),
        ...(written[0]?.unit_id === "with-option" ? [] : ["wrong unit"]),
        ...(document.choices.length === 3
          ? []
          : [`expected 3 choices, got ${document.choices.length}`]),
      ];
    },
  },
  {
    id: "sl-12",
    label: "sl-9 saved again",
    source: "LB-130",
    run: () => {
      const result = entryGone();
      const document = build(result.units, result.gone);
      const rows = result.gone.map((row) => row.row);
      return [
        ...differences(
          document.units.filter((row) => row.id === "with-option"),
          rows.filter((row) => !("unit_id" in row)),
          "gone unit",
        ),
        ...differences(
          document.choices.filter((row) => row.unit_id === "with-option"),
          rows.filter((row) => "unit_id" in row),
          "gone choices",
        ),
        ...(document.units.length === 2
          ? []
          : [`expected 2 units, got ${document.units.length}`]),
      ];
    },
  },
  {
    id: "sl-13",
    label: "two items of one id take their lines in order",
    source: "pricing case d-ii",
    run: () => {
      const base = pricingUnits("d-ii")[0];
      const taken: UnitTaken = {
        ...base,
        items: [...base.items, { ...base.items[0], holders: 2 }],
      };
      const item = (amount: number, quantity: number): PriceLine => ({
        key: "item",
        amount,
        quantity,
        rows: [{ table: "wargear_items", id: 79 }],
      });
      const prices = choicePrices(
        taken,
        price(taken.key, 135, [item(45, 1), item(90, 2)]),
        stubCatalogue(5, [taken]),
      );
      return differences(prices, [0, 0, 0, 45, 90], "prices");
    },
  },
  {
    id: "sl-14",
    label: "price notes",
    source: "LB-3",
    run: () => {
      const units = [
        unit("dearer", 5, 21),
        unit("same", 5, 21),
        unit("new", 5, 21),
      ];
      const notes = priceNotes(
        units,
        {
          units: [price("dearer", 110), price("same", 105), price("new", 60)],
          total: 275,
          complete: true,
        },
        new Map([
          ["dearer", { total: 105 }],
          ["same", { total: 105 }],
        ]),
      );
      return differences(
        notes,
        [{ unitKey: "dearer", was: 105, now: 110 }],
        "notes",
      );
    },
  },
  {
    id: "sl-15",
    label: "a choice whose option is not in the catalogue",
    source: "LB-2",
    run: () => {
      const result = missingOption();
      return [
        ...differences(
          result.units,
          [{ ...withOption, options: [{ unitOptionId: 269 }] }],
          "units",
        ),
        ...differences(
          result.gone.map((row) => [
            choiceOf(row)?.unit_option_id,
            row.unitId,
            row.reason,
          ]),
          [[87, "with-option", undefined]],
          "gone",
        ),
      ];
    },
  },
  {
    id: "sl-16",
    label: "sl-15 saved again",
    source: "LB-130",
    run: () => {
      const result = missingOption();
      const document = build(result.units, result.gone);
      const written = document.choices.filter(
        (choice) => choice.unit_option_id === 87,
      );
      return [
        ...(written.length === 1 ? [] : [`${written.length} rows for 87`]),
        ...differences(written[0], result.gone[0]?.row, "gone option"),
      ];
    },
  },
  {
    id: "sl-17",
    label: "a fitted row gone under a card that stays, saved again",
    source: "LB-130, pricing case q-i",
    run: () => {
      const result = read(build(pricingUnits("q-i")), [
        redirect("datafax_weapons", 5, null, "deleted"),
      ]);
      const row = result.gone.find(
        (gone) => choiceOf(gone)?.kind === "vehicle_card_row",
      );
      const document = build(result.units, result.gone);
      const card = document.choices.find(
        (choice) => choice.kind === "vehicle_card",
      );
      const written = document.choices.filter(
        (choice) => choice.kind === "vehicle_card_row",
      );
      const withoutCard = build(
        result.units.map((taken) => ({ ...taken, vehicleCards: undefined })),
        result.gone,
      );
      return [
        ...(row?.choiceId !== undefined && row.parentCard === 2
          ? []
          : ["expected the gone row to name card 2"]),
        ...(written.length === 1 && written[0].parent_id === card?.id
          ? []
          : ["expected the gone row under the card's new id"]),
        ...(withoutCard.choices.some(
          (choice) => choice.kind === "vehicle_card_row",
        )
          ? ["expected the gone row dropped with its card"]
          : []),
      ];
    },
  },
  {
    id: "sl-18",
    label: "a gone unit's ties to a unit since removed",
    source: "LB-130; saved_list_units foreign keys",
    run: () => {
      const tied = unit("tied", 11, 108, {
        attachedTo: { unitKey: "removed", mode: "leads" },
        transportFor: "kept",
      });
      const result = read(
        build([tied, unit("removed", 11, 107), unit("kept", 11, 106)]),
        [redirect("army_list_entries", 108, null, "deleted")],
      );
      const document = build(
        result.units.filter((taken) => taken.key !== "removed"),
        result.gone,
      );
      const row = document.units.find((saved) => saved.id === "tied");
      return differences(
        [row?.attached_to, row?.attach_mode, row?.transport_for],
        [null, null, "kept"],
        "ties",
      );
    },
  },
  {
    id: "sl-32",
    label: "a unit's ties to a gone unit since removed",
    source: "saved_list_units foreign keys",
    run: () => {
      const leader = unit("leader", 11, 106, {
        attachedTo: { unitKey: "removed", mode: "leads", half: "a" },
      });
      const bike = unit("bike", 11, 107, { mountFor: "removed" });
      const rhino = unit("rhino", 11, 109, { transportFor: "removed" });
      const result = read(
        build([unit("removed", 11, 108), leader, bike, rhino]),
        [redirect("army_list_entries", 108, null, "deleted")],
      );
      const rows = (gone: GoneRow[]) =>
        build(result.units, gone).units.map((saved) => [
          saved.id,
          saved.attached_to,
          saved.attach_mode,
          saved.attach_half,
          saved.mount_for,
          saved.transport_for,
        ]);
      return [
        ...differences(
          rows(result.gone),
          [
            ["leader", "removed", "leads", "a", null, null],
            ["bike", null, null, null, "removed", null],
            ["rhino", null, null, null, null, "removed"],
            ["removed", null, null, null, null, null],
          ],
          "kept",
        ),
        ...differences(
          rows([]),
          [
            ["leader", null, null, null, null, null],
            ["bike", null, null, null, null, null],
            ["rhino", null, null, null, null, null],
          ],
          "removed",
        ),
      ];
    },
  },
  {
    id: "sl-33",
    label:
      "the other lists a saved list's units name, whether or not an ally row names them",
    source: "LB-18",
    run: () => {
      const lists = [11, 12, 13, 14, 15, 16].map((id) => ({ id }));
      const naming = (...ids: number[]) =>
        ids.map((army_list_id) => ({ army_list_id }));
      return [
        ...differences(
          alliedLists(11, naming(11, 12, 12, 13, 14, 15, 99), lists),
          [12, 13, 14, 15],
          "named",
        ),
        ...differences(alliedLists(11, naming(11), lists), [], "own"),
        ...differences(
          alliedLists(11, naming(12, 13, 15), lists),
          [12, 13, 15],
          "no allies",
        ),
      ];
    },
  },
  {
    id: "sl-19",
    label:
      "a profile's models saved by set, the default included, and read back",
    source: "LB-182; pass 2b-iii-a",
    run: () => {
      const catalogues = new Map([[11, setCatalogue([0, 1, 2])]]);
      const document = toSaveDocument(
        listOf(11),
        [inSets],
        [],
        pricesOf([inSets]),
        catalogues,
        nameOf,
      );
      const checked = checkAgainstCatalogue(read(document).rows, catalogues);
      return [
        ...differences(
          document.choices
            .filter((choice) => choice.kind === "profile_count")
            .map((choice) => [
              choice.unit_profile_id,
              choice.models,
              choice.alternative,
            ]),
          [
            [139, 5, 0],
            [139, 1, 1],
            [139, 4, 2],
          ],
          "rows",
        ),
        ...differences(checked.units, [inSets], "units"),
        ...differences(checked.updated, [], "updated"),
      ];
    },
  },
  {
    id: "sl-20",
    label:
      "a saved set its profile no longer holds is read as the default, and the unit marked",
    source: "LB-185; pass 2b-iii-a",
    run: () => {
      const document = toSaveDocument(
        listOf(11),
        [inSets],
        [],
        pricesOf([inSets]),
        new Map([[11, setCatalogue([0, 1, 2])]]),
        nameOf,
      );
      const checked = checkAgainstCatalogue(
        read(document).rows,
        new Map([[11, setCatalogue([0, 1])]]),
      );
      return [
        ...differences(
          checked.units,
          [
            {
              ...inSets,
              sets: [{ profileId: 139, alternative: 1, models: 1 }],
            },
          ],
          "units",
        ),
        ...differences(checked.updated, ["in-sets"], "updated"),
      ];
    },
  },
  {
    id: "sl-21",
    label: "a weapon put down is saved as its own kind and read back",
    source: "LB-183; pass 2b-iii-b",
    run: () => {
      const document = putDownDocument();
      const rows = document.choices.filter(
        (choice) => choice.kind === "weapon_put_down",
      );
      const checked = checkAgainstCatalogue(
        read(document).rows,
        new Map([[11, putDownCatalogue([13900, 13901])]]),
      );
      return [
        ...differences(
          rows.map((choice) => [
            choice.unit_profile_weapon_id,
            choice.via_unit_option_id,
            choice.unit_profile_id,
            choice.models,
            choice.holders,
            choice.snapshot,
          ]),
          [
            [
              13900,
              1,
              null,
              null,
              null,
              { name: "unit_profile_weapons 13900", price: 0 },
            ],
          ],
          "rows",
        ),
        ...differences(read(document).units, [putDownUnit], "read"),
        ...differences(checked.units, [putDownUnit], "checked"),
        ...differences(checked.gone, [], "gone"),
      ];
    },
  },
  {
    id: "sl-22",
    label:
      "a weapon row put down follows its redirect, and is gone where the row has gone",
    source: "LB-184; pass 2b-iii-b",
    run: () => {
      const moved = read(putDownDocument(), [
        redirect("unit_profile_weapons", 13900, 13901),
      ]);
      const deleted = read(putDownDocument(), [
        redirect("unit_profile_weapons", 13900, null, "deleted"),
      ]);
      const missing = checkAgainstCatalogue(
        read(putDownDocument()).rows,
        new Map([[11, putDownCatalogue([13901])]]),
      );
      const without = { ...putDownUnit, putDown: undefined };
      return [
        ...differences(
          moved.units[0]?.putDown,
          [{ rowId: 13901, viaOptionId: 1 }],
          "moved",
        ),
        ...differences([...moved.updated], ["put-down"], "moved: updated"),
        ...differences(deleted.units, [without], "deleted"),
        ...differences(
          deleted.gone.map((row) => choiceOf(row)?.kind),
          ["weapon_put_down"],
          "deleted: gone",
        ),
        ...differences(missing.units, [without], "missing"),
        ...differences(
          missing.gone.map((row) => choiceOf(row)?.unit_profile_weapon_id),
          [13900],
          "missing: gone",
        ),
      ];
    },
  },
  {
    id: "sl-23",
    label:
      "datafax picks taken twice, fitted in addition and holding a load read back as saved",
    source: "code brief part 4c-i, case 8; LB-205, LB-206, LB-207",
    run: () =>
      roundTrip(
        "picks",
        [
          unit("dreadnought", 5, 230, {
            datafaxWeapons: [{ rowId: 14 }, { rowId: 14 }],
          }),
          unit("eldar", 5, 300, {
            datafaxWeapons: [
              { rowId: 70 },
              { rowId: 63, fitted: "in_addition" },
            ],
          }),
          unit("russ", 5, 203, {
            datafaxWeapons: [{ rowId: 30, ammunitionId: 19 }],
          }),
        ],
        listOf(5),
      ),
  },
  {
    id: "sl-24",
    label:
      "a card fitted by location saves a row for each location under it, and reads back",
    source: "LB-245 · Later; code brief part 4c-iii-b-ii",
    run: () => {
      const document = build([webbed]);
      const card = document.choices.find(
        (choice) => choice.kind === "vehicle_card",
      );
      const checked = checkAgainstCatalogue(
        read(document).rows,
        new Map([[13, webCatalogue([47, 48, 49, 50])]]),
      );
      return [
        ...differences(
          [card?.vehicle_card_id, card?.fitted_count, card?.parent_id],
          [29, null, null],
          "card",
        ),
        ...differences(
          document.choices
            .filter((choice) => choice.kind === "vehicle_card_row")
            .map((choice) => [
              choice.parent_id === card?.id,
              choice.datafax_location_id,
              choice.datafax_weapon_id,
              choice.weapons,
              choice.snapshot,
            ]),
          [
            [true, 47, null, null, { name: "datafax_locations 47", price: 0 }],
            [true, 50, null, null, { name: "datafax_locations 50", price: 0 }],
          ],
          "rows",
        ),
        ...differences(read(document).units, [webbed], "read"),
        ...differences(checked.units, [webbed], "checked"),
        ...differences(checked.gone, [], "gone"),
      ];
    },
  },
  {
    id: "sl-25",
    label:
      "a fitted location gone is carried under its card, which keeps the rest",
    source: "LB-245 · Later; LB-42; code brief part 4c-iii-b-ii, default 5",
    run: () => {
      const kept = [
        { ...webbed, vehicleCards: [{ cardId: 29, locations: [47] }] },
      ];
      const deleted = read(build([webbed]), [
        redirect("datafax_locations", 50, null, "deleted"),
      ]);
      const moved = read(build([webbed]), [
        redirect("datafax_locations", 50, 48),
      ]);
      const missing = checkAgainstCatalogue(
        read(build([webbed])).rows,
        new Map([[13, webCatalogue([47])]]),
      );
      const gone = (rows: GoneRow[]) =>
        rows.map((row) => [
          choiceOf(row)?.datafax_location_id,
          row.choiceId === undefined ? undefined : row.parentCard,
          row.reason,
        ]);
      return [
        ...differences(deleted.units, kept, "deleted"),
        ...differences(gone(deleted.gone), [[50, 29, "deleted"]], "deleted"),
        ...differences(
          moved.units[0]?.vehicleCards,
          [{ cardId: 29, locations: [47, 48] }],
          "moved",
        ),
        ...differences([...moved.updated], ["dreadnought"], "moved: updated"),
        ...differences(missing.units, kept, "missing"),
        ...differences(gone(missing.gone), [[50, 29, undefined]], "missing"),
      ];
    },
  },
  {
    id: "sl-26",
    label:
      "a card's weapon rows and another's locations each read back to their own field",
    source: "LB-245 · Later; pricing case q-i",
    run: () => roundTrip("rows", [...pricingUnits("q-i"), webbed], listOf(5)),
  },
  {
    id: "sl-27",
    label:
      "a unit's given name is saved and read back, and a unit without one saves none",
    source: "LB-277; pricing case q-i",
    run: () => {
      const [first, ...rest] = pricingUnits("q-i");
      return roundTrip(
        "named",
        [{ ...first, givenName: "Red Maw" }, ...rest],
        listOf(5),
      );
    },
  },
  {
    id: "sl-28",
    label:
      "a leader's battle pack is saved and read back, and a tie without one saves none",
    source: "LB-269; pricing case q-i",
    run: () => {
      const [first, ...rest] = pricingUnits("q-i");
      const second = { ...first, key: "pack" };
      const split = { ...second, split: true };
      return [
        ...roundTrip(
          "second battle pack",
          [
            {
              ...first,
              attachedTo: { unitKey: second.key, mode: "leads", half: "b" },
            },
            split,
            ...rest,
          ],
          listOf(5),
        ),
        ...roundTrip(
          "whole",
          [
            { ...first, attachedTo: { unitKey: second.key, mode: "leads" } },
            second,
            ...rest,
          ],
          listOf(5),
        ),
      ];
    },
  },
  {
    id: "sl-29",
    label:
      "the three fields of the evaluation are saved, and stay empty where none is given; the mute is no part of a free list's document, and is read as the list's row holds it",
    source: "LB-129, LB-291 · Later (2), LB-319",
    run: () => {
      const units = pricingUnits("q-i");
      const document = toSaveDocument(
        { ...listOf(5), mode: "free", warningsMuted: true },
        units,
        [],
        pricesOf(units),
        stubCatalogues(units),
        nameOf,
        { at: "2026-12-22T11:00:00.000Z", total: 803, breaches: 3 },
      );
      const fields = (saved: SaveDocument) => [
        saved.evaluated_at,
        saved.evaluated_total,
        saved.breach_count,
      ];
      return [
        ...differences(
          fields(document),
          ["2026-12-22T11:00:00.000Z", 803, 3],
          "given",
        ),
        ...differences(fields(build(units)), [null, null, null], "none"),
        ...differences("warnings_muted" in document, false, "no mute"),
        ...differences(
          read(document, [], true).list.warningsMuted,
          true,
          "read as held",
        ),
        ...differences(read(document).list.warningsMuted, false, "or not"),
      ];
    },
  },
  {
    id: "sl-30",
    label:
      "a shared list reads as its owner's does, with the token for its id; no list reads as none",
    source: "LB-125, LB-295",
    run: () => {
      const units = pricingUnits("q-i");
      const document = build(units, [], listOf(5, units[0]?.key ?? null));
      const { id, units: rows, choices, ...list } = document;
      const token = newShareToken();
      const shared = rowsFromShared(
        JSON.parse(
          JSON.stringify({
            list: { ...list, warnings_muted: false },
            units: rows,
            choices,
            saved_at: "2026-12-22T16:58:50.280707+00:00",
          }),
        ),
        token,
      );
      if (!shared) return ["the shared list was not read"];
      const own = read(document);
      const visitor = fromSavedRows(shared.rows, []);
      return [
        ...differences(visitor.units, own.units, "units"),
        ...differences(visitor.list, { ...own.list, id: token }, "list"),
        ...differences(id === visitor.list.id, false, "the list's id"),
        ...differences(
          shared.savedAt,
          "2026-12-22T16:58:50.280707+00:00",
          "saved",
        ),
        ...differences(rowsFromShared(null, token), null, "none"),
      ];
    },
  },
  {
    id: "sl-31",
    label: "a token is 22 characters of base64url, and no two are alike",
    source: "LB-295",
    run: () => {
      const tokens = Array.from({ length: 500 }, newShareToken);
      return [
        ...differences(tokens.every(isShareToken), true, "form"),
        ...differences(new Set(tokens).size, 500, "alike"),
        ...[
          "",
          "short",
          `${tokens[0]}x`,
          `${tokens[0]}\n`,
          "+".repeat(22),
        ].flatMap((text) =>
          differences(isShareToken(text), false, JSON.stringify(text)),
        ),
      ];
    },
  },
  {
    id: "sl-34",
    label:
      "the list's name, points limit and magazine settings are saved as the list holds them, and read back",
    source: "LB-302",
    run: () => {
      const units = pricingUnits("q-i");
      const list = {
        ...listOf(5),
        name: "Test 9",
        pointsLimit: 2000,
        includeWhiteDwarf: true,
        includeCitadelJournal: true,
      };
      const document = build(units, [], list);
      const details = (saved: SaveDocument) => [
        saved.name,
        saved.points_limit,
        saved.include_white_dwarf,
        saved.include_citadel_journal,
      ];
      return [
        ...differences(details(document), ["Test 9", 2000, true, true], "set"),
        ...differences(
          details(build(units)),
          ["Case", 1500, false, false],
          "as held",
        ),
        ...differences(read(document).list, list, "read back"),
      ];
    },
  },
  {
    id: "sl-35",
    label:
      "a strict list's document clears the mute, whatever the list holds; a free list's says nothing of it, and each saves its mode",
    source: "LB-319; pricing case q-i",
    run: () => {
      const units = pricingUnits("q-i");
      const saved = (mode: SavedList["mode"], warningsMuted: boolean) => {
        const document = build(units, [], {
          ...listOf(5),
          mode,
          warningsMuted,
        });
        return [
          document.mode,
          "warnings_muted" in document ? document.warnings_muted : "none",
        ];
      };
      return [
        ...differences(saved("strict", false), ["strict", false], "strict"),
        ...differences(
          saved("strict", true),
          ["strict", false],
          "strict, held muted",
        ),
        ...differences(saved("free", false), ["free", "none"], "free"),
        ...differences(saved("free", true), ["free", "none"], "free, muted"),
      ];
    },
  },
];
