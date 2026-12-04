import { ItemWords } from "@/components/ItemWords";
import { OptionSentence } from "@/components/OptionSentence";
import type { Catalogue } from "@/lib/catalogue";
import { itemName, wordedItem } from "@/lib/item-words";
import {
  type BandGroup,
  MUST_TAKE_ONE_OF,
  bandGroups,
  choiceName,
  countFields,
  countLines,
  inPanelOrder,
  listChoicesToMake,
  listTotal,
  modelsLine,
  offeredLines,
  optionMost,
  optionPanel,
  orderForSaving,
  priceLabel,
  reconcileOptions,
  stepCount,
  stepOption,
  summaryLine,
  takeOption,
  takenLines,
  toMakeLine,
  unitToAdd,
  withCount,
} from "@/lib/list-editor";
import { equipmentOption, optionName } from "@/lib/option-words";
import { formatAllowance, formatPoints } from "@/lib/points";
import { type UnitTaken, priceList } from "@/lib/pricing";
import { type GoneRow, type SavedList, toSaveDocument } from "@/lib/saved-list";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

export type ListEditorCase = {
  id: string;
  label: string;
  source: string;
  run: () => string[];
};

const SOURCE = "code brief part 4a, list 1 rows read 2 December 2026";

const COMMAND = 1;
const BATTLE_LINE = 2;
const SUPPORT = 3;

type ProfileRow = [
  id: number,
  name: string,
  min: number | null,
  max: number | null,
  alternative?: number,
];

const profiles = (rows: ProfileRow[]) =>
  rows.map(([id, name, models_min, models_max, alternative = 0], position) => ({
    id,
    name,
    position,
    alternative,
    models_min,
    models_max,
    points: null,
  }));

const entry = (
  id: number,
  unit_category_id: number,
  position: number,
  points_basis_id: number | null,
  points: number | null,
  rest: object = {},
) => ({
  id,
  unit_id: id,
  unit_category_id,
  position,
  points_basis_id,
  points,
  allowance_min: 0,
  allowance_max: null,
  squadron_max: null,
  profile_reference_only: false,
  ...rest,
});

const unitRow = (
  id: number,
  name: string,
  unit_profiles: ReturnType<typeof profiles>,
  rest: object = {},
) => ({ id, name, source: null, datafaxes: null, unit_profiles, ...rest });

const grade = (
  id: number,
  entryId: number,
  profileId: number,
  points: number,
) => ({
  id,
  army_list_entry_id: entryId,
  unit_profile_id: profileId,
  unit_option_id: null,
  points,
  points_percent: null,
  points_basis_id: null,
});

const catalogue = {
  list: { id: 1 },
  bands: [
    { id: COMMAND, category: "Command", position: 1 },
    { id: BATTLE_LINE, category: "Battle Line", position: 2 },
    { id: SUPPORT, category: "Support", position: 3 },
  ],
  entries: [
    entry(193, COMMAND, 1, null, null, { allowance_max: 1 }),
    entry(194, COMMAND, 2, 1, 60),
    entry(196, COMMAND, 3, null, null),
    entry(205, COMMAND, 4, 1, 105, { allowance_max: 1 }),
    entry(208, COMMAND, 5, 5, 25, { allowance_max: 1 }),
    entry(1, BATTLE_LINE, 6, 1, 100),
    entry(203, BATTLE_LINE, 7, 4, null),
    entry(204, BATTLE_LINE, 8, 4, null, { squadron_max: 3 }),
    entry(418, BATTLE_LINE, 9, 1, 85, { allowance_max: 2 }),
    entry(213, SUPPORT, 10, 1, 0, { profile_reference_only: true }),
  ],
  units: [
    unitRow(
      193,
      "Command HQ",
      profiles([
        [196, "Colonel", 1, 1, 0],
        [197, "Captain", 1, 1, 1],
        [198, "Guardsman", 4, 4, -1],
      ]),
    ),
    unitRow(
      194,
      "Command Squad",
      profiles([
        [199, "Lieutenant", 1, 1],
        [200, "Guardsman", 4, 4],
      ]),
    ),
    unitRow(
      196,
      "Primaris Psyker",
      profiles([
        [204, "Primaris Psyker", 1, 1, 0],
        [205, "Champion", 1, 1, 1],
        [206, "Master", 1, 1, 2],
        [207, "Lord", 1, 1, 3],
      ]),
    ),
    unitRow(
      205,
      "Lord Commander Solar Macharius",
      profiles([[217, "Macharius", 1, 1]]),
    ),
    unitRow(208, "Captain Al'Rahem", profiles([[220, "Al'Rahem", 1, 1]])),
    unitRow(
      1,
      "Imperial Guard Squad",
      profiles([
        [1, "Sergeant", 1, 1],
        [2, "Guardsman", 9, 9],
      ]),
    ),
    unitRow(203, "Leman Russ Battle Tank", [], {
      datafaxes: { id: 203, points: 205, motive_type_id: 1 },
    }),
    unitRow(204, "Sentinel", profiles([[183, "Sentinel", 1, 1]]), {
      datafaxes: { id: 204, points: 75, motive_type_id: 4 },
    }),
    unitRow(
      418,
      "Demolition Team",
      profiles([
        [383, "Sergeant", 1, 1],
        [384, "Trooper", 1, 1],
      ]),
      { source: "Citadel Journal 26, p5" },
    ),
    unitRow(213, "Vehicle Crew", profiles([[186, "Guardsman", 1, null]])),
  ],
  entryOptions: [
    grade(1, 193, 196, 100),
    grade(2, 193, 197, 75),
    grade(3, 196, 204, 32),
    grade(4, 196, 205, 69),
    grade(5, 196, 206, 110),
    grade(6, 196, 207, 157),
  ],
  unitOptions: [],
  items: [],
  datafaxWeapons: [],
  wargearCards: [],
  vehicleCards: [],
  requirements: [],
} as unknown as Catalogue;

const madeUp = {
  list: { id: 99 },
  bands: [{ id: 9, category: "Squads", position: 1 }],
  entries: [
    entry(901, 9, 1, 2, 10),
    entry(902, 9, 2, 2, 10),
    entry(903, 9, 3, 2, 10),
  ],
  units: [
    unitRow(901, "Counted", profiles([[9011, "Trooper", 5, 10]])),
    unitRow(902, "Open", profiles([[9021, "Trooper", 1, null]])),
    unitRow(
      903,
      "Led",
      profiles([
        [9031, "Leader", 1, 1],
        [9032, "Trooper", 0, 4],
      ]),
    ),
  ],
  entryOptions: [],
  unitOptions: [],
  items: [],
  datafaxWeapons: [],
  wargearCards: [],
  vehicleCards: [],
  requirements: [],
} as unknown as Catalogue;

const catalogues = new Map([[1, catalogue]]);
const madeUpCatalogues = new Map([[99, madeUp]]);

const listOf = (rest: Partial<SavedList> = {}): SavedList => ({
  id: "list",
  armyListId: 1,
  name: "Cadian 600",
  pointsLimit: 600,
  mode: "free",
  warningsMuted: false,
  includeWhiteDwarf: true,
  includeCitadelJournal: false,
  variantId: null,
  commanderUnitKey: null,
  ...rest,
});

const list = listOf();

const expect = (
  problems: string[],
  what: string,
  got: unknown,
  want: unknown,
) => {
  const [g, w] = [JSON.stringify(got), JSON.stringify(want)];
  if (g !== w) {
    problems.push(`${what}: got ${g}, expected ${w}`);
  }
};

function add(entryId: number, key: string, gradeId?: number): UnitTaken {
  const unit = unitToAdd(catalogues, list, entryId, gradeId, key);
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

const priceOf = (units: UnitTaken[], key: string, from = catalogues) =>
  priceLabel(
    priceList(from, units).units.find((price) => price.unitKey === key),
  );

const goneUnit = (unitId: string, band: string, total: number): GoneRow =>
  ({
    unitId,
    snapshot: { name: "Griffon", band, total },
    row: { id: unitId },
  }) as unknown as GoneRow;

const goneChoice = (unitId: string, choiceId: string, price: number): GoneRow =>
  ({
    unitId,
    choiceId,
    snapshot: { name: "Choice", price },
    row: { id: choiceId, unit_id: unitId, parent_id: null },
  }) as unknown as GoneRow;

const groupsOf = (units: UnitTaken[], gone: GoneRow[] = [], of = list) =>
  bandGroups(catalogues, of, units, gone, priceList(catalogues, units));

const noteOf = (groups: BandGroup[], name: string) =>
  groups.find((group) => group.name === name)?.note ?? null;

const lineView = (
  lines: ReturnType<typeof offeredLines>,
): (string | null | string[])[][] =>
  lines.map((line) => [
    line.name,
    line.allowance,
    line.grades
      ? line.grades.map((row) => `${row.name} ${row.price}`)
      : (line.price ?? null),
  ]);

function canvasList(): UnitTaken[] {
  return [
    add(193, "hq", 196),
    add(1, "squad"),
    withSentinels(2),
    add(203, "russ"),
  ];
}

function withSentinels(vehicles: number): UnitTaken {
  const sentinel = add(204, "sentinel");
  const field = countFields(catalogues, sentinel).find(
    (candidate) => candidate.kind === "vehicles",
  );
  if (!field) {
    throw new Error("the Sentinel has no vehicles field");
  }
  return withCount(sentinel, field, vehicles);
}

const NAMES_SOURCE =
  "code brief part 4b pass 1a, option rows read 3 December 2026";

const optionRow = (id: number, rest: object = {}) => ({
  id,
  name: null,
  weapon_id: null,
  armour_id: null,
  wargear_card_id: null,
  to_unit_profile_id: null,
  unit_option_categories: [],
  ...rest,
});

const named = {
  units: [
    unitRow(
      801,
      "Veteran Sergeant",
      profiles([[811, "Veteran Sergeant", 1, 1]]),
    ),
    unitRow(802, "Drillboss", profiles([[812, "Drillboss", 1, 1]])),
  ],
  weapons: [
    { id: 821, name: "Tarantula" },
    { id: 822, name: "Boltgun" },
  ],
  armour: [{ id: 831, name: "Mesh Armour" }],
  wargearCards: [{ id: 841, name: "Jump Pack", points: null }],
  unitOptions: [
    optionRow(294, { name: "Twin Lascannon", weapon_id: 821 }),
    optionRow(241, { name: "Battle Standard" }),
    optionRow(5, { name: "Chimera" }),
    optionRow(9, { weapon_id: 822 }),
    optionRow(79, { armour_id: 831 }),
    optionRow(39, { wargear_card_id: 841 }),
    optionRow(22, { to_unit_profile_id: 811 }),
    optionRow(466, { to_unit_profile_id: 812 }),
    optionRow(75, {
      unit_option_categories: [{ wargear_category_id: 851, position: 0 }],
    }),
  ],
} as unknown as Catalogue;

const NAMES: [id: string, option: number, what: string, want: string][] = [
  ["LE-13", 294, "Tarantula, stored over its weapon", "Twin Lascannon"],
  ["LE-14", 241, "Command HQ, stored", "Battle Standard"],
  ["LE-15", 5, "Imperial Guard Squad, stored", "Chimera"],
  ["LE-16", 9, "Weirdboy Warphead, weapon", "Boltgun"],
  ["LE-17", 79, "Ogryn Squad, armour", "Mesh Armour"],
  ["LE-18", 39, "Assault Squad, wargear card", "Jump Pack"],
  ["LE-19", 22, "Tactical Squad, profile of another unit", "Veteran Sergeant"],
  ["LE-20", 466, "Stormboyz Korps, profile of another unit", "Drillboss"],
  ["LE-21", 75, "Rough Rider Squad, a section and no grant", ""],
];

const optionNameCases: ListEditorCase[] = NAMES.map(
  ([id, optionId, what, want]) => ({
    id,
    label: `Option ${optionId} is named (${what})`,
    source: NAMES_SOURCE,
    run: () => {
      const problems: string[] = [];
      const option = named.unitOptions.find((each) => each.id === optionId);
      if (!option) {
        return [`the fixture holds no option ${optionId}`];
      }
      expect(problems, "name", optionName(named, option), want);
      return problems;
    },
  }),
);

const ITEMS_SOURCE =
  "code brief part 4b pass 2a, item rows read 4 December 2026; ids other than the items' and the Targeter's are made up";

const itemRow = (id: number, rest: object = {}) => ({
  id,
  restriction: null,
  weapon_id: null,
  armour_id: null,
  unit_id: null,
  special_rule_id: null,
  ...rest,
});

const partRow = (
  id: number,
  wargear_item_id: number,
  position: number,
  rest: object,
) => ({
  id,
  wargear_item_id,
  position,
  quantity: 1,
  weapon_id: null,
  armour_id: null,
  wargear_card_id: null,
  ...rest,
});

const worded = {
  weapons: [
    { id: 861, name: "Power Fist" },
    { id: 862, name: "Cyclone Missile Launcher" },
    { id: 863, name: "Chain-Axe" },
    { id: 864, name: "Power Maul" },
    { id: 865, name: "Storm Bolter" },
    { id: 866, name: "Death Spinner Monofilament Gun" },
    { id: 867, name: "Missile Launcher" },
  ],
  armour: [
    { id: 871, name: "Flak Armour" },
    { id: 872, name: "Terminator Armour" },
    { id: 873, name: "Suppression Shield" },
  ],
  wargearCards: [{ id: 8, name: "Targeter", points: null }],
  specialRules: [
    { id: 881, name: "Crazed" },
    { id: 882, name: "Warp Spider Jump Generator" },
    { id: 883, name: "Dark Reaper Range Finder" },
  ],
  items: [
    itemRow(62, { weapon_id: 861 }),
    itemRow(1, { armour_id: 871 }),
    itemRow(379, { special_rule_id: 881, restriction: "Not Ratlings" }),
    itemRow(80, {
      weapon_id: 862,
      restriction: "Carried as well as the Storm Bolter",
    }),
    itemRow(258, { weapon_id: 863, restriction: "World Eaters only" }),
    itemRow(184, { weapon_id: 864 }),
    itemRow(103, { armour_id: 872 }),
    itemRow(457, { special_rule_id: 882 }),
    itemRow(454, {
      special_rule_id: 883,
      restriction: "Frag and Krak missiles",
    }),
  ],
  itemComponents: [
    partRow(891, 184, 0, { armour_id: 873 }),
    partRow(892, 103, 0, { weapon_id: 865 }),
    partRow(893, 103, 1, { wargear_card_id: 8 }),
    partRow(894, 103, 2, { weapon_id: 861 }),
    partRow(895, 457, 0, { weapon_id: 866, quantity: 2 }),
    partRow(896, 454, 0, { weapon_id: 867 }),
  ],
} as unknown as Catalogue;

const ITEMS: [
  id: string,
  item: number,
  what: string,
  name: string,
  bracket: string | null,
][] = [
  ["LE-41", 62, "Assault Weapons, list 5", "Power Fist", null],
  ["LE-42", 1, "Armour, list 3", "Flak Armour", null],
  ["LE-43", 379, "Veteran Abilities, list 1", "Crazed", "(Not Ratlings)"],
  [
    "LE-44",
    80,
    "Terminator Heavy Weapons, list 5",
    "Cyclone Missile Launcher",
    "(Carried as well as the Storm Bolter)",
  ],
  [
    "LE-45",
    258,
    "Assault Weapons, list 11",
    "Chain-Axe",
    "(World Eaters only)",
  ],
  [
    "LE-46",
    184,
    "Adeptus Arbites Assault Weapons, list 3",
    "Power Maul",
    "(with Suppression Shield)",
  ],
  [
    "LE-47",
    103,
    "Armour, list 5",
    "Terminator Armour",
    "(with Storm Bolter, Targeter and Power Fist)",
  ],
  [
    "LE-48",
    457,
    "Exarch Wargear, list 13",
    "Warp Spider Jump Generator",
    "(with two Death Spinner Monofilament Guns)",
  ],
  [
    "LE-49",
    454,
    "Exarch Wargear, list 13",
    "Dark Reaper Range Finder",
    "(with Missile Launcher; Frag and Krak missiles)",
  ],
];

const bracketOf = (markup: string): string | null => {
  const bracket = /<span class="text-sm">(.*?)<\/span>/.exec(markup);
  return bracket ? bracket[1].replace(/<[^>]*>/g, "") : null;
};

const itemCases: ListEditorCase[] = ITEMS.map(
  ([id, itemId, what, name, bracket]) => ({
    id,
    label: `Item ${itemId} is named (${what})`,
    source: ITEMS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const item = worded.items.find((each) => each.id === itemId);
      if (!item) {
        return [`the fixture holds no item ${itemId}`];
      }
      const markup = renderToStaticMarkup(
        createElement(ItemWords, {
          item: wordedItem(worded, item),
          links: false,
        }),
      );
      expect(problems, "name", itemName(worded, item), name);
      expect(problems, "bracket", bracketOf(markup), bracket);
      expect(problems, "no link", markup.includes("<a "), false);
      return problems;
    },
  }),
);

const OFFER_SOURCE =
  "code brief part 4b pass 1b, rows read 3 December 2026; columns the brief does not give are filled by hand";

const PER_ENTRY = 1;
const PER_MODEL = 2;
const PER_MODEL_UPGRADE = 5;
const PER_MASTERY_LEVEL = 6;

const BASES = [
  { id: PER_ENTRY, name: "Per entry" },
  { id: PER_MODEL, name: "Per model" },
  { id: PER_MODEL_UPGRADE, name: "Per model upgrade" },
  { id: PER_MASTERY_LEVEL, name: "Per Mastery Level" },
];

const offeredOption = (id: number, unit_id: number, rest: object = {}) => ({
  id,
  unit_id,
  name: null,
  note: null,
  restriction: null,
  unit_profile_id: null,
  to_unit_profile_id: null,
  weapon_id: null,
  replaces_weapon_id: null,
  armour_id: null,
  replaces_armour_id: null,
  wargear_card_id: null,
  vehicle_card_id: null,
  granted_unit_id: null,
  models_min: null,
  models_max: null,
  models_per: null,
  whole_unit: false,
  quantity: null,
  grant_mode: null,
  option_group: "wargear",
  alternative: 0,
  optional: true,
  position: id,
  per_half: false,
  affiliation_id: null,
  unit_option_categories: [],
  unit_option_replaced_weapons: [],
  ...rest,
});

const optionPrice = (
  id: number,
  entryId: number,
  optionId: number,
  points: number | null,
  points_basis_id: number | null,
  points_percent: number | null = null,
) => ({
  id,
  army_list_entry_id: entryId,
  unit_profile_id: null,
  unit_option_id: optionId,
  points,
  points_percent,
  points_basis_id,
});

const offerCatalogue = (listId: number, bandId: number, rest: object) =>
  ({
    list: { id: listId },
    bands: [{ id: bandId, category: "Band", position: 1 }],
    entryOptions: [],
    unitOptions: [],
    weapons: [],
    armour: [],
    sections: [],
    items: [],
    datafaxWeapons: [],
    wargearCards: [],
    vehicleCards: [],
    requirements: [],
    pointsBases: BASES,
    ...rest,
  }) as unknown as Catalogue;

const offerCatalogues = new Map([
  [
    7,
    offerCatalogue(7, 70, {
      entries: [entry(41, 70, 1, PER_ENTRY, 113, { mastery_level_max: 4 })],
      units: [unitRow(41, "Ancestor Lord", profiles([[59, "Lord", 1, 1]]))],
      unitOptions: [
        offeredOption(102, 41, {
          name: "Mastery Level",
          option_group: "special",
        }),
      ],
      entryOptions: [optionPrice(19, 41, 102, 25, PER_MASTERY_LEVEL)],
    }),
  ],
  [
    3,
    offerCatalogue(3, 30, {
      entries: [entry(63, 30, 1, PER_ENTRY, 350)],
      units: [
        unitRow(
          63,
          "Grey Knights Terminator Squad",
          profiles([[88, "Grey Knight", 5, 5]]),
        ),
      ],
      unitOptions: [
        offeredOption(116, 63, {
          name: "Teleport",
          option_group: "special",
          whole_unit: true,
        }),
      ],
      entryOptions: [optionPrice(32, 63, 116, null, null, 50)],
    }),
  ],
  [
    12,
    offerCatalogue(12, 120, {
      entries: [
        entry(231, 120, 1, PER_MODEL, 9),
        entry(233, 120, 2, PER_ENTRY, 20, { squadron_max: 3 }),
      ],
      units: [
        unitRow(231, "Servitor Bodyguard", profiles([[244, "Servitor", 1, 5]])),
        unitRow(233, "Tarantula", profiles([[246, "Servitor", 1, 1]])),
      ],
      weapons: [
        { id: 1290, name: "Hand Flamer" },
        { id: 1291, name: "Laspistol" },
        { id: 1292, name: "Plasma Pistol" },
        { id: 1294, name: "Tarantula" },
      ],
      unitOptions: [
        offeredOption(290, 231, { weapon_id: 1290, alternative: 1 }),
        offeredOption(291, 231, { weapon_id: 1291, alternative: 1 }),
        offeredOption(292, 231, { weapon_id: 1292, alternative: 1 }),
        ...(
          [
            [294, "Twin Lascannon"],
            [295, "Multimelta"],
            [296, "Twin Missile Launchers (Super Krak)"],
            [297, "Twin Autocannon"],
            [298, "Twin Heavy Bolters"],
          ] as const
        ).map(([id, name]) =>
          offeredOption(id, 233, {
            name,
            weapon_id: 1294,
            alternative: 1,
            optional: false,
          }),
        ),
      ],
      entryOptions: [
        optionPrice(103, 231, 290, 7, PER_MODEL),
        optionPrice(104, 231, 291, 1, PER_MODEL),
        optionPrice(105, 231, 292, 5, PER_MODEL),
        optionPrice(106, 233, 294, 55, PER_ENTRY),
        optionPrice(107, 233, 295, 65, PER_ENTRY),
        optionPrice(108, 233, 296, 55, PER_ENTRY),
        optionPrice(109, 233, 297, 35, PER_ENTRY),
        optionPrice(110, 233, 298, 30, PER_ENTRY),
      ],
    }),
  ],
  [
    97,
    offerCatalogue(97, 970, {
      entries: [entry(921, 970, 1, PER_MODEL, 10)],
      units: [
        unitRow(
          921,
          "Runs",
          profiles([
            [9211, "Trooper", 5, 10],
            [9212, "Leader", 1, 1],
          ]),
        ),
      ],
      weapons: [{ id: 9821, name: "Axe" }],
      unitOptions: [
        offeredOption(9201, 921, { weapon_id: 9821, unit_profile_id: 9211 }),
        offeredOption(9202, 921, { weapon_id: 9821, unit_profile_id: 9211 }),
        offeredOption(9203, 921, {
          weapon_id: 9821,
          unit_profile_id: 9211,
          models_max: 1,
        }),
        offeredOption(9204, 921, {
          weapon_id: 9821,
          unit_profile_id: 9211,
          models_max: 1,
        }),
        offeredOption(9205, 921, { weapon_id: 9821, unit_profile_id: 9212 }),
        offeredOption(9206, 921, { weapon_id: 9821, unit_profile_id: 9212 }),
        offeredOption(9207, 921, {
          weapon_id: 9821,
          whole_unit: true,
          alternative: 1,
        }),
        offeredOption(9208, 921, {
          weapon_id: 9821,
          whole_unit: true,
          alternative: 1,
        }),
        offeredOption(9209, 921, { weapon_id: 9821, whole_unit: true }),
        offeredOption(9210, 921, {
          whole_unit: true,
          note: "May ride.",
        }),
        offeredOption(9213, 921, { weapon_id: 9821 }),
      ],
      entryOptions: [optionPrice(9214, 921, 9210, 40, PER_ENTRY)],
    }),
  ],
  [
    96,
    offerCatalogue(96, 960, {
      entries: [
        entry(931, 960, 1, PER_MODEL, 10),
        entry(932, 960, 2, PER_MODEL_UPGRADE, 10),
        entry(933, 960, 3, PER_ENTRY, 20),
        entry(934, 960, 4, 4, null),
      ],
      units: [
        unitRow(
          931,
          "Squad",
          profiles([
            [9311, "Sergeant", 1, 1],
            [9312, "Trooper", 4, 9],
          ]),
        ),
        unitRow(932, "Veteran", profiles([[9321, "Veteran", 1, 1]])),
        unitRow(933, "Boss", profiles([[9331, "Boss", 1, 1]])),
        unitRow(934, "Driver", profiles([[9341, "Driver", 1, 1]])),
      ],
      unitOptions: [
        offeredOption(9301, 931, {
          unit_profile_id: 9311,
          to_unit_profile_id: 9321,
        }),
        offeredOption(9302, 931, {
          unit_profile_id: 9311,
          to_unit_profile_id: 9331,
        }),
        offeredOption(9303, 931, {
          unit_profile_id: 9311,
          to_unit_profile_id: 9341,
        }),
        offeredOption(9304, 931, {
          unit_profile_id: 9311,
          to_unit_profile_id: 9321,
        }),
      ],
      entryOptions: [optionPrice(9305, 931, 9304, 3, PER_ENTRY)],
    }),
  ],
  [
    13,
    offerCatalogue(13, 130, {
      entries: [entry(289, 130, 1, PER_MODEL, 67)],
      units: [
        unitRow(
          289,
          "Dark Reaper Squad",
          profiles([[271, "Dark Reaper", 3, 7]]),
        ),
      ],
      unitOptions: [
        offeredOption(346, 289, {
          name: "Melta missiles",
          alternative: 1,
          whole_unit: true,
        }),
        offeredOption(347, 289, {
          name: "Anti-Plant missiles",
          alternative: 1,
          whole_unit: true,
        }),
        offeredOption(348, 289, {
          name: "Plasma missiles",
          alternative: 1,
          whole_unit: true,
        }),
      ],
      entryOptions: [
        optionPrice(155, 289, 346, 5, PER_MODEL_UPGRADE),
        optionPrice(156, 289, 347, 5, PER_MODEL_UPGRADE),
        optionPrice(157, 289, 348, 5, PER_MODEL_UPGRADE),
      ],
    }),
  ],
  [
    98,
    offerCatalogue(98, 980, {
      entries: [entry(911, 980, 1, PER_MODEL, 10)],
      units: [unitRow(911, "Counted", profiles([[9111, "Trooper", 5, 10]]))],
      weapons: [
        { id: 9811, name: "Flamer" },
        { id: 9812, name: "Frag Grenade" },
        { id: 9813, name: "Laspistol" },
      ],
      unitOptions: [
        offeredOption(9112, 911, { weapon_id: 9811 }),
        offeredOption(9114, 911, { weapon_id: 9812, whole_unit: true }),
        offeredOption(9115, 911, {
          weapon_id: 9813,
          whole_unit: true,
          quantity: 2,
        }),
      ],
      entryOptions: [
        optionPrice(9113, 911, 9112, 3, PER_MODEL),
        optionPrice(9116, 911, 9114, 2, PER_MODEL_UPGRADE),
        optionPrice(9117, 911, 9115, 0, PER_ENTRY),
      ],
    }),
  ],
  [
    1,
    offerCatalogue(1, 10, {
      entries: [entry(193, 10, 1, PER_ENTRY, 100)],
      units: [
        unitRow(
          193,
          "Command HQ",
          profiles([
            [196, "Colonel", 1, 1],
            [198, "Guardsman", 4, 4],
          ]),
        ),
      ],
      unitOptions: [
        offeredOption(241, 193, {
          name: "Battle Standard",
          option_group: "special",
          note: 'One Guardsman may carry the army\'s <a href="/wargear/cards#Battle_Standard">Battle Standard</a>.',
        }),
      ],
    }),
  ],
]);

function offerUnit(listId: number, entryId: number, key: string): UnitTaken {
  const unit = unitToAdd(
    offerCatalogues,
    listOf({ armyListId: listId }),
    entryId,
    undefined,
    key,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

function counting(unit: UnitTaken, label: string, value: number): UnitTaken {
  const field = countFields(offerCatalogues, unit).find(
    (candidate) => candidate.label === label,
  );
  if (!field) {
    throw new Error(`no ${label} field`);
  }
  return reconcileOptions(offerCatalogues, withCount(unit, field, value));
}

const stepping = (
  unit: UnitTaken,
  optionId: number,
  by: 1 | -1,
  times = 1,
): UnitTaken =>
  times < 1
    ? unit
    : stepping(
        stepOption(offerCatalogues, unit, optionId, by),
        optionId,
        by,
        times - 1,
      );

const taking = (unit: UnitTaken, optionId: number, count = 1) =>
  stepping(takeOption(offerCatalogues, unit, optionId), optionId, 1, count - 1);

const offerPrice = (unit: UnitTaken) =>
  priceList(offerCatalogues, [unit]).units[0];

const linesOf = (unit: UnitTaken) =>
  takenLines(offerCatalogues, unit, offerPrice(unit)).map((line) => [
    line.label,
    line.price,
  ]);

const steppersOf = (unit: UnitTaken) =>
  takenLines(offerCatalogues, unit, offerPrice(unit)).map((line) => [
    line.label,
    line.stepped,
    line.more,
  ]);

const panelOf = (unit: UnitTaken) =>
  optionPanel(offerCatalogues, unit)?.groups.flatMap((group) =>
    group.options.map((offered) => [offered.name, offered.taken, offered.open]),
  );

const heldOptions = (unit: UnitTaken) =>
  unit.options.map((taken) => [
    taken.unitOptionId,
    taken.models ?? taken.vehicles ?? taken.levels ?? null,
  ]);

const servitors = () =>
  counting(offerUnit(12, 231, "servitors"), "Servitor", 5);

const optionCases: ListEditorCase[] = [
  {
    id: "LE-22",
    label: "Mastery Levels on the Ancestor Lord",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = offerUnit(7, 41, "lord");
      const panel = optionPanel(offerCatalogues, lord);
      expect(
        problems,
        "panel",
        panel?.groups.map((group) => [
          group.label,
          group.options.map((option) => [
            option.name,
            option.cost,
            option.open,
          ]),
        ]),
        [["Special", [["Mastery Level", "+25pts per Mastery Level", true]]]],
      );
      expect(problems, "0: total", offerPrice(lord).total, 113);
      expect(problems, "0: lines", linesOf(lord), []);
      const one = taking(lord, 102);
      expect(problems, "1: held", one.options, [
        { unitOptionId: 102, levels: 1 },
      ]);
      expect(problems, "1: line", steppersOf(one), [
        ["Mastery Level", true, true],
      ]);
      const two = stepping(one, 102, 1);
      expect(problems, "2: held", two.options, [
        { unitOptionId: 102, levels: 2 },
      ]);
      expect(problems, "2: total", offerPrice(two).total, 163);
      expect(problems, "2: lines", linesOf(two), [
        ["Mastery Level ×2", "50pts"],
      ]);
      const five = stepping(two, 102, 1, 3);
      expect(problems, "5: held", heldOptions(five), [[102, 4]]);
      expect(problems, "5: total", offerPrice(five).total, 213);
      expect(problems, "5: line", steppersOf(five), [
        ["Mastery Level ×4", true, false],
      ]);
      expect(problems, "5: panel", panelOf(five), [
        ["Mastery Level", true, false],
      ]);
      expect(problems, "down to 1", heldOptions(stepping(five, 102, -1, 3)), [
        [102, 1],
      ]);
      expect(problems, "back to 0", stepping(five, 102, -1, 4).options, []);
      return problems;
    },
  },
  {
    id: "LE-23",
    label: "Teleport's surcharge on the Grey Knights Terminator Squad",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = taking(offerUnit(3, 63, "knights"), 116);
      const prices = priceList(offerCatalogues, [squad]);
      expect(problems, "held", squad.options, [{ unitOptionId: 116 }]);
      expect(problems, "lines", linesOf(squad), [["Teleport", "175pts"]]);
      expect(problems, "line", steppersOf(squad), [["Teleport", false, false]]);
      expect(problems, "total", prices.total, 525);
      const document = toSaveDocument(
        listOf({ armyListId: 3 }),
        [squad],
        [],
        prices,
        offerCatalogues,
        (ref) => choiceName(offerCatalogues, ref),
      );
      expect(
        problems,
        "snapshot",
        document.choices.find((choice) => choice.kind === "unit_option")
          ?.snapshot,
        { name: "Teleport", price: 175 },
      );
      expect(
        problems,
        "panel price",
        optionPanel(offerCatalogues, squad)?.groups[0]?.options[0]?.cost,
        "+50% of the unit's points",
      );
      return problems;
    },
  },
  {
    id: "LE-24",
    label: "the Servitor Bodyguard's pistols, model by model",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const five = servitors();
      expect(problems, "five", offerPrice(five).total, 45);
      expect(
        problems,
        "panel",
        optionPanel(offerCatalogues, five)?.groups.map((group) => [
          group.label,
          group.options.map((option) => [option.name, option.cost]),
        ]),
        [
          [
            "Wargear",
            [
              ["Hand Flamer", "7pts per model"],
              ["Laspistol", "1pt per model"],
              ["Plasma Pistol", "5pts per model"],
            ],
          ],
        ],
      );
      const one = taking(five, 290);
      expect(problems, "taken at 1", heldOptions(one), [[290, 1]]);
      const armed = taking(taking(five, 290, 2), 291, 3);
      expect(problems, "held", heldOptions(armed), [
        [290, 2],
        [291, 3],
      ]);
      expect(problems, "total", offerPrice(armed).total, 62);
      expect(problems, "lines", linesOf(armed), [
        ["Hand Flamer ×2", "14pts"],
        ["Laspistol ×3", "3pts"],
      ]);
      expect(
        problems,
        "Plasma Pistol's most",
        optionMost(offerCatalogues, armed, 292),
        0,
      );
      const third = taking(armed, 292);
      expect(
        problems,
        "Plasma Pistol taken from the last",
        heldOptions(third),
        [
          [290, 2],
          [291, 2],
          [292, 1],
        ],
      );
      expect(problems, "third: total", offerPrice(third).total, 66);
      expect(problems, "third: lines", linesOf(third), [
        ["Hand Flamer ×2", "14pts"],
        ["Laspistol ×2", "2pts"],
        ["Plasma Pistol", "5pts"],
      ]);
      expect(
        problems,
        "Hand Flamer's most",
        optionMost(offerCatalogues, armed, 290),
        2,
      );
      expect(problems, "steppers", steppersOf(armed), [
        ["Hand Flamer ×2", true, true],
        ["Laspistol ×3", true, true],
      ]);
      expect(
        problems,
        "a third Hand Flamer from the Laspistols",
        heldOptions(stepping(armed, 290, 1)),
        [
          [290, 3],
          [291, 2],
        ],
      );
      const four = counting(armed, "Servitor", 4);
      expect(problems, "four: held", heldOptions(four), [
        [290, 2],
        [291, 2],
      ]);
      expect(problems, "four: total", offerPrice(four).total, 52);
      return problems;
    },
  },
  {
    id: "LE-25",
    label: "the Dark Reaper Squad's missiles, for the whole unit",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = offerUnit(13, 289, "reapers");
      expect(problems, "three", offerPrice(squad).total, 201);
      const melta = taking(squad, 346);
      expect(problems, "Melta: held", melta.options, [{ unitOptionId: 346 }]);
      expect(problems, "Melta: total", offerPrice(melta).total, 216);
      expect(problems, "Melta: lines", linesOf(melta), [
        ["Melta missiles", "15pts"],
      ]);
      expect(problems, "Melta: line", steppersOf(melta), [
        ["Melta missiles", false, false],
      ]);
      const plasma = taking(melta, 348);
      expect(problems, "Plasma: held", plasma.options, [{ unitOptionId: 348 }]);
      expect(problems, "Plasma: total", offerPrice(plasma).total, 216);
      expect(problems, "Plasma: lines", linesOf(plasma), [
        ["Plasma missiles", "15pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-26",
    label: "the Tarantula's weapon pairs",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const list12 = listOf({ armyListId: 12 });
      const summary = (unit: UnitTaken) =>
        summaryLine(
          list12,
          priceList(offerCatalogues, [unit]),
          [],
          listChoicesToMake(offerCatalogues, [unit]),
        );
      const one = offerUnit(12, 233, "tarantula");
      expect(problems, "one: total", offerPrice(one).total, 20);
      expect(
        problems,
        "one: block",
        toMakeLine(offerCatalogues, one),
        "1 weapon not yet chosen.",
      );
      expect(
        problems,
        "one: summary",
        summary(one),
        "20 of 600 points. 1 choice not yet made.",
      );
      const bare = counting(one, "Tarantula", 3);
      expect(
        problems,
        "three, none armed: block",
        toMakeLine(offerCatalogues, bare),
        "3 weapons not yet chosen.",
      );
      expect(
        problems,
        "three, none armed: summary",
        summary(bare),
        "60 of 600 points. 3 choices not yet made.",
      );
      const lascannon = taking(bare, 294, 2);
      expect(problems, "Lascannon: held", lascannon.options, [
        { unitOptionId: 294, vehicles: 2 },
      ]);
      expect(problems, "Lascannon: total", offerPrice(lascannon).total, 170);
      expect(problems, "Lascannon: lines", linesOf(lascannon), [
        ["Twin Lascannon ×2", "110pts"],
      ]);
      expect(
        problems,
        "Lascannon: block",
        toMakeLine(offerCatalogues, lascannon),
        "1 weapon not yet chosen.",
      );
      const armed = taking(lascannon, 298);
      expect(problems, "armed: held", armed.options, [
        { unitOptionId: 294, vehicles: 2 },
        { unitOptionId: 298, vehicles: 1 },
      ]);
      expect(problems, "armed: total", offerPrice(armed).total, 200);
      expect(
        problems,
        "armed: block",
        toMakeLine(offerCatalogues, armed),
        null,
      );
      expect(problems, "armed: summary", summary(armed), "200 of 600 points");
      expect(
        problems,
        "armed: a third pair's most",
        optionMost(offerCatalogues, armed, 295),
        0,
      );
      expect(problems, "armed: steppers", steppersOf(armed), [
        ["Twin Lascannon ×2", true, true],
        ["Twin Heavy Bolters", true, true],
      ]);
      const two = counting(armed, "Tarantula", 2);
      expect(problems, "two: held", two.options, [
        { unitOptionId: 294, vehicles: 2 },
      ]);
      expect(problems, "two: total", offerPrice(two).total, 150);
      return problems;
    },
  },
  {
    id: "LE-27",
    label: "an option any model may take, with no alternative",
    source: "made-up fixture",
    run: () => {
      const problems: string[] = [];
      const squad = offerUnit(98, 911, "counted");
      const one = taking(squad, 9112);
      expect(problems, "one: held", heldOptions(one), [[9112, 1]]);
      expect(problems, "one: line", steppersOf(one), [["Flamer", true, true]]);
      expect(problems, "one: lines", linesOf(one), [["Flamer", "3pts"]]);
      const four = stepping(one, 9112, 1, 3);
      expect(problems, "four: lines", linesOf(four), [["Flamer ×4", "12pts"]]);
      expect(problems, "four: total", offerPrice(four).total, 62);
      expect(
        problems,
        "held at the profile's count",
        heldOptions(stepping(four, 9112, 1, 5)),
        [[9112, 5]],
      );
      expect(problems, "at its most", steppersOf(stepping(four, 9112, 1)), [
        ["Flamer ×5", true, false],
      ]);
      const eight = counting(four, "Trooper", 8);
      expect(problems, "eight: line", steppersOf(eight), [
        ["Flamer ×4", true, true],
      ]);
      return problems;
    },
  },
  {
    id: "LE-28",
    label: "option 241's note with its links off and on",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const guard = offerCatalogues.get(1);
      const option = guard?.unitOptions.find((each) => each.id === 241);
      if (!guard || !option) {
        return ["the fixture holds no option 241"];
      }
      const sentence = equipmentOption(guard, option);
      const markup = (links: boolean) =>
        renderToStaticMarkup(
          createElement(OptionSentence, {
            option: sentence,
            previous: null,
            members: [sentence],
            profiles: guard.units[0].unit_profiles,
            unitId: 193,
            links,
          }),
        );
      const note = (html: string) =>
        /<span class="dynamic-content compact">(.*)<\/span>/.exec(html)?.[1];
      expect(
        problems,
        "links off",
        note(markup(false)),
        "One Guardsman may carry the army's Battle Standard.",
      );
      expect(
        problems,
        "links on",
        note(markup(true)),
        'One Guardsman may carry the army\'s <a href="/wargear/cards#Battle_Standard">Battle Standard</a>.',
      );
      return problems;
    },
  },
  {
    id: "LE-29",
    label: "a loaded unit's options are put into panel order (LB-149)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const loaded: UnitTaken = {
        ...servitors(),
        options: [
          { unitOptionId: 291, models: 3 },
          { unitOptionId: 290, models: 2 },
        ],
      };
      const ordered = inPanelOrder(offerCatalogues, loaded);
      expect(problems, "ordered", heldOptions(ordered), [
        [290, 2],
        [291, 3],
      ]);
      expect(problems, "lines", linesOf(ordered), [
        ["Hand Flamer ×2", "14pts"],
        ["Laspistol ×3", "3pts"],
      ]);
      expect(problems, "lines as loaded", linesOf(loaded), linesOf(ordered));
      const four = counting(ordered, "Servitor", 4);
      expect(problems, "four: held", heldOptions(four), [
        [290, 2],
        [291, 2],
      ]);
      expect(problems, "four: total", offerPrice(four).total, 52);
      expect(
        problems,
        "without the ordering",
        heldOptions(counting(loaded, "Servitor", 4)),
        [
          [291, 3],
          [290, 1],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-30",
    label: "a whole-unit option's line counts what is given",
    source: "made-up fixture",
    run: () => {
      const problems: string[] = [];
      const squad = taking(taking(offerUnit(98, 911, "counted"), 9114), 9115);
      expect(problems, "five: lines", linesOf(squad), [
        ["Frag Grenade ×5", "10pts"],
        ["Laspistol ×10", "Free"],
      ]);
      expect(problems, "five: steppers", steppersOf(squad), [
        ["Frag Grenade ×5", false, false],
        ["Laspistol ×10", false, false],
      ]);
      expect(problems, "eight: lines", linesOf(counting(squad, "Trooper", 8)), [
        ["Frag Grenade ×8", "16pts"],
        ["Laspistol ×16", "Free"],
      ]);
      const reapers = taking(offerUnit(13, 289, "reapers"), 346);
      expect(problems, "a stored name takes no count", linesOf(reapers), [
        ["Melta missiles", "15pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-31",
    label: "a group of alternatives in the panel, in the grades' form (LB-151)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const choices = (unit: UnitTaken) =>
        optionPanel(offerCatalogues, unit)?.groups.flatMap((group) =>
          group.options.map((offered) => [offered.id, offered.choice]),
        );
      expect(problems, "Servitors", choices(servitors()), [
        [290, "first"],
        [291, "member"],
        [292, "member"],
      ]);
      expect(
        problems,
        "no alternatives",
        choices(offerUnit(98, 911, "counted")),
        [
          [9112, null],
          [9114, null],
          [9115, null],
        ],
      );
      const panel = optionPanel(offerCatalogues, servitors());
      const rows = panel?.groups[0].options ?? [];
      const markup = (index: number, part?: "lead" | "rest", stop = true) =>
        panel && rows[index]
          ? renderToStaticMarkup(
              createElement(OptionSentence, {
                option: rows[index].option,
                previous: rows[index].previous,
                members: rows[index].members,
                profiles: panel.profiles,
                unitId: panel.unitId,
                links: false,
                part,
                stop,
              }),
            )
          : "";
      expect(
        problems,
        "the lead alone",
        markup(0, "lead"),
        "<strong>Any model</strong> \u2013 one of",
      );
      expect(
        problems,
        "the first row",
        markup(0, "rest"),
        "equipped with Hand Flamer. ",
      );
      expect(
        problems,
        "the second row, whole",
        markup(1).startsWith(
          '<span class="font-subtitle">\u2014or\u2014 </span>',
        ),
        true,
      );
      expect(
        problems,
        "the second row",
        markup(1, "rest"),
        "equipped with Laspistol. ",
      );
      expect(
        problems,
        "the second row with no closing stop",
        markup(1, "rest", false),
        "equipped with Laspistol",
      );
      return problems;
    },
  },
  {
    id: "LE-32",
    label: "a full group of alternatives moves one across (LB-156)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const three = counting(offerUnit(12, 231, "servitors"), "Servitor", 3);
      const open = taking(three, 290);
      expect(
        problems,
        "not full: nothing moves",
        heldOptions(taking(open, 291)),
        [
          [290, 1],
          [291, 1],
        ],
      );
      const full = taking(taking(three, 290, 2), 291);
      expect(problems, "full: held", heldOptions(full), [
        [290, 2],
        [291, 1],
      ]);
      expect(problems, "full: panel", panelOf(full), [
        ["Hand Flamer", true, true],
        ["Laspistol", true, true],
        ["Plasma Pistol", false, true],
      ]);
      const first = taking(full, 292);
      expect(problems, "one off the last taken", heldOptions(first), [
        [290, 2],
        [292, 1],
      ]);
      const second = stepping(first, 292, 1);
      expect(problems, "then off the one left", heldOptions(second), [
        [290, 1],
        [292, 2],
      ]);
      const third = stepping(second, 292, 1);
      expect(problems, "then the last of it", heldOptions(third), [[292, 3]]);
      expect(problems, "all three: line", steppersOf(third), [
        ["Plasma Pistol ×3", true, false],
      ]);
      expect(
        problems,
        "all three: no more",
        heldOptions(stepping(third, 292, 1)),
        [[292, 3]],
      );
      const single = taking(
        counting(offerUnit(12, 231, "servitors"), "Servitor", 1),
        290,
      );
      expect(problems, "one Servitor: line", steppersOf(single), [
        ["Hand Flamer", false, false],
      ]);
      expect(
        problems,
        "one Servitor: a change of one for another",
        heldOptions(taking(taking(single, 291), 292)),
        [[292, 1]],
      );
      const loaded = inPanelOrder(offerCatalogues, {
        ...three,
        options: [
          { unitOptionId: 291, models: 1 },
          { unitOptionId: 290, models: 2 },
        ],
      });
      expect(
        problems,
        "after a reload: off the lowest in the block",
        heldOptions(taking(loaded, 292)),
        [
          [290, 2],
          [292, 1],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-33",
    label: "a count steps down on its line, and at one the line goes (LB-153)",
    source: "made-up fixture",
    run: () => {
      const problems: string[] = [];
      const squad = offerUnit(98, 911, "counted");
      const two = taking(squad, 9112, 2);
      expect(problems, "two", heldOptions(two), [[9112, 2]]);
      const one = stepping(two, 9112, -1);
      expect(problems, "one", heldOptions(one), [[9112, 1]]);
      expect(problems, "one: lines", linesOf(one), [["Flamer", "3pts"]]);
      expect(problems, "none", stepping(one, 9112, -1).options, []);
      expect(problems, "not taken", stepping(squad, 9112, -1).options, []);
      const grenades = taking(squad, 9114);
      expect(
        problems,
        "a whole-unit option is not stepped up",
        heldOptions(stepping(grenades, 9114, 1)),
        [[9114, null]],
      );
      return problems;
    },
  },
  {
    id: "LE-34",
    label: "the Tarantula's weapons under one head, by name (LB-155)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const one = offerUnit(12, 233, "tarantula");
      expect(
        problems,
        "panel",
        optionPanel(offerCatalogues, one)?.groups.flatMap((group) =>
          group.options.map((offered) => [
            offered.name,
            offered.cost,
            offered.choice,
            offered.byName,
          ]),
        ),
        [
          ["Twin Lascannon", "55pts", "first", true],
          ["Multimelta", "65pts", "member", true],
          ["Twin Missile Launchers (Super Krak)", "55pts", "member", true],
          ["Twin Autocannon", "35pts", "member", true],
          ["Twin Heavy Bolters", "30pts", "member", true],
        ],
      );
      expect(problems, "head", MUST_TAKE_ONE_OF, "Must take one of");
      expect(
        problems,
        "the Servitors' group is not by name",
        optionPanel(offerCatalogues, servitors())?.groups[0].options.map(
          (offered) => offered.byName,
        ),
        [false, false, false],
      );
      const lascannon = taking(one, 294);
      expect(problems, "one: line", steppersOf(lascannon), [
        ["Twin Lascannon", false, false],
      ]);
      const autocannon = taking(lascannon, 297);
      expect(problems, "one: changed at a press", autocannon.options, [
        { unitOptionId: 297, vehicles: 1 },
      ]);
      expect(problems, "one: total", offerPrice(autocannon).total, 55);
      expect(
        problems,
        "one: nothing left to choose",
        toMakeLine(offerCatalogues, autocannon),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-35",
    label: "a count of models on a line of its own (LB-158, LB-159)",
    source: "made-up fixture; list 1 and list 12 rows read 3 December 2026",
    run: () => {
      const problems: string[] = [];
      const made = listOf({ armyListId: 99 });
      const view = (from: typeof catalogues, unit: UnitTaken) =>
        countLines(from, unit).map((line) => [
          line.label,
          line.fewer,
          line.more,
        ]);
      const counted = unitToAdd(madeUpCatalogues, made, 901, undefined, "c");
      const open = unitToAdd(madeUpCatalogues, made, 902, undefined, "o");
      const led = unitToAdd(madeUpCatalogues, made, 903, undefined, "l");
      if (!counted || !open || !led) {
        return ["the fixture gave no unit to add"];
      }
      expect(problems, "at the least", view(madeUpCatalogues, counted), [
        ["Trooper ×5", false, true],
      ]);
      expect(
        problems,
        "no plain line where every profile is stepped",
        modelsLine(madeUpCatalogues, counted),
        null,
      );
      const key = countLines(madeUpCatalogues, counted)[0].key;
      const up = (unit: UnitTaken, times: number): UnitTaken =>
        times < 1
          ? unit
          : up(stepCount(madeUpCatalogues, unit, key, 1), times - 1);
      expect(problems, "one more", view(madeUpCatalogues, up(counted, 1)), [
        ["Trooper ×6", true, true],
      ]);
      expect(problems, "at the most", view(madeUpCatalogues, up(counted, 9)), [
        ["Trooper ×10", true, false],
      ]);
      expect(
        problems,
        "not below the least",
        stepCount(madeUpCatalogues, counted, key, -1).models,
        { 9011: 5 },
      );
      expect(problems, "no upper limit", view(madeUpCatalogues, open), [
        ["Trooper ×1", false, true],
      ]);
      expect(problems, "from none: line", view(madeUpCatalogues, led), [
        ["Trooper ×0", false, true],
      ]);
      expect(
        problems,
        "from none: the fixed profile above",
        modelsLine(madeUpCatalogues, led),
        "Leader ×1",
      );
      expect(
        problems,
        "from none: one more",
        view(
          madeUpCatalogues,
          stepCount(
            madeUpCatalogues,
            led,
            countLines(madeUpCatalogues, led)[0].key,
            1,
          ),
        ),
        [["Trooper ×1", true, true]],
      );
      expect(problems, "the Sentinel", view(catalogues, add(204, "s")), [
        ["Sentinel ×1", false, true],
      ]);
      expect(problems, "three Sentinels", view(catalogues, withSentinels(3)), [
        ["Sentinel ×3", true, false],
      ]);
      const squad = servitors();
      expect(
        problems,
        "the Servitors",
        countLines(offerCatalogues, squad).map((line) => line.label),
        ["Servitor ×5"],
      );
      const armed = taking(squad, 290, 5);
      expect(
        problems,
        "lowering trims the options",
        heldOptions(
          stepCount(
            offerCatalogues,
            armed,
            countLines(offerCatalogues, armed)[0].key,
            -1,
          ),
        ),
        [[290, 4]],
      );
      return problems;
    },
  },
  {
    id: "LE-36",
    label: "the Tarantula's crew follows its number (LB-159, LB-160)",
    source: "list 12 rows read 3 December 2026; Codex Space Wolves p61",
    run: () => {
      const problems: string[] = [];
      const one = offerUnit(12, 233, "tarantula");
      const view = (unit: UnitTaken) => [
        modelsLine(offerCatalogues, unit),
        ...countLines(offerCatalogues, unit).map((line) => line.label),
      ];
      expect(problems, "one", view(one), ["Servitor ×1", "Tarantula ×1"]);
      const three = counting(one, "Tarantula", 3);
      expect(problems, "three", view(three), ["Servitor ×3", "Tarantula ×3"]);
      expect(
        problems,
        "three: held",
        [three.models, three.vehicles],
        [{ 246: 1 }, 3],
      );
      expect(
        problems,
        "three: at the most",
        countLines(offerCatalogues, three).map((line) => [
          line.entry,
          line.fewer,
          line.more,
        ]),
        [[true, true, false]],
      );
      return problems;
    },
  },
  {
    id: "LE-37",
    label: "a hold stops at one and at a full group (LB-158)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const holds = (unit: UnitTaken) =>
        takenLines(offerCatalogues, unit, offerPrice(unit)).map((line) => [
          line.label,
          line.holdFewer,
          line.holdMore,
        ]);
      const holding = (unit: UnitTaken, optionId: number, by: 1 | -1) =>
        stepOption(offerCatalogues, unit, optionId, by, true);
      const three = counting(offerUnit(12, 231, "servitors"), "Servitor", 3);
      const two = taking(three, 290, 2);
      expect(problems, "two of three: flags", holds(two), [
        ["Hand Flamer ×2", true, true],
      ]);
      const one = holding(two, 290, -1);
      expect(problems, "held down to one", heldOptions(one), [[290, 1]]);
      expect(problems, "at one: flags", holds(one), [
        ["Hand Flamer", false, true],
      ]);
      expect(
        problems,
        "a hold does not remove the line",
        heldOptions(holding(one, 290, -1)),
        [[290, 1]],
      );
      expect(
        problems,
        "a fresh press does",
        heldOptions(stepping(one, 290, -1)),
        [],
      );
      const full = taking(two, 291);
      expect(problems, "full: flags", holds(full), [
        ["Hand Flamer ×2", true, false],
        ["Laspistol", false, false],
      ]);
      expect(
        problems,
        "a hold does not move one across",
        heldOptions(holding(full, 291, 1)),
        [
          [290, 2],
          [291, 1],
        ],
      );
      expect(
        problems,
        "a fresh press does",
        heldOptions(stepping(full, 291, 1)),
        [
          [290, 1],
          [291, 2],
        ],
      );
      expect(
        problems,
        "a hold fills a group that is not full",
        heldOptions(holding(holding(taking(three, 290), 290, 1), 290, 1)),
        [[290, 3]],
      );
      return problems;
    },
  },
  {
    id: "LE-38",
    label: 'neighbouring rows that share a lead stand under "any of" (LB-163)',
    source: "LB-163, 3 December 2026; a made-up unit",
    run: () => {
      const problems: string[] = [];
      const heads = (unit: UnitTaken) =>
        optionPanel(offerCatalogues, unit)?.groups.flatMap((group) =>
          group.options.map((offered) => [
            offered.id,
            offered.choice,
            offered.run,
          ]),
        );
      expect(problems, "runs", heads(offerUnit(97, 921, "runs")), [
        [9201, null, "first"],
        [9202, null, "member"],
        [9203, null, null],
        [9204, null, null],
        [9205, null, null],
        [9206, null, null],
        [9207, "first", null],
        [9208, "member", null],
        [9209, null, "first"],
        [9210, null, "member"],
        [9213, null, null],
      ]);
      expect(problems, "the counted unit", heads(offerUnit(98, 911, "c")), [
        [9112, null, null],
        [9114, null, "first"],
        [9115, null, "member"],
      ]);
      expect(
        problems,
        "alternatives take no run",
        heads(servitors())?.map(([, , run]) => run),
        [null, null, null],
      );
      const panel = optionPanel(offerCatalogues, offerUnit(97, 921, "runs"));
      const rows = panel?.groups[0].options ?? [];
      const markup = (
        index: number,
        part?: "lead" | "rest",
        of?: "one" | "any",
      ) =>
        panel && rows[index]
          ? renderToStaticMarkup(
              createElement(OptionSentence, {
                option: rows[index].option,
                previous: rows[index].previous,
                members: rows[index].members,
                profiles: panel.profiles,
                unitId: panel.unitId,
                links: false,
                stop: false,
                part,
                of,
              }),
            )
          : "";
      expect(
        problems,
        "a head for any model",
        markup(0, "lead", "any"),
        "<strong>Trooper, any model</strong> \u2013 any of",
      );
      expect(
        problems,
        "a row under it",
        markup(1, "rest"),
        "equipped with Axe",
      );
      expect(
        problems,
        "a head for the whole unit",
        markup(8, "lead", "any"),
        "<strong>The whole unit</strong> \u2013 any of",
      );
      expect(
        problems,
        "a row of a note alone",
        markup(9, "rest"),
        '<span class="dynamic-content compact">May ride.</span>',
      );
      expect(
        problems,
        "the head of alternatives is unchanged",
        markup(6, "lead"),
        "<strong>The whole unit</strong> \u2013 one of",
      );
      expect(
        problems,
        "a limited lead keeps its sentence",
        markup(2),
        "<strong>Trooper</strong><strong>, up to 1 model</strong> \u2013 equipped with Axe",
      );
      expect(
        problems,
        "a profile alone keeps its sentence",
        markup(4),
        "<strong>Leader</strong> \u2013 equipped with Axe",
      );
      return problems;
    },
  },
  {
    id: "LE-39",
    label: "an upgrade with no price row shows its own entry's price",
    source:
      "Thomas, 4 December 2026; options 22, 264 and 466 read live; a made-up unit",
    run: () => {
      const problems: string[] = [];
      const squad = offerUnit(96, 931, "squad");
      const costs = (unit: UnitTaken) =>
        optionPanel(offerCatalogues, unit)?.groups.flatMap((group) =>
          group.options.map((offered) => [offered.id, offered.cost]),
        );
      expect(problems, "costs", costs(squad), [
        [9301, "+10pts per model"],
        [9302, "20pts"],
        [9303, null],
        [9304, "3pts"],
      ]);
      const veteran = taking(squad, 9301);
      expect(
        problems,
        "the taken line",
        takenLines(offerCatalogues, veteran, offerPrice(veteran)).map(
          (line) => [line.optionId, line.price],
        ),
        [[9301, "10pts"]],
      );
      expect(problems, "the total", offerPrice(veteran).total, 60);
      return problems;
    },
  },
  {
    id: "LE-40",
    label: "a band's units stand in the army list's order (LB-165)",
    source: "LB-165, 4 December 2026",
    run: () => {
      const problems: string[] = [];
      const units = [
        add(203, "russ"),
        add(204, "sentinel"),
        add(1, "squad"),
        add(194, "command"),
        add(1, "second squad"),
        add(193, "hq", 196),
      ];
      const groups = groupsOf(units);
      expect(
        problems,
        "bands",
        groups.map((group) => [
          group.name,
          group.units.map((unit) => unit.key),
        ]),
        [
          ["Command", ["hq", "command"]],
          ["Battle Line", ["squad", "second squad", "russ", "sentinel"]],
        ],
      );
      expect(
        problems,
        "saved in the same order",
        orderForSaving(groups).map((unit) => unit.key),
        ["hq", "command", "squad", "second squad", "russ", "sentinel"],
      );
      expect(
        problems,
        "the units as held are not moved",
        units.map((unit) => unit.key),
        ["russ", "sentinel", "squad", "command", "second squad", "hq"],
      );
      return problems;
    },
  },
];

export const listEditorCases: ListEditorCase[] = [
  {
    id: "LE-1",
    label: "Command's offered lines",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "lines",
        lineView(offeredLines(catalogues, list, COMMAND)),
        [
          ["Command HQ", "0–1", ["Colonel 100pts", "Captain 75pts"]],
          ["Command Squad", null, "60pts"],
          [
            "Primaris Psyker",
            null,
            [
              "Primaris Psyker 32pts",
              "Champion 69pts",
              "Master 110pts",
              "Lord 157pts",
            ],
          ],
          ["Lord Commander Solar Macharius", "0–1", "105pts"],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-2",
    label: "a magazine line with its option off and on",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const off = offeredLines(catalogues, list, BATTLE_LINE);
      expect(
        problems,
        "Battle Line's lines",
        off.map((line) => line.name),
        [
          "Imperial Guard Squad",
          "Leman Russ Battle Tank",
          "Sentinel",
          "Demolition Team",
        ],
      );
      expect(
        problems,
        "prices",
        off.map((line) => line.price),
        ["100pts", "205pts", "75pts", "85pts"],
      );
      const team = off.find((line) => line.entryId === 418);
      expect(problems, "allowance", team?.allowance, "0–2");
      expect(problems, "initials", team?.disabled?.initials, "CJ");
      expect(
        problems,
        "line under it",
        team?.disabled && `${team.disabled.option} is off.`,
        "Include Citadel Journal material is off.",
      );
      expect(
        problems,
        "others disabled",
        off.filter((line) => line.disabled).length,
        1,
      );
      const on = offeredLines(
        catalogues,
        listOf({ includeCitadelJournal: true }),
        BATTLE_LINE,
      ).find((line) => line.entryId === 418);
      expect(problems, "on: disabled", on?.disabled ?? null, null);
      expect(problems, "on: price", on?.price, "85pts");
      return problems;
    },
  },
  {
    id: "LE-3",
    label: "a band with nothing offered and no unit is left out",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "Support's lines",
        offeredLines(catalogues, list, SUPPORT),
        [],
      );
      expect(
        problems,
        "bands",
        groupsOf([]).map((group) => group.name),
        ["Command", "Battle Line"],
      );
      return problems;
    },
  },
  {
    id: "LE-4",
    label: "the Sentinel and its vehicles",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const sentinel = add(204, "sentinel");
      expect(problems, "vehicles", sentinel.vehicles, 1);
      expect(problems, "price", priceOf([sentinel], "sentinel"), "75pts");
      expect(
        problems,
        "fields",
        countFields(catalogues, sentinel).map((field) => [
          field.label,
          field.min,
          field.max,
          field.value,
        ]),
        [["Sentinel", 1, 3, 1]],
      );
      const two = withSentinels(2);
      expect(problems, "two: vehicles", two.vehicles, 2);
      expect(problems, "two: price", priceOf([two], "sentinel"), "150pts");
      expect(problems, "clamped", withSentinels(7).vehicles, 3);
      expect(problems, "models line", modelsLine(catalogues, sentinel), null);
      return problems;
    },
  },
  {
    id: "LE-5",
    label: "the Command HQ by grade",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const colonel = add(193, "hq", 196);
      expect(problems, "Colonel: key", colonel.key, "hq");
      expect(problems, "Colonel: models", colonel.models, { 196: 1, 198: 4 });
      expect(problems, "Colonel: grade", colonel.grade, 196);
      expect(problems, "Colonel: price", priceOf([colonel], "hq"), "100pts");
      expect(
        problems,
        "Colonel: models line",
        modelsLine(catalogues, colonel),
        "Colonel ×1, Guardsman ×4",
      );
      expect(problems, "Colonel: fields", countFields(catalogues, colonel), []);
      const captain = add(193, "hq", 197);
      expect(problems, "Captain: models", captain.models, { 197: 1, 198: 4 });
      expect(problems, "Captain: grade", captain.grade, 197);
      expect(problems, "Captain: price", priceOf([captain], "hq"), "75pts");
      return problems;
    },
  },
  {
    id: "LE-6",
    label: "the canvas's list at 600 points",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const units = canvasList();
      const groups = groupsOf(units);
      expect(problems, "Command", noteOf(groups, "Command"), "1 unit · 100pts");
      expect(
        problems,
        "Battle Line",
        noteOf(groups, "Battle Line"),
        "3 units · 455pts",
      );
      expect(
        problems,
        "summary",
        summaryLine(list, priceList(catalogues, units), []),
        "555 of 600 points",
      );
      expect(
        problems,
        "squad",
        modelsLine(catalogues, units[1]),
        "Sergeant ×1, Guardsman ×9",
      );
      expect(problems, "Leman Russ", modelsLine(catalogues, units[3]), null);
      return problems;
    },
  },
  {
    id: "LE-7",
    label: "a gone unit in Battle Line",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const units = canvasList().filter((unit) => unit.key !== "russ");
      const gone = [goneUnit("griffon", "Battle Line", 140)];
      expect(
        problems,
        "Battle Line",
        noteOf(groupsOf(units, gone), "Battle Line"),
        "3 units · 390pts",
      );
      expect(
        problems,
        "total",
        listTotal(priceList(catalogues, units), gone),
        490,
      );
      const stray = groupsOf(units, [goneUnit("lost", "Auxilia", 20)]);
      expect(
        problems,
        "a band the catalogue does not hold",
        stray.map((group) => group.name),
        ["Command", "Battle Line", "Auxilia"],
      );
      return problems;
    },
  },
  {
    id: "LE-8",
    label: "a gone choice on a live unit and on a gone unit",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const units = canvasList();
      const prices = priceList(catalogues, units);
      expect(
        problems,
        "on a live unit",
        listTotal(prices, [goneChoice("squad", "choice", 5)]),
        560,
      );
      expect(
        problems,
        "on a gone unit",
        listTotal(prices, [
          goneUnit("griffon", "Battle Line", 140),
          goneChoice("griffon", "choice", 5),
        ]),
        695,
      );
      return problems;
    },
  },
  {
    id: "LE-9",
    label: "a Primaris Psyker with no grade",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const psyker: UnitTaken = {
        ...add(196, "psyker", 206),
        grade: undefined,
      };
      const units = [psyker];
      expect(problems, "price", priceOf(units, "psyker"), "No price held");
      expect(
        problems,
        "Command",
        noteOf(groupsOf(units), "Command"),
        "1 unit · not priced",
      );
      const summary = summaryLine(list, priceList(catalogues, units), []);
      expect(
        problems,
        "summary",
        summary,
        "0 of 600 points. 1 unit not priced.",
      );
      const two = [psyker, { ...psyker, key: "second" }, ...canvasList()];
      expect(
        problems,
        "two not priced",
        summaryLine(list, priceList(catalogues, two), []),
        "555 of 600 points. 2 units not priced.",
      );
      return problems;
    },
  },
  {
    id: "LE-10",
    label: "order for saving follows the bands",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const units = [
        add(1, "squad"),
        add(204, "sentinel"),
        add(193, "hq", 196),
      ];
      expect(
        problems,
        "order",
        orderForSaving(groupsOf(units)).map((unit) => unit.key),
        ["hq", "squad", "sentinel"],
      );
      return problems;
    },
  },
  {
    id: "LE-11",
    label: "formatPoints and formatAllowance",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "formatPoints", [0, 1, 100, 97.5].map(formatPoints), [
        "Free",
        "1pt",
        "100pts",
        "97.5pts",
      ]);
      expect(
        problems,
        "formatAllowance",
        [
          formatAllowance(0, 1),
          formatAllowance(0, null),
          formatAllowance(1, null),
          formatAllowance(2, 2),
        ],
        ["0–1", null, "1+", "2"],
      );
      return problems;
    },
  },
  {
    id: "LE-12",
    label: "a count field on a profile whose count varies",
    source: "made-up fixture",
    run: () => {
      const problems: string[] = [];
      const made = listOf({ armyListId: 99 });
      const counted = unitToAdd(
        madeUpCatalogues,
        made,
        901,
        undefined,
        "counted",
      );
      const open = unitToAdd(madeUpCatalogues, made, 902, undefined, "open");
      if (!counted || !open) {
        return ["the fixture gave no unit to add"];
      }
      const fields = countFields(madeUpCatalogues, counted);
      expect(
        problems,
        "field",
        fields.map((field) => [field.label, field.min, field.max, field.value]),
        [["Trooper", 5, 10, 5]],
      );
      expect(
        problems,
        "price at the start",
        priceOf([counted], "counted", madeUpCatalogues),
        "50pts",
      );
      expect(
        problems,
        "clamped below",
        withCount(counted, fields[0], 2).models,
        { 9011: 5 },
      );
      expect(
        problems,
        "clamped above",
        withCount(counted, fields[0], 12).models,
        { 9011: 10 },
      );
      expect(
        problems,
        "at 8",
        priceOf(
          [withCount(counted, fields[0], 8)],
          "counted",
          madeUpCatalogues,
        ),
        "80pts",
      );
      expect(
        problems,
        "no maximum",
        countFields(madeUpCatalogues, open).map((field) => [
          field.label,
          field.min,
          field.max,
        ]),
        [["Trooper", 1, null]],
      );
      return problems;
    },
  },
  ...optionNameCases,
  ...optionCases,
  ...itemCases,
];
