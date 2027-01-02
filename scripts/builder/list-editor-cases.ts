import {
  type PickedMode,
  modeForArmyList,
} from "@/app/army-list-builder/ModeChoice";
import { ItemWords } from "@/components/ItemWords";
import { OptionSentence } from "@/components/OptionSentence";
import { allyChooser, allyLists, chooserOrder } from "@/lib/ally-lists";
import type { Catalogue } from "@/lib/catalogue";
import { itemName, wordedItem } from "@/lib/item-words";
import {
  type DraftStorage,
  fitsCatalogue,
  readDraft,
  writeDraft,
} from "@/lib/list-draft";
import {
  type BandGroup,
  type BlockGroup,
  type ItemSlot,
  MUST_TAKE_ONE_OF,
  type PanelPairs,
  cardKey,
  itemKey,
  panelPairs,
  bandGroups,
  blockGroups,
  commanderOffer,
  blockPrice,
  dropMounts,
  dropRide,
  mountOffer,
  reconcileMounts,
  rideOffer,
  stepMount,
  takeMounts,
  takeRide,
  joinLines,
  joinOffer,
  joinUnit,
  defaultName,
  holderName,
  shownName,
  unitNumber,
  withGivenName,
  withListDetails,
  listDetails,
  isStrict,
  offersMute,
  leaveUnit,
  reconcileJoins,
  reconcileAffiliations,
  removeOption,
  reconcileRides,
  withoutUnit,
  cardAllowance,
  cardLines,
  cardOffer,
  cardsHeld,
  choiceName,
  choicesToMake,
  countFields,
  countLines,
  datafaxLines,
  dropDatafax,
  dropOption,
  fitDatafax,
  fitLocation,
  inPanelOrder,
  itemLines,
  listChoicesToMake,
  listTotal,
  loadDatafax,
  lootLines,
  lootFaction,
  eyebrowLine,
  holdsLoot,
  modelsLine,
  battlePackLines,
  splitPack,
  splitSquad,
  stepHalf,
  stepMountHalf,
  offeredBands,
  offeredLines,
  optionMost,
  removeSet,
  optionPanel,
  orderForSaving,
  priceLabel,
  putDownWeapon,
  reconcileCards,
  reconcileCommander,
  reconcileDatafax,
  reconcileOptions,
  reconcileVehicleCards,
  removeCard,
  removeItem,
  removeVehicleCard,
  setMountApart,
  startingLines,
  stepCard,
  stepCount,
  stepCountedWeapon,
  stepDatafax,
  stepSet,
  stepStarting,
  stepItem,
  stepOption,
  stepVehicleCard,
  summaryLine,
  commanderLine,
  takeBackWeapon,
  takeItem,
  takeOption,
  takenLines,
  toMakeLine,
  unitToAdd,
  vehicleCardLines,
  vehicleCardOffer,
  withCount,
} from "@/lib/list-editor";
import { warningContext } from "@/lib/list-warnings";
import { equipmentOption, optionName } from "@/lib/option-words";
import { formatAllowance, formatPoints } from "@/lib/points";
import { priceList } from "@/lib/pricing";
import { checkRequirements } from "@/lib/requirements";
import {
  type GoneRow,
  type SavedList,
  fromSavedRows,
  toSaveDocument,
} from "@/lib/saved-list";
import { type UnitTaken, type VehicleCardTaken } from "@/lib/taken";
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

export const profiles = (rows: ProfileRow[]) =>
  rows.map(([id, name, models_min, models_max, alternative = 0], position) => ({
    id,
    name,
    position,
    alternative,
    models_min,
    models_max,
    points: null,
    default_alternative: 0,
    unit_profile_weapons: [] as object[],
    unit_profile_armour: [] as object[],
    unit_profile_wargear_cards: [] as object[],
    unit_profile_vehicle_cards: [] as object[],
  }));

export const entry = (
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

const NAMED_CHARACTERS = new Set([187, 215, 216, 217, 219, 306]);

export const unitRow = (
  id: number,
  name: string,
  unit_profiles: ReturnType<typeof profiles>,
  rest: object = {},
) => ({
  id,
  name,
  source: null,
  named_character: NAMED_CHARACTERS.has(id),
  datafaxes: null,
  unit_profiles,
  ...rest,
});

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

export const listOf = (rest: Partial<SavedList> = {}): SavedList => ({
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

export const expect = (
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

export const goneUnit = (
  unitId: string,
  band: string,
  total: number,
  row: { army_list_id?: number; ally_id?: number | null } = {},
): GoneRow =>
  ({
    unitId,
    snapshot: { name: "Griffon", band, total },
    row: { id: unitId, army_list_id: 1, ally_id: null, ...row },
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
    add(204, "sentinel"),
    add(204, "sentinel-2"),
    add(203, "russ"),
  ];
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

export const offeredOption = (
  id: number,
  unit_id: number,
  rest: object = {},
) => ({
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

export const offerCatalogue = (listId: number, bandId: number, rest: object) =>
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
    label: "the Tarantula's weapon pair, one Tarantula to a block (LB-243)",
    source: OFFER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const list12 = listOf({ armyListId: 12 });
      const summary = (units: UnitTaken[]) =>
        summaryLine(
          list12,
          priceList(offerCatalogues, units),
          [],
          listChoicesToMake(offerCatalogues, units),
        );
      const one = offerUnit(12, 233, "tarantula");
      expect(problems, "one: total", offerPrice(one).total, 20);
      expect(problems, "one: no count", countLines(offerCatalogues, one), []);
      expect(
        problems,
        "one: block",
        toMakeLine(offerCatalogues, one),
        "1 weapon is not yet chosen.",
      );
      expect(
        problems,
        "one: summary",
        summary([one]),
        "20 of 600 points. 1 choice is not yet made.",
      );
      const lascannon = taking(one, 294);
      expect(problems, "Lascannon: held", lascannon.options, [
        { unitOptionId: 294, models: 1 },
      ]);
      expect(problems, "Lascannon: total", offerPrice(lascannon).total, 75);
      expect(problems, "Lascannon: lines", linesOf(lascannon), [
        ["Twin Lascannon", "55pts"],
      ]);
      expect(
        problems,
        "Lascannon: block",
        toMakeLine(offerCatalogues, lascannon),
        null,
      );
      expect(
        problems,
        "Lascannon: a second press",
        stepping(lascannon, 294, 1),
        lascannon,
      );
      const second = offerUnit(12, 233, "tarantula-2");
      expect(
        problems,
        "two blocks: summary",
        summary([lascannon, second]),
        "95 of 600 points. 1 choice is not yet made.",
      );
      const both = [lascannon, taking(second, 298)];
      expect(problems, "two blocks: armed", summary(both), "125 of 600 points");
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
      expect(problems, "the first row", markup(0, "rest"), "Hand Flamer. ");
      expect(
        problems,
        "the second row, whole",
        markup(1).startsWith(
          '<span class="font-subtitle">\u2014or\u2014 </span>',
        ),
        true,
      );
      expect(problems, "the second row", markup(1, "rest"), "Laspistol. ");
      expect(
        problems,
        "the second row with no closing stop",
        markup(1, "rest", false),
        "Laspistol",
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
        { unitOptionId: 297, models: 1 },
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
      expect(problems, "the Sentinel", view(catalogues, add(204, "s")), []);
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
    label: "the Tarantula's block holds its Servitor and no count (LB-243)",
    source: "list 12 rows read 3 December 2026; Codex Space Wolves p61",
    run: () => {
      const problems: string[] = [];
      const one = offerUnit(12, 233, "tarantula");
      expect(
        problems,
        "one",
        [
          modelsLine(offerCatalogues, one),
          ...countLines(offerCatalogues, one).map((line) => line.label),
        ],
        ["Servitor ×1"],
      );
      expect(
        problems,
        "held",
        [one.models, one.vehicles],
        [{ 246: 1 }, undefined],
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
      expect(problems, "a row under it", markup(1, "rest"), "Axe");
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
        [9301, "10pts"],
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

const SECTIONS_SOURCE =
  "code brief part 4b pass 2b-i, rows read 4 December 2026; ids, names and columns the brief does not give are made up";

const sectionRow = (
  id: number,
  category: string,
  limit_scope: string,
  limit_max: number | null,
) => ({
  id,
  category,
  position: id,
  limit_scope,
  limit_max,
  limit_min: null,
  combination_counts_as_one: false,
  distinct_items: false,
});

const opening = (...sections: number[]) => ({
  unit_option_categories: sections.map((wargear_category_id, position) => ({
    wargear_category_id,
    position,
  })),
});

const sectionItem = (
  id: number,
  wargear_category_id: number,
  points: number | null,
  rest: object,
) =>
  itemRow(id, {
    wargear_category_id,
    position: id,
    points,
    affiliation_id: null,
    ...rest,
  });

const eligibility = (
  wargear_item_id: number,
  unit_id: number,
  excluded: boolean,
) => ({ wargear_item_id, unit_id, unit_type_id: null, excluded, position: 1 });

const sectionCatalogue = (listId: number, bandId: number, rest: object) =>
  offerCatalogue(listId, bandId, {
    itemComponents: [],
    itemEligibility: [],
    specialRules: [],
    ...rest,
  });

const sectionCatalogues = new Map([
  [
    5,
    sectionCatalogue(5, 50, {
      entries: [
        entry(11, 50, 1, PER_ENTRY, 300, { unit_id: 6 }),
        entry(9, 50, 2, PER_MODEL_UPGRADE, 10, { unit_id: 8 }),
        entry(12, 50, 3, PER_ENTRY, 320, { unit_id: 17 }),
        entry(10, 50, 4, PER_ENTRY, 325, { unit_id: 16 }),
        entry(14, 50, 5, PER_ENTRY, 90, { unit_id: 19 }),
      ],
      units: [
        unitRow(
          6,
          "Tactical Squad",
          profiles([
            [9, "Sergeant", 1, 1],
            [10, "Space Marine", 9, 9],
          ]),
          { unit_type_id: 2 },
        ),
        unitRow(
          8,
          "Veteran Sergeant",
          profiles([[12, "Veteran Sergeant", 1, 1]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          17,
          "Assault Squad",
          profiles([
            [26, "Sergeant", 1, 1],
            [27, "Space Marine", 9, 9],
          ]),
          { unit_type_id: 2 },
        ),
        unitRow(16, "Terminator Squad", profiles([[25, "Terminator", 5, 5]]), {
          unit_type_id: 2,
        }),
        unitRow(
          19,
          "Scout Squad",
          profiles([
            [30, "Sergeant", 1, 1],
            [31, "Scout", 4, 4],
          ]),
          { unit_type_id: 2 },
        ),
      ],
      weapons: [
        { id: 1060, name: "Chainsword" },
        { id: 1061, name: "Power Axe" },
        { id: 1062, name: "Power Fist" },
        { id: 1068, name: "Boltgun" },
        { id: 1069, name: "Flamer" },
        { id: 1070, name: "Grenade Launcher" },
        { id: 1079, name: "Assault Cannon" },
        { id: 1080, name: "Cyclone Missile Launcher" },
        { id: 1081, name: "Heavy Flamer" },
        { id: 1902, name: "Melta Bombs" },
        { id: 1082, name: "Autogun" },
        { id: 1083, name: "Boltgun" },
        { id: 1084, name: "Chainsword" },
        { id: 1085, name: "Needle Sniper Rifle" },
        { id: 1086, name: "Shotgun" },
        { id: 1087, name: "Sword" },
        { id: 1088, name: "Axe" },
      ],
      armour: [{ id: 1103, name: "Terminator Armour" }],
      sections: [
        sectionRow(14, "Assault Weapons", "model", null),
        sectionRow(15, "Special Weapons", "model", 1),
        sectionRow(19, "Armour", "model", 1),
        sectionRow(20, "Section 20", "model", null),
        sectionRow(21, "Terminator Heavy Weapons", "model", 1),
        sectionRow(22, "Scout Weapons", "model", null),
      ],
      items: [
        sectionItem(60, 14, 2, { weapon_id: 1060 }),
        sectionItem(61, 14, 7, { weapon_id: 1061 }),
        sectionItem(62, 14, 10, { weapon_id: 1062 }),
        sectionItem(68, 15, 3, { weapon_id: 1068 }),
        sectionItem(69, 15, 9, { weapon_id: 1069 }),
        sectionItem(70, 15, 18, { weapon_id: 1070 }),
        sectionItem(103, 19, 49, { armour_id: 1103 }),
        sectionItem(9020, 20, 5, { weapon_id: 1902 }),
        sectionItem(79, 21, 45, { weapon_id: 1079 }),
        sectionItem(80, 21, 55, { weapon_id: 1080 }),
        sectionItem(81, 21, 25, { weapon_id: 1081 }),
        ...(
          [
            [82, 1],
            [83, 3],
            [84, 2],
            [85, 10],
            [86, 2],
            [87, 1],
            [88, 1],
          ] as const
        ).map(([id, points], position) =>
          sectionItem(id, 22, points, { weapon_id: id + 1000, position }),
        ),
      ],
      itemEligibility: [eligibility(80, 16, true)],
      unitOptions: [
        offeredOption(12, 6, {
          unit_profile_id: 9,
          grant_mode: "add",
          ...opening(14),
        }),
        offeredOption(22, 6, { unit_profile_id: 9, to_unit_profile_id: 12 }),
        offeredOption(21, 8, {
          grant_mode: "take_any",
          ...opening(19, 14, 15, 20),
        }),
        offeredOption(34, 17, { grant_mode: "add", ...opening(14) }),
        offeredOption(36, 17, {
          unit_profile_id: 27,
          grant_mode: "add",
          quantity: 1,
          models_max: 2,
          ...opening(15),
        }),
        offeredOption(41, 17, { unit_profile_id: 26, to_unit_profile_id: 12 }),
        offeredOption(31, 16, {
          grant_mode: "replace",
          quantity: 1,
          models_max: 1,
          alternative: 1,
          ...opening(21),
        }),
        offeredOption(235, 16, {
          weapon_id: 1080,
          models_max: 1,
          alternative: 1,
        }),
        offeredOption(46, 19, {
          unit_profile_id: 30,
          grant_mode: "add",
          ...opening(14),
        }),
        offeredOption(48, 19, { grant_mode: "add", ...opening(22) }),
        offeredOption(51, 19, {
          unit_profile_id: 30,
          to_unit_profile_id: 12,
          grant_mode: "replace",
          option_group: "special",
        }),
      ],
      entryOptions: [optionPrice(55, 10, 235, 55, PER_MODEL_UPGRADE)],
    }),
  ],
  [
    2,
    sectionCatalogue(2, 20, {
      entries: [
        entry(26, 20, 1, PER_ENTRY, 75, { unit_id: 29 }),
        entry(27, 20, 2, PER_MODEL_UPGRADE, 10, { unit_id: 30 }),
      ],
      units: [
        unitRow(
          29,
          "Command Section",
          profiles([
            [37, "Profile 37", 1, 1],
            [38, "Colour-Sergeant", 1, 1],
            [39, "Profile 39", 1, 1],
            [40, "Profile 40", 1, 1],
          ]),
        ),
        unitRow(
          30,
          "Veteran Sergeant",
          profiles([[41, "Veteran Sergeant", 1, 1]]),
        ),
      ],
      weapons: [{ id: 1117, name: "Chainsword" }],
      sections: [sectionRow(27, "Assault Weapons", "model", null)],
      items: [sectionItem(117, 27, 2, { weapon_id: 1117 })],
      unitOptions: [
        offeredOption(65, 29, { grant_mode: "take_any", ...opening(27) }),
        offeredOption(86, 29, { unit_profile_id: 38, to_unit_profile_id: 41 }),
        offeredOption(56, 30, { grant_mode: "take_any", ...opening(27) }),
      ],
      entryOptions: [optionPrice(14, 26, 86, 5, PER_MODEL_UPGRADE)],
    }),
  ],
  [
    3,
    sectionCatalogue(3, 30, {
      entries: [
        entry(57, 30, 1, PER_ENTRY, 70, { unit_id: 60 }),
        entry(48, 30, 2, PER_MODEL_UPGRADE, 10, { unit_id: 51 }),
      ],
      units: [
        unitRow(
          60,
          "Arbitrator Squad",
          profiles([
            [80, "Leader", 1, 1],
            [81, "Arbitrators", 4, 4],
          ]),
        ),
        unitRow(
          51,
          "Arbitrator Champion",
          profiles([[66, "Arbitrator Champion", 1, 1]]),
        ),
      ],
      weapons: [
        { id: 1190, name: "Boltgun" },
        { id: 1941, name: "Shotgun" },
        { id: 1944, name: "Power Maul" },
      ],
      sections: [
        sectionRow(41, "Section 41", "model", null),
        sectionRow(43, "Adeptus Arbites Basic Weapons", "model", 1),
        sectionRow(44, "Section 44", "model", null),
      ],
      items: [
        sectionItem(9041, 41, 1, { weapon_id: 1941 }),
        sectionItem(190, 43, 3, { weapon_id: 1190 }),
        sectionItem(9044, 44, 5, { weapon_id: 1944 }),
      ],
      unitOptions: [
        offeredOption(127, 60, { unit_profile_id: 80, to_unit_profile_id: 66 }),
        offeredOption(105, 51, {
          grant_mode: "take_any",
          ...opening(41, 43, 44),
        }),
      ],
    }),
  ],
  [
    1,
    sectionCatalogue(1, 10, {
      entries: [
        entry(176, 10, 1, PER_ENTRY, 100),
        entry(198, 10, 2, PER_ENTRY, 60, { unit_id: 181 }),
        entry(184, 10, 3, PER_ENTRY, 50),
        entry(185, 10, 4, PER_ENTRY, 80),
        entry(1, 10, 5, PER_ENTRY, 100),
      ],
      units: [
        unitRow(176, "Command HQ", profiles([[196, "Colonel", 1, 1]])),
        unitRow(
          181,
          "Heavy Weapons Squad",
          profiles([[209, "Guardsman", 6, 6]]),
        ),
        unitRow(
          184,
          "Ratling Sniper Squad",
          profiles([[9184, "Ratling", 5, 5]]),
        ),
        unitRow(
          185,
          "Storm Trooper Squad",
          profiles([[9185, "Storm Trooper", 5, 5]]),
        ),
        unitRow(
          1,
          "Imperial Guard Squad",
          profiles([
            [1, "Sergeant", 1, 1],
            [2, "Guardsman", 9, 9],
          ]),
        ),
      ],
      weapons: [
        { id: 1353, name: "Chainsword" },
        { id: 1354, name: "Power Sword" },
        { id: 1372, name: "Boltgun" },
        { id: 1367, name: "Autocannon" },
        { id: 1368, name: "Heavy Bolter" },
      ],
      specialRules: [
        { id: 1379, name: "Crazed" },
        { id: 1381, name: "Dead Eye Shots" },
      ],
      sections: [
        sectionRow(10, "Assault Weapons", "model", null),
        sectionRow(72, "Command Weapons", "model", null),
        sectionRow(73, "Veteran Abilities", "unit", null),
        sectionRow(13, "Heavy Weapons", "team", 1),
      ],
      items: [
        sectionItem(353, 10, 2, { weapon_id: 1353 }),
        sectionItem(354, 10, 6, { weapon_id: 1354 }),
        sectionItem(372, 72, 3, { weapon_id: 1372 }),
        sectionItem(379, 73, 25, {
          special_rule_id: 1379,
          restriction: "Not Ratlings",
        }),
        sectionItem(380, 73, 50, {
          special_rule_id: 1379,
          restriction: "Ratlings only",
        }),
        sectionItem(381, 73, 25, { special_rule_id: 1381 }),
        sectionItem(367, 13, 16, { weapon_id: 1367 }),
        sectionItem(368, 13, 10, { weapon_id: 1368 }),
      ],
      itemEligibility: [
        eligibility(379, 184, true),
        eligibility(380, 184, false),
      ],
      unitOptions: [
        offeredOption(237, 176, {
          unit_profile_id: 196,
          grant_mode: "take_any",
          quantity: 1,
          ...opening(10, 72),
        }),
        offeredOption(392, 176, {
          whole_unit: true,
          grant_mode: "add",
          quantity: 1,
          option_group: "special",
          ...opening(73),
        }),
        offeredOption(255, 181, {
          whole_unit: true,
          grant_mode: "add",
          quantity: 3,
          ...opening(13),
        }),
        offeredOption(399, 184, {
          whole_unit: true,
          grant_mode: "add",
          quantity: 1,
          option_group: "special",
          ...opening(73),
        }),
        offeredOption(400, 185, {
          optional: false,
          whole_unit: true,
          grant_mode: "add",
          quantity: 1,
          option_group: "special",
          ...opening(73),
        }),
        offeredOption(1, 1, {
          unit_profile_id: 1,
          grant_mode: "add_or_replace",
          quantity: 1,
          ...opening(10),
        }),
      ],
    }),
  ],
  [
    6,
    sectionCatalogue(6, 60, {
      entries: [entry(223, 60, 1, PER_ENTRY, 60)],
      units: [unitRow(223, "Exarch", profiles([[9223, "Exarch", 1, 1]]))],
      specialRules: [{ id: 1114, name: "Rule 114" }],
      sections: [sectionRow(84, "Exarch Wargear", "model", 1)],
      items: [
        sectionItem(454, 84, 50, {
          special_rule_id: 1114,
          restriction: "Frag and Krak missiles",
        }),
      ],
      unitOptions: [
        offeredOption(333, 223, { grant_mode: "take_any", ...opening(84) }),
      ],
    }),
  ],
  [
    14,
    sectionCatalogue(14, 140, {
      entries: [entry(373, 140, 1, PER_MODEL, 11, { unit_id: 279 })],
      units: [
        unitRow(279, "Stormboyz Korps", profiles([[328, "Stormboyz", 5, 20]])),
      ],
      specialRules: [{ id: 1512, name: "Stormboy Jump Pack" }],
      sections: [sectionRow(93, "Stormboy Wargear", "model", 1)],
      items: [sectionItem(512, 93, 5, { special_rule_id: 1512 })],
      unitOptions: [
        offeredOption(465, 279, {
          whole_unit: true,
          grant_mode: "take_any",
          quantity: 1,
          ...opening(93),
        }),
      ],
    }),
  ],
  [
    16,
    sectionCatalogue(16, 160, {
      entries: [
        entry(373, 160, 1, PER_MODEL, 11, { unit_id: 279 }),
        entry(374, 160, 2, PER_MODEL_UPGRADE, 6, { unit_id: 266 }),
      ],
      units: [
        unitRow(279, "Stormboyz Korps", profiles([[328, "Stormboyz", 5, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(266, "Drillboss", profiles([[311, "Drillboss", 1, 1]]), {
          unit_type_id: 1,
        }),
      ],
      weapons: [{ id: 1600, name: "Krak Grenade" }],
      sections: [
        sectionRow(88, "Assault Weapons", "model", null),
        sectionRow(92, "Stikkbombz", "model", null),
      ],
      items: [sectionItem(1601, 92, 2, { weapon_id: 1600 })],
      unitOptions: [
        offeredOption(463, 279, {
          unit_profile_id: 328,
          grant_mode: "take_any",
          ...opening(88, 92),
        }),
        offeredOption(466, 279, {
          unit_profile_id: 328,
          to_unit_profile_id: 311,
          grant_mode: "replace",
          quantity: 1,
          models_max: 1,
          option_group: "special",
        }),
        offeredOption(427, 266, { grant_mode: "take_any", ...opening(88, 92) }),
      ],
    }),
  ],
]);

function sectionUnit(listId: number, entryId: number, key: string): UnitTaken {
  const unit = unitToAdd(
    sectionCatalogues,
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

const slot = (
  itemId: number,
  viaOptionId: number,
  profileId?: number,
): ItemSlot =>
  profileId === undefined
    ? { itemId, viaOptionId }
    : { itemId, viaOptionId, profileId };

const takingItems = (unit: UnitTaken, ...slots: ItemSlot[]) =>
  slots.reduce((held, each) => takeItem(sectionCatalogues, held, each), unit);

const steppingItem = (
  unit: UnitTaken,
  each: ItemSlot,
  times: number,
): UnitTaken =>
  times < 1
    ? unit
    : steppingItem(stepItem(sectionCatalogues, unit, each, 1), each, times - 1);

const upgraded = (unit: UnitTaken, optionId: number) =>
  takeOption(sectionCatalogues, unit, optionId);

const sectionRows = (unit: UnitTaken) =>
  optionPanel(sectionCatalogues, unit)?.groups.flatMap((group) =>
    group.options.map((offered) => [
      offered.key,
      offered.sections.map((section) => [
        section.id,
        section.items.map((item) => item.slot.itemId),
      ]),
    ]),
  );

const offeredRow = (unit: UnitTaken, key: string) =>
  optionPanel(sectionCatalogues, unit)
    ?.groups.flatMap((group) => group.options)
    .find((offered) => offered.key === key);

const itemLinesOf = (unit: UnitTaken) =>
  itemLines(sectionCatalogues, unit).map((line) => [line.label, line.price]);

const restrictions = (unit: UnitTaken, key: string) =>
  offeredRow(unit, key)?.sections.flatMap((section) =>
    section.items.map((item) => [item.slot.itemId, item.item.restriction]),
  );

const sectionTotal = (unit: UnitTaken) =>
  priceList(sectionCatalogues, [unit]).units[0].total;

const optionIds = (unit: UnitTaken) =>
  unit.options.map((taken) => taken.unitOptionId);

const sectionCases: ListEditorCase[] = [
  {
    id: "LE-50",
    label: "an option that opens a section stands as a head (LB-168)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const head = offeredRow(sectionUnit(5, 11, "tactical"), "12");
      expect(problems, "cost", head?.cost, null);
      expect(
        problems,
        "items",
        head?.sections.map((section) => [
          section.id,
          section.items.map((item) => [
            item.name,
            item.price,
            item.taken,
            item.open,
          ]),
        ]),
        [
          [
            14,
            [
              ["Chainsword", formatPoints(2), false, true],
              ["Power Axe", formatPoints(7), false, true],
              ["Power Fist", formatPoints(10), false, true],
            ],
          ],
        ],
      );
      expect(problems, "one section", head?.sections.length, 1);
      return problems;
    },
  },
  {
    id: "LE-51",
    label: "the Tactical Squad's Sergeant takes a Power Fist (LB-169)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const fist = takingItems(sectionUnit(5, 11, "tactical"), slot(62, 12, 9));
      expect(problems, "items", fist.items, [
        {
          itemId: 62,
          holder: "model",
          profileId: 9,
          holders: 1,
          viaOptionId: 12,
        },
      ]);
      expect(problems, "options", fist.options, [{ unitOptionId: 12 }]);
      expect(problems, "lines", itemLinesOf(fist), [
        ["Sergeant – Power Fist", "10pts"],
      ]);
      expect(
        problems,
        "no line for the opener",
        takenLines(
          sectionCatalogues,
          fist,
          priceList(sectionCatalogues, [fist]).units[0],
        ),
        [],
      );
      expect(problems, "total", sectionTotal(fist), 310);
      return problems;
    },
  },
  {
    id: "LE-52",
    label: "removing the last item takes the opener out",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const fist = takingItems(sectionUnit(5, 11, "tactical"), slot(62, 12, 9));
      const bare = removeItem(sectionCatalogues, fist, slot(62, 12, 9));
      expect(problems, "items", bare.items, []);
      expect(problems, "options", bare.options, []);
      return problems;
    },
  },
  {
    id: "LE-53",
    label: "the Veteran Sergeant's own sections (LB-166, LB-186)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const veteran = upgraded(sectionUnit(5, 11, "tactical"), 22);
      expect(problems, "rows", sectionRows(veteran), [
        ["22", []],
        [
          "22-21",
          [
            [19, [103]],
            [14, [60, 61, 62]],
            [15, [68, 69, 70]],
            [20, [9020]],
          ],
        ],
      ]);
      expect(
        problems,
        "the character's row",
        offeredRow(veteran, "22-21")?.character?.unitId,
        8,
      );
      const armoured = takingItems(veteran, slot(103, 21, 12));
      expect(problems, "items", armoured.items, [
        {
          itemId: 103,
          holder: "model",
          profileId: 12,
          holders: 1,
          viaOptionId: 21,
        },
      ]);
      expect(problems, "options", optionIds(armoured), [22]);
      expect(problems, "lines", itemLinesOf(armoured), [
        ["Veteran Sergeant \u2013 Terminator Armour", "49pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-54",
    label: "items move to the character and back (LB-186)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const fist = takingItems(sectionUnit(5, 11, "tactical"), slot(62, 12, 9));
      const veteran = upgraded(fist, 22);
      expect(problems, "moved across", veteran.items, [
        {
          itemId: 62,
          holder: "model",
          profileId: 12,
          holders: 1,
          viaOptionId: 21,
        },
      ]);
      expect(problems, "moved across: line", itemLinesOf(veteran), [
        ["Veteran Sergeant \u2013 Power Fist", "10pts"],
      ]);
      expect(problems, "moved across: options", optionIds(veteran), [22]);
      const armoured = takingItems(veteran, slot(103, 21, 12));
      const dropped = dropOption(sectionCatalogues, armoured, 22);
      expect(problems, "moved back", dropped.items, [
        {
          itemId: 62,
          holder: "model",
          profileId: 9,
          holders: 1,
          viaOptionId: 12,
        },
      ]);
      expect(problems, "moved back: options", optionIds(dropped), [12]);
      return problems;
    },
  },
  {
    id: "LE-55",
    label:
      "a section open to any model is not relisted where the character opens it (LB-186)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const assault = upgraded(sectionUnit(5, 12, "assault"), 41);
      expect(
        problems,
        "rows",
        optionPanel(sectionCatalogues, assault)?.groups.flatMap((group) =>
          group.options.map((offered) => [
            offered.key,
            offered.sections.map((section) => section.id),
          ]),
        ),
        [
          ["34", [14]],
          ["36", [15]],
          ["41", []],
          ["41-21", [19, 14, 15, 20]],
        ],
      );
      const veteran = takingItems(assault, slot(62, 34, 12));
      expect(problems, "not through 34", veteran.items, []);
      const character = takingItems(assault, slot(62, 21, 12));
      expect(problems, "the Veteran Sergeant's", character.items, [
        {
          itemId: 62,
          holder: "model",
          profileId: 12,
          holders: 1,
          viaOptionId: 21,
        },
      ]);
      const squad = steppingItem(character, slot(62, 34), 10);
      expect(
        problems,
        "the squad's, to nine",
        squad.items.map((taken) => [taken.viaOptionId, taken.holders]),
        [
          [21, 1],
          [34, 9],
        ],
      );
      expect(problems, "lines", itemLinesOf(squad), [
        ["Power Fist \u00d79", "90pts"],
        ["Veteran Sergeant \u2013 Power Fist", "10pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-56",
    label: "a full section moves one across, and a hold stops (LB-148)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const flamer = slot(69, 36, 27);
      const launcher = slot(70, 36, 27);
      const holders = (unit: UnitTaken) =>
        unit.items.map((taken) => [taken.itemId, taken.holders]);
      const two = steppingItem(sectionUnit(5, 12, "assault"), flamer, 2);
      expect(problems, "two Flamers", holders(two), [[69, 2]]);
      const moved = stepItem(sectionCatalogues, two, launcher, 1);
      expect(problems, "one across", holders(moved), [
        [69, 1],
        [70, 1],
      ]);
      expect(
        problems,
        "a hold stops",
        stepItem(sectionCatalogues, two, launcher, 1, true) === two,
        true,
      );
      const back = stepItem(sectionCatalogues, moved, flamer, 1);
      expect(problems, "and back", holders(back), [[69, 2]]);
      expect(
        problems,
        "never past two",
        [two, moved, back, steppingItem(two, flamer, 3)].map((unit) =>
          unit.items.reduce((total, taken) => total + taken.holders, 0),
        ),
        [2, 2, 2, 2],
      );
      return problems;
    },
  },
  {
    id: "LE-57",
    label:
      "the Colour-Sergeant takes none of the Veteran Sergeant's sections (LB-170)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const before = sectionUnit(2, 26, "command");
      const after = upgraded(before, 86);
      expect(problems, "upgraded", optionIds(after), [86]);
      expect(problems, "rows", sectionRows(after), sectionRows(before));
      expect(problems, "rows as offered", sectionRows(after), [
        ["65", [[27, [117]]]],
        ["86", []],
      ]);
      return problems;
    },
  },
  {
    id: "LE-58",
    label: "the Arbitrator Champion's sections (LB-166 · Later)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const champion = upgraded(sectionUnit(3, 57, "arbites"), 127);
      expect(
        problems,
        "sections",
        offeredRow(champion, "127-105")?.sections.map((section) => section.id),
        [41, 43, 44],
      );
      expect(
        problems,
        "items",
        takingItems(champion, slot(190, 105, 66)).items,
        [
          {
            itemId: 190,
            holder: "model",
            profileId: 66,
            holders: 1,
            viaOptionId: 105,
          },
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-59",
    label: "option 237's number is not read (LB-171)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const colonel = takingItems(
        sectionUnit(1, 176, "hq"),
        slot(353, 237, 196),
        slot(354, 237, 196),
        slot(372, 237, 196),
      );
      expect(
        problems,
        "items",
        colonel.items.map((taken) => [
          taken.itemId,
          taken.holders,
          taken.profileId,
        ]),
        [
          [353, 1, 196],
          [354, 1, 196],
          [372, 1, 196],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-60",
    label: "one ability for the whole unit; the second replaces the first",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const hq = takingItems(
        sectionUnit(1, 176, "hq"),
        slot(381, 392),
        slot(379, 392),
      );
      expect(problems, "items", hq.items, [
        { itemId: 379, holder: "unit", holders: 1, viaOptionId: 392 },
      ]);
      expect(problems, "options", optionIds(hq), [392]);
      return problems;
    },
  },
  {
    id: "LE-61",
    label: "eligibility: Crazed at 25 and at 50",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const offeredOf = (unit: UnitTaken, key: string) =>
        offeredRow(unit, key)?.sections.flatMap((section) =>
          section.items.map((item) => item.slot.itemId),
        );
      expect(
        problems,
        "Ratling Sniper Squad",
        offeredOf(sectionUnit(1, 184, "ratlings"), "399"),
        [380, 381],
      );
      expect(
        problems,
        "Command HQ",
        offeredOf(sectionUnit(1, 176, "hq"), "392"),
        [379, 381],
      );
      return problems;
    },
  },
  {
    id: "LE-62",
    label: "the Heavy Weapons Squad stops at three",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const autocannon = slot(367, 255);
      const bolter = slot(368, 255);
      const three = takingItems(
        steppingItem(sectionUnit(1, 198, "heavy"), autocannon, 2),
        bolter,
      );
      expect(problems, "items", three.items, [
        { itemId: 367, holder: "team", holders: 2, viaOptionId: 255 },
        { itemId: 368, holder: "team", holders: 1, viaOptionId: 255 },
      ]);
      expect(
        problems,
        "a fourth is refused",
        [
          stepItem(sectionCatalogues, three, autocannon, 1),
          stepItem(sectionCatalogues, three, bolter, 1),
        ].every((unit) => unit === three),
        true,
      );
      expect(
        problems,
        "lines",
        itemLines(sectionCatalogues, three).map((line) => [
          line.label,
          line.price,
          line.stepped,
          line.more,
        ]),
        [
          ["Autocannon ×2", "32pts", true, false],
          ["Heavy Bolter", "10pts", true, false],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-63",
    label: "a compulsory opener, a group of alternatives and a uniform choice",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const troopers = sectionUnit(1, 185, "troopers");
      expect(
        problems,
        "to make",
        choicesToMake(sectionCatalogues, troopers),
        1,
      );
      expect(
        problems,
        "to make: line",
        toMakeLine(sectionCatalogues, troopers),
        "1 choice is not yet made.",
      );
      expect(
        problems,
        "made",
        choicesToMake(sectionCatalogues, takingItems(troopers, slot(379, 400))),
        0,
      );
      const terminators = sectionUnit(5, 10, "terminators");
      const cyclone = upgraded(terminators, 235);
      const cannon = takingItems(cyclone, slot(79, 31));
      expect(problems, "the item drops 235", optionIds(cannon), [31]);
      expect(
        problems,
        "the item held",
        cannon.items.map((taken) => taken.itemId),
        [79],
      );
      const back = upgraded(cannon, 235);
      expect(
        problems,
        "235 drops the item",
        [optionIds(back), back.items],
        [[235], []],
      );
      expect(
        problems,
        "the group",
        optionPanel(sectionCatalogues, terminators)?.groups.flatMap((group) =>
          group.options.map((offered) => [
            offered.key,
            offered.choice,
            offered.sections.flatMap((section) =>
              section.items.map((item) => item.slot.itemId),
            ),
          ]),
        ),
        [
          ["31", "first", [79, 81]],
          ["235", "member", []],
        ],
      );
      const five = sectionUnit(14, 373, "stormboyz");
      const seven = withCount(five, countFields(sectionCatalogues, five)[0], 7);
      const packs = takingItems(seven, slot(512, 465));
      expect(problems, "seven", packs.items, [
        { itemId: 512, holder: "model", holders: 7, viaOptionId: 465 },
      ]);
      expect(problems, "seven: lines", itemLinesOf(packs), [
        ["Stormboy Jump Pack ×7", "35pts"],
      ]);
      const eight = stepCount(
        sectionCatalogues,
        packs,
        countLines(sectionCatalogues, packs)[0].key,
        1,
      );
      expect(
        problems,
        "eight",
        eight.items.map((taken) => taken.holders),
        [8],
      );
      return problems;
    },
  },
  {
    id: "LE-64",
    label: "option 1 is held in addition, with nothing put down",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = takingItems(
        sectionUnit(1, 1, "squad"),
        slot(354, 1, 1),
        slot(353, 1, 1),
      );
      expect(problems, "items", squad.items, [
        {
          itemId: 354,
          holder: "model",
          profileId: 1,
          holders: 1,
          viaOptionId: 1,
        },
        {
          itemId: 353,
          holder: "model",
          profileId: 1,
          holders: 1,
          viaOptionId: 1,
        },
      ]);
      expect(problems, "lines", itemLinesOf(squad), [
        ["Sergeant – Chainsword", "2pts"],
        ["Sergeant – Power Sword", "6pts"],
      ]);
      expect(problems, "total", sectionTotal(squad), 108);
      return problems;
    },
  },
  {
    id: "LE-65",
    label: "the Scout Squad's Veteran Sergeant (LB-186)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const scouts = upgraded(sectionUnit(5, 14, "scouts"), 51);
      const rows = sectionRows(scouts);
      expect(
        problems,
        "rows",
        rows?.map(([key]) => key),
        ["48", "51", "51-21", "51-48"],
      );
      expect(
        problems,
        "option 48 for the Veteran Sergeant",
        offeredRow(scouts, "51-48")?.sections.map((section) => section.id),
        [22],
      );
      const rifle = takingItems(scouts, slot(85, 48, 12));
      expect(problems, "the Veteran Sergeant's", rifle.items, [
        {
          itemId: 85,
          holder: "model",
          profileId: 12,
          holders: 1,
          viaOptionId: 48,
        },
      ]);
      const squad = steppingItem(rifle, slot(85, 48), 6);
      expect(
        problems,
        "the squad's, to four",
        squad.items.map((taken) => [taken.profileId ?? null, taken.holders]),
        [
          [12, 1],
          [null, 4],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-66",
    label: "the Veteran Sergeant takes a second Power Fist (LB-187)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const veteran = upgraded(sectionUnit(5, 11, "tactical"), 22);
      const fist = slot(62, 21, 12);
      const two = steppingItem(takingItems(veteran, fist), fist, 1);
      expect(
        problems,
        "items",
        two.items.map((taken) => [taken.itemId, taken.holders]),
        [[62, 2]],
      );
      expect(problems, "lines", itemLinesOf(two), [
        ["Veteran Sergeant \u2013 Power Fist \u00d72", "20pts"],
      ]);
      const line = itemLines(sectionCatalogues, two)[0];
      expect(
        problems,
        "steps",
        [line?.stepped, line?.more, line?.holdFewer],
        [true, true, true],
      );
      const armour = slot(103, 21, 12);
      const armoured = takingItems(veteran, armour);
      expect(
        problems,
        "Terminator Armour once",
        stepItem(sectionCatalogues, armoured, armour, 1) === armoured,
        true,
      );
      expect(
        problems,
        "Terminator Armour's line",
        itemLines(sectionCatalogues, armoured).map((each) => [
          each.label,
          each.stepped,
        ]),
        [["Veteran Sergeant \u2013 Terminator Armour", false]],
      );
      const sergeant = slot(62, 12, 9);
      const squad = takingItems(sectionUnit(5, 11, "tactical"), sergeant);
      expect(
        problems,
        "the Sergeant's own row stays at one",
        stepItem(sectionCatalogues, squad, sergeant, 1) === squad,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-67",
    label: "a second Power Fist does not go back to the squad (LB-186, LB-187)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const veteran = upgraded(sectionUnit(5, 12, "assault"), 41);
      const fist = slot(62, 21, 12);
      const two = steppingItem(takingItems(veteran, fist), fist, 1);
      const dropped = dropOption(sectionCatalogues, two, 41);
      expect(problems, "moved back", dropped.items, [
        { itemId: 62, holder: "model", holders: 1, viaOptionId: 34 },
      ]);
      expect(problems, "lines", itemLinesOf(dropped), [
        ["Power Fist", "10pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-68",
    label: "no restriction where eligibility rows decide (LB-188)",
    source: SECTIONS_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "Ratling Sniper Squad",
        restrictions(sectionUnit(1, 184, "ratlings"), "399"),
        [
          [380, null],
          [381, null],
        ],
      );
      expect(
        problems,
        "Storm Trooper Squad",
        restrictions(sectionUnit(1, 185, "troopers"), "400"),
        [
          [379, null],
          [381, null],
        ],
      );
      expect(
        problems,
        "Exarch",
        restrictions(sectionUnit(6, 223, "exarch"), "333"),
        [[454, "Frag and Krak missiles"]],
      );
      return problems;
    },
  },
];

const START_SOURCE =
  "pass 2b-ii, rows read 6 December 2026; ids, names and prices marked made up in the fixture are not live";

type Gear = {
  weapons?: [weapon: number, quantity: number, alternative: number][];
  armour?: [armour: number, alternative: number, save?: string][];
  cards?: number[];
  set?: number;
};

const geared = (rows: ProfileRow[], gear: Gear[]) =>
  profiles(rows).map((profile, index) => {
    const {
      weapons = [],
      armour = [],
      cards = [],
      set = 0,
    } = gear[index] ?? {};
    return {
      ...profile,
      default_alternative: set,
      unit_profile_weapons: weapons.map(
        ([weapon_id, quantity, alternative], position) => ({
          id: profile.id * 100 + position,
          weapon_id,
          quantity,
          alternative,
          position,
        }),
      ),
      unit_profile_armour: armour.map(
        ([armour_id, alternative, save_override = null], position) => ({
          armour_id,
          alternative,
          position,
          save_override,
        }),
      ),
      unit_profile_wargear_cards: cards.map((wargear_card_id, position) => ({
        wargear_card_id,
        position,
      })),
    };
  });

const rowsNamed = (rows: [number, string][]) =>
  rows.map(([id, name]) => ({ id, name }));

const GEAR = {
  weapons: rowsNamed([
    [1, "Chainsword"],
    [3, "Sword"],
    [6, "Bolt Pistol"],
    [8, "Laspistol"],
    [9, "Plasma Pistol"],
    [2, "Power Sword"],
    [11, "Lasgun"],
    [12, "Boltgun"],
    [15, "Power Fist"],
    [25, "Frag Grenade"],
    [26, "Krak Grenade"],
    [28, "Storm Bolter"],
    [73, "Deathspitter"],
    [91, "Bonesword"],
    [93, "Chainfist"],
    [97, "Thunder Hammer"],
    [104, "Lightning Claws"],
    [115, "Cyclone Missile Launcher"],
    [1079, "Assault Cannon"],
    [1081, "Heavy Flamer"],
    [1113, "Missile Launcher"],
    [1118, "Shuriken Catapult"],
    [1191, "Venom Cannon"],
    [5001, "Shotgun"],
    [5002, "Meltagun"],
    [5003, "Autogun"],
    [5004, "Autopistol"],
    [5005, "Gretchin Blunderbuss"],
    [5006, "Axe"],
  ]),
  armour: rowsNamed([
    [2, "Flak Armour"],
    [3, "Mesh Armour"],
    [4, "Carapace Armour"],
    [8, "Power Armour"],
    [10, "Terminator Armour"],
    [17, "Storm Shield"],
    [22, "Chitinous Armour"],
  ]).map((row) => ({ ...row, bars_bike: false, bars_jump_pack: false })),
  wargearCards: [
    { id: 8, name: "Targeter", points: null },
    { id: 140, name: "Claw of the Desert Tigers", points: null },
  ],
};

const WEAPON_CATEGORIES = new Map([
  [3, 1],
  [2, 1],
  [8, 2],
  [6, 2],
  [9, 2],
  [11, 3],
  [25, 6],
]);

const startCatalogue = (listId: number, rest: object) =>
  sectionCatalogue(listId, listId * 10, { ...GEAR, ...rest });

const startCatalogues = new Map([
  [
    5,
    startCatalogue(5, {
      entries: [
        entry(11, 50, 1, PER_ENTRY, 300, { unit_id: 6 }),
        entry(9, 50, 2, PER_MODEL_UPGRADE, 10, { unit_id: 8 }),
        entry(10, 50, 3, PER_ENTRY, 325, { unit_id: 16 }),
        entry(12, 50, 4, PER_ENTRY, 320, { unit_id: 17 }),
      ],
      units: [
        unitRow(
          6,
          "Tactical Squad",
          geared(
            [
              [9, "Sergeant", 1, 1],
              [10, "Space Marine", 9, 9],
            ],
            [0, 1].map(() => ({
              weapons: [
                [12, 1, 0],
                [6, 1, 0],
                [25, 1, 0],
              ],
              armour: [[8, 0]],
            })),
          ),
          { unit_type_id: 2 },
        ),
        unitRow(
          8,
          "Veteran Sergeant",
          geared([[12, "Veteran Sergeant", 1, 1]], []),
          {
            unit_type_id: 1,
          },
        ),
        unitRow(
          16,
          "Terminator Squad",
          geared(
            [[25, "Terminator", 5, 5]],
            [
              {
                weapons: [
                  [28, 1, 0],
                  [15, 1, 0],
                  [28, 1, 1],
                  [2, 1, 1],
                  [28, 1, 2],
                  [93, 1, 2],
                  [97, 1, 3],
                  [104, 2, 4],
                ],
                armour: [
                  [10, 0],
                  [17, 3],
                ],
                cards: [8],
              },
            ],
          ),
          { unit_type_id: 2 },
        ),
        unitRow(
          17,
          "Assault Squad",
          geared(
            [
              [26, "Sergeant", 1, 1],
              [27, "Space Marine", 9, 9],
            ],
            [0, 1].map(() => ({
              weapons: [
                [6, 2, 0],
                [25, 1, 0],
                [26, 1, 0],
                [6, 1, 1],
                [1, 1, 1],
                [25, 1, 1],
                [26, 1, 1],
              ],
              armour: [[8, 0]],
              set: 1,
            })),
          ),
          { unit_type_id: 2 },
        ),
      ],
      unitOptions: [
        offeredOption(22, 6, {
          unit_profile_id: 9,
          to_unit_profile_id: 12,
          grant_mode: "replace",
          quantity: 1,
          option_group: "special",
        }),
        offeredOption(10, 6, {
          unit_profile_id: 10,
          replaces_weapon_id: 12,
          grant_mode: "replace",
          quantity: 1,
          models_max: 1,
          ...opening(113),
        }),
        offeredOption(31, 16, {
          unit_profile_id: 25,
          replaces_weapon_id: 28,
          grant_mode: "replace",
          quantity: 1,
          models_max: 1,
          alternative: 1,
          ...opening(21),
        }),
        offeredOption(235, 16, {
          unit_profile_id: 25,
          weapon_id: 115,
          grant_mode: "add",
          quantity: 1,
          models_max: 1,
          alternative: 1,
          note: "Carried as well as the Storm Bolter.",
        }),
        offeredOption(41, 17, {
          unit_profile_id: 26,
          to_unit_profile_id: 12,
          grant_mode: "replace",
          quantity: 1,
          option_group: "special",
        }),
      ],
      entryOptions: [
        optionPrice(1, 10, 235, 55, PER_MODEL_UPGRADE),
        optionPrice(5, 12, 41, 10, PER_MODEL_UPGRADE),
      ],
      sections: [
        sectionRow(21, "Terminator Heavy Weapons", "model", 1),
        sectionRow(113, "Heavy Weapons", "model", 1),
      ],
      items: [
        sectionItem(79, 21, 45, { weapon_id: 1079 }),
        sectionItem(81, 21, 25, { weapon_id: 1081 }),
        sectionItem(1113, 113, 15, { weapon_id: 1113 }),
      ],
    }),
  ],
  [
    1,
    startCatalogue(1, {
      entries: [
        entry(193, 10, 1, PER_ENTRY, 100, { unit_id: 176 }),
        entry(208, 10, 2, PER_MODEL_UPGRADE, 25, { unit_id: 189 }),
      ],
      units: [
        unitRow(
          176,
          "Command HQ",
          geared(
            [
              [196, "Colonel", 1, 1],
              [197, "Captain", 1, 1],
              [198, "Guardsman", 4, 4],
            ],
            [
              {
                weapons: [
                  [8, 1, 0],
                  [3, 1, 0],
                ],
                armour: [[4, 0]],
              },
              {
                weapons: [
                  [8, 1, 0],
                  [3, 1, 0],
                ],
                armour: [[4, 0]],
              },
              {
                weapons: [
                  [11, 1, 0],
                  [25, 1, 0],
                ],
                armour: [[2, 0]],
              },
            ],
          ),
        ),
        unitRow(
          189,
          "Captain Al'Rahem",
          geared(
            [[220, "Al'Rahem", 1, 1]],
            [
              {
                weapons: [
                  [9, 1, 0],
                  [2, 1, 0],
                ],
                armour: [[4, 0]],
                cards: [140, 8],
              },
            ],
          ),
        ),
      ],
      unitOptions: [
        offeredOption(264, 176, {
          unit_profile_id: 197,
          to_unit_profile_id: 220,
          grant_mode: "replace",
          quantity: 1,
          alternative: 1,
          option_group: "special",
        }),
      ],
    }),
  ],
  [
    12,
    startCatalogue(12, {
      entries: [entry(228, 120, 1, PER_MODEL, 34, { unit_id: 210 })],
      units: [
        unitRow(
          210,
          "Wolf Guard Pack",
          geared(
            [[243, "Wolf Guard", 5, 20]],
            [
              {
                weapons: [
                  [6, 1, 0],
                  [12, 1, 0],
                  [25, 1, 0],
                ],
                armour: [[8, 0]],
              },
            ],
          ),
        ),
      ],
      unitOptions: [
        offeredOption(288, 210, {
          armour_id: 10,
          replaces_armour_id: 8,
          grant_mode: "replace",
          whole_unit: true,
          quantity: 1,
          unit_option_replaced_weapons: [
            { weapon_id: 6, position: 0 },
            { weapon_id: 12, position: 1 },
            { weapon_id: 25, position: 2 },
          ],
        }),
      ],
      entryOptions: [optionPrice(2, 228, 288, 16, PER_MODEL_UPGRADE)],
    }),
  ],
  [
    13,
    startCatalogue(13, {
      entries: [entry(286, 130, 1, PER_MODEL, 11, { unit_id: 227 })],
      units: [
        unitRow(
          227,
          "Guardian Squad",
          geared(
            [
              [267, "Leader", 1, 1],
              [268, "Guardian", 4, 9],
            ],
            [0, 1].map(() => ({ weapons: [[11, 1, 0]], armour: [[3, 0]] })),
          ),
        ),
      ],
      unitOptions: [
        offeredOption(339, 227, {
          weapon_id: 8,
          replaces_weapon_id: 11,
          grant_mode: "replace",
          whole_unit: true,
          quantity: 2,
          alternative: 1,
        }),
        offeredOption(18, 227, {
          replaces_weapon_id: 11,
          grant_mode: "replace",
          quantity: 1,
          models_max: 1,
          ...opening(118),
        }),
      ],
      entryOptions: [optionPrice(3, 286, 339, 0, PER_ENTRY)],
      sections: [sectionRow(118, "Guardian Weapons", "model", 1)],
      items: [sectionItem(1118, 118, 5, { weapon_id: 1118 })],
    }),
  ],
  [
    9,
    startCatalogue(9, {
      entries: [entry(93, 90, 1, PER_ENTRY, 200, { unit_id: 93 })],
      units: [
        unitRow(
          93,
          "Hive Tyrant",
          geared(
            [[119, "Hive Tyrant", 1, 1]],
            [
              {
                weapons: [
                  [73, 1, 0],
                  [91, 2, 0],
                ],
                armour: [[22, 0, "4+"]],
              },
            ],
          ),
        ),
      ],
      unitOptions: [
        offeredOption(9901, 93, {
          unit_profile_id: 119,
          weapon_id: 1191,
          replaces_weapon_id: 73,
          grant_mode: "replace",
          quantity: 1,
        }),
      ],
      entryOptions: [optionPrice(4, 93, 9901, 10, PER_MODEL_UPGRADE)],
    }),
  ],
  [
    15,
    startCatalogue(15, {
      entries: [
        entry(501, 150, 1, PER_MODEL, 10, { unit_id: 63 }),
        entry(502, 150, 2, PER_MODEL, 3, { unit_id: 301 }),
        entry(503, 150, 3, PER_ENTRY, 40, { unit_id: 302 }),
      ],
      units: [
        unitRow(
          63,
          "Servitor Squad",
          geared(
            [[84, "Servitor", 5, 20]],
            [
              {
                weapons: [
                  [11, 1, 0],
                  [5001, 1, 1],
                ],
                armour: [[2, 0]],
              },
            ],
          ),
        ),
        unitRow(
          301,
          "Gretchin Mob",
          geared(
            [
              [334, "Gretchin", 10, 40],
              [335, "Super Gretchin", 0, 40],
            ],
            [0, 1].map(() => ({
              weapons: [
                [5003, 1, 0],
                [5004, 1, 1],
                [5005, 1, 2],
              ],
              armour: [[2, 0]],
            })),
          ),
        ),
        unitRow(
          302,
          "Battle Standard",
          geared(
            [[90, "Standard Bearer", 1, 1]],
            [
              {
                weapons: [
                  [6, 1, 0],
                  [5006, 1, 0],
                  [12, 1, 1],
                ],
              },
            ],
          ),
        ),
      ],
      unitOptions: [
        offeredOption(121, 63, {
          unit_profile_id: 84,
          weapon_id: 5002,
          replaces_weapon_id: 11,
          grant_mode: "replace",
          quantity: 1,
        }),
        offeredOption(480, 301, {
          unit_profile_id: 334,
          to_unit_profile_id: 335,
          grant_mode: "replace",
          whole_unit: true,
          quantity: 1,
          option_group: "special",
        }),
      ],
      entryOptions: [
        optionPrice(6, 501, 121, 8, PER_MODEL_UPGRADE),
        optionPrice(7, 502, 480, 2, PER_MODEL_UPGRADE),
      ],
    }),
  ],
  [
    7,
    startCatalogue(7, {
      weapons: GEAR.weapons.map((row) => ({
        ...row,
        category_id: WEAPON_CATEGORIES.get(row.id) ?? null,
      })),
      entries: [entry(21, 70, 1, PER_ENTRY, 100, { unit_id: 1 })],
      units: [
        unitRow(
          1,
          "Imperial Guard Squad",
          geared(
            [
              [1, "Sergeant", 1, 1],
              [2, "Guardsman", 9, 9],
            ],
            [
              {
                weapons: [
                  [8, 1, 0],
                  [3, 1, 0],
                  [25, 1, 0],
                ],
                armour: [[2, 0]],
              },
              {
                weapons: [
                  [11, 1, 0],
                  [25, 1, 0],
                ],
                armour: [[2, 0]],
              },
            ],
          ),
        ),
      ],
      unitOptions: [
        offeredOption(1, 1, {
          unit_profile_id: 1,
          grant_mode: "add_or_replace",
          quantity: 1,
          ...opening(10),
        }),
      ],
      sections: [sectionRow(10, "Assault Weapons", "model", null)],
      items: [
        sectionItem(358, 10, 2, { weapon_id: 6 }),
        sectionItem(354, 10, 6, { weapon_id: 2 }),
        sectionItem(355, 10, 1, { weapon_id: 3 }),
        sectionItem(360, 10, 1, { weapon_id: 8 }),
        sectionItem(361, 10, 4, { weapon_id: 9 }),
      ],
    }),
  ],
]);

function startUnit(listId: number, entryId: number, key: string): UnitTaken {
  const unit = unitToAdd(
    startCatalogues,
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

const startOf = (unit: UnitTaken) =>
  startingLines(startCatalogues, unit).map((line) => line.label);

const startTaking = (unit: UnitTaken, optionId: number) =>
  takeOption(startCatalogues, unit, optionId);

const startPanel = (unit: UnitTaken) =>
  optionPanel(startCatalogues, unit)?.groups.flatMap((group) =>
    group.options.map((offered) => [
      offered.id,
      offered.cost,
      offered.inPlaceOf,
      offered.keeps,
    ]),
  );

const startTaken = (unit: UnitTaken) =>
  takenLines(
    startCatalogues,
    unit,
    priceList(startCatalogues, [unit]).units[0],
  ).map((line) => [line.label, line.price]);

const startItems = (unit: UnitTaken) =>
  itemLines(startCatalogues, unit).map((line) => [line.label, line.price]);

const sentenceOf = (unit: UnitTaken, optionId: number) => {
  const panel = optionPanel(startCatalogues, unit);
  const offered = panel?.groups
    .flatMap((group) => group.options)
    .find((row) => row.id === optionId);
  if (!panel || !offered) {
    return null;
  }
  return renderToStaticMarkup(
    createElement(OptionSentence, {
      option: offered.keeps
        ? { ...offered.option, note: null }
        : offered.option,
      previous: offered.previous,
      members: offered.members,
      profiles: panel.profiles,
      unitId: panel.unitId,
      links: false,
      stop: false,
      part: "rest",
    }),
  )
    .replace(/<[^>]+>/g, "")
    .trim();
};

const startCases: ListEditorCase[] = [
  {
    id: "LE-69",
    label:
      "one line each for weapons and armour where every profile matches (LB-172, LB-173)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "lines", startOf(startUnit(5, 11, "tactical")), [
        "Boltgun, Bolt Pistol, Frag Grenade",
        "Power Armour",
      ]);
      return problems;
    },
  },
  {
    id: "LE-70",
    label:
      "a Veteran Sergeant with no gear keeps the Sergeant's (LB-177, LB-190)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(5, 11, "tactical");
      expect(
        problems,
        "the upgrade's price",
        startPanel(squad)?.find((row) => row[0] === 22),
        [22, "10pts", null, null],
      );
      expect(problems, "lines", startOf(startTaking(squad, 22)), [
        "Boltgun, Bolt Pistol, Frag Grenade",
        "Power Armour",
      ]);
      return problems;
    },
  },
  {
    id: "LE-71",
    label: "an item in place of a weapon one model of nine carries (LB-178)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = takeItem(
        startCatalogues,
        startUnit(5, 11, "tactical"),
        slot(1113, 10, 10),
      );
      expect(problems, "the item's line", startItems(squad), [
        ["Space Marine – Missile Launcher, in place of Boltgun", "15pts"],
      ]);
      expect(problems, "lines", startOf(squad), [
        "Boltgun, Bolt Pistol, Frag Grenade",
        "Power Armour",
      ]);
      expect(
        problems,
        "the head's row",
        startPanel(squad)?.find((row) => row[0] === 10),
        [10, null, "Boltgun", null],
      );
      return problems;
    },
  },
  {
    id: "LE-72",
    label:
      "the Terminators' group: in place of, carried as well as, and the Cyclone's price (LB-174, LB-189 to LB-192)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(5, 10, "terminators");
      expect(problems, "lines", startOf(squad), [
        "Storm Bolter, Power Fist",
        "Terminator Armour",
        "Targeter",
      ]);
      expect(problems, "the group", startPanel(squad), [
        [31, null, "Storm Bolter", null],
        [235, "55pts", null, "Storm Bolter"],
      ]);
      expect(
        problems,
        "the Cyclone's words",
        sentenceOf(squad, 235),
        "Cyclone Missile Launcher",
      );
      const cannon = takeItem(startCatalogues, squad, slot(79, 31, 25));
      expect(problems, "the item's line", startItems(cannon), [
        ["Terminator – Assault Cannon, in place of Storm Bolter", "45pts"],
      ]);
      expect(problems, "lines with the cannon", startOf(cannon), [
        "Storm Bolter, Power Fist",
        "Terminator Armour",
        "Targeter",
      ]);
      return problems;
    },
  },
  {
    id: "LE-73",
    label: "the Assault Squad starts on its default set (LB-175, LB-181)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "lines", startOf(startUnit(5, 12, "assault")), [
        "Bolt Pistol, Chainsword, Frag Grenade, Krak Grenade",
        "Power Armour",
      ]);
      return problems;
    },
  },
  {
    id: "LE-74",
    label:
      "profiles that differ are led by name; an upgrade with its own gear and cards (LB-172 to LB-174, LB-177, LB-190)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const command = startUnit(1, 193, "command");
      expect(problems, "lines", startOf(command), [
        "Colonel – Laspistol, Sword",
        "Captain – Laspistol, Sword",
        "Guardsman – Lasgun, Frag Grenade",
        "Colonel – Carapace Armour",
        "Captain – Carapace Armour",
        "Guardsman – Flak Armour",
      ]);
      expect(problems, "the upgrade's price", startPanel(command), [
        [264, "25pts", null, null],
      ]);
      expect(
        problems,
        "lines with Al'Rahem",
        startOf(startTaking(command, 264)),
        [
          "Colonel – Laspistol, Sword",
          "Al'Rahem – Plasma Pistol, Power Sword",
          "Guardsman – Lasgun, Frag Grenade",
          "Colonel – Carapace Armour",
          "Al'Rahem – Carapace Armour",
          "Guardsman – Flak Armour",
          "Al'Rahem – Claw of the Desert Tigers, Targeter",
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-75",
    label:
      "a whole-unit replacement clears the lines it names (LB-178, LB-190)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pack = startUnit(12, 228, "wolf-guard");
      expect(problems, "lines", startOf(pack), [
        "Bolt Pistol, Boltgun, Frag Grenade",
        "Power Armour",
      ]);
      expect(problems, "the price, several models", startPanel(pack), [
        [288, "+16pts per model", null, null],
      ]);
      const armoured = startTaking(pack, 288);
      expect(problems, "lines with the armour", startOf(armoured), []);
      expect(problems, "the taken line", startTaken(armoured), [
        ["Terminator Armour ×5, in place of Power Armour", "80pts"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-76",
    label:
      "a replacement across two profiles; one open to any model takes nothing off (LB-178, LB-189)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(13, 286, "guardians");
      expect(problems, "lines", startOf(squad), ["Lasgun", "Mesh Armour"]);
      expect(
        problems,
        "a replacement under a head",
        sentenceOf(squad, 339),
        "2 × Laspistol, in place of Lasgun",
      );
      const catapult = takeItem(startCatalogues, squad, slot(1118, 18));
      expect(problems, "lines with one catapult", startOf(catapult), [
        "Lasgun",
        "Mesh Armour",
      ]);
      const pistols = startTaking(squad, 339);
      expect(problems, "lines with pistols", startOf(pistols), ["Mesh Armour"]);
      expect(problems, "the taken line", startTaken(pistols), [
        ["Laspistol ×10, in place of Lasgun", "Free"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-77",
    label:
      "a single model's replaced weapon leaves its line; a save shown as the page shows it (LB-173, LB-178)",
    source: START_SOURCE,
    run: () => {
      const problems: string[] = [];
      const tyrant = startUnit(9, 93, "tyrant");
      expect(problems, "lines", startOf(tyrant), [
        "Deathspitter, 2 × Bonesword",
        "Chitinous Armour (4+)",
      ]);
      const cannon = startTaking(tyrant, 9901);
      expect(problems, "lines with the cannon", startOf(cannon), [
        "2 × Bonesword",
        "Chitinous Armour (4+)",
      ]);
      expect(problems, "the taken line", startTaken(cannon), [
        ["Venom Cannon, in place of Deathspitter", "10pts"],
      ]);
      return problems;
    },
  },
];

const SETS_SOURCE =
  "pass 2b-iii-a, rows read 6 December 2026; ids, names and prices in list 15 are made up but for the profiles' and options' ids";

const setStepping = (
  unit: UnitTaken,
  profileId: number,
  alternative: number,
  times = 1,
  holding = false,
) =>
  Array.from({ length: times }).reduce<UnitTaken>(
    (taken) =>
      stepSet(startCatalogues, taken, profileId, alternative, 1, holding),
    unit,
  );

const setCounting = (unit: UnitTaken, key: string, by: 1 | -1, times = 1) =>
  Array.from({ length: times }).reduce<UnitTaken>(
    (taken) => stepCount(startCatalogues, taken, key, by),
    unit,
  );

const setsOffered = (unit: UnitTaken) =>
  optionPanel(startCatalogues, unit)?.sets.map((profile) => [
    profile.name,
    profile.sets.map((set) => [set.label, set.taken, set.open]),
  ]);

const controls = (unit: UnitTaken) =>
  startingLines(startCatalogues, unit).flatMap((line) =>
    line.set
      ? [
          [
            line.label,
            line.set.single,
            line.set.more,
            line.set.holdFewer,
            line.set.holdMore,
          ],
        ]
      : [],
  );

const setCases: ListEditorCase[] = [
  {
    id: "LE-78",
    label:
      "the sets offered under the profile; a set taken stands as a line of its own (LB-175, LB-176)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(5, 10, "terminators");
      expect(problems, "the sets offered", setsOffered(squad), [
        [
          "Terminator",
          [
            ["Storm Bolter, Power Sword", false, true],
            ["Storm Bolter, Chainfist", false, true],
            ["Thunder Hammer, Storm Shield", false, true],
            ["2 × Lightning Claws", false, true],
          ],
        ],
      ]);
      const hammer = setStepping(squad, 25, 3);
      expect(problems, "lines", startOf(hammer), [
        "Terminator ×4 – Storm Bolter, Power Fist",
        "Terminator ×1 – Thunder Hammer, Storm Shield",
        "Terminator Armour",
        "Targeter",
      ]);
      expect(problems, "the set's line", controls(hammer), [
        [
          "Terminator ×1 – Thunder Hammer, Storm Shield",
          false,
          true,
          false,
          true,
        ],
      ]);
      expect(problems, "the set's row", setsOffered(hammer)?.[0][1], [
        ["Storm Bolter, Power Sword", false, true],
        ["Storm Bolter, Chainfist", false, true],
        ["Thunder Hammer, Storm Shield", true, false],
        ["2 × Lightning Claws", false, true],
      ]);
      expect(
        problems,
        "one fewer",
        startOf(stepSet(startCatalogues, hammer, 25, 3, -1)),
        startOf(squad),
      );
      return problems;
    },
  },
  {
    id: "LE-79",
    label:
      "a hold stops when the default set is empty; a press takes from the set taken last (LB-176)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = setStepping(
        setStepping(startUnit(5, 10, "terminators"), 25, 3, 4, true),
        25,
        4,
      );
      expect(
        problems,
        "a hold with none on the default",
        setStepping(squad, 25, 4, 1, true) === squad,
        true,
      );
      expect(problems, "a press", startOf(setStepping(squad, 25, 4)), [
        "Terminator ×3 – Thunder Hammer, Storm Shield",
        "Terminator ×2 – 2 × Lightning Claws",
        "Terminator Armour",
        "Targeter",
      ]);
      return problems;
    },
  },
  {
    id: "LE-80",
    label:
      "models taken out come off the default set first, then off the set taken last (LB-176)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const mob = setStepping(
        setCounting(startUnit(15, 502, "gretchin"), "334", 1, 2),
        334,
        1,
        3,
      );
      expect(
        problems,
        "off the default",
        startOf(setCounting(mob, "334", -1)),
        ["Gretchin ×8 – Autogun", "Gretchin ×3 – Autopistol", "Flak Armour"],
      );
      const full = setStepping(mob, 334, 2, 9);
      expect(problems, "none on the default", startOf(full), [
        "Gretchin ×3 – Autopistol",
        "Gretchin ×9 – Gretchin Blunderbuss",
        "Flak Armour",
      ]);
      expect(
        problems,
        "off the set taken last",
        startOf(setCounting(full, "334", -1, 2)),
        [
          "Gretchin ×3 – Autopistol",
          "Gretchin ×7 – Gretchin Blunderbuss",
          "Flak Armour",
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-81",
    label:
      "a single model's set replaces its default; an upgrade with no gear keeps the set (LB-176, LB-194)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(5, 12, "assault");
      expect(problems, "the sets offered", setsOffered(squad), [
        [
          "Sergeant",
          [["2 × Bolt Pistol, Frag Grenade, Krak Grenade", false, true]],
        ],
        [
          "Space Marine",
          [["2 × Bolt Pistol, Frag Grenade, Krak Grenade", false, true]],
        ],
      ]);
      const pistols = setStepping(squad, 26, 0);
      expect(problems, "lines", startOf(pistols), [
        "Sergeant – 2 × Bolt Pistol, Frag Grenade, Krak Grenade",
        "Space Marine – Bolt Pistol, Chainsword, Frag Grenade, Krak Grenade",
        "Power Armour",
      ]);
      expect(problems, "the set's line", controls(pistols), [
        [
          "Sergeant – 2 × Bolt Pistol, Frag Grenade, Krak Grenade",
          true,
          false,
          false,
          false,
        ],
      ]);
      const veteran = startTaking(pistols, 41);
      expect(problems, "lines with the upgrade", startOf(veteran), [
        "Veteran Sergeant – 2 × Bolt Pistol, Frag Grenade, Krak Grenade",
        "Space Marine – Bolt Pistol, Chainsword, Frag Grenade, Krak Grenade",
        "Power Armour",
      ]);
      expect(
        problems,
        "the default put back",
        startOf(removeSet(startCatalogues, veteran, 26, 0)),
        ["Bolt Pistol, Chainsword, Frag Grenade, Krak Grenade", "Power Armour"],
      );
      return problems;
    },
  },
  {
    id: "LE-82",
    label:
      "an item in place of a weapon only some sets carry, and dropped when none carries it (LB-193)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(5, 10, "terminators");
      expect(problems, "most", optionMost(startCatalogues, squad, 31), 1);
      const cannon = setStepping(
        takeItem(startCatalogues, squad, slot(79, 31, 25)),
        25,
        3,
        4,
      );
      expect(problems, "off the default set", startOf(cannon), [
        "Terminator ×1 – Power Fist",
        "Terminator ×4 – Thunder Hammer, Storm Shield",
        "Terminator Armour",
        "Targeter",
      ]);
      const sword = setStepping(cannon, 25, 1);
      expect(problems, "off the first set that carries it", startOf(sword), [
        "Terminator ×1 – Power Sword",
        "Terminator ×4 – Thunder Hammer, Storm Shield",
        "Terminator Armour",
        "Targeter",
      ]);
      const claws = setStepping(sword, 25, 4);
      expect(problems, "the item dropped", startItems(claws), []);
      expect(
        problems,
        "the opener dropped",
        claws.options.map((taken) => taken.unitOptionId),
        [],
      );
      expect(problems, "none open", optionMost(startCatalogues, claws, 31), 0);
      expect(problems, "lines", startOf(claws), [
        "Terminator ×4 – Thunder Hammer, Storm Shield",
        "Terminator ×1 – 2 × Lightning Claws",
        "Terminator Armour",
        "Targeter",
      ]);
      return problems;
    },
  },
  {
    id: "LE-83",
    label:
      "an option in place of a weapon one set carries drops to fit as models move off it (LB-193)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const melta = stepOption(
        startCatalogues,
        stepOption(
          startCatalogues,
          startTaking(startUnit(15, 501, "servitors"), 121),
          121,
          1,
        ),
        121,
        1,
      );
      expect(problems, "three taken", startTaken(melta), [
        ["Meltagun ×3, in place of Lasgun", "24pts"],
      ]);
      const shotguns = setStepping(melta, 84, 1, 3);
      expect(problems, "two left", startTaken(shotguns), [
        ["Meltagun ×2, in place of Lasgun", "16pts"],
      ]);
      expect(problems, "lines", startOf(shotguns), [
        "Servitor ×3 – Shotgun",
        "Flak Armour",
      ]);
      return problems;
    },
  },
  {
    id: "LE-84",
    label: "a whole mob upgraded keeps each model's set (LB-194)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const mob = setStepping(startUnit(15, 502, "gretchin"), 334, 2, 4);
      expect(problems, "lines", startOf(mob), [
        "Gretchin ×6 – Autogun",
        "Gretchin ×4 – Gretchin Blunderbuss",
        "Flak Armour",
      ]);
      const upgraded = startTaking(mob, 480);
      expect(problems, "lines upgraded", startOf(upgraded), [
        "Super Gretchin ×6 – Autogun",
        "Super Gretchin ×4 – Gretchin Blunderbuss",
        "Flak Armour",
      ]);
      expect(problems, "the set's line upgraded", controls(upgraded), [
        ["Super Gretchin ×4 – Gretchin Blunderbuss", false, true, true, true],
      ]);
      return problems;
    },
  },
  {
    id: "LE-85",
    label: "a unit whose only choice is its sets has a panel (LB-176)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const standard = startUnit(15, 503, "standard");
      const panel = optionPanel(startCatalogues, standard);
      expect(
        problems,
        "the groups",
        panel?.groups.map((group) => [group.label, group.options.length]),
        [["Wargear", 0]],
      );
      expect(problems, "the sets offered", setsOffered(standard), [
        ["Standard Bearer", [["Boltgun", false, true]]],
      ]);
      const boltgun = setStepping(standard, 90, 1);
      expect(problems, "lines", startOf(boltgun), ["Boltgun"]);
      expect(problems, "the set's line", controls(boltgun), [
        ["Boltgun", true, false, false, false],
      ]);
      return problems;
    },
  },
  {
    id: "LE-86",
    label:
      "the Cyclone's row leaves out the Storm Bolter where no model carries one (LB-195, LB-196)",
    source: SETS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const cyclone = (unit: UnitTaken) =>
        optionPanel(startCatalogues, unit)
          ?.groups.flatMap((group) => group.options)
          .filter((offered) => offered.id === 235)
          .map((offered) => [offered.keeps, offered.option.note, offered.open]);
      expect(
        problems,
        "two on Thunder Hammer",
        cyclone(setStepping(startUnit(5, 10, "terminators"), 25, 3, 2)),
        [["Storm Bolter", "Carried as well as the Storm Bolter.", true]],
      );
      expect(
        problems,
        "all on Thunder Hammer",
        cyclone(setStepping(startUnit(5, 10, "terminators"), 25, 3, 5)),
        [[null, null, true]],
      );
      return problems;
    },
  },
];

const PUT_DOWN_SOURCE =
  "pass 2b-iii-b; option 1 and the Sergeant's weapons as read 7 December 2026, the rows' ids made up";

const LASPISTOL = 100;
const SWORD = 101;

const sergeantOption = (unit: UnitTaken) =>
  optionPanel(startCatalogues, unit)
    ?.groups.flatMap((group) => group.options)
    .find((offered) => offered.id === 1);

const startingOf = (unit: UnitTaken) =>
  sergeantOption(unit)?.starting.map((weapon) => [
    weapon.name,
    weapon.carried,
    weapon.open,
  ]);

const guardItem = (unit: UnitTaken, name: string): ItemSlot => {
  const found = sergeantOption(unit)
    ?.sections.flatMap((section) => section.items)
    .find((item) => item.name === name);
  if (!found) {
    throw new Error(`no item ${name} under option 1`);
  }
  return found.slot;
};

const guardTaking = (unit: UnitTaken, ...names: string[]) =>
  names.reduce(
    (held, name) => takeItem(startCatalogues, held, guardItem(held, name)),
    unit,
  );

const puttingDown = (unit: UnitTaken, ...rows: number[]) =>
  rows.reduce(
    (held, row) => putDownWeapon(startCatalogues, held, 1, row),
    unit,
  );

const putDownCases: ListEditorCase[] = [
  {
    id: "LE-87",
    label:
      "a Sergeant's starting weapons stand under the head, their “×” off until an item stands in (LB-179, LB-180)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = startUnit(7, 21, "squad");
      expect(problems, "none taken", startingOf(squad), [
        ["Laspistol", true, false],
        ["Sword", true, false],
      ]);
      expect(
        problems,
        "put down with nothing in its place",
        puttingDown(squad, LASPISTOL) === squad,
        true,
      );
      const armed = guardTaking(squad, "Bolt Pistol");
      expect(problems, "one item taken", startingOf(armed), [
        ["Laspistol", true, true],
        ["Sword", true, true],
      ]);
      expect(
        problems,
        "items after them",
        sergeantOption(armed)?.sections.flatMap((section) =>
          section.items.map((item) => [item.name, item.taken]),
        ),
        [
          ["Power Sword", false],
          ["Bolt Pistol", true],
          ["Plasma Pistol", false],
        ],
      );
      expect(
        problems,
        "elsewhere",
        optionPanel(startCatalogues, startUnit(5, 10, "terminators"))
          ?.groups.flatMap((group) => group.options)
          .flatMap((offered) => offered.starting),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-88",
    label:
      "a weapon put down leaves the starting line and its row shows “+”; taken back, it returns (LB-179)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = guardTaking(startUnit(7, 21, "squad"), "Bolt Pistol");
      expect(problems, "before", startOf(armed), [
        "Sergeant – Laspistol, Sword, Frag Grenade",
        "Guardsman – Lasgun, Frag Grenade",
        "Flak Armour",
      ]);
      const down = puttingDown(armed, LASPISTOL);
      expect(problems, "held", down.putDown, [
        { rowId: LASPISTOL, viaOptionId: 1 },
      ]);
      expect(problems, "rows", startingOf(down), [
        ["Laspistol", false, true],
        ["Sword", true, false],
      ]);
      expect(problems, "starting lines", startOf(down), [
        "Sergeant – Sword, Frag Grenade",
        "Guardsman – Lasgun, Frag Grenade",
        "Flak Armour",
      ]);
      expect(problems, "item line", startItems(down), startItems(armed));
      expect(
        problems,
        "a second with one item",
        puttingDown(down, SWORD) === down,
        true,
      );
      const back = takeBackWeapon(down, LASPISTOL);
      expect(problems, "taken back", "putDown" in back, false);
      expect(problems, "rows back", startingOf(back), startingOf(armed));
      return problems;
    },
  },
  {
    id: "LE-89",
    label: "an item removed brings back the weapon put down last (LB-180)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = guardTaking(
        startUnit(7, 21, "squad"),
        "Bolt Pistol",
        "Power Sword",
      );
      const down = puttingDown(armed, SWORD, LASPISTOL);
      expect(problems, "two down", down.putDown, [
        { rowId: SWORD, viaOptionId: 1 },
        { rowId: LASPISTOL, viaOptionId: 1 },
      ]);
      const one = removeItem(
        startCatalogues,
        down,
        guardItem(down, "Power Sword"),
      );
      expect(problems, "one item left", one.putDown, [
        { rowId: SWORD, viaOptionId: 1 },
      ]);
      expect(
        problems,
        "starting lines",
        startOf(one)[0],
        ["Sergeant – Laspistol, Frag Grenade"][0],
      );
      const none = removeItem(
        startCatalogues,
        one,
        guardItem(one, "Bolt Pistol"),
      );
      expect(problems, "none left", "putDown" in none, false);
      return problems;
    },
  },
  {
    id: "LE-90",
    label:
      "after a load the weapons put down stand in panel order, and a saved one is named by its weapon (LB-183)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = guardTaking(
        startUnit(7, 21, "squad"),
        "Bolt Pistol",
        "Power Sword",
      );
      const loaded = inPanelOrder(startCatalogues, {
        ...armed,
        putDown: [
          { rowId: SWORD, viaOptionId: 1 },
          { rowId: LASPISTOL, viaOptionId: 1 },
        ],
      });
      expect(problems, "order", loaded.putDown, [
        { rowId: LASPISTOL, viaOptionId: 1 },
        { rowId: SWORD, viaOptionId: 1 },
      ]);
      expect(
        problems,
        "name",
        choiceName(startCatalogues, {
          table: "unit_profile_weapons",
          id: SWORD,
        }),
        "Sword",
      );
      return problems;
    },
  },
  {
    id: "LE-91",
    label:
      "a starting weapon its section also offers is one row with “−” and “+” (LB-197)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const paired = (unit: UnitTaken) =>
        sergeantOption(unit)?.starting.map((weapon) => [
          weapon.name,
          weapon.paired?.price ?? null,
          weapon.paired?.fewer ?? null,
          weapon.paired?.more ?? null,
        ]);
      const step = (unit: UnitTaken, row: number, by: 1 | -1) =>
        stepStarting(startCatalogues, unit, 1, row, by);
      const squad = startUnit(7, 21, "squad");
      expect(problems, "none taken", paired(squad), [
        ["Laspistol", "1pt", false, true],
        ["Sword", "1pt", false, true],
      ]);
      const two = step(squad, SWORD, 1);
      expect(problems, "a second Sword", startItems(two), [
        ["Sergeant – Sword", "1pt"],
      ]);
      expect(problems, "its row", paired(two)?.[1], [
        "Sword",
        "1pt",
        true,
        false,
      ]);
      expect(
        problems,
        "starting line kept",
        startOf(two)[0],
        "Sergeant – Laspistol, Sword, Frag Grenade",
      );
      expect(problems, "fewer: the bought one", step(two, SWORD, -1).items, []);
      const armed = guardTaking(squad, "Bolt Pistol");
      const down = step(armed, SWORD, -1);
      expect(problems, "fewer: put down", down.putDown, [
        { rowId: SWORD, viaOptionId: 1 },
      ]);
      expect(problems, "its row, put down", paired(down)?.[1], [
        "Sword",
        null,
        false,
        true,
      ]);
      expect(
        problems,
        "starting line",
        startOf(down)[0],
        "Sergeant – Laspistol, Frag Grenade",
      );
      expect(
        problems,
        "more: taken back",
        "putDown" in step(down, SWORD, 1),
        false,
      );
      expect(
        problems,
        "items offered",
        sergeantOption(squad)?.sections.flatMap((section) =>
          section.items.map((item) => item.name),
        ),
        ["Power Sword", "Bolt Pistol", "Plasma Pistol"],
      );
      return problems;
    },
  },
  {
    id: "LE-92",
    label:
      "a starting weapon of a category its section does not offer is not put down there (LB-199)",
    source: PUT_DOWN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = guardTaking(startUnit(7, 21, "squad"), "Bolt Pistol");
      expect(
        problems,
        "the Frag Grenade",
        puttingDown(armed, 102) === armed,
        true,
      );
      expect(
        problems,
        "starting line",
        startOf(armed)[0],
        "Sergeant – Laspistol, Sword, Frag Grenade",
      );
      return problems;
    },
  },
];

const UPGRADE_SOURCE =
  "LB-200 and LB-203, 7 December 2026; options 34, 41, 427, 463, 466 and 480 as read that day, other ids, names and prices made up";

const countLabels = (unit: UnitTaken) =>
  countLines(startCatalogues, unit).map((line) => line.label);

const upgradeCases: ListEditorCase[] = [
  {
    id: "LE-93",
    label:
      "a profile an option of its own unit upgrades to has no count (LB-200)",
    source: UPGRADE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const mob = startUnit(15, 502, "gretchin");
      expect(problems, "count lines", countLabels(mob), ["Gretchin ×10"]);
      expect(problems, "models line", modelsLine(startCatalogues, mob), null);
      expect(problems, "upgraded", countLabels(startTaking(mob, 480)), [
        "Gretchin ×10",
      ]);
      return problems;
    },
  },
  {
    id: "LE-94",
    label:
      "a row for the old profile holding one for every model passes one to the character (LB-203)",
    source: UPGRADE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const korps = sectionUnit(16, 373, "korps");
      const krak = slot(1601, 463, 328);
      const five = steppingItem(takingItems(korps, krak), krak, 4);
      expect(problems, "five", five.items, [
        {
          itemId: 1601,
          holder: "model",
          profileId: 328,
          holders: 5,
          viaOptionId: 463,
        },
      ]);
      const boss = upgraded(five, 466);
      expect(problems, "passed", boss.items, [
        {
          itemId: 1601,
          holder: "model",
          profileId: 311,
          holders: 1,
          viaOptionId: 427,
        },
        {
          itemId: 1601,
          holder: "model",
          profileId: 328,
          holders: 4,
          viaOptionId: 463,
        },
      ]);
      const removed = stepItem(
        sectionCatalogues,
        boss,
        slot(1601, 427, 311),
        -1,
      );
      expect(problems, "the Drillboss's taken off", removed.items, [
        {
          itemId: 1601,
          holder: "model",
          profileId: 328,
          holders: 4,
          viaOptionId: 463,
        },
      ]);
      expect(
        problems,
        "dropped",
        dropOption(sectionCatalogues, boss, 466).items,
        [
          {
            itemId: 1601,
            holder: "model",
            profileId: 328,
            holders: 5,
            viaOptionId: 463,
          },
        ],
      );
      const three = steppingItem(takingItems(korps, krak), krak, 2);
      expect(problems, "fewer", upgraded(three, 466).items, [
        {
          itemId: 1601,
          holder: "model",
          profileId: 328,
          holders: 3,
          viaOptionId: 463,
        },
      ]);
      return problems;
    },
  },
  {
    id: "LE-95",
    label:
      "a row open to any model holding one for every model passes one to the character (LB-203 · Later)",
    source: UPGRADE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const chainsword = slot(60, 34);
      const ten = steppingItem(
        takingItems(sectionUnit(5, 12, "assault"), chainsword),
        chainsword,
        9,
      );
      expect(problems, "ten", ten.items, [
        { itemId: 60, holder: "model", holders: 10, viaOptionId: 34 },
      ]);
      const veteran = upgraded(ten, 41);
      expect(problems, "passed", veteran.items, [
        {
          itemId: 60,
          holder: "model",
          profileId: 12,
          holders: 1,
          viaOptionId: 21,
        },
        { itemId: 60, holder: "model", holders: 9, viaOptionId: 34 },
      ]);
      expect(
        problems,
        "dropped",
        dropOption(sectionCatalogues, veteran, 41).items,
        [{ itemId: 60, holder: "model", holders: 10, viaOptionId: 34 }],
      );
      return problems;
    },
  },
];

const DATAFAX_SOURCE =
  "code brief part 4c-i as amended, rows read 7 December 2026; ids kept, columns the brief does not give filled by hand";

const SEE_DATAFAX = 4;

const DATAFAX_WEAPONS: [number, string][] = [
  [1, "Multilaser"],
  [2, "Heavy Plasma Gun"],
  [3, "Lascannon"],
  [4, "Missile Launcher"],
  [5, "Autocannon"],
  [6, "Heavy Bolter"],
  [7, "Auto-Launcher"],
  [8, "Power Fist"],
  [9, "Storm Bolter"],
  [10, "Assault Cannon"],
  [11, "Scatter Laser"],
  [12, "Shuriken Catapult"],
  [13, "Flamer"],
  [14, "Distort Cannon"],
  [15, "Battlecannon"],
  [16, "Boltgun"],
  [17, "Lightning Claw"],
  [18, "Heavy Flamer"],
];

const fax = (
  id: number,
  datafax_id: number,
  weapon_id: number,
  position: number,
  rest: object = {},
) => ({
  id,
  datafax_id,
  weapon_id,
  name_as_printed: null,
  position,
  quantity: 1,
  optional: false,
  alternative: 0,
  alternative_max: null,
  points: null,
  add_points: null,
  grant_mode: null,
  replaces_datafax_weapon_id: null,
  targeter: false,
  per_models: null,
  built_in_of: null,
  linked_group: null,
  datafax_weapon_ammunition: [] as object[],
  ...rest,
});

const faxLoad = (
  id: number,
  name: string,
  position: number,
  points: number | null = null,
) => ({
  id,
  weapon_profile_id: id,
  points,
  position,
  weapon_profiles: { name },
});

const VEHICLES: [entryId: number, name: string, datafaxId: number][] = [
  [410, "Land Speeder", 10],
  [402, "Predator", 2],
  [405, "Dreadnought", 5],
  [418, "War Walker", 18],
  [416, "Dreadnought", 16],
  [408, "Leman Russ Battle Tank", 8],
  [412, "Rhino", 12],
  [433, "Bjorn the Fell-Handed", 33],
];

const datafaxCatalogues = new Map([
  [
    40,
    offerCatalogue(40, 400, {
      entries: VEHICLES.map(([id], index) =>
        entry(id, 400, index + 1, SEE_DATAFAX, null),
      ),
      units: VEHICLES.map(([id, name, datafaxId]) =>
        unitRow(id, name, profiles([]), {
          datafaxes: { id: datafaxId, points: 50, motive_type_id: null },
        }),
      ),
      weapons: DATAFAX_WEAPONS.map(([id, name]) => ({
        id,
        name,
        category_id: null,
      })),
      datafaxWeapons: [
        fax(32, 10, 1, 0),
        fax(33, 10, 2, 1, { alternative: 1 }),
        fax(34, 10, 3, 2, { alternative: 1, points: 5 }),
        fax(35, 10, 4, 3, { alternative: 1, points: 5 }),
        fax(2, 2, 5, 0),
        fax(5, 2, 6, 1, { quantity: 2, alternative: 1, points: 30 }),
        fax(3, 2, 3, 2, { quantity: 2, alternative: 1, points: 90 }),
        fax(4, 2, 7, 3, {
          optional: true,
          points: 5,
          datafax_weapon_ammunition: [
            faxLoad(3, "Frag", 0),
            faxLoad(4, "Blind", 1),
          ],
        }),
        ...(
          [
            [13, 8, 0, 15],
            [14, 3, 2, 45],
            [15, 10, 3, 45],
            [18, 3, 6, 55],
          ] as const
        ).map(([id, weapon, position, points]) =>
          fax(id, 5, weapon, position, {
            optional: true,
            alternative: 1,
            alternative_max: 2,
            points,
            ...(id === 18 ? { quantity: 2, linked_group: 2 } : {}),
          }),
        ),
        fax(12, 5, 9, 1, { built_in_of: 13 }),
        fax(19, 5, 7, 11, {
          optional: true,
          points: 5,
          datafax_weapon_ammunition: [
            faxLoad(9, "Frag", 0),
            faxLoad(10, "Blind", 1),
          ],
        }),
        ...(
          [
            [71, 11, 0, 35],
            [62, 3, 1, 35],
            [67, 2, 2, 30],
            [64, 4, 3, 35],
          ] as const
        ).map(([id, weapon, position, points]) =>
          fax(id, 18, weapon, position, {
            alternative: 1,
            alternative_max: 2,
            points,
          }),
        ),
        fax(61, 16, 8, 0, { quantity: 2 }),
        fax(70, 16, 12, 1, { quantity: 2, alternative: 1, built_in_of: 61 }),
        fax(66, 16, 13, 2, { quantity: 2, alternative: 1, built_in_of: 61 }),
        ...(
          [
            [74, 14, 3, 25],
            [63, 3, 4, 30],
          ] as const
        ).map(([id, weapon, position, points]) =>
          fax(id, 16, weapon, position, {
            optional: true,
            alternative: 2,
            points,
            add_points: 15,
            grant_mode: "add_or_replace",
            replaces_datafax_weapon_id: 61,
          }),
        ),
        fax(27, 8, 6, 0, { quantity: 2 }),
        fax(28, 8, 3, 1),
        fax(29, 8, 15, 2),
        fax(30, 8, 7, 3, {
          optional: true,
          points: 5,
          datafax_weapon_ammunition: [
            faxLoad(19, "Frag", 0),
            faxLoad(20, "Blind", 1),
            faxLoad(21, "Frag Defender", 2, 10),
          ],
        }),
        fax(40, 12, 16, 0, { quantity: 2, linked_group: 1 }),
        fax(60, 12, 7, 1, {
          name_as_printed: "Assault Launchers",
          quantity: 2,
          optional: true,
          points: 5,
          datafax_weapon_ammunition: [faxLoad(15, "Frag", 0)],
        }),
        fax(115, 33, 17, 0),
        fax(116, 33, 18, 1, { built_in_of: 115 }),
        fax(117, 33, 10, 2),
        fax(118, 33, 7, 3, {
          datafax_weapon_ammunition: [
            faxLoad(13, "Frag", 0),
            faxLoad(14, "Blind", 1),
          ],
        }),
      ],
    }),
  ],
]);

function vehicle(entryId: number, key = `v${entryId}`): UnitTaken {
  const unit = unitToAdd(
    datafaxCatalogues,
    listOf({ armyListId: 40 }),
    entryId,
    undefined,
    key,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

const faxPanel = (unit: UnitTaken) =>
  (optionPanel(datafaxCatalogues, unit)?.datafax ?? []).map((group) => [
    group.head,
    group.rows.map((row) => [
      row.name,
      row.price,
      row.count,
      row.open,
      row.removable,
      ...(row.loads.length > 0
        ? [row.loads.map((load) => [load.name, load.price, load.taken])]
        : []),
    ]),
  ]);

const faxPrice = (unit: UnitTaken) =>
  priceOf([unit], unit.key, datafaxCatalogues);

const faxStep = (unit: UnitTaken, rowId: number, by: 1 | -1 = 1) =>
  stepDatafax(datafaxCatalogues, unit, rowId, by);

const datafaxCases: ListEditorCase[] = [
  {
    id: "LE-96",
    label:
      "a required group with a free member starts on it, and another member swaps in at its price (LB-204)",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const speeder = vehicle(410);
      expect(problems, "added", speeder.datafaxWeapons, [{ rowId: 33 }]);
      expect(problems, "panel", faxPanel(speeder), [
        [
          MUST_TAKE_ONE_OF,
          [
            ["Heavy Plasma Gun", null, 1, false, false],
            ["Lascannon", "5pts", 0, true, false],
            ["Missile Launcher", "5pts", 0, true, false],
          ],
        ],
      ]);
      expect(problems, "price", faxPrice(speeder), "50pts");
      const lascannon = faxStep(speeder, 34);
      expect(problems, "swapped", lascannon.datafaxWeapons, [{ rowId: 34 }]);
      expect(problems, "swapped price", faxPrice(lascannon), "55pts");
      expect(
        problems,
        "free member not removable",
        dropDatafax(datafaxCatalogues, speeder, 33),
        speeder,
      );
      expect(
        problems,
        "dropped back to free",
        dropDatafax(datafaxCatalogues, lascannon, 34).datafaxWeapons,
        [{ rowId: 33 }],
      );
      expect(
        problems,
        "a list saved without the pick reads as on it",
        faxPanel({ ...speeder, datafaxWeapons: [] }),
        faxPanel(speeder),
      );
      return problems;
    },
  },
  {
    id: "LE-97",
    label:
      "a required group with every member priced starts with nothing; a single optional weapon is a row of its own",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const predator = vehicle(402);
      expect(problems, "added", predator.datafaxWeapons, []);
      expect(problems, "panel", faxPanel(predator), [
        [
          MUST_TAKE_ONE_OF,
          [
            ["2 × Heavy Bolter", "30pts", 0, true, false],
            ["2 × Lascannon", "90pts", 0, true, false],
          ],
        ],
        [null, [["Auto-Launcher", "5pts", 0, true, false]]],
      ]);
      const taken = faxStep(predator, 3);
      expect(problems, "taken", taken.datafaxWeapons, [{ rowId: 3 }]);
      expect(problems, "price", faxPrice(taken), "140pts");
      expect(
        problems,
        "removed",
        dropDatafax(datafaxCatalogues, taken, 3).datafaxWeapons,
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-98",
    label:
      "a weapon in a capped group may be taken up to the cap, counted in weapons (LB-205)",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = vehicle(405);
      const two = faxStep(faxStep(dreadnought, 14), 14);
      expect(problems, "two", two.datafaxWeapons, [
        { rowId: 14 },
        { rowId: 14 },
      ]);
      expect(problems, "price", faxPrice(two), "140pts");
      expect(problems, "closed", faxStep(two, 15), two);
      expect(problems, "panel", faxPanel(two), [
        [
          "Up to 2 of",
          [
            ["Power Fist", "15pts", 0, false, false],
            ["Lascannon", "45pts", 2, false, true],
            ["Assault Cannon", "45pts", 0, false, false],
            ["2 × Lascannon", "55pts", 0, false, false],
          ],
        ],
        [null, [["Auto-Launcher", "5pts", 0, true, false]]],
      ]);
      expect(problems, "one fewer", faxStep(two, 14, -1).datafaxWeapons, [
        { rowId: 14 },
      ]);
      return problems;
    },
  },
  {
    id: "LE-99",
    label: "a required capped group takes two weapons, the same one twice",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const walker = vehicle(418);
      expect(problems, "added", walker.datafaxWeapons, []);
      expect(
        problems,
        "head",
        faxPanel(walker).map(([head]) => head),
        ["Must take 2 of"],
      );
      const two = faxStep(faxStep(walker, 71), 71);
      expect(problems, "two", two.datafaxWeapons, [
        { rowId: 71 },
        { rowId: 71 },
      ]);
      expect(problems, "price", faxPrice(two), "120pts");
      return problems;
    },
  },
  {
    id: "LE-100",
    label:
      "a weapon with more than one load asks for one once taken, starting on the first (LB-207)",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const russ = vehicle(408);
      expect(problems, "added", russ.datafaxWeapons, []);
      const launcher = faxStep(russ, 30);
      expect(problems, "taken", launcher.datafaxWeapons, [
        { rowId: 30, ammunitionId: 19 },
      ]);
      expect(problems, "price", faxPrice(launcher), "55pts");
      expect(problems, "panel", faxPanel(launcher), [
        [
          null,
          [
            [
              "Auto-Launcher",
              "5pts",
              1,
              false,
              true,
              [
                ["Frag", null, true],
                ["Blind", null, false],
                ["Frag Defender", "+5pts", false],
              ],
            ],
          ],
        ],
      ]);
      const defender = loadDatafax(datafaxCatalogues, launcher, 30, 21);
      expect(problems, "loaded", defender.datafaxWeapons, [
        { rowId: 30, ammunitionId: 21 },
      ]);
      expect(problems, "loaded price", faxPrice(defender), "60pts");
      expect(
        problems,
        "a load of another weapon",
        loadDatafax(datafaxCatalogues, launcher, 30, 15),
        launcher,
      );
      return problems;
    },
  },
  {
    id: "LE-101",
    label:
      "a weapon with one load holds it and offers no choice; the printed name stands",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const rhino = faxStep(vehicle(412), 60);
      expect(problems, "taken", rhino.datafaxWeapons, [
        { rowId: 60, ammunitionId: 15 },
      ]);
      expect(problems, "panel", faxPanel(rhino), [
        [null, [["2 × Assault Launchers", "5pts", 1, false, true]]],
      ]);
      expect(problems, "price", faxPrice(rhino), "55pts");
      return problems;
    },
  },
  {
    id: "LE-102",
    label:
      "a fixed weapon with more than one load starts on the first, held as a pick at no price",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const bjorn = vehicle(433);
      expect(problems, "added", bjorn.datafaxWeapons, [
        { rowId: 118, ammunitionId: 13 },
      ]);
      expect(problems, "panel", faxPanel(bjorn), [
        [
          null,
          [
            [
              "Auto-Launcher",
              null,
              1,
              false,
              false,
              [
                ["Frag", null, true],
                ["Blind", null, false],
              ],
            ],
          ],
        ],
      ]);
      expect(problems, "price", faxPrice(bjorn), "50pts");
      expect(
        problems,
        "loaded",
        loadDatafax(datafaxCatalogues, bjorn, 118, 14).datafaxWeapons,
        [{ rowId: 118, ammunitionId: 14 }],
      );
      return problems;
    },
  },
  {
    id: "LE-103",
    label:
      "where two members are free the first is taken; an optional group with no cap stands under the vehicle's one of",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const eldar = vehicle(416);
      expect(problems, "added", eldar.datafaxWeapons, [{ rowId: 70 }]);
      expect(
        problems,
        "heads",
        faxPanel(eldar).map(([head]) => head),
        [MUST_TAKE_ONE_OF, "Dreadnought – one of"],
      );
      expect(problems, "swapped", faxStep(eldar, 66).datafaxWeapons, [
        { rowId: 66 },
      ]);
      return problems;
    },
  },
];

const faxBlock = (unit: UnitTaken) => {
  const lines = datafaxLines(
    datafaxCatalogues,
    unit,
    priceList(datafaxCatalogues, [unit]).units[0],
  );
  return [
    lines.fixed,
    lines.taken.map((line) => [
      line.label,
      line.price,
      line.stepped,
      line.more,
    ]),
    toMakeLine(datafaxCatalogues, unit),
  ];
};

const datafaxBlockCases: ListEditorCase[] = [
  {
    id: "LE-104",
    label:
      "the block names the vehicle's weapons in the datafax's order, a priced pick as a taken line",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const speeder = vehicle(410);
      expect(problems, "free member", faxBlock(speeder), [
        "Multilaser, Heavy Plasma Gun",
        [],
        null,
      ]);
      expect(problems, "swapped", faxBlock(faxStep(speeder, 34)), [
        "Multilaser",
        [["Lascannon", "5pts", false, false]],
        null,
      ]);
      const predator = vehicle(402);
      expect(problems, "still to make", faxBlock(predator), [
        "Autocannon",
        [],
        "1 weapon is not yet chosen.",
      ]);
      expect(problems, "made", faxBlock(faxStep(predator, 3)), [
        "Autocannon",
        [["Lascannon ×2", "90pts", false, false]],
        null,
      ]);
      expect(problems, "built in, fixed", faxBlock(vehicle(433)), [
        "Lightning Claw, Heavy Flamer, Assault Cannon, Auto-Launcher (Frag)",
        [],
        null,
      ]);
      return problems;
    },
  },
  {
    id: "LE-105",
    label:
      "a capped group's line steps; a built-in weapon follows its parent; a required capped group counts what is still to make",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = vehicle(405);
      const two = faxStep(faxStep(dreadnought, 14), 14);
      expect(problems, "two", faxBlock(two), [
        null,
        [["Lascannon ×2", "90pts", true, false]],
        null,
      ]);
      expect(problems, "fist", faxBlock(faxStep(dreadnought, 13)), [
        null,
        [["Power Fist, Storm Bolter", "15pts", true, true]],
        null,
      ]);
      const walker = vehicle(418);
      expect(
        problems,
        "none",
        toMakeLine(datafaxCatalogues, walker),
        "2 weapons are not yet chosen.",
      );
      const one = faxStep(walker, 71);
      expect(problems, "one", faxBlock(one), [
        null,
        [["Scatter Laser", "35pts", true, true]],
        "1 weapon is not yet chosen.",
      ]);
      expect(problems, "one, priced", faxPrice(one), "85pts");
      expect(problems, "two", faxBlock(faxStep(one, 71)), [
        null,
        [["Scatter Laser ×2", "70pts", true, false]],
        null,
      ]);
      return problems;
    },
  },
  {
    id: "LE-106",
    label:
      "the Eldar Dreadnought's arm weapon stands in place of a Power Fist, or on the shoulder mount at +15 (LB-206)",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lascannon = faxStep(vehicle(416), 63);
      expect(problems, "in place", lascannon.datafaxWeapons, [
        { rowId: 70 },
        { rowId: 63, fitted: "in_place" },
      ]);
      expect(problems, "in place, block", faxBlock(lascannon), [
        "Power Fist, 2 × Shuriken Catapult",
        [["Lascannon, in place of Power Fist", "30pts", false, false]],
        null,
      ]);
      expect(
        problems,
        "row beneath",
        optionPanel(datafaxCatalogues, lascannon)?.datafax[1]?.rows.find(
          (row) => row.rowId === 63,
        )?.addition,
        {
          label: "Carried as well as the Power Fists",
          words: "carried as well as the Power Fists",
          price: "+15pts",
          taken: false,
        },
      );
      const shoulder = fitDatafax(
        datafaxCatalogues,
        lascannon,
        63,
        "in_addition",
      );
      expect(problems, "in addition", shoulder.datafaxWeapons, [
        { rowId: 70 },
        { rowId: 63, fitted: "in_addition" },
      ]);
      expect(problems, "in addition, block", faxBlock(shoulder), [
        "2 × Power Fist, 2 × Shuriken Catapult",
        [
          [
            "Lascannon, carried as well as the Power Fists",
            "45pts",
            false,
            false,
          ],
        ],
        null,
      ]);
      expect(
        problems,
        "put back",
        fitDatafax(datafaxCatalogues, shoulder, 63, "in_place"),
        lascannon,
      );
      expect(
        problems,
        "not on a row that replaces nothing",
        fitDatafax(datafaxCatalogues, lascannon, 70, "in_addition"),
        lascannon,
      );
      return problems;
    },
  },
  {
    id: "LE-107",
    label: "the block names a load, and a printed name with its count",
    source: DATAFAX_SOURCE,
    run: () => {
      const problems: string[] = [];
      const russ = faxStep(vehicle(408), 30);
      expect(problems, "frag", faxBlock(russ), [
        "2 × Heavy Bolter, Lascannon, Battlecannon",
        [["Auto-Launcher (Frag)", "5pts", false, false]],
        null,
      ]);
      expect(
        problems,
        "frag defender",
        faxBlock(loadDatafax(datafaxCatalogues, russ, 30, 21))[1],
        [["Auto-Launcher (Frag Defender)", "10pts", false, false]],
      );
      expect(problems, "rhino", faxBlock(faxStep(vehicle(412), 60)), [
        "2 × Boltgun",
        [["Assault Launchers (Frag) ×2", "5pts", false, false]],
        null,
      ]);
      return problems;
    },
  },
];

const CARDS_SOURCE =
  "code brief part 4c-ii-a v3, rows read 8 December 2026; columns the brief does not give are filled by hand and marked made up";

const ANY_ARMY = 1;
const IMPERIUM = 2;
const ORKS = 4;

type CardProfileRow = [
  id: number,
  name: string,
  min: number | null,
  max: number | null,
  limit: number | null,
  gear?: { mastery?: number; armour?: number[]; cards?: [number, boolean][] },
];

const cardProfiles = (rows: CardProfileRow[]) =>
  profiles(rows.map(([id, name, min, max]) => [id, name, min, max])).map(
    (profile, index) => {
      const [, , , , limit, gear = {}] = rows[index];
      return {
        ...profile,
        wargear_cards_max: limit,
        mastery_level: gear.mastery ?? null,
        unit_profile_armour: (gear.armour ?? []).map((armour_id, position) => ({
          armour_id,
          alternative: 0,
          position,
          save_override: null,
        })),
        unit_profile_wargear_cards: (gear.cards ?? []).map(
          ([wargear_card_id, counts_towards_limit], position) => ({
            wargear_card_id,
            position,
            counts_towards_limit,
          }),
        ),
      };
    },
  );

export const wargearCard = (
  id: number,
  name: string,
  points: number,
  deck: number,
  rest: object = {},
) => ({
  id,
  name,
  points: String(points),
  rarity: "Uncommon",
  origin: "Dark Millennium",
  restriction: null,
  needs_mastery: false,
  needs_terminator_armour: false,
  wargear_cards_availabilities: [{ availability_id: deck }],
  wargear_card_printings: [],
  ...rest,
});

const unique = { rarity: "Unique" };
const rare = (...copies: number[]) => ({
  rarity: "Rare",
  wargear_card_printings: copies.map((each) => ({ copies: each })),
});
const psykers = { restriction: "Psykers only", needs_mastery: true };

const CARDS = [
  wargearCard(10, "Combat Drugs", 25, ANY_ARMY, rare(1)),
  wargearCard(14, "Psychic Hood", 25, ANY_ARMY, { ...psykers, ...rare(1) }),
  wargearCard(21, "Force Sword", 10, ANY_ARMY, { ...psykers, ...rare(1) }),
  wargearCard(22, "Master-crafted Bolt Pistol", 10, ANY_ARMY, rare(1, 1)),
  wargearCard(25, "Ammo Feed", 5, IMPERIUM, { origin: "Citadel Journal 2" }),
  wargearCard(27, "Plasma Blaster", 16, IMPERIUM, {
    restriction: "Space Marine Terminators only",
    needs_terminator_armour: true,
    ...rare(1),
  }),
  wargearCard(30, "Storm Shield", 10, IMPERIUM, rare(1)),
  wargearCard(34, "Axe Morkai", 15, IMPERIUM, {
    restriction: "Space Wolf Commander only",
    ...unique,
  }),
  wargearCard(35, "Frostfang", 10, IMPERIUM, {
    restriction: "Space Wolves only",
    ...unique,
  }),
  wargearCard(36, "Pelt of Wulfen", 15, IMPERIUM, {
    restriction: "Space Wolf Commander only",
    ...unique,
  }),
  wargearCard(38, "Night Wing the Psyber Raven", 10, IMPERIUM, {
    restriction: "Space Wolf Rune Priest only",
    ...unique,
  }),
  wargearCard(39, "Rune Staff Stormcaller", 35, IMPERIUM, {
    restriction: "Njal Stormcaller only",
    ...unique,
  }),
  wargearCard(42, "Wulfen Stone", 30, IMPERIUM, {
    restriction: "Space Wolves only",
    ...unique,
  }),
  wargearCard(56, "Nemesis Force Weapon", 20, IMPERIUM, {
    restriction: "Inquisitors & Grey Knights only",
    needs_mastery: true,
    ...rare(1),
  }),
  wargearCard(93, "Kustom Shoota", 20, ORKS),
  wargearCard(137, "Bale Eye", 5, IMPERIUM, {
    restriction: "Yarrick only",
    ...unique,
  }),
  wargearCard(143, "Animus Malorum", 35, IMPERIUM, {
    restriction: "Centurius only",
    origin: "White Dwarf 195",
    ...unique,
  }),
  wargearCard(144, "Purity Seal", 8, IMPERIUM, {
    restriction: "Imperium only",
  }),
];

const admits = (wargear_card_id: number, units: number[]) =>
  units.map((unit_id) => ({
    wargear_card_id,
    unit_id,
    unit_type_id: null,
    excluded: false,
    position: 1,
  }));

const CARD_ELIGIBILITY = [
  ...admits(14, [203, 2, 44]),
  ...admits(21, [203, 2, 44]),
  ...admits(27, [8, 12, 201, 203, 217, 219]),
  ...admits(34, [201, 215]),
  ...admits(35, [201, 203, 217, 219]),
  ...admits(36, [201, 215]),
  ...admits(38, [203]),
  ...admits(42, [201, 203, 215, 217, 219]),
  ...admits(56, [2]),
  {
    wargear_card_id: 144,
    unit_id: null,
    unit_type_id: 1,
    excluded: false,
    position: 1,
  },
];

const AVAILABILITIES = [
  { id: ANY_ARMY, name: "Any Army", position: 1 },
  { id: IMPERIUM, name: "Imperium", position: 2 },
  { id: 3, name: "Eldar", position: 3 },
  { id: ORKS, name: "Orks", position: 4 },
  { id: 5, name: "Chaos", position: 5 },
];

const cardGrant = (id: number, unitId: number, wargear_card_id: number) =>
  offeredOption(id, unitId, { wargear_card_id, optional: false });

const cardCatalogue = (listId: number, deck: number, rest: object) =>
  sectionCatalogue(listId, listId * 10, {
    wargearCards: CARDS,
    cardEligibility: CARD_ELIGIBILITY,
    availabilities: AVAILABILITIES,
    listDecks: [deck],
    armour: [
      { id: 8, name: "Power Armour", bars_bike: false, bars_jump_pack: false },
      {
        id: 10,
        name: "Terminator Armour",
        bars_bike: false,
        bars_jump_pack: false,
      },
    ],
    ...rest,
  });

// LE-116
const cardCatalogues = new Map([
  [
    12,
    cardCatalogue(12, IMPERIUM, {
      entries: [
        entry(219, 120, 1, PER_ENTRY, 90, { unit_id: 201 }),
        entry(240, 120, 2, PER_ENTRY, 141, { unit_id: 215 }),
        entry(241, 120, 3, PER_ENTRY, null, { unit_id: 216 }),
        entry(242, 120, 4, PER_ENTRY, null, { unit_id: 217 }),
        entry(221, 120, 5, null, null, { unit_id: 203 }),
        entry(244, 120, 6, PER_ENTRY, null, { unit_id: 219 }),
      ],
      units: [
        unitRow(
          201,
          "Wolf Lord",
          cardProfiles([[227, "Wolf Lord", 1, 1, 3, { armour: [8] }]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          215,
          "Ragnar Blackmane",
          cardProfiles([[248, "Ragnar Blackmane", 1, 1, 3]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          216,
          "Njal Stormcaller",
          cardProfiles([[249, "Njal Stormcaller", 1, 1, 3, { mastery: 4 }]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          217,
          "Logan Grimnar",
          cardProfiles([[250, "Logan Grimnar", 1, 1, 3]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          203,
          "Rune Priest",
          cardProfiles([
            [229, "Rune Skald", 1, 1, 1, { mastery: 1 }],
            [230, "Rune Priest", 1, 1, 2, { mastery: 2 }],
            [231, "Rune Master", 1, 1, 3, { mastery: 3 }],
            [232, "Rune Lord", 1, 1, 4, { mastery: 4 }],
          ]),
          { unit_type_id: 1 },
        ),
        unitRow(
          219,
          "Wolf Guard Ranulf",
          cardProfiles([[252, "Wolf Guard Ranulf", 1, 1, 1, { armour: [10] }]]),
          { unit_type_id: 1 },
        ),
      ],
      unitOptions: [
        cardGrant(317, 215, 22),
        cardGrant(318, 215, 35),
        cardGrant(319, 216, 14),
        cardGrant(320, 216, 39),
        cardGrant(321, 216, 38),
        cardGrant(323, 217, 34),
        cardGrant(324, 217, 36),
        offeredOption(9901, 201, { ...opening(9902) }),
      ],
      sections: [sectionRow(9902, "Armour", "model", 1)],
      items: [sectionItem(9903, 9902, null, { armour_id: 10 })],
    }),
  ],
  [
    3,
    cardCatalogue(3, IMPERIUM, {
      entries: [entry(64, 30, 1, null, null, { unit_id: 2 })],
      units: [
        unitRow(
          2,
          "Inquisitor",
          cardProfiles([
            [3, "Inquisitor", 1, 1, 3],
            [5, "Master Inquisitor", 1, 1, 3],
            [6, "Inquisitor Lord", 1, 1, 3],
          ]),
          { unit_type_id: 1 },
        ),
      ],
      unitOptions: [
        offeredOption(7, 2, { name: "Mastery Level", option_group: "special" }),
      ],
      entryOptions: [optionPrice(9907, 64, 7, 25, PER_MASTERY_LEVEL)],
    }),
  ],
  [
    5,
    cardCatalogue(5, IMPERIUM, {
      entries: [
        entry(5, 50, 1, PER_ENTRY, null, { unit_id: 12 }),
        entry(11, 50, 2, PER_ENTRY, 300, { unit_id: 6 }),
        entry(9, 50, 3, PER_MODEL_UPGRADE, 10, { unit_id: 8 }),
        entry(410, 50, 4, PER_ENTRY, 196, { unit_id: 306 }),
      ],
      units: [
        unitRow(
          12,
          "Apothecary",
          cardProfiles([[16, "Apothecary", 1, 1, 1, { cards: [[13, false]] }]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          6,
          "Tactical Squad",
          cardProfiles([
            [9, "Sergeant", 1, 1, null],
            [10, "Space Marine", 9, 9, null],
          ]),
          { unit_type_id: 2 },
        ),
        unitRow(
          8,
          "Veteran Sergeant",
          cardProfiles([[12, "Veteran Sergeant", 1, 1, 1]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          306,
          "Veteran Sergeant Centurius",
          cardProfiles([
            [373, "Centurius", 1, 1, 1, { cards: [[143, true]] }],
            [374, "Legionnaire", 4, 4, null],
          ]),
          { unit_type_id: 2 },
        ),
      ],
      unitOptions: [
        offeredOption(22, 6, { unit_profile_id: 9, to_unit_profile_id: 12 }),
      ],
    }),
  ],
  [
    1,
    cardCatalogue(1, IMPERIUM, {
      entries: [entry(206, 10, 1, PER_ENTRY, null, { unit_id: 187 })],
      units: [
        unitRow(
          187,
          "Commissar Yarrick",
          cardProfiles([[218, "Commissar Yarrick", 1, 1, null]]),
          { unit_type_id: 1 },
        ),
      ],
    }),
  ],
  [
    14,
    cardCatalogue(14, ORKS, {
      entries: [entry(369, 140, 1, PER_MODEL, 12, { unit_id: 275 })],
      entryOptions: [optionPrice(9953, 369, 453, 0, PER_ENTRY)],
      unitOptions: [
        offeredOption(453, 275, {
          unit_profile_id: 323,
          to_unit_profile_id: 324,
          whole_unit: true,
        }),
      ],
      units: [
        unitRow(
          275,
          "Freebooter Pirates",
          cardProfiles([
            [323, "Pirate Boyz", 5, 20, null],
            [324, "Flash Gitz", 0, 20, 1],
          ]),
          { unit_type_id: 2 },
        ),
      ],
    }),
  ],
]);

const cardList = (armyListId: number, rest: Partial<SavedList> = {}) =>
  listOf({ armyListId, includeCitadelJournal: true, ...rest });

function cardUnit(listId: number, entryId: number, grade?: number): UnitTaken {
  const unit = unitToAdd(
    cardCatalogues,
    cardList(listId),
    entryId,
    grade,
    `card-${entryId}`,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

// LB-320
const marked = (from: ReadonlyMap<number, Catalogue>, ...listIds: number[]) =>
  new Map(
    [...from].map(([id, catalogue]): [number, Catalogue] => [
      id,
      listIds.includes(id)
        ? { ...catalogue, list: { ...catalogue.list, strict_ready: true } }
        : catalogue,
    ]),
  );

const offerOf = (
  unit: UnitTaken,
  list = cardList(unit.listId),
  from: ReadonlyMap<number, Catalogue> = cardCatalogues,
) => cardOffer(from, list, unit);

const decksOf = (
  unit: UnitTaken,
  list = cardList(unit.listId),
  from: ReadonlyMap<number, Catalogue> = cardCatalogues,
) =>
  offerOf(unit, list, from).map((group) => [
    group.profileId,
    group.limit,
    group.decks.map((deck) => [deck.name, deck.cards.map((card) => card.name)]),
  ]);

const offeredCards = (unit: UnitTaken, list = cardList(unit.listId)) =>
  offerOf(unit, list).flatMap((group) =>
    group.decks.flatMap((deck) => deck.cards),
  );

const takingCards = (
  unit: UnitTaken,
  profileId: number,
  ...cards: number[]
): UnitTaken =>
  cards.reduce(
    (held, cardId) =>
      stepCard(
        cardCatalogues,
        cardList(unit.listId),
        held,
        profileId,
        cardId,
        1,
      ),
    unit,
  );

const settled = (unit: UnitTaken) =>
  reconcileCards(cardCatalogues, cardList(unit.listId), unit);

const cardPrice = (unit: UnitTaken) =>
  priceLabel(priceList(cardCatalogues, [unit]).units[0]);

const cardBlock = (unit: UnitTaken) =>
  cardLines(cardCatalogues, unit, priceList(cardCatalogues, [unit]).units[0]);

const startCards = (unit: UnitTaken) =>
  startingLines(cardCatalogues, unit).map((line) => line.label);

const cardCases: ListEditorCase[] = [
  {
    id: "LE-108",
    label:
      "a Wolf Lord is offered his cards by deck in free mode (LB-208, LB-211, LB-214)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = cardUnit(12, 219);
      expect(problems, "decks", decksOf(lord), [
        [
          227,
          3,
          [
            ["Any Army", ["Combat Drugs", "Master-crafted Bolt Pistol"]],
            [
              "Imperium",
              [
                "Ammo Feed",
                "Axe Morkai",
                "Frostfang",
                "Pelt of Wulfen",
                "Purity Seal",
                "Storm Shield",
                "Wulfen Stone",
              ],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "label",
        offerOf(lord).map((group) => group.label),
        ["Wargear cards"],
      );
      expect(
        problems,
        "lines",
        offeredCards(lord)
          .filter((card) =>
            [
              "Combat Drugs",
              "Master-crafted Bolt Pistol",
              "Ammo Feed",
            ].includes(card.name),
          )
          .map((card) => [card.name, card.price, card.source, card.open]),
        [
          ["Combat Drugs", "25pts", null, true],
          ["Master-crafted Bolt Pistol", "10pts", null, true],
          ["Ammo Feed", "5pts", "Citadel Journal 2", true],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-109",
    label:
      "in strict mode a Unique card a special character holds goes to that character alone (LB-224)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = cardUnit(12, 219);
      expect(
        problems,
        "decks",
        decksOf(
          lord,
          cardList(12, { mode: "strict" }),
          marked(cardCatalogues, 12),
        ),
        [
          [
            227,
            3,
            [
              ["Any Army", ["Combat Drugs", "Master-crafted Bolt Pistol"]],
              [
                "Imperium",
                ["Ammo Feed", "Purity Seal", "Storm Shield", "Wulfen Stone"],
              ],
            ],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-110",
    label:
      "at the limit every other card's + is off, and removing one turns them back on (LB-209)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = takingCards(cardUnit(12, 219), 227, 30, 42, 10);
      expect(problems, "held", lord.wargearCards, [
        { cardId: 30, profileId: 227 },
        { cardId: 42, profileId: 227 },
        { cardId: 10, profileId: 227 },
      ]);
      const cards = offeredCards(lord);
      expect(
        problems,
        "taken",
        cards.filter((card) => card.taken).map((card) => card.name),
        ["Combat Drugs", "Storm Shield", "Wulfen Stone"],
      );
      expect(
        problems,
        "others off, no line",
        cards
          .filter((card) => !card.taken)
          .filter((card) => card.open || card.why !== null)
          .map((card) => card.name),
        [],
      );
      expect(problems, "price", cardPrice(lord), "155pts");
      expect(
        problems,
        "block",
        cardBlock(lord).map((line) => [line.label, line.price, line.stepped]),
        [
          ["Storm Shield", "10pts", false],
          ["Wulfen Stone", "30pts", false],
          ["Combat Drugs", "25pts", false],
        ],
      );
      expect(problems, "a fourth", takingCards(lord, 227, 25) === lord, true);
      const two = removeCard(lord, 227, 42);
      expect(
        problems,
        "after removing Wulfen Stone",
        offeredCards(two)
          .filter((card) => !card.taken && !card.open)
          .map((card) => card.name),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-111",
    label:
      "Ragnar's compulsory cards count towards his limit and stand on his starting line (LB-210, LB-226)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const ragnar = cardUnit(12, 240);
      expect(problems, "decks", decksOf(ragnar), [
        [
          248,
          3,
          [
            ["Any Army", ["Combat Drugs"]],
            [
              "Imperium",
              [
                "Ammo Feed",
                "Axe Morkai",
                "Pelt of Wulfen",
                "Purity Seal",
                "Storm Shield",
                "Wulfen Stone",
              ],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "all open",
        offeredCards(ragnar).every((card) => card.open),
        true,
      );
      expect(
        problems,
        "starting cards",
        startCards(ragnar)
          .at(-1)
          ?.endsWith("Master-crafted Bolt Pistol, Frostfang"),
        true,
      );
      expect(problems, "price before", cardPrice(ragnar), "161pts");
      const shield = takingCards(ragnar, 248, 30);
      expect(
        problems,
        "after Storm Shield",
        offeredCards(shield)
          .filter((card) => card.open)
          .map((card) => card.name),
        [],
      );
      expect(problems, "price after", cardPrice(shield), "171pts");
      return problems;
    },
  },
  {
    id: "LE-112",
    label:
      "Njal's fixed cards fill his limit, so he is offered none (LB-219, LB-226)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const njal = cardUnit(12, 241);
      expect(problems, "offer", offerOf(njal), []);
      expect(
        problems,
        "starting cards",
        startCards(njal).at(-1),
        "Psychic Hood, Rune Staff Stormcaller, Night Wing the Psyber Raven",
      );
      return problems;
    },
  },
  {
    id: "LE-113",
    label:
      "an Inquisitor is offered the psyker cards once a level is bought (LB-218, LB-225)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const inquisitor = cardUnit(3, 64, 3);
      expect(problems, "before", decksOf(inquisitor), [
        [
          3,
          3,
          [
            ["Any Army", ["Combat Drugs", "Master-crafted Bolt Pistol"]],
            ["Imperium", ["Ammo Feed", "Purity Seal", "Storm Shield"]],
          ],
        ],
      ]);
      const levelled = stepOption(cardCatalogues, inquisitor, 7, 1);
      expect(problems, "level", levelled.options, [
        { unitOptionId: 7, levels: 1 },
      ]);
      expect(problems, "after", decksOf(levelled), [
        [
          3,
          3,
          [
            [
              "Any Army",
              [
                "Combat Drugs",
                "Force Sword",
                "Master-crafted Bolt Pistol",
                "Psychic Hood",
              ],
            ],
            [
              "Imperium",
              [
                "Ammo Feed",
                "Nemesis Force Weapon",
                "Purity Seal",
                "Storm Shield",
              ],
            ],
          ],
        ],
      ]);
      return problems;
    },
  },
  {
    id: "LE-114",
    label:
      "a psyker card is dropped when the level that admitted it is stepped away (LB-218)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const levelled = stepOption(cardCatalogues, cardUnit(3, 64, 3), 7, 1);
      const sword = takingCards(levelled, 3, 21);
      expect(problems, "taken", sword.wargearCards, [
        { cardId: 21, profileId: 3 },
      ]);
      const unlevelled = settled(stepOption(cardCatalogues, sword, 7, -1));
      expect(problems, "level", unlevelled.options, []);
      expect(problems, "cards", unlevelled.wargearCards ?? [], []);
      return problems;
    },
  },
  {
    id: "LE-115",
    label:
      "Wolf Guard Ranulf wears Terminator armour, so the Plasma Blaster is offered (LB-220, LB-225)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const ranulf = cardUnit(12, 244);
      expect(
        problems,
        "Imperium",
        offerOf(ranulf)
          .flatMap((group) => group.decks)
          .filter((deck) => deck.name === "Imperium")
          .map((deck) => deck.cards.map((card) => [card.name, card.price])),
        [
          [
            ["Ammo Feed", "5pts"],
            ["Frostfang", "10pts"],
            ["Plasma Blaster", "16pts"],
            ["Purity Seal", "8pts"],
            ["Storm Shield", "10pts"],
            ["Wulfen Stone", "30pts"],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-116",
    label:
      "made up: Terminator armour taken as an item admits the Plasma Blaster, and losing it drops the card (LB-225)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const blasters = (unit: UnitTaken) =>
        offeredCards(unit)
          .filter((card) => card.name === "Plasma Blaster")
          .map((card) => card.taken);
      const lord = cardUnit(12, 219);
      const armour = slot(9903, 9901);
      expect(problems, "before", blasters(lord), []);
      const armoured = takeItem(cardCatalogues, lord, armour);
      expect(problems, "item", armoured.items.length, 1);
      expect(problems, "with the armour", blasters(armoured), [false]);
      const taken = takingCards(armoured, 227, 27, 30);
      expect(problems, "taken", blasters(taken), [true]);
      const bare = settled(removeItem(cardCatalogues, taken, armour));
      expect(problems, "armour removed", bare.wargearCards, [
        { cardId: 30, profileId: 227 },
      ]);
      return problems;
    },
  },
  {
    id: "LE-117",
    label:
      "a Rune Skald is offered the psyker and Rune Priest cards, one at most (LB-218, LB-219)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const skald = cardUnit(12, 221, 229);
      expect(
        problems,
        "label",
        offerOf(skald).map((group) => group.label),
        ["Wargear cards"],
      );
      expect(problems, "decks", decksOf(skald), [
        [
          229,
          1,
          [
            [
              "Any Army",
              [
                "Combat Drugs",
                "Force Sword",
                "Master-crafted Bolt Pistol",
                "Psychic Hood",
              ],
            ],
            [
              "Imperium",
              [
                "Ammo Feed",
                "Frostfang",
                "Night Wing the Psyber Raven",
                "Purity Seal",
                "Storm Shield",
                "Wulfen Stone",
              ],
            ],
          ],
        ],
      ]);
      return problems;
    },
  },
  {
    id: "LE-118",
    label:
      "a Citadel Journal card is off while its option is off, with the picker's line (LB-212)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const off = cardList(12, { includeCitadelJournal: false });
      const lord = cardUnit(12, 219);
      const cards = offeredCards(lord, off);
      expect(
        problems,
        "Ammo Feed",
        cards
          .filter((card) => card.name === "Ammo Feed")
          .map((card) => [card.open, card.why]),
        [[false, "This list does not include Citadel Journal material."]],
      );
      expect(
        problems,
        "the rest",
        cards
          .filter((card) => card.name !== "Ammo Feed")
          .every((card) => card.open && card.why === null),
        true,
      );
      expect(
        problems,
        "its +",
        stepCard(cardCatalogues, off, lord, 227, 25, 1) === lord,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-119",
    label: "Yarrick holds no card limit and is offered none (LB-208)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "offer", offerOf(cardUnit(1, 206)), []);
      return problems;
    },
  },
  {
    id: "LE-120",
    label:
      "Freebooter Pirates upgraded to Flash Gitz step a card by its holders, and fewer models take holders off (LB-213)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pirates = cardUnit(14, 369);
      expect(problems, "Pirate Boyz", pirates.models[323], 5);
      expect(problems, "without option 453", offerOf(pirates), []);
      const gitz = settled(takeOption(cardCatalogues, pirates, 453));
      expect(
        problems,
        "with option 453",
        offerOf(gitz).map((group) => [
          group.profileId,
          group.limit,
          group.decks
            .filter((deck) => deck.name === "Orks")
            .map((deck) => deck.cards.map((card) => [card.name, card.price])),
        ]),
        [[324, 1, [[["Kustom Shoota", "20pts"]]]]],
      );
      const shootas = takingCards(gitz, 324, 93, 93, 93, 93, 93);
      expect(problems, "held", shootas.wargearCards, [
        { cardId: 93, profileId: 324, holders: 5 },
      ]);
      expect(
        problems,
        "every + off",
        offeredCards(shootas).some((card) => card.open),
        false,
      );
      expect(
        problems,
        "a sixth",
        takingCards(shootas, 324, 93) === shootas,
        true,
      );
      expect(
        problems,
        "block",
        cardBlock(shootas).map((line) => [
          line.label,
          line.price,
          line.stepped,
          line.more,
        ]),
        [["Kustom Shoota ×5", "100pts", true, false]],
      );
      const six = settled(stepCount(cardCatalogues, shootas, "323", 1));
      expect(
        problems,
        "six models",
        cardBlock(six).map((line) => [line.label, line.more]),
        [["Kustom Shoota ×5", true]],
      );
      const sixth = takingCards(six, 324, 93);
      expect(problems, "sixth held", sixth.wargearCards, [
        { cardId: 93, profileId: 324, holders: 6 },
      ]);
      const five = settled(stepCount(cardCatalogues, sixth, "323", -1));
      expect(problems, "lowered", five.wargearCards, [
        { cardId: 93, profileId: 324, holders: 5 },
      ]);
      expect(
        problems,
        "lowered block",
        cardBlock(five).map((line) => [line.label, line.price]),
        [["Kustom Shoota ×5", "100pts"]],
      );
      return problems;
    },
  },
  {
    id: "LE-121",
    label:
      "a counting starting card fills Centurius's limit; the Apothecary's Medi-Pack does not count (LB-210)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "Centurius", offerOf(cardUnit(5, 410)), []);
      const apothecary = cardUnit(5, 5);
      expect(
        problems,
        "Apothecary",
        offerOf(apothecary).map((group) => [group.profileId, group.limit]),
        [[16, 1]],
      );
      const cards = offeredCards(apothecary);
      expect(
        problems,
        "nothing taken, all open",
        cards.length > 0 && cards.every((card) => !card.taken && card.open),
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-122",
    label:
      "a Veteran Sergeant upgraded in a Tactical Squad is offered cards of his own (LB-208)",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = cardUnit(5, 11);
      expect(problems, "without option 22", offerOf(squad), []);
      const sergeant = takeOption(cardCatalogues, squad, 22);
      const groups = offerOf(sergeant);
      expect(
        problems,
        "group",
        groups.map((group) => [group.profileId, group.label, group.limit]),
        [[12, "Wargear cards", 1]],
      );
      const names = offeredCards(sergeant).map((card) => card.name);
      expect(
        problems,
        "Storm Shield offered",
        names.includes("Storm Shield"),
        true,
      );
      expect(
        problems,
        "Plasma Blaster not offered",
        names.includes("Plasma Blaster"),
        false,
      );
      return problems;
    },
  },
  {
    id: "LE-123",
    label: "a saved card is read back taken, and a draft keeps it",
    source: CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const list = cardList(12);
      const lord = takingCards(cardUnit(12, 219), 227, 30);
      const document = toSaveDocument(
        list,
        [lord],
        [],
        priceList(cardCatalogues, [lord]),
        cardCatalogues,
        (ref) => choiceName(cardCatalogues, ref),
      );
      const read = fromSavedRows(
        {
          list: { ...document, warnings_muted: false },
          units: document.units,
          choices: document.choices,
        },
        [],
      );
      const [unit] = read.units;
      expect(problems, "read back", unit?.wargearCards, [
        { cardId: 30, profileId: 227 },
      ]);
      expect(
        problems,
        "offered taken",
        offeredCards(unit)
          .filter((card) => card.taken)
          .map((card) => card.name),
        ["Storm Shield"],
      );
      const held = new Map<string, string>();
      const storage: DraftStorage = {
        get length() {
          return held.size;
        },
        key: (index) => [...held.keys()][index] ?? null,
        getItem: (key) => held.get(key) ?? null,
        setItem: (key, value) => {
          held.set(key, value);
        },
        removeItem: (key) => {
          held.delete(key);
        },
      };
      const savedAt = "2026-12-08T10:00:00+00:00";
      writeDraft(storage, list.id, {
        base: savedAt,
        units: read.units,
        gone: [],
      });
      const draft = readDraft(storage, list.id, savedAt, cardCatalogues, []);
      expect(
        problems,
        "draft",
        draft?.units.map((each) => each.wargearCards),
        [[{ cardId: 30, profileId: 227 }]],
      );
      return problems;
    },
  },
];

const COUNT_SOURCE =
  "code brief part 4c-ii-b v2, rows read 8 December 2026; columns the brief does not give are filled by hand and marked made up";

const COUNT_CARDS = [
  ...CARDS,
  wargearCard(54, "Vortex Grenade", 50, ANY_ARMY, {
    origin: "2nd Edition Box Set",
    ...rare(2),
  }),
  wargearCard(101, "Kustom Force Field", 20, ORKS, {
    origin: "Codex: Orks",
    ...rare(1, 1),
  }),
];

const countingCatalogue = (catalogue: Catalogue, rest: object = {}) =>
  ({
    ...catalogue,
    wargearCards: COUNT_CARDS,
    ...rest,
  }) as unknown as Catalogue;

const countCatalogues = new Map(
  [...cardCatalogues].map(([id, catalogue]): [number, Catalogue] => [
    id,
    id === 14
      ? countingCatalogue(catalogue, {
          bands: [
            { id: 139, category: "Band", position: 1 },
            { id: 140, category: "Band", position: 2 },
          ],
          entries: [
            ...catalogue.entries,
            entry(355, 139, 2, PER_ENTRY, 35, { unit_id: 263 }),
          ],
          units: [
            ...catalogue.units,
            unitRow(263, "Bigboss", cardProfiles([[308, "Bigboss", 1, 1, 2]]), {
              unit_type_id: 1,
            }),
          ],
        })
      : countingCatalogue(catalogue),
  ]),
);

// LE-129
const journalCatalogues = new Map(
  [...countCatalogues].map(([id, catalogue]): [number, Catalogue] => [
    id,
    id === 12
      ? countingCatalogue(catalogue, {
          wargearCards: [
            ...COUNT_CARDS,
            wargearCard(9904, "Journal Card", 15, IMPERIUM, {
              origin: "Citadel Journal 2",
              ...rare(1),
            }),
          ],
        })
      : catalogue,
  ]),
);

function countUnit(
  listId: number,
  entryId: number,
  key: string,
  grade?: number,
  from = countCatalogues,
): UnitTaken {
  const unit = unitToAdd(from, cardList(listId), entryId, grade, key);
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

const countStep = (
  unit: UnitTaken,
  army: UnitTaken[],
  profileId: number,
  cardId: number,
  from = countCatalogues,
) =>
  stepCard(
    from,
    cardList(unit.listId),
    unit,
    profileId,
    cardId,
    1,
    false,
    army,
  );

const countCard = (
  unit: UnitTaken,
  army: UnitTaken[],
  cardId: number,
  list = cardList(unit.listId),
  from = countCatalogues,
) => {
  const card = cardOffer(from, list, unit, army)
    .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
    .find((each) => each.cardId === cardId);
  return (
    card && [
      card.taken,
      card.open,
      card.why,
      card.heldBy.map((holder) => holder.name),
    ]
  );
};

const countLine = (unit: UnitTaken, army: UnitTaken[], cardId: number) => {
  const line = cardLines(
    countCatalogues,
    unit,
    priceList(countCatalogues, [unit]).units[0],
    army,
  ).find((each) => each.cardId === cardId);
  return (
    line && [
      line.label,
      line.price,
      line.stepped,
      line.more,
      line.heldBy.map((holder) => holder.name),
    ]
  );
};

const heldRows = (army: UnitTaken[]) =>
  [...cardsHeld(countCatalogues, army)]
    .sort(([a], [b]) => a - b)
    .map(([cardId, held]) => [
      cardId,
      held.count,
      held.holders.map((holder) => holder.name),
    ]);

const countCases: ListEditorCase[] = [
  {
    id: "LE-124",
    label:
      "the army's count of Unique and Rare cards takes taken, compulsory and starting cards (LB-222, LB-227)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const plain = countUnit(12, 219, "lord");
      const lord = countStep(
        countStep(plain, [plain], 227, 30),
        [plain],
        227,
        25,
      );
      expect(
        problems,
        "the Wolf Lord, Ragnar and Njal",
        heldRows([
          lord,
          countUnit(12, 240, "ragnar"),
          countUnit(12, 241, "njal"),
        ]),
        [
          [14, 1, ["Njal Stormcaller"]],
          [22, 1, ["Ragnar Blackmane"]],
          [30, 1, ["the Wolf Lord"]],
          [35, 1, ["Ragnar Blackmane"]],
          [38, 1, ["Njal Stormcaller"]],
          [39, 1, ["Njal Stormcaller"]],
        ],
      );
      expect(
        problems,
        "Centurius",
        heldRows([countUnit(5, 410, "centurius")]),
        [[143, 1, ["Veteran Sergeant Centurius"]]],
      );
      const cards = countCatalogues.get(12)?.wargearCards ?? [];
      expect(
        problems,
        "allowances",
        [42, 22, 30, 25].map((id) => {
          const card = cards.find((each) => each.id === id);
          return card ? String(cardAllowance(card)) : null;
        }),
        ["1", "2", "1", "Infinity"],
      );
      return problems;
    },
  },
  {
    id: "LE-125",
    label:
      "a Unique card held by another unit is off with its holder named, and open again when given up (LB-222, LB-222 · Later)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = countUnit(12, 219, "lord");
      const ranulf = countUnit(12, 244, "ranulf");
      const holding = countStep(lord, [lord, ranulf], 227, 42);
      const army = [holding, ranulf];
      expect(problems, "held", countCard(ranulf, army, 42), [
        false,
        false,
        null,
        ["the Wolf Lord"],
      ]);
      expect(
        problems,
        "step refused",
        countStep(ranulf, army, 252, 42) === ranulf,
        true,
      );
      const offer = cardOffer(countCatalogues, cardList(12), ranulf, army);
      expect(
        problems,
        "Imperium",
        offer
          .flatMap((group) => group.decks)
          .filter((deck) => deck.name === "Imperium")
          .map((deck) => deck.cards.map((card) => [card.name, card.price])),
        [
          [
            ["Ammo Feed", "5pts"],
            ["Frostfang", "10pts"],
            ["Plasma Blaster", "16pts"],
            ["Purity Seal", "8pts"],
            ["Storm Shield", "10pts"],
            ["Wulfen Stone", "30pts"],
          ],
        ],
      );
      expect(
        problems,
        "the rest open",
        offer
          .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
          .filter((card) => card.cardId !== 42)
          .every((card) => card.open && card.heldBy.length === 0),
        true,
      );
      const given = removeCard(holding, 227, 42);
      expect(problems, "given up", countCard(ranulf, [given, ranulf], 42), [
        false,
        true,
        null,
        [],
      ]);
      expect(
        problems,
        "strict",
        countCard(
          ranulf,
          army,
          42,
          cardList(12, { mode: "strict" }),
          marked(countCatalogues, 12),
        ),
        [false, false, null, ["the Wolf Lord"]],
      );
      return problems;
    },
  },
  {
    id: "LE-126",
    label:
      "a Rare card printed twice closes at its second holder, a compulsory card among them (LB-222)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = countUnit(12, 219, "lord");
      const ragnar = countUnit(12, 240, "ragnar");
      const ranulf = countUnit(12, 244, "ranulf");
      expect(
        problems,
        "before",
        countCard(ranulf, [lord, ragnar, ranulf], 22),
        [false, true, null, []],
      );
      const holding = countStep(lord, [lord, ragnar, ranulf], 227, 22);
      const army = [holding, ragnar, ranulf];
      expect(problems, "after", countCard(ranulf, army, 22), [
        false,
        false,
        null,
        ["the Wolf Lord", "Ragnar Blackmane"],
      ]);
      expect(problems, "the Wolf Lord's", countCard(holding, army, 22), [
        true,
        false,
        null,
        [],
      ]);
      return problems;
    },
  },
  {
    id: "LE-127",
    label:
      "Njal's compulsory cards close them to a Rune Skald in the same army (LB-222)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const njal = countUnit(12, 241, "njal");
      const skald = countUnit(12, 221, "skald", 229);
      const army = [njal, skald];
      for (const id of [14, 38]) {
        expect(problems, `card ${id}`, countCard(skald, army, id), [
          false,
          false,
          null,
          ["Njal Stormcaller"],
        ]);
      }
      const offer = cardOffer(countCatalogues, cardList(12), skald, army);
      expect(
        problems,
        "decks",
        offer.map((group) => [
          group.profileId,
          group.limit,
          group.decks.map((deck) => [
            deck.name,
            deck.cards.map((card) => card.name),
          ]),
        ]),
        [
          [
            229,
            1,
            [
              [
                "Any Army",
                [
                  "Combat Drugs",
                  "Force Sword",
                  "Master-crafted Bolt Pistol",
                  "Psychic Hood",
                  "Vortex Grenade",
                ],
              ],
              [
                "Imperium",
                [
                  "Ammo Feed",
                  "Frostfang",
                  "Night Wing the Psyber Raven",
                  "Purity Seal",
                  "Storm Shield",
                  "Wulfen Stone",
                ],
              ],
            ],
          ],
        ],
      );
      expect(
        problems,
        "the rest open",
        offer
          .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
          .filter((card) => card.cardId !== 14 && card.cardId !== 38)
          .every((card) => card.open && card.heldBy.length === 0),
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-128",
    label:
      "at a profile's limit an untaken card held elsewhere is dimmed with no line (LB-222 · Later)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const plain = countUnit(12, 219, "lord");
      const lord = [30, 10, 22].reduce(
        (held, id) => countStep(held, [held], 227, id),
        plain,
      );
      expect(
        problems,
        "the Wolf Lord full",
        (lord.wargearCards ?? []).length,
        3,
      );
      const bare = countUnit(12, 244, "ranulf");
      const ranulf = countStep(bare, [lord, bare], 252, 42);
      const army = [lord, ranulf];
      expect(problems, "Wulfen Stone", countCard(lord, army, 42), [
        false,
        false,
        null,
        [],
      ]);
      expect(
        problems,
        "no line",
        cardOffer(countCatalogues, cardList(12), lord, army)
          .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
          .every((card) => card.heldBy.length === 0),
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-129",
    label: "made up: a magazine line wins over a held-by line (LB-222 · Later)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = countUnit(12, 219, "lord", undefined, journalCatalogues);
      const ranulf = countUnit(12, 244, "ranulf", undefined, journalCatalogues);
      const holding = countStep(
        lord,
        [lord, ranulf],
        227,
        9904,
        journalCatalogues,
      );
      expect(
        problems,
        "taken",
        (holding.wargearCards ?? []).map((taken) => taken.cardId),
        [9904],
      );
      expect(
        problems,
        "Ranulf's",
        countCard(
          ranulf,
          [holding, ranulf],
          9904,
          cardList(12, { includeCitadelJournal: false }),
          journalCatalogues,
        ),
        [
          false,
          false,
          "This list does not include Citadel Journal material.",
          [],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-130",
    label:
      "three Veteran Sergeants share a Vortex Grenade printed twice, held-by naming each squad (LB-222, LB-228)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [first, second, third] = ["squad-1", "squad-2", "squad-3"].map(
        (key) => takeOption(countCatalogues, countUnit(5, 11, key), 22),
      );
      const one = countStep(first, [first, second, third], 12, 54);
      expect(
        problems,
        "after the first",
        countCard(second, [one, second, third], 54),
        [false, true, null, []],
      );
      const two = countStep(second, [one, second, third], 12, 54);
      const army = [one, two, third];
      expect(problems, "taken twice", (two.wargearCards ?? []).length, 1);
      expect(problems, "the third", countCard(third, army, 54), [
        false,
        false,
        null,
        ["Tactical Squad 1", "Tactical Squad 2"],
      ]);
      expect(
        problems,
        "keys",
        cardOffer(countCatalogues, cardList(5), third, army)
          .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
          .find((card) => card.cardId === 54)
          ?.heldBy.map((holder) => holder.key),
        ["squad-1", "squad-2"],
      );
      return problems;
    },
  },
  {
    id: "LE-131",
    label:
      "the Flash Gitz' line names the other copy's holder, and a second Flash Git closes the Bigboss's card (LB-229)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pirates = countUnit(14, 369, "pirates");
      const gitz = reconcileCards(
        countCatalogues,
        cardList(14),
        takeOption(countCatalogues, pirates, 453),
      );
      const boss = countUnit(14, 355, "boss");
      const holding = countStep(gitz, [gitz, boss], 324, 101);
      const bossHolding = countStep(boss, [holding, boss], 308, 101);
      const army = [holding, bossHolding];
      expect(problems, "held twice", countLine(holding, army, 101), [
        "Kustom Force Field",
        "20pts",
        true,
        false,
        ["the Bigboss"],
      ]);
      expect(
        problems,
        "step refused",
        countStep(holding, army, 324, 101) === holding,
        true,
      );
      const given = removeCard(bossHolding, 308, 101);
      expect(problems, "given up", countLine(holding, [holding, given], 101), [
        "Kustom Force Field",
        "20pts",
        true,
        true,
        [],
      ]);
      const two = countStep(holding, [holding, given], 324, 101);
      expect(problems, "at 2", countLine(two, [two, given], 101), [
        "Kustom Force Field ×2",
        "40pts",
        true,
        false,
        [],
      ]);
      expect(problems, "the Bigboss's", countCard(given, [two, given], 101), [
        false,
        false,
        null,
        ["the Freebooter Pirates"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-132",
    label:
      "a Rare card printed once stops at one Flash Git, with no line naming the unit itself (LB-229)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const gitz = reconcileCards(
        countCatalogues,
        cardList(14),
        takeOption(countCatalogues, countUnit(14, 369, "pirates"), 453),
      );
      const holding = countStep(gitz, [gitz], 324, 10);
      expect(problems, "held", holding.wargearCards, [
        { cardId: 10, profileId: 324 },
      ]);
      expect(problems, "line", countLine(holding, [holding], 10), [
        "Combat Drugs",
        "25pts",
        true,
        false,
        [],
      ]);
      expect(
        problems,
        "step refused",
        countStep(holding, [holding], 324, 10) === holding,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-133",
    label:
      "a character whose compulsory card is held elsewhere is off in the picker, and cannot be added (LB-223)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const list = cardList(12);
      const plain = countUnit(12, 219, "lord");
      const lord = countStep(plain, [plain], 227, 35);
      const lines = (army: UnitTaken[]) =>
        offeredLines(countCatalogues, list, 120, army)
          .filter((line) => [240, 241, 242].includes(line.entryId))
          .map((line) => [
            line.name,
            Object.hasOwn(line, "held"),
            (line.held ?? []).map((each) => [
              each.cardId,
              each.card,
              each.unit,
              each.holders.map((holder) => holder.name),
            ]),
          ]);
      expect(problems, "held", lines([lord]), [
        [
          "Ragnar Blackmane",
          true,
          [[35, "Frostfang", "Ragnar Blackmane", ["the Wolf Lord"]]],
        ],
        ["Njal Stormcaller", false, []],
        ["Logan Grimnar", false, []],
      ]);
      expect(
        problems,
        "not added",
        unitToAdd(countCatalogues, list, 240, undefined, "ragnar", [lord]),
        null,
      );
      const given = removeCard(lord, 227, 35);
      expect(problems, "given up", lines([given]), [
        ["Ragnar Blackmane", false, []],
        ["Njal Stormcaller", false, []],
        ["Logan Grimnar", false, []],
      ]);
      expect(
        problems,
        "added",
        unitToAdd(countCatalogues, list, 240, undefined, "ragnar", [given])
          ?.entryId,
        240,
      );
      return problems;
    },
  },
  {
    id: "LE-134",
    label:
      "a character with two compulsory cards held elsewhere takes a line for each, in option order (LB-223)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const first = countUnit(12, 221, "priest-1", 229);
      const second = countUnit(12, 221, "priest-2", 229);
      const hood = countStep(first, [first, second], 229, 14);
      const raven = countStep(second, [hood, second], 229, 38);
      expect(
        problems,
        "Njal",
        offeredLines(countCatalogues, cardList(12), 120, [hood, raven])
          .find((line) => line.entryId === 241)
          ?.held?.map((each) => [
            each.cardId,
            each.card,
            each.unit,
            each.holders.map((holder) => [holder.key, holder.name]),
          ]),
        [
          [
            14,
            "Psychic Hood",
            "Njal Stormcaller",
            [["priest-1", "Rune Priest 1"]],
          ],
          [
            38,
            "Night Wing the Psyber Raven",
            "Njal Stormcaller",
            [["priest-2", "Rune Priest 2"]],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-135",
    label:
      "an army past the count keeps its cards, and closes the card to a third unit (LB-222)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lordPlain = countUnit(12, 219, "lord");
      const ranulfPlain = countUnit(12, 244, "ranulf");
      const lord = countStep(lordPlain, [lordPlain], 227, 42);
      const ranulf = countStep(ranulfPlain, [ranulfPlain], 252, 42);
      const skald = countUnit(12, 221, "skald", 229);
      const army = [lord, ranulf, skald];
      expect(
        problems,
        "kept",
        [lord, ranulf].map(
          (unit) =>
            reconcileCards(countCatalogues, cardList(12), unit) === unit,
        ),
        [true, true],
      );
      expect(
        problems,
        "taken",
        [lord, ranulf].map((unit) => countCard(unit, army, 42)),
        [
          [true, false, null, []],
          [true, false, null, []],
        ],
      );
      expect(problems, "the Rune Skald's", countCard(skald, army, 42), [
        false,
        false,
        null,
        ["the Wolf Lord", "Wolf Guard Ranulf"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-136",
    label:
      "made up: a card held on another profile of the same unit is off with no line (LB-222 · Later, LB-229)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pair = countingCatalogue(countCatalogues.get(12) as Catalogue, {
        entries: [
          ...(countCatalogues.get(12)?.entries ?? []),
          entry(9906, 120, 7, PER_ENTRY, 50, { unit_id: 9905 }),
        ],
        units: [
          ...(countCatalogues.get(12)?.units ?? []),
          unitRow(
            9905,
            "Pair",
            cardProfiles([
              [9907, "First", 1, 1, 1],
              [9908, "Second", 1, 1, 1],
            ]),
            { unit_type_id: 1 },
          ),
        ],
      });
      const from = new Map([...countCatalogues, [12, pair]]);
      const plain = countUnit(12, 9906, "pair", undefined, from);
      const holding = countStep(plain, [plain], 9907, 30, from);
      const second = cardOffer(from, cardList(12), holding, [holding])
        .filter((group) => group.profileId === 9908)
        .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
        .find((card) => card.cardId === 30);
      expect(
        problems,
        "the Second's Storm Shield",
        second && [second.taken, second.open, second.heldBy],
        [false, false, []],
      );
      const lord = countUnit(12, 219, "lord", undefined, from);
      expect(
        problems,
        "the Wolf Lord's",
        countCard(lord, [holding, lord], 30, cardList(12), from),
        [false, false, null, ["the Pair"]],
      );
      return problems;
    },
  },
  {
    id: "LE-137",
    label:
      "made up: a kind of model that must take a card held elsewhere is named with The (LB-223 · Later)",
    source: COUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const base = countCatalogues.get(12) as Catalogue;
      const bearer = countingCatalogue(base, {
        entries: [
          ...base.entries,
          entry(9911, 120, 8, PER_ENTRY, 50, { unit_id: 9909 }),
        ],
        units: [
          ...base.units,
          unitRow(9909, "Bearer", cardProfiles([[9910, "Bearer", 1, 1, 1]]), {
            unit_type_id: 1,
          }),
        ],
        unitOptions: [...base.unitOptions, cardGrant(9912, 9909, 30)],
      });
      const from = new Map([...countCatalogues, [12, bearer]]);
      const plain = countUnit(12, 219, "lord", undefined, from);
      const lord = countStep(plain, [plain], 227, 30, from);
      expect(
        problems,
        "the Bearer",
        offeredLines(from, cardList(12), 120, [lord])
          .find((line) => line.entryId === 9911)
          ?.held?.map((each) => [
            each.unit,
            each.card,
            each.holders.map((holder) => holder.name),
          ]),
        [["The Bearer", "Storm Shield", ["the Wolf Lord"]]],
      );
      return problems;
    },
  },
];

const VEHICLE_CARDS_SOURCE =
  "code brief part 4c-iii-a v2, rows read 9 December 2026; the datafax weapons are left out, and the infantry entry 9001 is made up";

const ELDAR = 3;
const CHAOS = 5;
const PER_WEAPON_UPGRADE = 7;
const PER_LOCATION = 8;
const PER_CENT_OF_VEHICLE = 9;
const WD = (issue: number) => `White Dwarf ${issue}`;
const CJ = (issue: number) => `Citadel Journal ${issue}`;

export const vehicleCard = (
  id: number,
  name: string,
  points: number,
  decks: number[],
  rest: object = {},
) => ({
  id,
  name,
  points,
  points_basis_id: null,
  origin: "Dark Millennium",
  needs_vehicle_card_id: null,
  narrower_than_deck: false,
  vehicle_cards_availabilities: decks.map((availability_id) => ({
    availability_id,
  })),
  ...rest,
});

const NARROW = { narrower_than_deck: true };
const GOD = { origin: "Codex: Chaos", needs_vehicle_card_id: 40 };

const VEHICLE_CARDS = [
  vehicleCard(1, "Bulldozer Blade", 15, [IMPERIUM, CHAOS]),
  vehicleCard(2, "Heavy Flamer", 10, [IMPERIUM, CHAOS], {
    points_basis_id: PER_WEAPON_UPGRADE,
  }),
  vehicleCard(3, "Storm Bolters", 5, [IMPERIUM], {
    points_basis_id: PER_WEAPON_UPGRADE,
  }),
  vehicleCard(4, "Hunter-Killer Missile", 30, [IMPERIUM]),
  vehicleCard(5, "Squig Fuel Injector", 5, [ORKS]),
  vehicleCard(6, "Kustom Force Field", 20, [ORKS]),
  vehicleCard(7, "Reinforced Armour", 10, [ANY_ARMY]),
  vehicleCard(8, "Null-Shield", 35, [ANY_ARMY]),
  vehicleCard(9, "Supercharged Engine", 5, [ANY_ARMY]),
  vehicleCard(10, "Searchlight", 5, [ANY_ARMY]),
  vehicleCard(11, "Vortex Detonator", 50, [ANY_ARMY], { origin: WD(178) }),
  vehicleCard(12, "Electro-Hull", 10, [ANY_ARMY], { origin: WD(178) }),
  vehicleCard(13, "Ceramite Armour", 50, [ANY_ARMY], { origin: WD(178) }),
  vehicleCard(14, "Ablative Armour", 15, [ANY_ARMY], { origin: WD(178) }),
  vehicleCard(15, "Moto-X", 10, [ORKS], { origin: WD(192), ...NARROW }),
  vehicleCard(16, "Skrabbla", 10, [ORKS], { origin: WD(192), ...NARROW }),
  vehicleCard(17, "'Oooge Xhausts", 5, [ORKS], {
    origin: WD(192),
    ...NARROW,
  }),
  vehicleCard(18, "Recon Pack", 20, [IMPERIUM], {
    origin: WD(207),
    ...NARROW,
  }),
  vehicleCard(19, "Command Comm-Link", 30, [IMPERIUM], {
    origin: WD(207),
    ...NARROW,
  }),
  vehicleCard(20, "Ammo Feed", 5, [IMPERIUM], {
    origin: WD(207),
    points_basis_id: PER_WEAPON_UPGRADE,
    ...NARROW,
  }),
  vehicleCard(21, "Crystal Targeting Matrix", 5, [ELDAR], { origin: WD(207) }),
  vehicleCard(22, "Vectored Engines", 25, [ELDAR], {
    origin: WD(207),
    ...NARROW,
  }),
  vehicleCard(23, "Spirit Stone", 15, [ELDAR], { origin: WD(207) }),
  vehicleCard(24, "Holo-Field", 30, [ELDAR], { origin: WD(207), ...NARROW }),
  vehicleCard(25, "Scythes", 5, [ANY_ARMY], { origin: WD(207) }),
  vehicleCard(26, "Psycho-Sonic Screamers", 20, [ELDAR], { origin: WD(216) }),
  vehicleCard(27, "Talons", 30, [ELDAR], { origin: WD(216) }),
  vehicleCard(28, "Spectral Shield", 15, [ELDAR], { origin: WD(216) }),
  vehicleCard(29, "Crystalline Web", 25, [ELDAR], {
    origin: WD(216),
    points_basis_id: PER_LOCATION,
  }),
  vehicleCard(30, "Ejector Seats", 5, [ANY_ARMY], { origin: CJ(6) }),
  vehicleCard(31, "Fire Control System", 25, [ANY_ARMY], { origin: CJ(6) }),
  vehicleCard(32, "Composite Armour", 30, [ANY_ARMY], { origin: CJ(6) }),
  vehicleCard(33, "Scythes", 10, [ELDAR], { origin: CJ(8) }),
  vehicleCard(34, "Spirit Controls", 10, [ELDAR], { origin: CJ(8) }),
  vehicleCard(35, "Falcon Jets", 15, [ELDAR], { origin: CJ(8) }),
  vehicleCard(36, "Star Engines", 10, [ELDAR], { origin: CJ(8) }),
  vehicleCard(37, "Spiked Hubs", 10, [ORKS], { origin: CJ(14), ...NARROW }),
  vehicleCard(38, "Evil Ginevil Test Engine", 10, [ORKS], {
    origin: CJ(14),
    ...NARROW,
  }),
  vehicleCard(39, "Big Smokey", 10, [ORKS], { origin: CJ(14), ...NARROW }),
  vehicleCard(40, "Daemonic Possession", 25, [CHAOS], {
    origin: "Codex: Chaos",
    points_basis_id: PER_CENT_OF_VEHICLE,
    ...NARROW,
  }),
  vehicleCard(41, "Nurgle Infestation", 20, [CHAOS], GOD),
  vehicleCard(42, "Destroyer", 25, [CHAOS], { ...GOD, ...NARROW }),
  vehicleCard(43, "Coruscating Warp Flame", 45, [CHAOS], GOD),
  vehicleCard(44, "Warp Amp", 25, [CHAOS], { ...GOD, ...NARROW }),
  vehicleCard(45, "Combi-Bolter", 5, [CHAOS], {
    origin: "Codex: Chaos",
    points_basis_id: PER_WEAPON_UPGRADE,
    ...NARROW,
  }),
];

const SPACE_MARINE_VEHICLES = [3, 4, 20, 21, 22, 23, 24, 200];
const CHAOS_VEHICLES = [152, 153, 154, 155];

const VEHICLE_CARD_ELIGIBILITY = (
  [
    [15, [174]],
    [16, [174]],
    [17, [174]],
    [18, [21]],
    [19, SPACE_MARINE_VEHICLES],
    [20, SPACE_MARINE_VEHICLES],
    [22, [165, 250]],
    [24, [165, 250]],
    [40, CHAOS_VEHICLES],
    [42, [152, 153, 154]],
    [44, [152, 153, 154]],
    [45, CHAOS_VEHICLES],
  ] as [number, number[]][]
).flatMap(([vehicle_card_id, units]) =>
  units.map((unit_id, position) => ({
    vehicle_card_id,
    unit_id,
    unit_type_id: null,
    excluded: false,
    position,
  })),
);

type VehicleRow = [
  entryId: number,
  unitId: number,
  name: string,
  datafaxId: number,
  deck: number | null,
  points: number,
  motive: number,
  squadron?: number,
];

const vehicleCatalogue = (
  listId: number,
  rows: VehicleRow[],
  rest: { entries?: object[]; units?: object[]; [key: string]: unknown } = {},
) =>
  sectionCatalogue(listId, listId * 10, {
    wargearCards: [],
    cardEligibility: [],
    listDecks: [],
    availabilities: AVAILABILITIES,
    vehicleCards: VEHICLE_CARDS,
    vehicleCardEligibility: VEHICLE_CARD_ELIGIBILITY,
    ...rest,
    entries: [
      ...rows.map(([id, unit_id, , , , , , squadron_max = null], index) =>
        entry(id, listId * 10, index + 1, SEE_DATAFAX, null, {
          unit_id,
          squadron_max,
        }),
      ),
      ...(rest.entries ?? []),
    ],
    units: [
      ...rows.map(([, id, name, datafaxId, deck, points, motive_type_id]) =>
        unitRow(id, name, profiles([]), {
          unit_type_id: 3,
          datafaxes: {
            id: datafaxId,
            points,
            motive_type_id,
            vehicle_card_availability_id: deck,
          },
        }),
      ),
      ...(rest.units ?? []),
    ],
  });

const vehicleCatalogues = new Map([
  [1, vehicleCatalogue(1, [[204, 149, "Sentinel", 9, IMPERIUM, 75, 4, 3]])],
  [
    5,
    vehicleCatalogue(5, [[22, 3, "Rhino", 1, IMPERIUM, 50, 1]], {
      entries: [entry(9001, 50, 2, PER_ENTRY, 30)],
      units: [
        unitRow(9001, "Scouts", profiles([[9001, "Scout", 1, 1]]), {
          unit_type_id: 2,
        }),
      ],
    }),
  ],
  [7, vehicleCatalogue(7, [[183, 168, "Heavy Weapons Bike", 20, null, 85, 3]])],
  [
    11,
    vehicleCatalogue(11, [
      [168, 152, "Rhino", 12, CHAOS, 50, 1],
      [171, 155, "Chaos Dreadnought", 15, CHAOS, 135, 4],
    ]),
  ],
  [
    13,
    vehicleCatalogue(13, [
      [300, 164, "Dreadnought", 16, ELDAR, 160, 4],
      [307, 165, "Jetbike", 17, ELDAR, 20, 5],
    ]),
  ],
  [
    14,
    vehicleCatalogue(
      14,
      [
        [395, 174, "Warbike", 26, ORKS, 45, 3],
        [394, 171, "Nobz Bike", 23, ORKS, 20, 3],
        [390, 169, "Battlewagon", 21, ORKS, 50, 2],
      ],
      {
        entries: [entry(402, 140, 4, PER_ENTRY, 66, { unit_id: 298 })],
        units: [
          unitRow(
            298,
            "Wazdakka Gutzmek",
            profiles([[351, "Wazdakka Gutzmek", 1, 1]]).map((profile) => ({
              ...profile,
              unit_profile_vehicle_cards: [6, 5, 9, 7].map(
                (vehicle_card_id, position) => ({ vehicle_card_id, position }),
              ),
            })),
            { unit_type_id: 1 },
          ),
        ],
        unitOptions: [
          offeredOption(506, 298, {
            optional: false,
            option_group: "support",
            granted_unit_id: 174,
          }),
        ],
        entryOptions: [optionPrice(5060, 402, 506, 126, PER_ENTRY)],
      },
    ),
  ],
]);

const vehicleList = (armyListId: number, rest: Partial<SavedList> = {}) =>
  listOf({ armyListId, includeCitadelJournal: true, ...rest });

function vehicleUnit(listId: number, entryId: number): UnitTaken {
  const unit = unitToAdd(
    vehicleCatalogues,
    vehicleList(listId),
    entryId,
    undefined,
    `vehicle-${entryId}`,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

const vehicleOffer = (unit: UnitTaken, list = vehicleList(unit.listId)) =>
  vehicleCardOffer(vehicleCatalogues, list, unit);

const vehicleDecks = (unit: UnitTaken, list = vehicleList(unit.listId)) =>
  (vehicleOffer(unit, list)?.decks ?? []).map((deck) => [
    deck.name,
    deck.cards.map((card) => card.name),
  ]);

const vehicleCardsOffered = (
  unit: UnitTaken,
  list = vehicleList(unit.listId),
) => (vehicleOffer(unit, list)?.decks ?? []).flatMap((deck) => deck.cards);

const offeredAs = (
  unit: UnitTaken,
  names: string[],
  list = vehicleList(unit.listId),
) =>
  vehicleCardsOffered(unit, list)
    .filter((card) => names.includes(card.name))
    .map((card) => [card.name, card.price, card.open, card.why]);

const fitting = (
  unit: UnitTaken,
  cardId: number,
  by: 1 | -1 = 1,
  holding = false,
  list = vehicleList(unit.listId),
) => stepVehicleCard(vehicleCatalogues, list, unit, cardId, by, holding);

const vehiclePrice = (unit: UnitTaken) =>
  priceList(vehicleCatalogues, [unit]).units[0];

const vehicleBlock = (unit: UnitTaken, list = vehicleList(unit.listId)) =>
  vehicleCardLines(vehicleCatalogues, list, unit, vehiclePrice(unit));

const vehicleTaken = (unit: UnitTaken, list = vehicleList(unit.listId)) =>
  vehicleBlock(unit, list).taken.map((line) => [
    line.label,
    line.price,
    line.stepped,
    line.more,
  ]);

const vehicleSettled = (unit: UnitTaken) =>
  reconcileVehicleCards(vehicleCatalogues, unit);

const ANY_ARMY_TWELVE = [
  "Ablative Armour",
  "Ceramite Armour",
  "Composite Armour",
  "Ejector Seats",
  "Electro-Hull",
  "Fire Control System",
  "Null-Shield",
  "Reinforced Armour",
  "Scythes",
  "Searchlight",
  "Supercharged Engine",
  "Vortex Detonator",
];

const ELDAR_NINE = [
  "Crystal Targeting Matrix",
  "Falcon Jets",
  "Psycho-Sonic Screamers",
  "Scythes",
  "Spectral Shield",
  "Spirit Controls",
  "Spirit Stone",
  "Star Engines",
  "Talons",
];

const GOD_CARDS = [
  "Coruscating Warp Flame",
  "Destroyer",
  "Nurgle Infestation",
  "Warp Amp",
];

const vehicleCardCases: ListEditorCase[] = [
  {
    id: "LE-138",
    label:
      "a Space Marine Rhino is offered the Any Army and Imperium vehicle cards, Storm Bolters among them, and neither Heavy Bolter card (LB-231, LB-241)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const rhino = vehicleUnit(5, 22);
      expect(problems, "label", vehicleOffer(rhino)?.label, "Vehicle cards");
      expect(problems, "decks", vehicleDecks(rhino), [
        ["Any Army", ANY_ARMY_TWELVE],
        [
          "Imperium",
          [
            "Bulldozer Blade",
            "Command Comm-Link",
            "Hunter-Killer Missile",
            "Storm Bolters",
          ],
        ],
      ]);
      expect(
        problems,
        "lines",
        offeredAs(rhino, [
          "Bulldozer Blade",
          "Command Comm-Link",
          "Hunter-Killer Missile",
          "Scythes",
        ]),
        [
          ["Scythes", "5pts", true, null],
          ["Bulldozer Blade", "15pts", true, null],
          ["Command Comm-Link", "30pts", true, null],
          ["Hunter-Killer Missile", "30pts", true, null],
        ],
      );
      expect(
        problems,
        "all open",
        vehicleCardsOffered(rhino).every((card) => card.open && !card.taken),
        true,
      );
      expect(
        problems,
        "sources",
        vehicleCardsOffered(rhino)
          .filter((card) =>
            ["Searchlight", "Scythes", "Ejector Seats"].includes(card.name),
          )
          .map((card) => [card.name, card.source]),
        [
          ["Ejector Seats", "Citadel Journal 6"],
          ["Scythes", "White Dwarf 207"],
          ["Searchlight", null],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-139",
    label:
      "a Rhino fielded by an Ork army takes the same cards: the offer follows the vehicle, not the army (LB-231)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const rhino = vehicleUnit(5, 22);
      expect(
        problems,
        "decks",
        vehicleDecks(rhino, vehicleList(14)),
        vehicleDecks(rhino),
      );
      expect(
        problems,
        "names",
        vehicleDecks(rhino, vehicleList(14)).map(([name]) => name),
        ["Any Army", "Imperium"],
      );
      return problems;
    },
  },
  {
    id: "LE-140",
    label:
      "a Chaos Rhino takes the god cards only with Daemonic Possession, which is priced last and takes them with it (LB-231, LB-236)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const rhino = vehicleUnit(11, 168);
      expect(problems, "chaos deck", vehicleDecks(rhino)[1], [
        "Chaos",
        [
          "Bulldozer Blade",
          "Combi-Bolter",
          "Coruscating Warp Flame",
          "Daemonic Possession",
          "Destroyer",
          "Nurgle Infestation",
          "Warp Amp",
        ],
      ]);
      expect(
        problems,
        "before",
        offeredAs(rhino, [...GOD_CARDS, "Daemonic Possession"]),
        [
          ["Coruscating Warp Flame", "45pts", false, null],
          ["Daemonic Possession", "+25%", true, null],
          ["Destroyer", "25pts", false, null],
          ["Nurgle Infestation", "20pts", false, null],
          ["Warp Amp", "25pts", false, null],
        ],
      );
      expect(
        problems,
        "a god card before Possession",
        fitting(rhino, 41),
        rhino,
      );
      const possessed = fitting(rhino, 40);
      expect(
        problems,
        "possessed",
        offeredAs(possessed, GOD_CARDS).map(([, , open]) => open),
        [true, true, true, true],
      );
      expect(problems, "possessed lines", vehicleTaken(possessed), [
        ["Daemonic Possession", "12.5pts", false, false],
      ]);
      expect(
        problems,
        "possessed total",
        priceLabel(vehiclePrice(possessed)),
        "62.5pts",
      );
      const infested = fitting(possessed, 41);
      expect(problems, "infested lines", vehicleTaken(infested), [
        ["Daemonic Possession", "17.5pts", false, false],
        ["Nurgle Infestation", "20pts", false, false],
      ]);
      expect(
        problems,
        "infested total",
        priceLabel(vehiclePrice(infested)),
        "87.5pts",
      );
      const cleansed = removeVehicleCard(vehicleCatalogues, infested, 40);
      expect(problems, "removed", cleansed.vehicleCards, undefined);
      expect(
        problems,
        "removed total",
        priceLabel(vehiclePrice(cleansed)),
        "50pts",
      );
      return problems;
    },
  },
  {
    id: "LE-141",
    label:
      "a Chaos Dreadnought is never offered Destroyer or Warp Amp, possessed or not (LB-236)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = vehicleUnit(11, 171);
      const chaos = [
        "Chaos",
        [
          "Bulldozer Blade",
          "Combi-Bolter",
          "Coruscating Warp Flame",
          "Daemonic Possession",
          "Nurgle Infestation",
        ],
      ];
      expect(problems, "plain", vehicleDecks(dreadnought)[1], chaos);
      expect(
        problems,
        "possessed",
        vehicleDecks(fitting(dreadnought, 40))[1],
        chaos,
      );
      return problems;
    },
  },
  {
    id: "LE-142",
    label: "a Squat bike takes Any Army cards alone (LB-231, LB-232)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "decks", vehicleDecks(vehicleUnit(7, 183)), [
        ["Any Army", ANY_ARMY_TWELVE],
      ]);
      return problems;
    },
  },
  {
    id: "LE-143",
    label:
      "a Warbike takes the Ork cards and its own three, and no Pirate Bike card (LB-235, LB-237)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "orks", vehicleDecks(vehicleUnit(14, 395))[1], [
        "Orks",
        [
          "'Oooge Xhausts",
          "Kustom Force Field",
          "Moto-X",
          "Skrabbla",
          "Squig Fuel Injector",
        ].sort((a, b) => a.localeCompare(b)),
      ]);
      expect(
        problems,
        "prices",
        offeredAs(vehicleUnit(14, 395), [
          "'Oooge Xhausts",
          "Kustom Force Field",
          "Moto-X",
          "Skrabbla",
          "Squig Fuel Injector",
        ])
          .map(([name, price]) => `${name} ${price}`)
          .sort(),
        [
          "'Oooge Xhausts 5pts",
          "Kustom Force Field 20pts",
          "Moto-X 10pts",
          "Skrabbla 10pts",
          "Squig Fuel Injector 5pts",
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-144",
    label:
      "the Nobz Bike and the Battlewagon, with no weapon row, are offered the two open Ork cards (LB-235)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      for (const entryId of [394, 390]) {
        const unit = vehicleUnit(14, entryId);
        expect(
          problems,
          `${entryId} has no panel`,
          optionPanel(vehicleCatalogues, unit),
          null,
        );
        expect(problems, `${entryId} orks`, vehicleDecks(unit)[1], [
          "Orks",
          ["Kustom Force Field", "Squig Fuel Injector"],
        ]);
      }
      return problems;
    },
  },
  {
    id: "LE-145",
    label:
      "Wazdakka's bike prints its four cards, is offered the rest through the Warbike and cannot take a carried card again (LB-234)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const wazdakka = vehicleUnit(14, 402);
      expect(problems, "decks", vehicleDecks(wazdakka), [
        [
          "Any Army",
          ANY_ARMY_TWELVE.filter(
            (name) =>
              !["Reinforced Armour", "Supercharged Engine"].includes(name),
          ),
        ],
        ["Orks", ["'Oooge Xhausts", "Moto-X", "Skrabbla"]],
      ]);
      expect(
        problems,
        "carried",
        vehicleBlock(wazdakka).carried,
        "Kustom Force Field, Squig Fuel Injector, Supercharged Engine, Reinforced Armour",
      );
      const lit = fitting(wazdakka, 10);
      expect(problems, "taken", vehicleTaken(lit), [
        ["Searchlight", "5pts", false, false],
      ]);
      expect(problems, "a second Searchlight", fitting(lit, 10), lit);
      expect(problems, "a carried card", fitting(wazdakka, 6), wazdakka);
      return problems;
    },
  },
  {
    id: "LE-146",
    label:
      "a Sentinel carries a card once: a second press does nothing, and a held minus leaves it (LB-243)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lone = vehicleUnit(1, 204);
      expect(problems, "imperium", vehicleDecks(lone)[1], [
        "Imperium",
        ["Bulldozer Blade", "Hunter-Killer Missile", "Storm Bolters"],
      ]);
      const single = fitting(lone, 10);
      expect(problems, "held", single.vehicleCards, [{ cardId: 10 }]);
      expect(problems, "lone", vehicleTaken(single), [
        ["Searchlight", "5pts", false, false],
      ]);
      expect(problems, "lone second", fitting(single, 10), single);
      expect(problems, "held down", fitting(single, 10, -1, true), single);
      expect(
        problems,
        "one press",
        fitting(single, 10, -1).vehicleCards,
        undefined,
      );
      expect(problems, "settled", vehicleSettled(single), single);
      return problems;
    },
  },
  {
    id: "LE-147",
    label:
      "a held card the vehicle is not offered is dropped, and a unit with nothing to drop comes back as it was",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const holding = (
        listId: number,
        entryId: number,
        ...cards: number[]
      ) => ({
        ...vehicleUnit(listId, entryId),
        vehicleCards: cards.map((cardId) => ({ cardId })),
      });
      const dropped: [string, UnitTaken][] = [
        ["Storm Bolters on a Chaos Rhino", holding(11, 168, 3)],
        ["Moto-X on a Nobz Bike", holding(14, 394, 15)],
        ["Destroyer with no Possession", holding(11, 168, 42)],
      ];
      for (const [what, unit] of dropped) {
        expect(problems, what, vehicleSettled(unit).vehicleCards, undefined);
      }
      const kept = holding(5, 22, 1);
      expect(problems, "kept", vehicleSettled(kept) === kept, true);
      const twice = holding(5, 22, 1, 1);
      expect(problems, "a second row", vehicleSettled(twice).vehicleCards, [
        { cardId: 1 },
      ]);
      const scouts = {
        ...vehicleUnit(5, 9001),
        vehicleCards: [{ cardId: 10 }],
      };
      expect(
        problems,
        "no vehicle",
        vehicleSettled(scouts).vehicleCards,
        undefined,
      );
      return problems;
    },
  },
  {
    id: "LE-148",
    label:
      "with White Dwarf material off a magazine vehicle card is off with its reason, and one already held stays and can be removed (LB-212)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const off = vehicleList(14, { includeWhiteDwarf: false });
      const bike = vehicleUnit(14, 395);
      const why = "This list does not include White Dwarf material.";
      expect(
        problems,
        "offer",
        offeredAs(
          bike,
          ["'Oooge Xhausts", "Kustom Force Field", "Moto-X", "Skrabbla"],
          off,
        ),
        [
          ["'Oooge Xhausts", "5pts", false, why],
          ["Kustom Force Field", "20pts", true, null],
          ["Moto-X", "10pts", false, why],
          ["Skrabbla", "10pts", false, why],
        ],
      );
      expect(problems, "not taken", fitting(bike, 15, 1, false, off), bike);
      const held: UnitTaken = { ...bike, vehicleCards: [{ cardId: 15 }] };
      expect(
        problems,
        "held",
        vehicleCardsOffered(held, off)
          .filter((card) => card.name === "Moto-X")
          .map((card) => [card.taken, card.open, card.why]),
        [[true, false, why]],
      );
      expect(problems, "kept", vehicleSettled(held) === held, true);
      expect(
        problems,
        "removed",
        removeVehicleCard(vehicleCatalogues, held, 15).vehicleCards,
        undefined,
      );
      return problems;
    },
  },
  {
    id: "LE-149",
    label: "a unit with no vehicle has no vehicle card offer and no lines",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const scouts = vehicleUnit(5, 9001);
      expect(problems, "offer", vehicleOffer(scouts), null);
      expect(problems, "block", vehicleBlock(scouts), {
        carried: null,
        taken: [],
      });
      expect(problems, "step", fitting(scouts, 10), scouts);
      return problems;
    },
  },
  {
    id: "LE-150",
    label:
      "an Eldar Dreadnought pays double for Talons and is not offered the skimmer cards; a Jetbike is (LB-231)",
    source: VEHICLE_CARDS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = vehicleUnit(13, 300);
      const jetbike = vehicleUnit(13, 307);
      expect(problems, "dreadnought", vehicleDecks(dreadnought)[1], [
        "Eldar",
        ELDAR_NINE,
      ]);
      expect(problems, "jetbike", vehicleDecks(jetbike)[1], [
        "Eldar",
        [...ELDAR_NINE, "Holo-Field", "Vectored Engines"].sort((a, b) =>
          a.localeCompare(b),
        ),
      ]);
      expect(
        problems,
        "prices",
        [dreadnought, jetbike].map((unit) =>
          offeredAs(unit, ["Talons", "Holo-Field", "Vectored Engines"]).map(
            ([name, price]) => `${name} ${price}`,
          ),
        ),
        [
          ["Talons 60pts"],
          ["Holo-Field 30pts", "Talons 30pts", "Vectored Engines 25pts"],
        ],
      );
      const clawed = fitting(dreadnought, 27);
      expect(problems, "taken", vehicleTaken(clawed), [
        ["Talons", "60pts", false, false],
      ]);
      expect(problems, "total", priceLabel(vehiclePrice(clawed)), "220pts");
      return problems;
    },
  },
];

const FITTING_SOURCE =
  "code brief part 4c-iii-b-i v2, rows read 10 December 2026; the Auto-Launcher rows, the Chaos Dreadnought's Assault Launchers and the Ork Dreadnought's other rows are left out";

const FITTING_WEAPONS: [number, string][] = [
  [11, "Lasgun"],
  [12, "Boltgun"],
  [15, "Power Fist"],
  [16, "Autocannon"],
  [17, "Heavy Bolter"],
  [18, "Lascannon"],
  [27, "Heavy Flamer"],
  [28, "Storm Bolter"],
  [53, "Multimelta"],
  [54, "Heavy Plasma Gun"],
  [60, "Multilaser"],
  [97, "Thunder Hammer"],
  [107, "Power Claw"],
  [108, "Power Scourge"],
  [111, "Assault Cannon"],
  [116, "Havoc Missile Launcher"],
  [117, "Mk 1 Heavy Plasma Gun"],
  [131, "Battlecannon"],
  [137, "Dreadnought Missile Launcher"],
  [159, "Combi-Weapon"],
];

const arm = (points: number, rest: object = {}) => ({
  optional: true,
  alternative: 1,
  alternative_max: 2,
  points,
  ...rest,
});

const FITTING_ROWS = [
  fax(1, 1, 12, 0, { quantity: 2, linked_group: 1 }),
  fax(2, 2, 16, 0),
  fax(5, 2, 17, 1, { quantity: 2, alternative: 1, points: 30 }),
  fax(3, 2, 18, 2, { quantity: 2, alternative: 1, points: 90 }),
  fax(8, 4, 12, 0, { quantity: 2, linked_group: 1 }),
  fax(9, 4, 17, 1, { alternative: 1, points: 15 }),
  fax(10, 4, 53, 2, { alternative: 1, points: 65 }),
  fax(13, 5, 15, 0, arm(15)),
  fax(12, 5, 28, 1, { built_in_of: 13 }),
  fax(14, 5, 18, 2, arm(45)),
  fax(15, 5, 111, 3, arm(45)),
  fax(16, 5, 137, 4, arm(45)),
  fax(17, 5, 53, 5, arm(65)),
  fax(18, 5, 18, 6, arm(55, { quantity: 2, linked_group: 2 })),
  fax(125, 5, 17, 7, arm(30, { quantity: 2, linked_group: 3 })),
  fax(126, 5, 27, 8, arm(30)),
  fax(127, 5, 28, 9, { built_in_of: 126 }),
  fax(128, 5, 54, 10, arm(40)),
  fax(20, 6, 18, 0, { quantity: 2, linked_group: 1 }),
  fax(21, 6, 18, 1, { quantity: 2, linked_group: 2 }),
  fax(22, 6, 17, 2, { quantity: 2, linked_group: 3 }),
  fax(27, 8, 17, 0, { quantity: 2 }),
  fax(28, 8, 18, 1),
  fax(29, 8, 131, 2),
  fax(110, 32, 60, 0),
  fax(111, 32, 28, 1),
  fax(112, 32, 17, 2),
  fax(113, 32, 11, 3, { quantity: 3 }),
  fax(43, 15, 17, 0, {
    quantity: 2,
    linked_group: 1,
    alternative: 1,
    points: 20,
  }),
  fax(41, 15, 16, 1, {
    quantity: 2,
    linked_group: 2,
    alternative: 1,
    points: 35,
  }),
  fax(53, 15, 117, 2, { alternative: 1, points: 40 }),
  fax(46, 15, 18, 3, {
    quantity: 2,
    linked_group: 3,
    alternative: 1,
    points: 55,
  }),
  fax(55, 15, 107, 4, { alternative: 2, points: 15 }),
  fax(52, 15, 97, 5, { alternative: 2, points: 20 }),
  fax(51, 15, 108, 6, { alternative: 2, points: 20 }),
  fax(54, 15, 159, 7),
  fax(56, 15, 116, 8, { optional: true, points: 30 }),
  fax(83, 22, 17, 0),
];

const fittingCatalogue = (listId: number, rows: VehicleRow[]) =>
  vehicleCatalogue(listId, rows, {
    weapons: FITTING_WEAPONS.map(([id, name]) => ({
      id,
      name,
      category_id: null,
    })),
    datafaxWeapons: FITTING_ROWS,
  });

const fittingCatalogues = new Map([
  [
    1,
    fittingCatalogue(1, [
      [203, 148, "Leman Russ Battle Tank", 8, IMPERIUM, 205, 1],
      [218, 198, "Chimera", 32, IMPERIUM, 140, 1],
    ]),
  ],
  [
    5,
    fittingCatalogue(5, [
      [22, 3, "Rhino", 1, IMPERIUM, 50, 1],
      [21, 4, "Predator", 2, IMPERIUM, 90, 1],
      [17, 21, "Attack Bike", 4, IMPERIUM, 45, 3],
      [18, 22, "Dreadnought", 5, IMPERIUM, 115, 4],
      [19, 23, "Land Raider", 6, IMPERIUM, 220, 1],
    ]),
  ],
  [
    11,
    fittingCatalogue(11, [[171, 155, "Chaos Dreadnought", 15, CHAOS, 135, 4]]),
  ],
  [14, fittingCatalogue(14, [[384, 170, "Dreadnought", 22, ORKS, 120, 4]])],
]);

function fitUnit(listId: number, entryId: number, ...picked: number[]) {
  const unit = unitToAdd(
    fittingCatalogues,
    vehicleList(listId),
    entryId,
    undefined,
    `fitting-${entryId}`,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return picked.reduce((held, rowId) => fitPick(held, rowId), unit);
}

const fitPick = (unit: UnitTaken, rowId: number, by: 1 | -1 = 1) =>
  stepDatafax(fittingCatalogues, unit, rowId, by);

const fitStep = (
  unit: UnitTaken,
  cardId: number,
  by: 1 | -1 = 1,
  holding = false,
) =>
  stepVehicleCard(
    fittingCatalogues,
    vehicleList(unit.listId),
    unit,
    cardId,
    by,
    holding,
  );

const fitSteps = (unit: UnitTaken, cardId: number, times: number) =>
  Array.from({ length: times }).reduce<UnitTaken>(
    (held) => fitStep(held, cardId),
    unit,
  );

const fitDeck = (unit: UnitTaken, deck: string) =>
  (
    vehicleCardOffer(fittingCatalogues, vehicleList(unit.listId), unit)
      ?.decks ?? []
  )
    .filter((each) => each.name === deck)
    .flatMap((each) => each.cards);

const fitNames = (unit: UnitTaken, deck: string) =>
  fitDeck(unit, deck).map((card) => card.name);

const fitOffered = (unit: UnitTaken, deck: string, names: string[]) =>
  fitDeck(unit, deck)
    .filter((card) => names.includes(card.name))
    .map((card) => [card.name, card.price, card.open, card.why]);

const fitPrice = (unit: UnitTaken) =>
  priceList(fittingCatalogues, [unit]).units[0];

const fitTotal = (unit: UnitTaken) => priceLabel(fitPrice(unit));

const fitFixed = (unit: UnitTaken) =>
  datafaxLines(fittingCatalogues, unit, fitPrice(unit)).fixed;

const fitWeapons = (unit: UnitTaken) =>
  datafaxLines(fittingCatalogues, unit, fitPrice(unit)).taken.map((line) => [
    line.label,
    line.price,
    line.stepped,
    line.more,
  ]);

const fitCards = (unit: UnitTaken) =>
  vehicleCardLines(
    fittingCatalogues,
    vehicleList(unit.listId),
    unit,
    fitPrice(unit),
  ).taken.map((line) => [
    line.label,
    line.price,
    line.stepped,
    line.more,
    line.holdFewer,
  ]);

const BOLTER_CARDS = ["Ammo Feed", "Heavy Flamer", "Storm Bolters"];

const fittingCases: ListEditorCase[] = [
  {
    id: "LE-161",
    label:
      "a Predator lists the Heavy Flamer and the Ammo Feed, off with no reason until its Heavy Bolters are picked (LB-241)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const predator = fitUnit(5, 21);
      expect(problems, "imperium", fitNames(predator, "Imperium"), [
        "Ammo Feed",
        "Bulldozer Blade",
        "Command Comm-Link",
        "Heavy Flamer",
        "Hunter-Killer Missile",
        "Storm Bolters",
      ]);
      expect(problems, "new", fitOffered(predator, "Imperium", BOLTER_CARDS), [
        ["Ammo Feed", "5pts", false, null],
        ["Heavy Flamer", "10pts", false, null],
        ["Storm Bolters", "5pts", true, null],
      ]);
      expect(problems, "not taken", fitStep(predator, 2), predator);
      expect(
        problems,
        "picked",
        fitOffered(fitPick(predator, 5), "Imperium", BOLTER_CARDS).map(
          ([, , open]) => open,
        ),
        [true, true, true],
      );
      return problems;
    },
  },
  {
    id: "LE-162",
    label:
      "a Predator's Heavy Bolters are swapped one at a time on their own line, at the card's price each (LB-242)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const predator = fitUnit(5, 21, 5);
      expect(problems, "bought", fitTotal(predator), "120pts");
      const one = fitStep(predator, 2);
      expect(problems, "one held", one.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 5 }] },
      ]);
      expect(problems, "one line", fitWeapons(one), [
        ["Heavy Bolter, Heavy Flamer", "40pts", true, true],
      ]);
      expect(problems, "one card line", fitCards(one), []);
      expect(problems, "one total", fitTotal(one), "130pts");
      const both = fitStep(one, 2);
      expect(problems, "both held", both.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 5, weapons: 2 }] },
      ]);
      expect(problems, "both line", fitWeapons(both), [
        ["Heavy Flamer ×2", "50pts", true, false],
      ]);
      expect(problems, "both total", fitTotal(both), "140pts");
      expect(problems, "a third", fitStep(both, 2), both);
      expect(problems, "down once", fitStep(both, 2, -1).vehicleCards, [
        { cardId: 2, rows: [{ rowId: 5 }] },
      ]);
      const none = fitStep(fitStep(both, 2, -1), 2, -1);
      expect(problems, "down twice", none.vehicleCards, undefined);
      expect(problems, "restored", fitWeapons(none), [
        ["Heavy Bolter ×2", "30pts", false, false],
      ]);
      return problems;
    },
  },
  {
    id: "LE-163",
    label:
      "a Leman Russ's fixed Heavy Bolters leave the fixed line for a Heavy Flamer line as they are swapped (LB-242)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const russ = fitUnit(1, 203);
      expect(
        problems,
        "offer",
        fitOffered(russ, "Imperium", ["Ammo Feed", "Heavy Flamer"]),
        [["Heavy Flamer", "10pts", true, null]],
      );
      const one = fitStep(russ, 2);
      expect(
        problems,
        "one fixed",
        fitFixed(one),
        "Heavy Bolter, Lascannon, Battlecannon",
      );
      expect(problems, "one line", fitWeapons(one), [
        ["Heavy Flamer", "10pts", true, true],
      ]);
      expect(problems, "one total", fitTotal(one), "215pts");
      const both = fitStep(one, 2);
      expect(problems, "both fixed", fitFixed(both), "Lascannon, Battlecannon");
      expect(problems, "both line", fitWeapons(both), [
        ["Heavy Flamer ×2", "20pts", true, false],
      ]);
      expect(problems, "both total", fitTotal(both), "225pts");
      return problems;
    },
  },
  {
    id: "LE-164",
    label:
      "a Chimera swaps its one Heavy Bolter and counts Storm Bolters beside its own (LB-242, LB-244)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const chimera = fitUnit(1, 218);
      const swapped = fitStep(chimera, 2);
      expect(
        problems,
        "fixed",
        fitFixed(swapped),
        "Multilaser, Storm Bolter, 3 × Lasgun",
      );
      expect(problems, "line", fitWeapons(swapped), [
        ["Heavy Flamer", "10pts", false, false],
      ]);
      expect(problems, "total", fitTotal(swapped), "150pts");
      const armed = fitSteps(swapped, 3, 2);
      expect(problems, "card line", fitCards(armed), [
        ["Storm Bolters ×2", "10pts", true, true, true],
      ]);
      expect(problems, "fixed kept", fitFixed(armed), fitFixed(swapped));
      expect(problems, "armed total", fitTotal(armed), "160pts");
      const undone = fitStep(armed, 2, -1);
      expect(
        problems,
        "undone",
        fitFixed(undone),
        "Multilaser, Storm Bolter, Heavy Bolter, 3 × Lasgun",
      );
      expect(problems, "undone held", undone.vehicleCards, [
        { cardId: 3, count: 2 },
      ]);
      return problems;
    },
  },
  {
    id: "LE-165",
    label:
      "on an Attack Bike the swap takes the Ammo Feed with it, and a Multimelta takes the swap (LB-241)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const cards = ["Ammo Feed", "Heavy Flamer"];
      expect(
        problems,
        "new",
        fitOffered(fitUnit(5, 17), "Imperium", cards).map(([, , open]) => open),
        [false, false],
      );
      const bike = fitUnit(5, 17, 9);
      expect(problems, "bought", fitTotal(bike), "60pts");
      const fed = fitStep(bike, 20);
      expect(problems, "fed", fitCards(fed), [
        ["Ammo Feed", "5pts", false, false, false],
      ]);
      expect(problems, "fed total", fitTotal(fed), "65pts");
      const swapped = fitStep(fed, 2);
      expect(problems, "swapped held", swapped.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 9 }] },
      ]);
      expect(problems, "swapped line", fitWeapons(swapped), [
        ["Heavy Flamer", "25pts", false, false],
      ]);
      expect(
        problems,
        "feed off",
        fitOffered(swapped, "Imperium", ["Ammo Feed"]),
        [["Ammo Feed", "5pts", false, null]],
      );
      expect(problems, "swapped total", fitTotal(swapped), "70pts");
      const undone = fitStep(swapped, 2, -1);
      expect(problems, "undone held", undone.vehicleCards, undefined);
      expect(problems, "undone line", fitWeapons(undone), [
        ["Heavy Bolter", "15pts", false, false],
      ]);
      expect(
        problems,
        "feed open",
        fitOffered(undone, "Imperium", ["Ammo Feed"]),
        [["Ammo Feed", "5pts", true, null]],
      );
      const melta = fitPick(swapped, 10);
      expect(problems, "multimelta held", melta.vehicleCards, undefined);
      expect(problems, "multimelta total", fitTotal(melta), "110pts");
      return problems;
    },
  },
  {
    id: "LE-166",
    label:
      "a Land Raider's fixed pair becomes one Heavy Flamer on the fixed line, listed as Free, and takes one feed; each Heavy Flamer row says what the swap does (LB-242)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const raider = fitUnit(5, 19);
      expect(
        problems,
        "offer",
        fitOffered(raider, "Imperium", ["Heavy Flamer"]),
        [["Heavy Flamer", "Free", true, null]],
      );
      expect(
        problems,
        "remarks",
        [raider, fitUnit(5, 21), fitUnit(1, 218)].map(
          (unit) =>
            fitDeck(unit, "Imperium").find(
              (card) => card.name === "Heavy Flamer",
            )?.remark,
        ),
        [
          "The Twin-Linked Heavy Bolters become one Heavy Flamer at no cost.",
          "Each Heavy Bolter swapped becomes a Heavy Flamer.",
          "The Heavy Bolter becomes a Heavy Flamer.",
        ],
      );
      expect(
        problems,
        "no other remark",
        fitDeck(raider, "Imperium")
          .filter((card) => card.remark !== null)
          .map((card) => card.name),
        ["Heavy Flamer"],
      );
      const swapped = fitStep(raider, 2);
      expect(problems, "held", swapped.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 22 }] },
      ]);
      expect(
        problems,
        "fixed",
        fitFixed(swapped),
        "2 × Lascannon, 2 × Lascannon, Heavy Flamer",
      );
      expect(problems, "no line", fitWeapons(swapped), []);
      expect(problems, "total", fitTotal(swapped), "220pts");
      expect(problems, "a second", fitStep(swapped, 2), swapped);
      const fed = fitStep(raider, 20);
      expect(problems, "fed", fitCards(fed), [
        ["Ammo Feed", "5pts", false, false, false],
      ]);
      expect(problems, "a second feed", fitStep(fed, 20), fed);
      expect(problems, "fed total", fitTotal(fed), "225pts");
      expect(problems, "swap over feed", fitStep(fed, 2).vehicleCards, [
        { cardId: 2, rows: [{ rowId: 22 }] },
      ]);
      return problems;
    },
  },
  {
    id: "LE-167",
    label:
      "a Chaos Dreadnought's bought pair keeps its line and price as a Heavy Flamer, and Combi-Bolters are counted (LB-242, LB-244)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = fitUnit(11, 171, 43, 55);
      expect(problems, "bought", fitWeapons(dreadnought), [
        ["Heavy Bolter ×2", "20pts", false, false],
        ["Power Claw", "15pts", false, false],
      ]);
      expect(problems, "bought total", fitTotal(dreadnought), "170pts");
      expect(
        problems,
        "offer",
        fitOffered(dreadnought, "Chaos", [...BOLTER_CARDS, "Combi-Bolter"]),
        [
          ["Combi-Bolter", "5pts", true, null],
          ["Heavy Flamer", "Free", true, null],
        ],
      );
      const swapped = fitStep(dreadnought, 2);
      expect(problems, "swapped", fitWeapons(swapped), [
        ["Heavy Flamer", "20pts", false, false],
        ["Power Claw", "15pts", false, false],
      ]);
      expect(problems, "swapped total", fitTotal(swapped), "170pts");
      const armed = fitSteps(swapped, 45, 3);
      expect(problems, "combi", fitCards(armed), [
        ["Combi-Bolter ×3", "15pts", true, true, true],
      ]);
      expect(problems, "combi total", fitTotal(armed), "185pts");
      return problems;
    },
  },
  {
    id: "LE-168",
    label:
      "a Dreadnought with the pair on both arms swaps each pair, and an arm that goes takes its swap (LB-242 · Later, LB-241)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = fitUnit(5, 18, 125, 125);
      expect(problems, "bought", fitWeapons(dreadnought), [
        ["Heavy Bolter ×4", "60pts", true, false],
      ]);
      const one = fitStep(dreadnought, 2);
      expect(problems, "one", fitWeapons(one), [
        ["Heavy Bolter ×2, Heavy Flamer", "60pts", true, true],
      ]);
      const both = fitStep(one, 2);
      expect(problems, "both", fitWeapons(both), [
        ["Heavy Flamer ×2", "60pts", true, false],
      ]);
      expect(problems, "totals", [dreadnought, one, both].map(fitTotal), [
        "175pts",
        "175pts",
        "175pts",
      ]);
      const lighter = fitPick(both, 125, -1);
      expect(problems, "an arm gone", lighter.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 125 }] },
      ]);
      expect(problems, "an arm gone line", fitWeapons(lighter), [
        ["Heavy Flamer", "30pts", false, false],
      ]);
      expect(problems, "an arm gone total", fitTotal(lighter), "145pts");
      return problems;
    },
  },
  {
    id: "LE-169",
    label:
      "a Dreadnought's swapped pair stands beside its own Heavy Flamer arm as two lines (LB-242 · Later)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const swapped = fitStep(fitUnit(5, 18, 125, 126), 2);
      expect(problems, "lines", fitWeapons(swapped), [
        ["Heavy Flamer", "30pts", false, false],
        ["Heavy Flamer, Storm Bolter", "30pts", true, false],
      ]);
      expect(problems, "total", fitTotal(swapped), "175pts");
      return problems;
    },
  },
  {
    id: "LE-170",
    label:
      "a Dreadnought feeds each pair, and a swapped pair gives up its feed (LB-241)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const fed = fitSteps(fitUnit(5, 18, 125, 125), 20, 2);
      expect(problems, "fed", fitCards(fed), [
        ["Ammo Feed ×2", "10pts", true, false, true],
      ]);
      expect(problems, "fed total", fitTotal(fed), "185pts");
      expect(problems, "a third", fitStep(fed, 20), fed);
      const swapped = fitStep(fed, 2);
      expect(problems, "swapped", fitCards(swapped), [
        ["Ammo Feed", "5pts", false, false, false],
      ]);
      expect(problems, "swapped total", fitTotal(swapped), "180pts");
      return problems;
    },
  },
  {
    id: "LE-171",
    label:
      "a Rhino counts Storm Bolters from one with no ceiling; a held minus stops at one and a press there takes the card away (LB-244)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const rhino = fitUnit(5, 22);
      expect(problems, "offer", fitOffered(rhino, "Imperium", BOLTER_CARDS), [
        ["Storm Bolters", "5pts", true, null],
      ]);
      const one = fitStep(rhino, 3);
      expect(problems, "one", fitCards(one), [
        ["Storm Bolters", "5pts", true, true, false],
      ]);
      expect(problems, "one total", fitTotal(one), "55pts");
      const two = fitStep(one, 3);
      expect(problems, "two held", two.vehicleCards, [{ cardId: 3, count: 2 }]);
      expect(problems, "two", fitCards(two), [
        ["Storm Bolters ×2", "10pts", true, true, true],
      ]);
      expect(problems, "two total", fitTotal(two), "60pts");
      const held = fitStep(two, 3, -1, true);
      expect(problems, "held down", held.vehicleCards, [{ cardId: 3 }]);
      expect(problems, "held down again", fitStep(held, 3, -1, true), held);
      const gone = fitStep(held, 3, -1);
      expect(problems, "down at one", gone.vehicleCards, undefined);
      expect(problems, "down at none", fitStep(gone, 3, -1), gone);
      return problems;
    },
  },
  {
    id: "LE-172",
    label:
      "an Ork Dreadnought's Heavy Bolter takes none of the Imperium cards (LB-231)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = fitUnit(14, 384);
      expect(
        problems,
        "none",
        ["Any Army", "Imperium", "Orks", "Chaos"].flatMap((deck) =>
          fitOffered(dreadnought, deck, BOLTER_CARDS),
        ),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-173",
    label:
      "a unit that arrives holding more fittings than its Heavy Bolters is cut down, and one within them comes back as it was (LB-241)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const settle = (unit: UnitTaken, cards: VehicleCardTaken[]) =>
        reconcileVehicleCards(fittingCatalogues, {
          ...unit,
          vehicleCards: cards,
        }).vehicleCards;
      const on = (cardId: number, rowId: number, weapons?: number) => ({
        cardId,
        rows: [{ rowId, ...(weapons ? { weapons } : {}) }],
      });
      expect(
        problems,
        "no Heavy Bolter picked",
        settle(fitUnit(5, 21), [on(2, 5)]),
        undefined,
      );
      expect(
        problems,
        "three on two",
        settle(fitUnit(5, 21, 5), [on(2, 5, 3)]),
        [on(2, 5, 2)],
      );
      expect(
        problems,
        "swap and feed on one",
        settle(fitUnit(5, 17, 9), [on(2, 9), on(20, 9)]),
        [on(2, 9)],
      );
      expect(
        problems,
        "no Heavy Bolter row",
        settle(fitUnit(5, 22), [{ cardId: 2 }]),
        undefined,
      );
      expect(
        problems,
        "not admitted",
        settle(fitUnit(1, 203), [on(20, 27)]),
        undefined,
      );
      const chimera = {
        ...fitUnit(1, 218),
        vehicleCards: [{ cardId: 3, count: 2 }],
      };
      expect(
        problems,
        "kept",
        reconcileVehicleCards(fittingCatalogues, chimera) === chimera,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-174",
    label:
      "the panel's pair for a vehicle card is the block's: two swaps and two Storm Bolters take one, a single swap does not (LB-238)",
    source: FITTING_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pairsOf = (unit: UnitTaken) =>
        pairView(panelPairs(fittingCatalogues, vehicleList(unit.listId), unit))
          .vehicleCards;
      expect(problems, "predator", pairsOf(fitSteps(fitUnit(5, 21, 5), 2, 2)), [
        [2, false, false],
      ]);
      expect(
        problems,
        "chimera",
        pairsOf(fitSteps(fitStep(fitUnit(1, 218), 2), 3, 2)),
        [[3, true, true]],
      );
      return problems;
    },
  },
];

const PAIRS_SOURCE = "LB-238 and LB-238 · Later, read 9 December 2026";

const pairView = (pairs: PanelPairs) => ({
  options: [...pairs.options].map(([id, line]) => [
    id,
    line.more,
    line.holdMore,
  ]),
  items: [...pairs.items].map(([key, line]) => [key, line.more, line.holdMore]),
  cards: [...pairs.cards].map(([key, line]) => [
    key,
    line.more,
    line.heldBy.map((holder) => holder.name),
  ]),
  vehicleCards: [...pairs.vehicleCards].map(([id, line]) => [
    id,
    line.more,
    line.holdMore,
  ]),
});

const NO_PAIRS = { options: [], items: [], cards: [], vehicleCards: [] };

const pairCases: ListEditorCase[] = [
  {
    id: "LE-151",
    label:
      "an option counted above one takes the pair in the panel, by models and by mastery levels (LB-238)",
    source: PAIRS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pairsOf = (unit: UnitTaken) =>
        pairView(panelPairs(offerCatalogues, cardList(unit.listId), unit));
      const five = servitors();
      expect(problems, "at one", pairsOf(taking(five, 290)), NO_PAIRS);
      const armed = taking(taking(five, 290, 2), 291, 3);
      expect(problems, "above one", pairsOf(armed), {
        ...NO_PAIRS,
        options: [
          [290, true, false],
          [291, true, false],
        ],
      });
      expect(
        problems,
        "back to one",
        pairsOf(stepping(stepping(armed, 290, -1), 291, -1, 2)),
        NO_PAIRS,
      );
      const lord = offerUnit(7, 41, "lord");
      expect(problems, "level 1", pairsOf(taking(lord, 102)), NO_PAIRS);
      expect(problems, "level 2", pairsOf(taking(lord, 102, 2)), {
        ...NO_PAIRS,
        options: [[102, true, true]],
      });
      return problems;
    },
  },
  {
    id: "LE-152",
    label:
      "an item held twice takes the pair in the panel (LB-238 · Later, LB-187)",
    source: PAIRS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pairsOf = (unit: UnitTaken) =>
        pairView(panelPairs(sectionCatalogues, cardList(unit.listId), unit));
      const veteran = upgraded(sectionUnit(5, 11, "tactical"), 22);
      const fist = slot(62, 21, 12);
      const one = takingItems(veteran, fist);
      expect(problems, "at one", pairsOf(one), NO_PAIRS);
      expect(problems, "at two", pairsOf(steppingItem(one, fist, 1)), {
        ...NO_PAIRS,
        items: [[itemKey(fist), true, true]],
      });
      return problems;
    },
  },
  {
    id: "LE-153",
    label:
      "a wargear card held by two models takes the pair in the panel (LB-238)",
    source: PAIRS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pairsOf = (unit: UnitTaken, army: UnitTaken[]) =>
        pairView(panelPairs(countCatalogues, cardList(14), unit, army));
      const gitz = reconcileCards(
        countCatalogues,
        cardList(14),
        takeOption(countCatalogues, countUnit(14, 369, "pirates"), 453),
      );
      const one = countStep(gitz, [gitz], 324, 101);
      expect(problems, "at one", pairsOf(one, [one]), NO_PAIRS);
      const two = countStep(one, [one], 324, 101);
      expect(problems, "at two", pairsOf(two, [two]), {
        ...NO_PAIRS,
        cards: [[cardKey(324, 101), false, []]],
      });
      return problems;
    },
  },
  {
    id: "LE-154",
    label:
      "a vehicle card is carried once and takes no pair in the panel (LB-238, LB-243)",
    source: PAIRS_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pairsOf = (unit: UnitTaken) =>
        pairView(panelPairs(vehicleCatalogues, vehicleList(1), unit));
      const one = fitting(vehicleUnit(1, 204), 10);
      expect(problems, "at one", pairsOf(one), NO_PAIRS);
      expect(problems, "a second press", pairsOf(fitting(one, 10)), NO_PAIRS);
      return problems;
    },
  },
];

const BLOCK_SOURCE = "LB-239 and LB-239 · Later, read 9 December 2026";

const blockView = (groups: BlockGroup[]) =>
  groups.map((group) => [
    group.label,
    group.lines.map((each) => [
      each.kind,
      each.kind === "plain" ? each.label : each.line.label,
    ]),
  ]);

const mixedCatalogues = new Map([
  [
    14,
    {
      ...vehicleCatalogues.get(14)!,
      unitOptions: [
        ...vehicleCatalogues.get(14)!.unitOptions,
        offeredOption(9901, 298, {
          name: "Special option",
          option_group: "special",
          whole_unit: true,
        }),
        offeredOption(9902, 298, { name: "Wargear option", whole_unit: true }),
      ],
      entryOptions: [
        ...vehicleCatalogues.get(14)!.entryOptions,
        optionPrice(9901, 402, 9901, 10, PER_ENTRY),
        optionPrice(9902, 402, 9902, 5, PER_ENTRY),
      ],
    } as unknown as Catalogue,
  ],
]);

const blockCases: ListEditorCase[] = [
  {
    id: "LE-155",
    label:
      "what a unit starts with stands under Weapons, Armour and Wargear, in that order (LB-239)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const blockOf = (unit: UnitTaken) =>
        blockView(
          blockGroups(
            startCatalogues,
            listOf({ armyListId: unit.listId }),
            unit,
            undefined,
          ),
        );
      expect(problems, "two profiles", blockOf(startUnit(7, 21, "squad")), [
        [
          "Weapons",
          [
            ["starting", "Sergeant – Laspistol, Sword, Frag Grenade"],
            ["starting", "Guardsman – Lasgun, Frag Grenade"],
          ],
        ],
        ["Armour", [["starting", "Flak Armour"]]],
      ]);
      expect(
        problems,
        "a starting card",
        blockOf(startUnit(5, 10, "terminators")),
        [
          ["Weapons", [["starting", "Storm Bolter, Power Fist"]]],
          ["Armour", [["starting", "Terminator Armour"]]],
          ["Wargear", [["starting", "Targeter"]]],
        ],
      );
      expect(
        problems,
        "no catalogue",
        blockGroups(
          startCatalogues,
          listOf({ armyListId: 99 }),
          { ...startUnit(7, 21, "squad"), listId: 99 },
          undefined,
        ),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-156",
    label:
      "under Wargear the starting cards come first, then a taken item or card (LB-239 · Later)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = guardTaking(startUnit(7, 21, "squad"), "Bolt Pistol");
      expect(
        problems,
        "an item",
        blockView(
          blockGroups(
            startCatalogues,
            listOf({ armyListId: 7 }),
            armed,
            undefined,
          ),
        ),
        [
          [
            "Weapons",
            [
              ["starting", "Sergeant – Laspistol, Sword, Frag Grenade"],
              ["starting", "Guardsman – Lasgun, Frag Grenade"],
            ],
          ],
          ["Armour", [["starting", "Flak Armour"]]],
          ["Wargear", [["item", "Sergeant – Bolt Pistol"]]],
        ],
      );
      const ragnar = takingCards(settled(cardUnit(12, 240)), 248, 30);
      expect(
        problems,
        "a card",
        blockView(blockGroups(cardCatalogues, cardList(12), ragnar, undefined)),
        [
          [
            "Wargear",
            [
              ["starting", "Master-crafted Bolt Pistol, Frostfang"],
              ["card", "Storm Shield"],
            ],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-157",
    label:
      "a taken option or item takes the label of its group, Wargear before Special (LB-239 · Later)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const offerBlock = (unit: UnitTaken) =>
        blockView(
          blockGroups(
            offerCatalogues,
            listOf({ armyListId: unit.listId }),
            unit,
            offerPrice(unit),
          ),
        );
      expect(
        problems,
        "wargear options",
        offerBlock(taking(taking(servitors(), 290, 2), 291, 3)),
        [
          [
            "Wargear",
            [
              ["option", "Hand Flamer ×2"],
              ["option", "Laspistol ×3"],
            ],
          ],
        ],
      );
      expect(
        problems,
        "a special option",
        offerBlock(taking(offerUnit(7, 41, "lord"), 102, 2)),
        [["Special", [["option", "Mastery Level ×2"]]]],
      );
      const squad = takingItems(
        sectionUnit(1, 176, "squad"),
        slot(379, 392),
        slot(353, 237, 196),
      );
      expect(
        problems,
        "items of two groups",
        blockView(
          blockGroups(
            sectionCatalogues,
            listOf({ armyListId: 1 }),
            squad,
            undefined,
          ),
        ),
        [
          ["Wargear", [["item", "Colonel – Chainsword"]]],
          ["Special", [["item", "Crazed"]]],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-158",
    label:
      "a vehicle's fixed datafax weapons stand under Weapons and a datafax pick under Wargear (LB-239, LB-239 · Later)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const picked = faxStep(vehicle(410), 34);
      expect(
        problems,
        "block",
        blockView(
          blockGroups(
            datafaxCatalogues,
            listOf({ armyListId: 40 }),
            picked,
            priceList(datafaxCatalogues, [picked]).units[0],
          ),
        ),
        [
          ["Weapons", [["plain", "Multilaser"]]],
          ["Wargear", [["datafax", "Lascannon"]]],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-159",
    label:
      "under Vehicle the cards a profile starts with come first, then the vehicle cards taken (LB-239 · Later)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const vehicleBlockOf = (unit: UnitTaken) =>
        blockView(
          blockGroups(
            vehicleCatalogues,
            vehicleList(unit.listId),
            unit,
            vehiclePrice(unit),
          ),
        );
      expect(
        problems,
        "Wazdakka",
        vehicleBlockOf(fitting(vehicleUnit(14, 402), 10)),
        [
          [
            "Vehicle",
            [
              [
                "plain",
                "Kustom Force Field, Squig Fuel Injector, Supercharged Engine, Reinforced Armour",
              ],
              ["vehicleCard", "Searchlight"],
            ],
          ],
        ],
      );
      expect(
        problems,
        "Sentinel",
        vehicleBlockOf(fitting(vehicleUnit(1, 204), 10)),
        [["Vehicle", [["vehicleCard", "Searchlight"]]]],
      );
      return problems;
    },
  },
  {
    id: "LE-160",
    label:
      "the block runs Wargear, Vehicle, Special whatever order the lines were taken in (LB-239 · Later)",
    source: BLOCK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const list = vehicleList(14);
      const added = unitToAdd(mixedCatalogues, list, 402, undefined, "mixed");
      if (!added) {
        return ["entry 402 gave no unit to add"];
      }
      const taken = takeOption(
        mixedCatalogues,
        takeOption(
          mixedCatalogues,
          stepVehicleCard(mixedCatalogues, list, added, 10, 1, false),
          9901,
        ),
        9902,
      );
      expect(
        problems,
        "block",
        blockView(
          blockGroups(
            mixedCatalogues,
            list,
            taken,
            priceList(mixedCatalogues, [taken]).units[0],
          ),
        ),
        [
          ["Wargear", [["option", "Wargear option"]]],
          [
            "Vehicle",
            [
              [
                "plain",
                "Kustom Force Field, Squig Fuel Injector, Supercharged Engine, Reinforced Armour",
              ],
              ["vehicleCard", "Searchlight"],
            ],
          ],
          ["Special", [["option", "Special option"]]],
        ],
      );
      return problems;
    },
  },
];

const WEB_SOURCE =
  "code brief part 4c-iii-b-ii v3; LB-245 with its two Laters, LB-36 · Later; rows read live 10 December 2026, the datafaxes holding their locations and no weapon rows";

const WEB = 29;

const WEB_LOCATIONS: Record<number, [number, string, number | null][]> = {
  16: [
    [47, "Legs", 42],
    [48, "Left Arm", 43],
    [49, "Right Arm", 43],
    [50, "Head", 44],
  ],
  17: [
    [51, "Eldar Rider", null],
    [52, "Jetbike", 45],
  ],
  18: [
    [53, "Legs", 46],
    [54, "Weapon", 47],
    [55, "Eldar / Engine", 48],
  ],
  34: [
    [99, "Crew", null],
    [100, "Vyper", 82],
  ],
};

const webCatalogue = (() => {
  const base = vehicleCatalogue(13, [
    [300, 164, "Dreadnought", 16, ELDAR, 160, 4],
    [307, 165, "Jetbike", 17, ELDAR, 20, 5],
    [306, 166, "War Walker", 18, ELDAR, 80, 4],
    [313, 250, "Vyper", 34, ELDAR, 45, 5],
  ]);
  return {
    ...base,
    units: base.units.map((row) => ({
      ...row,
      datafaxes: row.datafaxes && {
        ...row.datafaxes,
        datafax_locations: (WEB_LOCATIONS[row.datafaxes.id] ?? []).map(
          ([id, name, damage_chart_id], position) => ({
            id,
            name,
            position,
            damage_chart_id,
          }),
        ),
      },
    })),
  };
})();

const webCatalogues = new Map([[13, webCatalogue]]);

function webUnit(entryId: number, cards?: VehicleCardTaken[]): UnitTaken {
  const unit = unitToAdd(
    webCatalogues,
    vehicleList(13),
    entryId,
    undefined,
    `web-${entryId}`,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return cards ? { ...unit, vehicleCards: cards } : unit;
}

const webRow = (unit: UnitTaken, list = vehicleList(13)) =>
  (vehicleCardOffer(webCatalogues, list, unit)?.decks ?? [])
    .flatMap((deck) => (deck.name === "Eldar" ? deck.cards : []))
    .filter((card) => card.cardId === WEB)
    .map((card) => [
      card.price,
      card.taken,
      card.open,
      card.why,
      card.locations.map((each) => [
        each.name,
        each.price,
        each.fitted,
        each.open,
      ]),
    ]);

const webStep = (unit: UnitTaken, by: 1 | -1 = 1) =>
  stepVehicleCard(webCatalogues, vehicleList(13), unit, WEB, by);

const webFit = (unit: UnitTaken, locationId: number, list = vehicleList(13)) =>
  fitLocation(webCatalogues, list, unit, WEB, locationId);

const webPrice = (unit: UnitTaken) => priceList(webCatalogues, [unit]).units[0];

const webTotal = (unit: UnitTaken) => priceLabel(webPrice(unit));

const webLines = (unit: UnitTaken) =>
  vehicleCardLines(
    webCatalogues,
    vehicleList(13),
    unit,
    webPrice(unit),
  ).taken.map((line) => [line.label, line.price, line.stepped]);

const webSettled = (entryId: number, card: VehicleCardTaken) =>
  reconcileVehicleCards(webCatalogues, webUnit(entryId, [card])).vehicleCards;

const webCases: ListEditorCase[] = [
  {
    id: "LE-175",
    label:
      "an Eldar Dreadnought's Crystalline Web stands with its locations beneath it and no figure of its own; none can be added with White Dwarf material off (LB-245 · Later (3))",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const dreadnought = webUnit(300);
      expect(problems, "total", webTotal(dreadnought), "160pts");
      expect(problems, "offered", webRow(dreadnought), [
        [
          null,
          false,
          true,
          null,
          [
            ["Legs", "25pts", false, true],
            ["Left Arm", "25pts", false, true],
            ["Right Arm", "25pts", false, true],
            ["Head", "25pts", false, true],
          ],
        ],
      ]);
      expect(
        problems,
        "the card's own step",
        webStep(dreadnought),
        dreadnought,
      );
      const off = vehicleList(13, { includeWhiteDwarf: false });
      expect(problems, "magazine off", webRow(dreadnought, off), [
        [
          null,
          false,
          false,
          "This list does not include White Dwarf material.",
          [
            ["Legs", "25pts", false, false],
            ["Left Arm", "25pts", false, false],
            ["Right Arm", "25pts", false, false],
            ["Head", "25pts", false, false],
          ],
        ],
      ]);
      expect(problems, "off: fit", webFit(dreadnought, 47, off), dreadnought);
      return problems;
    },
  },
  {
    id: "LE-176",
    label:
      "fitting the first location takes the web, at 25pts; with White Dwarf material off a taken web gains none (LB-245 · Later (3))",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const taken = webFit(webUnit(300), 47);
      expect(problems, "held", taken.vehicleCards, [
        { cardId: WEB, locations: [47] },
      ]);
      expect(problems, "row", webRow(taken), [
        [
          null,
          true,
          false,
          null,
          [
            ["Legs", "25pts", true, true],
            ["Left Arm", "25pts", false, true],
            ["Right Arm", "25pts", false, true],
            ["Head", "25pts", false, true],
          ],
        ],
      ]);
      expect(problems, "line", webLines(taken), [
        ["Crystalline Web (Legs)", "25pts", false],
      ]);
      expect(problems, "total", webTotal(taken), "185pts");
      expect(problems, "the card's own step", webStep(taken), taken);
      const off = vehicleList(13, { includeWhiteDwarf: false });
      expect(
        problems,
        "off: open",
        webRow(taken, off).flatMap(([, , , , locations]) =>
          (locations as unknown[][]).map(([name, , , open]) => [name, open]),
        ),
        [
          ["Legs", true],
          ["Left Arm", false],
          ["Right Arm", false],
          ["Head", false],
        ],
      );
      expect(problems, "off: fit", webFit(taken, 50, off), taken);
      expect(
        problems,
        "off: unfit",
        webFit(taken, 47, off).vehicleCards,
        undefined,
      );
      return problems;
    },
  },
  {
    id: "LE-177",
    label:
      "locations are fitted and unfitted one at a time and stand in the datafax's order (LB-245)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const view = (unit: UnitTaken) => [
        unit.vehicleCards,
        webLines(unit),
        webTotal(unit),
      ];
      const two = webFit(webFit(webUnit(300), 50), 47);
      expect(problems, "two", view(two), [
        [{ cardId: WEB, locations: [47, 50] }],
        [["Crystalline Web (Legs, Head)", "50pts", false]],
        "210pts",
      ]);
      const three = webFit(two, 48);
      expect(problems, "three", view(three), [
        [{ cardId: WEB, locations: [47, 48, 50] }],
        [["Crystalline Web (Legs, Left Arm, Head)", "75pts", false]],
        "235pts",
      ]);
      expect(problems, "first unfitted", view(webFit(three, 47)), [
        [{ cardId: WEB, locations: [48, 50] }],
        [["Crystalline Web (Left Arm, Head)", "50pts", false]],
        "210pts",
      ]);
      return problems;
    },
  },
  {
    id: "LE-178",
    label:
      "unfitting the last location takes the web away, and removing the card takes every fitting (LB-245)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const two = webUnit(300, [{ cardId: WEB, locations: [48, 50] }]);
      const one = webFit(two, 48);
      expect(problems, "one", one.vehicleCards, [
        { cardId: WEB, locations: [50] },
      ]);
      const none = webFit(one, 50);
      expect(problems, "none", none.vehicleCards, undefined);
      expect(problems, "no line", webLines(none), []);
      expect(problems, "total", webTotal(none), "160pts");
      expect(
        problems,
        "removed",
        removeVehicleCard(
          webCatalogues,
          webUnit(300, [{ cardId: WEB, locations: [47, 48, 50] }]),
          WEB,
        ).vehicleCards,
        undefined,
      );
      expect(
        problems,
        "stepped down",
        webStep(webUnit(300, [{ cardId: WEB, locations: [47, 48] }]), -1)
          .vehicleCards,
        undefined,
      );
      return problems;
    },
  },
  {
    id: "LE-179",
    label:
      "a Jetbike's web has one row, the Jetbike; its Eldar Rider is never fitted (LB-245 · Later (2))",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const jetbike = webUnit(307);
      expect(problems, "total", webTotal(jetbike), "20pts");
      expect(problems, "offered", webRow(jetbike), [
        [null, false, true, null, [["Jetbike", "25pts", false, true]]],
      ]);
      expect(problems, "the rider, untaken", webFit(jetbike, 51), jetbike);
      const taken = webFit(jetbike, 52);
      expect(problems, "held", taken.vehicleCards, [
        { cardId: WEB, locations: [52] },
      ]);
      expect(problems, "row", webRow(taken), [
        [null, true, false, null, [["Jetbike", "25pts", true, true]]],
      ]);
      expect(problems, "line", webLines(taken), [
        ["Crystalline Web (Jetbike)", "25pts", false],
      ]);
      expect(problems, "total taken", webTotal(taken), "45pts");
      expect(problems, "the rider", webFit(taken, 51), taken);
      return problems;
    },
  },
  {
    id: "LE-180",
    label:
      "a Vyper's web has one row, the Vyper, and costs 25pts (LB-36 · Later)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const taken = webFit(webUnit(313), 100);
      expect(problems, "held", taken.vehicleCards, [
        { cardId: WEB, locations: [100] },
      ]);
      expect(problems, "row", webRow(taken), [
        [null, true, false, null, [["Vyper", "25pts", true, true]]],
      ]);
      expect(problems, "line", webLines(taken), [
        ["Crystalline Web (Vyper)", "25pts", false],
      ]);
      expect(problems, "total", webTotal(taken), "70pts");
      return problems;
    },
  },
  {
    id: "LE-181",
    label:
      "a War Walker's web takes all three of its locations (LB-36 · Later)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const all = webFit(webFit(webFit(webUnit(306), 55), 53), 54);
      expect(
        problems,
        "rows",
        webRow(all).flatMap(([, , , , locations]) =>
          (locations as unknown[][]).map(([name, , fitted]) => [name, fitted]),
        ),
        [
          ["Legs", true],
          ["Weapon", true],
          ["Eldar / Engine", true],
        ],
      );
      expect(problems, "line", webLines(all), [
        ["Crystalline Web (Legs, Weapon, Eldar / Engine)", "75pts", false],
      ]);
      expect(problems, "total", webTotal(all), "155pts");
      return problems;
    },
  },
  {
    id: "LE-182",
    label:
      "a web that arrives on a location it cannot fit, twice on one, out of order or by a count is settled; one in order comes back as it was (LB-245 · Later)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const on = (...locations: number[]) => ({ cardId: WEB, locations });
      expect(problems, "rider and bike", webSettled(307, on(51, 52)), [on(52)]);
      expect(problems, "rider alone", webSettled(307, on(51)), undefined);
      expect(problems, "twice", webSettled(300, on(50, 47, 47)), [on(47, 50)]);
      expect(problems, "another's", webSettled(300, on(53)), undefined);
      expect(
        problems,
        "a count",
        webSettled(300, { cardId: WEB, count: 2 }),
        undefined,
      );
      const kept = webUnit(300, [on(47, 50)]);
      expect(
        problems,
        "kept",
        reconcileVehicleCards(webCatalogues, kept) === kept,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-183",
    label:
      "the web's line stands beside Vehicle after Talons and takes no pair in the panel (LB-244, LB-245)",
    source: WEB_SOURCE,
    run: () => {
      const problems: string[] = [];
      const unit = webUnit(300, [
        { cardId: 27 },
        { cardId: WEB, locations: [47, 48, 50] },
      ]);
      const price = webPrice(unit);
      expect(
        problems,
        "block",
        blockView(
          blockGroups(webCatalogues, vehicleList(13), unit, price),
        ).filter(([label]) => label === "Vehicle"),
        [
          [
            "Vehicle",
            [
              ["vehicleCard", "Talons"],
              ["vehicleCard", "Crystalline Web (Legs, Left Arm, Head)"],
            ],
          ],
        ],
      );
      expect(
        problems,
        "prices",
        vehicleCardLines(webCatalogues, vehicleList(13), unit, price).taken.map(
          (line) => line.price,
        ),
        ["60pts", "75pts"],
      );
      expect(problems, "total", priceLabel(price), "295pts");
      expect(
        problems,
        "no pair",
        pairView(panelPairs(webCatalogues, vehicleList(13), unit)).vehicleCards,
        [],
      );
      return problems;
    },
  },
];

const BOUGHT_SOURCE =
  "LB-233 and LB-233 · Later, rows read 10 December 2026; the squad's price and profile are stand-ins";

const boughtCatalogues = new Map([
  [
    1,
    vehicleCatalogue(1, [[218, 198, "Chimera", 32, IMPERIUM, 140, 1]], {
      entries: [entry(1, 10, 2, PER_ENTRY, 100)],
      units: [
        unitRow(1, "Imperial Guard Squad", profiles([[1, "Guardsman", 1, 1]]), {
          unit_type_id: 2,
        }),
      ],
      unitOptions: [
        offeredOption(5, 1, {
          name: "Chimera",
          option_group: "special",
          whole_unit: true,
          granted_unit_id: 198,
        }),
        offeredOption(9905, 1, {
          name: "Special option",
          option_group: "special",
          whole_unit: true,
        }),
      ],
      entryOptions: [
        optionPrice(77, 1, 5, 140, PER_ENTRY),
        optionPrice(9905, 1, 9905, 10, PER_ENTRY),
      ],
      weapons: [...FITTING_WEAPONS, [121, "Auto-Launcher"] as const].map(
        ([id, name]) => ({ id, name, category_id: null }),
      ),
      datafaxWeapons: [
        ...FITTING_ROWS,
        fax(114, 32, 121, 4, {
          optional: true,
          points: 5,
          datafax_weapon_ammunition: [
            faxLoad(32, "Frag", 0),
            faxLoad(33, "Blind", 1),
            faxLoad(34, "Frag Defender", 2, 10),
          ],
        }),
      ],
    }),
  ],
]);

const boughtList = vehicleList(1);

function boughtSquad(...optionIds: number[]) {
  const unit = unitToAdd(boughtCatalogues, boughtList, 1, undefined, "squad");
  if (!unit) {
    throw new Error("entry 1 gave no unit to add");
  }
  return optionIds.reduce(
    (held, id) => takeOption(boughtCatalogues, held, id),
    unit,
  );
}

const boughtSettled = (unit: UnitTaken) =>
  reconcileVehicleCards(
    boughtCatalogues,
    reconcileDatafax(boughtCatalogues, unit),
  );

const boughtPrice = (unit: UnitTaken) =>
  priceList(boughtCatalogues, [unit]).units[0];

const boughtBlock = (unit: UnitTaken) =>
  blockView(blockGroups(boughtCatalogues, boughtList, unit, boughtPrice(unit)));

const boughtDecks = (unit: UnitTaken) =>
  (vehicleCardOffer(boughtCatalogues, boughtList, unit)?.decks ?? []).map(
    (deck) => [deck.name, deck.cards.map((card) => card.name)],
  );

const boughtWeapons = (unit: UnitTaken) =>
  (optionPanel(boughtCatalogues, unit)?.datafax ?? []).map((group) => [
    group.head,
    group.rows.map((row) => [row.name, row.price, row.count, row.open]),
  ]);

const boughtCard = (unit: UnitTaken, cardId: number, by: 1 | -1 = 1) =>
  stepVehicleCard(boughtCatalogues, boughtList, unit, cardId, by);

const CHIMERA_FIXED = "Multilaser, Storm Bolter, Heavy Bolter, 3 \u00d7 Lasgun";
const CHIMERA_SWAPPED = "Multilaser, Storm Bolter, 3 \u00d7 Lasgun";

const boughtCases: ListEditorCase[] = [
  {
    id: "LE-184",
    label:
      "a squad without its Chimera is offered no datafax weapon and no vehicle card",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = boughtSquad();
      expect(problems, "weapons", boughtWeapons(squad), []);
      expect(problems, "decks", boughtDecks(squad), []);
      expect(problems, "block", boughtBlock(squad), []);
      expect(problems, "total", priceLabel(boughtPrice(squad)), "100pts");
      expect(
        problems,
        "no pick",
        stepDatafax(boughtCatalogues, squad, 114, 1),
        squad,
      );
      expect(problems, "no card", boughtCard(squad, 10), squad);
      return problems;
    },
  },
  {
    id: "LE-185",
    label:
      "a squad that takes the Chimera is offered its Auto-Launcher, unheaded, and the 16 cards a Chimera takes (LB-233 · Later)",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = boughtSquad(5);
      expect(problems, "weapons", boughtWeapons(squad), [
        [null, [["Auto-Launcher", "5pts", 0, true]]],
      ]);
      expect(problems, "decks", boughtDecks(squad), [
        ["Any Army", ANY_ARMY_TWELVE],
        [
          "Imperium",
          [
            "Bulldozer Blade",
            "Heavy Flamer",
            "Hunter-Killer Missile",
            "Storm Bolters",
          ],
        ],
      ]);
      expect(problems, "total", priceLabel(boughtPrice(squad)), "240pts");
      return problems;
    },
  },
  {
    id: "LE-186",
    label:
      "the squad's Chimera stands under Vehicle with its fixed weapons beneath; another special option stays under Special, and a Chimera of its own keeps its weapons under Weapons",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "squad", boughtBlock(boughtSquad(9905, 5)), [
        [
          "Vehicle",
          [
            ["option", "Chimera"],
            ["plain", CHIMERA_FIXED],
          ],
        ],
        ["Special", [["option", "Special option"]]],
      ]);
      const own = unitToAdd(
        boughtCatalogues,
        boughtList,
        218,
        undefined,
        "own",
      );
      expect(problems, "own", own && boughtBlock(own), [
        ["Weapons", [["plain", CHIMERA_FIXED]]],
      ]);
      return problems;
    },
  },
  {
    id: "LE-187",
    label:
      "the Chimera's Auto-Launcher and a Searchlight print beneath its line and are priced with the squad",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const armed = stepDatafax(boughtCatalogues, boughtSquad(5), 114, 1);
      expect(problems, "pick", armed.datafaxWeapons, [
        { rowId: 114, ammunitionId: 32 },
      ]);
      expect(problems, "armed", priceLabel(boughtPrice(armed)), "245pts");
      const lit = boughtCard(armed, 10);
      expect(problems, "block", boughtBlock(lit), [
        [
          "Vehicle",
          [
            ["option", "Chimera"],
            ["plain", CHIMERA_FIXED],
            ["datafax", "Auto-Launcher (Frag)"],
            ["vehicleCard", "Searchlight"],
          ],
        ],
      ]);
      expect(problems, "lit", priceLabel(boughtPrice(lit)), "250pts");
      expect(problems, "priced whole", boughtPrice(lit)?.unpriced, []);
      return problems;
    },
  },
  {
    id: "LE-188",
    label:
      "the Heavy Flamer fits the Chimera's one Heavy Bolter once, and the Storm Bolters step by weapons (LB-242, LB-244)",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const flamed = boughtCard(boughtSquad(5), 2);
      expect(problems, "fitted", flamed.vehicleCards, [
        { cardId: 2, rows: [{ rowId: 112 }] },
      ]);
      expect(problems, "once", boughtCard(flamed, 2), flamed);
      expect(problems, "flamed", priceLabel(boughtPrice(flamed)), "250pts");
      const bolted = boughtCard(boughtCard(flamed, 3), 3);
      expect(problems, "block", boughtBlock(bolted), [
        [
          "Vehicle",
          [
            ["option", "Chimera"],
            ["plain", CHIMERA_SWAPPED],
            ["datafax", "Heavy Flamer"],
            ["vehicleCard", "Storm Bolters \u00d72"],
          ],
        ],
      ]);
      expect(problems, "bolted", priceLabel(boughtPrice(bolted)), "260pts");
      expect(problems, "priced whole", boughtPrice(bolted)?.unpriced, []);
      return problems;
    },
  },
  {
    id: "LE-189",
    label:
      "giving up the Chimera drops its Auto-Launcher and its cards, and a squad with nothing to drop is returned as it was",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const full = boughtCard(
        boughtCard(stepDatafax(boughtCatalogues, boughtSquad(5), 114, 1), 10),
        2,
      );
      expect(problems, "kept", boughtSettled(full) === full, true);
      const dropped = boughtSettled(dropOption(boughtCatalogues, full, 5));
      expect(problems, "options", dropped.options, []);
      expect(problems, "weapons", dropped.datafaxWeapons, []);
      expect(problems, "cards", dropped.vehicleCards ?? [], []);
      expect(problems, "total", priceLabel(boughtPrice(dropped)), "100pts");
      const plain = boughtSquad();
      expect(problems, "plain", boughtSettled(plain) === plain, true);
      return problems;
    },
  },
  {
    id: "LE-190",
    label:
      "a pick or card left on a squad whose Chimera is gone is unpriced, not charged",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const stale = {
        ...dropOption(
          boughtCatalogues,
          stepDatafax(boughtCatalogues, boughtSquad(5), 114, 1),
          5,
        ),
        vehicleCards: [{ cardId: 2, rows: [{ rowId: 112 }] }],
      };
      const price = boughtPrice(stale);
      expect(problems, "total", priceLabel(price), "Not priced");
      expect(
        problems,
        "gaps",
        price?.unpriced.map((gap) => gap.rows.map((row) => row.id)),
        [[114], [112]],
      );
      return problems;
    },
  },
  {
    id: "LE-191",
    label:
      "the panel hands a bought Chimera's weapon and cards to the option that bought it, and opens no Wargear group for them; a vehicle of its own and a compulsory mount name no option",
    source: BOUGHT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const view = (catalogues: typeof boughtCatalogues, unit: UnitTaken) => {
        const panel = optionPanel(catalogues, unit);
        return panel
          ? [panel.boughtBy, panel.groups.map((group) => group.key)]
          : null;
      };
      expect(problems, "plain", view(boughtCatalogues, boughtSquad()), [
        null,
        ["special"],
      ]);
      expect(problems, "bought", view(boughtCatalogues, boughtSquad(5)), [
        5,
        ["special"],
      ]);
      const own = unitToAdd(
        boughtCatalogues,
        boughtList,
        218,
        undefined,
        "own",
      );
      expect(problems, "own", own && view(boughtCatalogues, own), [
        null,
        ["wargear"],
      ]);
      const wazdakka = vehicleUnit(14, 402);
      expect(
        problems,
        "compulsory",
        optionPanel(vehicleCatalogues, wazdakka)?.boughtBy ?? null,
        null,
      );
      return problems;
    },
  },
];

const RIDE_SOURCE = "LB-249, LB-251, LB-252";

const rideEntry = (
  id: number,
  band: number,
  position: number,
  basis: number,
  points: number | null,
  rest: object = {},
) =>
  entry(id, band, position, basis, points, {
    mount_scope: null,
    transport_scope: null,
    requires_rider: false,
    ...rest,
  });

const rideVehicle = (id: number, name: string, points: number) =>
  unitRow(id, name, profiles([]), {
    unit_type_id: 3,
    datafaxes: {
      id,
      points,
      motive_type_id: 1,
      vehicle_card_availability_id: null,
    },
  });

const rideCatalogues = new Map([
  [
    60,
    offerCatalogue(60, 601, {
      bands: [
        { id: 601, category: "Characters", position: 1 },
        { id: 602, category: "Squads", position: 2 },
        { id: 603, category: "Support", position: 3 },
      ],
      allowanceSetEntries: [],
      vehicleCardEligibility: [],
      entries: [
        rideEntry(6001, 601, 1, PER_ENTRY, 100),
        rideEntry(6002, 602, 1, PER_ENTRY, 150),
        rideEntry(6003, 603, 1, SEE_DATAFAX, null, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
        rideEntry(6004, 603, 2, PER_MODEL, 6, { mount_scope: "characters" }),
        rideEntry(6005, 603, 3, SEE_DATAFAX, null, {
          transport_scope: "characters_and_squads",
        }),
        rideEntry(6006, 603, 4, SEE_DATAFAX, null, {
          transport_scope: "characters",
        }),
        rideEntry(6007, 603, 5, SEE_DATAFAX, null),
      ],
      units: [
        unitRow(6001, "Captain", profiles([[6001, "Captain", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(6002, "Pack", profiles([[6002, "Hunter", 5, 5]]), {
          unit_type_id: 2,
        }),
        rideVehicle(6003, "Bike", 20),
        unitRow(6004, "Warboar", profiles([[6004, "Warboar", 5, null]]), {
          unit_type_id: 2,
        }),
        rideVehicle(6005, "Rhino", 50),
        rideVehicle(6006, "Land Raider", 220),
        rideVehicle(6007, "Predator", 100),
      ],
      unitOptions: [
        offeredOption(690, 6002, {
          option_group: "support",
          whole_unit: true,
          optional: true,
          note: "Can travel in a Rhino bought from Support.",
        }),
      ],
      requirements: [
        {
          id: 1,
          kind: "band_reassignment",
          mode: "rider",
          entry_id: null,
          unit_category_id: 603,
          target_category_id: 601,
          variant_id: null,
          under_variant: false,
        },
        {
          id: 2,
          kind: "band_reassignment",
          mode: "carried",
          entry_id: null,
          unit_category_id: 603,
          target_category_id: 601,
          variant_id: null,
          under_variant: false,
        },
        {
          id: 3,
          kind: "transport",
          mode: "squads",
          entry_id: 6005,
          target_entry_id: 6002,
          target_set_id: null,
        },
      ],
    }),
  ],
]);

const rideList = listOf({ armyListId: 60 });

const rideAdd = (entryId: number, key: string) =>
  unitToAdd(rideCatalogues, rideList, entryId, undefined, key) as UnitTaken;

const ridesView = (unit: UnitTaken, army: UnitTaken[]) => {
  const offer = rideOffer(rideCatalogues, rideList, unit, army);
  return (
    offer && [
      offer.head,
      offer.rides.map((ride) => [
        ride.kind,
        ride.name,
        ride.price,
        ride.rideKey,
        ride.open,
      ]),
    ]
  );
};

const rideTake = (
  army: UnitTaken[],
  riderKey: string,
  entryId: number,
  key: string,
) => takeRide(rideCatalogues, rideList, army, riderKey, entryId, key);

const ridePrices = (army: UnitTaken[]) =>
  new Map(
    priceList(rideCatalogues, army).units.map((price) => [
      price.unitKey,
      price,
    ]),
  );

const rideBlock = (unit: UnitTaken, army: UnitTaken[]) => {
  const prices = ridePrices(army);
  return blockGroups(
    rideCatalogues,
    rideList,
    unit,
    prices.get(unit.key),
    army,
    prices,
  ).map((group) => [
    group.label,
    group.lines.map((line) =>
      line.kind === "ride"
        ? [line.line.label, line.line.price]
        : [line.kind, line.of ?? null],
    ),
  ]);
};

const rideBands = (army: UnitTaken[]) =>
  bandGroups(
    rideCatalogues,
    rideList,
    army,
    [],
    priceList(rideCatalogues, army),
  ).map((group) => [
    group.name,
    group.units.map((unit) => unit.key),
    group.count,
    group.points,
  ]);

const rideCases: ListEditorCase[] = [
  {
    id: "LE-192",
    label:
      "a character is offered the list's mounts and transports, and no vehicle without a scope (LB-249, LB-251)",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      expect(problems, "offer", ridesView(captain, [captain]), [
        null,
        [
          ["mount", "Bike", "20pts", null, true],
          ["mount", "Warboar", "6pts", null, true],
          ["transport", "Rhino", "50pts", null, true],
          ["transport", "Land Raider", "220pts", null, true],
        ],
      ]);
      const predator = rideAdd(6007, "predator");
      expect(problems, "a vehicle", ridesView(predator, [predator]), null);
      return problems;
    },
  },
  {
    id: "LE-193",
    label:
      "a mount taken is a unit of its own tied to the character; a second mount is off and the transports stay open (LB-249, LB-252)",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      const army = rideTake([captain], "captain", 6003, "bike");
      expect(problems, "army", army, [
        captain,
        {
          key: "bike",
          listId: 60,
          entryId: 6003,
          models: {},
          vehicles: 1,
          options: [],
          items: [],
          datafaxWeapons: [],
          mountFor: "captain",
        },
      ]);
      expect(problems, "offer", ridesView(captain, army), [
        null,
        [
          ["mount", "Bike", "20pts", "bike", false],
          ["mount", "Warboar", "6pts", null, false],
          ["transport", "Rhino", "50pts", null, true],
          ["transport", "Land Raider", "220pts", null, true],
        ],
      ]);
      expect(
        problems,
        "a second mount",
        rideTake(army, "captain", 6004, "boar"),
        army,
      );
      expect(problems, "a ride's own offer", ridesView(army[1], army), null);
      return problems;
    },
  },
  {
    id: "LE-194",
    label:
      "a mount and a transport together stand in the character's block under Vehicle, and their points count in the character's band (LB-252)",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      const army = rideTake(
        rideTake([captain], "captain", 6003, "bike"),
        "captain",
        6005,
        "rhino",
      );
      expect(problems, "block", rideBlock(captain, army), [
        [
          "Vehicle",
          [
            ["Bike", "20pts"],
            ["Rhino", "50pts"],
          ],
        ],
      ]);
      expect(
        problems,
        "block price",
        priceLabel(blockPrice(ridePrices(army), army, captain)),
        "170pts",
      );
      expect(problems, "bands", rideBands(army), [
        ["Characters", ["captain"], 1, 170],
        ["Squads", [], 0, 0],
        ["Support", [], 0, 0],
      ]);
      expect(
        problems,
        "order for saving",
        orderForSaving(
          bandGroups(
            rideCatalogues,
            rideList,
            army,
            [],
            priceList(rideCatalogues, army),
          ),
        ).map((unit) => unit.key),
        ["captain", "bike", "rhino"],
      );
      return problems;
    },
  },
  {
    id: "LE-195",
    label: "a mount with no datafax is one model, under Special in the block",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      const army = rideTake([captain], "captain", 6004, "boar");
      expect(problems, "models", army[1]?.models, { 6004: 1 });
      expect(problems, "block", rideBlock(captain, army), [
        ["Special", [["Warboar", "6pts"]]],
      ]);
      return problems;
    },
  },
  {
    id: "LE-196",
    label:
      "giving a ride up removes its unit, and removing the rider removes its rides",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      const other = rideAdd(6001, "other");
      const army = rideTake(
        rideTake([captain, other], "captain", 6003, "bike"),
        "captain",
        6006,
        "raider",
      );
      expect(
        problems,
        "dropped",
        dropRide(rideCatalogues, army, "bike").map((unit) => unit.key),
        ["captain", "raider", "other"],
      );
      expect(
        problems,
        "rider removed",
        withoutUnit(army, "captain").map((unit) => unit.key),
        ["other"],
      );
      expect(
        problems,
        "not a ride",
        dropRide(rideCatalogues, army, "other"),
        army,
      );
      return problems;
    },
  },
  {
    id: "LE-197",
    label:
      "a pack's travel option offers the vehicle its row names; taking it takes the option, and the vehicle's points stay in Support (LB-251)",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const pack = rideAdd(6002, "pack");
      expect(problems, "offer", ridesView(pack, [pack]), [
        "Can travel in a Rhino.",
        [["transport", "Rhino", "50pts", null, true]],
      ]);
      const army = rideTake([pack], "pack", 6005, "rhino");
      expect(problems, "option", army[0]?.options, [{ unitOptionId: 690 }]);
      expect(problems, "tie", army[1]?.transportFor, "pack");
      expect(problems, "bands", rideBands(army), [
        ["Characters", [], 0, 0],
        ["Squads", ["pack"], 1, 150],
        ["Support", [], 0, 50],
      ]);
      expect(problems, "block", rideBlock(army[0], army), [
        ["Vehicle", [["Rhino", "50pts"]]],
      ]);
      expect(problems, "given up", dropRide(rideCatalogues, army, "rhino"), [
        pack,
      ]);
      return problems;
    },
  },
  {
    id: "LE-199",
    label:
      "a character's ride is saved with the character's band, and a pack's vehicle with its own",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = rideTake(
        rideTake(
          [rideAdd(6001, "captain"), rideAdd(6002, "pack")],
          "captain",
          6003,
          "bike",
        ),
        "pack",
        6005,
        "rhino",
      );
      expect(
        problems,
        "saved",
        toSaveDocument(
          rideList,
          army,
          [],
          priceList(rideCatalogues, army),
          rideCatalogues,
          () => "",
        ).units.map((unit) => [
          unit.snapshot.name,
          unit.snapshot.band,
          unit.snapshot.total,
          unit.mount_for,
          unit.transport_for,
        ]),
        [
          ["Captain", "Characters", 100, null, null],
          ["Bike", "Characters", 20, "captain", null],
          ["Pack", "Squads", 150, null, null],
          ["Rhino", "Support", 50, null, "pack"],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-200",
    label:
      "a mount that needs a rider is not offered under Add unit; one that can stand alone is (LB-250)",
    source: "LB-250",
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "Support offers",
        offeredLines(rideCatalogues, rideList, 603).map((line) => line.name),
        ["Warboar", "Rhino", "Land Raider", "Predator"],
      );
      return problems;
    },
  },
  {
    id: "LE-198",
    label: "a draft whose tie names a unit it does not hold is refused",
    source: RIDE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const captain = rideAdd(6001, "captain");
      const army = rideTake([captain], "captain", 6003, "bike");
      expect(problems, "whole", fitsCatalogue(rideCatalogues, army), true);
      expect(
        problems,
        "rider gone",
        fitsCatalogue(rideCatalogues, [army[1]]),
        false,
      );
      return problems;
    },
  },
];

const MOUNT_SOURCE = "LB-247, LB-248, LB-256, LB-257";

const mountNeed = (id: number, entry_id: number, target_entry_id: number) => ({
  id,
  kind: "mount",
  mode: "squads",
  entry_id,
  target_entry_id,
  target_set_id: null,
  target_datafax_weapon_id: null,
  count: null,
});

const mountOptionRow = (id: number, unit_id: number, name: string) =>
  offeredOption(id, unit_id, {
    option_group: "support",
    whole_unit: true,
    name,
    note: `May ride ${name} bought from Support.`,
  });

const mountCatalogues = new Map([
  [
    61,
    offerCatalogue(61, 611, {
      bands: [
        { id: 611, category: "Characters", position: 1 },
        { id: 612, category: "Squads", position: 2 },
        { id: 613, category: "Support", position: 3 },
      ],
      allowanceSetEntries: [],
      vehicleCardEligibility: [],
      allies: [],
      entries: [
        rideEntry(6101, 611, 1, PER_ENTRY, 100),
        rideEntry(6102, 612, 1, PER_MODEL, 10),
        rideEntry(6103, 613, 1, SEE_DATAFAX, null, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
        rideEntry(6104, 612, 2, PER_MODEL, 12),
        rideEntry(6105, 613, 2, PER_MODEL, 6, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
        rideEntry(6106, 613, 3, PER_MODEL, 15, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
        rideEntry(6107, 612, 3, PER_MODEL, 12),
        rideEntry(6108, 613, 4, SEE_DATAFAX, null, { mount_scope: "squads" }),
        rideEntry(6109, 612, 4, PER_MODEL, 25),
        rideEntry(6110, 613, 5, SEE_DATAFAX, null, {
          mount_scope: "squads",
          requires_rider: true,
        }),
        rideEntry(6111, 612, 5, PER_MODEL, 10),
      ],
      units: [
        unitRow(6101, "Captain", profiles([[6101, "Captain", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(
          6102,
          "Squad",
          profiles([
            [61021, "Leader", 1, 1],
            [61022, "Trooper", 4, 9],
          ]),
          { unit_type_id: 2 },
        ),
        rideVehicle(6103, "Bike", 20),
        unitRow(6104, "Mob", profiles([[6104, "Boy", 5, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(6105, "Warboar", profiles([[6105, "Warboar", 1, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(6106, "Cyboar", profiles([[6106, "Cyboar", 1, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(6107, "Speed Mob", profiles([[6107, "Boy", 5, 20]]), {
          unit_type_id: 2,
        }),
        rideVehicle(6108, "Warbike", 45),
        unitRow(
          6109,
          "Troupe",
          profiles([
            [61091, "Leader", 1, 1],
            [61092, "Player", 9, null],
          ]),
          { unit_type_id: 2 },
        ),
        rideVehicle(6110, "Jetbike", 20),
        unitRow(6111, "Foot Squad", profiles([[6111, "Trooper", 5, 10]]), {
          unit_type_id: 2,
        }),
      ],
      unitOptions: [
        mountOptionRow(691, 6102, "Bikes"),
        mountOptionRow(692, 6104, "Warboars or Cyboars"),
        mountOptionRow(693, 6107, "Warbikes"),
        {
          ...mountOptionRow(694, 6109, "Jetbikes"),
          note: 'May ride <a href="/x">Jetbikes</a> bought from Support. A squad on Jetbikes needs only five models.',
        },
      ],
      entryOptions: [optionPrice(1, 6107, 693, 35, PER_MODEL_UPGRADE)],
      requirements: [
        {
          id: 1,
          kind: "band_reassignment",
          mode: "rider",
          entry_id: null,
          unit_category_id: 613,
          target_category_id: 611,
        },
        mountNeed(2, 6103, 6102),
        mountNeed(3, 6105, 6104),
        mountNeed(4, 6106, 6104),
        mountNeed(5, 6108, 6107),
        mountNeed(6, 6110, 6109),
        {
          id: 7,
          kind: "unit_composition",
          mode: "min_models_when_mounted",
          entry_id: 6109,
          target_entry_id: 6110,
          target_set_id: null,
          count: 5,
        },
      ],
    }),
  ],
]);

const mountList = listOf({ armyListId: 61 });

const mountAdd = (entryId: number, key: string) =>
  unitToAdd(mountCatalogues, mountList, entryId, undefined, key) as UnitTaken;

const mountKeys = () => {
  let made = 0;
  return () => `made-${++made}`;
};

const mountTake = (army: UnitTaken[], key: string, keys: () => string) =>
  takeMounts(mountCatalogues, mountList, army, key, keys);

const mountPrices = (army: UnitTaken[]) =>
  new Map(
    priceList(mountCatalogues, army).units.map((price) => [
      price.unitKey,
      price,
    ]),
  );

const mountView = (unit: UnitTaken, army: UnitTaken[]) => {
  const offer = mountOffer(
    mountCatalogues,
    mountList,
    unit,
    army,
    mountPrices(army),
  );
  return (
    offer && [
      offer.name,
      offer.cost,
      offer.taken,
      offer.mounts.map((line) => [line.label, line.price]),
    ]
  );
};

const mountBlock = (unit: UnitTaken, army: UnitTaken[]) => {
  const prices = mountPrices(army);
  return blockGroups(
    mountCatalogues,
    mountList,
    unit,
    prices.get(unit.key),
    army,
    prices,
  ).map((group) => [
    group.label,
    group.lines.map((line) =>
      line.kind === "mountOption"
        ? [line.kind, line.line.label, line.line.price]
        : [line.kind],
    ),
  ]);
};

const mountStep = (
  army: UnitTaken[],
  key: string,
  field: string,
  by: 1 | -1,
  keys: () => string,
) =>
  reconcileMounts(
    mountCatalogues,
    mountList,
    army.map((unit) =>
      unit.key === key ? stepCount(mountCatalogues, unit, field, by) : unit,
    ),
    keys,
  );
const mountShort = (army: UnitTaken[]) =>
  army.map((unit) => [
    unit.key,
    unit.entryId,
    unit.vehicles ?? Object.values(unit.models),
    unit.mountFor ?? null,
  ]);

const mountCases: ListEditorCase[] = [
  {
    id: "LE-201",
    label:
      "a squad whose option lets it ride is offered the option under its stored name; a character, a squad with no such option and a mount are not (LB-247, LB-135)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = mountAdd(6102, "squad");
      expect(problems, "squad", mountView(squad, [squad]), [
        "Bikes",
        "+20pts per model",
        false,
        [],
      ]);
      const mob = mountAdd(6104, "mob");
      expect(problems, "first kind's rate", mountView(mob, [mob]), [
        "Warboars or Cyboars",
        "+6pts per model",
        false,
        [],
      ]);
      const speed = mountAdd(6107, "speed");
      expect(problems, "priced", mountView(speed, [speed]), [
        "Warbikes",
        "+35pts per model",
        false,
        [],
      ]);
      const captain = mountAdd(6101, "captain");
      expect(problems, "character", mountView(captain, [captain]), null);
      const foot = mountAdd(6111, "foot");
      expect(problems, "no option", mountView(foot, [foot]), null);
      const army = mountTake([squad], "squad", mountKeys());
      expect(problems, "mount", mountView(army[1], army), null);
      return problems;
    },
  },
  {
    id: "LE-202",
    label:
      "taking the option adds one mount for each model as one unit tied to the squad, drawn as one line with the mounts' count and price (LB-247, LB-258)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = mountAdd(6102, "squad");
      const army = mountTake([squad], "squad", mountKeys());
      expect(problems, "army", army, [
        { ...squad, options: [{ unitOptionId: 691 }] },
        {
          key: "made-1",
          listId: 61,
          entryId: 6103,
          models: {},
          vehicles: 5,
          options: [],
          items: [],
          datafaxWeapons: [],
          mountFor: "squad",
        },
      ]);
      expect(problems, "panel", mountView(army[0], army), [
        "Bikes",
        "+20pts per model",
        true,
        [],
      ]);
      expect(problems, "block", mountBlock(army[0], army), [
        ["Vehicle", [["mountOption", "Bike ×5", "100pts"]]],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(mountPrices(army), army, army[0])?.total,
        150,
      );
      expect(
        problems,
        "taken twice",
        mountTake(army, "squad", mountKeys()) === army,
        true,
      );
      expect(
        problems,
        "breaches",
        checkRequirements(mountCatalogues, army, { hostListId: 61 }),
        [],
      );
      expect(problems, "fits", fitsCatalogue(mountCatalogues, army), true);
      return problems;
    },
  },
  {
    id: "LE-203",
    label:
      "the mounts keep step with the squad as it is stepped up and down, and go with the option or the squad (LB-247)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const army = mountTake([mountAdd(6102, "squad")], "squad", keys);
      const up = mountStep(
        mountStep(army, "squad", "61022", 1, keys),
        "squad",
        "61022",
        1,
        keys,
      );
      expect(problems, "up", mountShort(up), [
        ["squad", 6102, [1, 6], null],
        ["made-1", 6103, 7, "squad"],
      ]);
      expect(
        problems,
        "down",
        mountShort(mountStep(up, "squad", "61022", -1, keys)),
        [
          ["squad", 6102, [1, 5], null],
          ["made-1", 6103, 6, "squad"],
        ],
      );
      expect(
        problems,
        "given up",
        dropMounts(mountCatalogues, mountList, up, "squad"),
        [{ ...up[0], options: [] }],
      );
      expect(problems, "squad removed", withoutUnit(up, "squad"), []);
      const foot = mountAdd(6111, "foot");
      expect(
        problems,
        "not riding",
        dropMounts(mountCatalogues, mountList, [foot], "foot"),
        [foot],
      );
      return problems;
    },
  },
  {
    id: "LE-204",
    label:
      "a squad's mounts are no block of their own; their points count in the mount's band and they are saved after the squad (LB-247, LB-256)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = mountTake([mountAdd(6102, "squad")], "squad", mountKeys());
      const groups = bandGroups(
        mountCatalogues,
        mountList,
        army,
        [],
        priceList(mountCatalogues, army),
      );
      expect(
        problems,
        "bands",
        groups.map((group) => [
          group.name,
          group.units.map((unit) => unit.key),
          group.rides.map((unit) => unit.key),
          group.points,
        ]),
        [
          ["Characters", [], [], 0],
          ["Squads", ["squad"], ["made-1"], 50],
          ["Support", [], [], 100],
        ],
      );
      expect(
        problems,
        "order",
        orderForSaving(groups).map((unit) => unit.key),
        ["squad", "made-1"],
      );
      expect(
        problems,
        "no ride offer",
        rideOffer(mountCatalogues, mountList, army[0], army),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-205",
    label:
      "where the option has its own price the mounts' line carries it, and the panel shows no row for one kind (LB-247, LB-258, option 472's form)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = mountTake([mountAdd(6107, "speed")], "speed", mountKeys());
      expect(problems, "panel", mountView(army[0], army), [
        "Warbikes",
        "+35pts per model",
        true,
        [],
      ]);
      expect(problems, "block", mountBlock(army[0], army), [
        ["Vehicle", [["mountOption", "Warbike ×5", "175pts"]]],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(mountPrices(army), army, army[0])?.total,
        235,
      );
      return problems;
    },
  },
  {
    id: "LE-206",
    label:
      "an option naming two kinds gives every model the first; stepping a kind moves one mount across, and the mounts always equal the squad (LB-248)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const step = (army: UnitTaken[], entryId: number, by: 1 | -1) =>
        stepMount(mountCatalogues, mountList, army, "mob", entryId, by, keys);
      const lines = (army: UnitTaken[]) =>
        mountOffer(
          mountCatalogues,
          mountList,
          army[0],
          army,
          mountPrices(army),
        )?.mounts.map((line) => [
          line.label,
          line.price,
          line.fewer,
          line.more,
        ]);
      const taken = mountTake([mountAdd(6104, "mob")], "mob", keys);
      expect(problems, "taken", mountShort(taken), [
        ["mob", 6104, [5], null],
        ["made-1", 6105, [5], "mob"],
      ]);
      expect(problems, "rows", lines(taken), [
        ["Warboar ×5", "30pts", true, false],
        ["Cyboar", "15pts", false, true],
      ]);
      expect(problems, "first kind full", step(taken, 6105, 1) === taken, true);
      expect(problems, "none to give", step(taken, 6106, -1) === taken, true);
      const mixed = step(step(taken, 6106, 1), 6106, 1);
      expect(problems, "mixed", mountShort(mixed), [
        ["mob", 6104, [5], null],
        ["made-1", 6105, [3], "mob"],
        ["made-2", 6106, [2], "mob"],
      ]);
      expect(problems, "mixed rows", lines(mixed), [
        ["Warboar ×3", "18pts", true, true],
        ["Cyboar ×2", "30pts", true, true],
      ]);
      expect(problems, "block", mountBlock(mixed[0], mixed), [
        ["Special", [["mountOption", "Warboar ×3, Cyboar ×2", "48pts"]]],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(mountPrices(mixed), mixed, mixed[0])?.total,
        108,
      );
      expect(
        problems,
        "breaches",
        checkRequirements(mountCatalogues, mixed, { hostListId: 61 }),
        [],
      );
      expect(
        problems,
        "back",
        mountShort(step(step(mixed, 6105, 1), 6106, -1)),
        [
          ["mob", 6104, [5], null],
          ["made-1", 6105, [5], "mob"],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-207",
    label:
      "a model added takes the first kind named, anew if none is left; a model removed gives up the first kind while one remains and the second after (LB-248)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const step = (army: UnitTaken[], entryId: number, by: 1 | -1) =>
        stepMount(mountCatalogues, mountList, army, "mob", entryId, by, keys);
      const size = (army: UnitTaken[], by: 1 | -1) =>
        mountStep(army, "mob", "6104", by, keys);
      const taken = mountTake([mountAdd(6104, "mob")], "mob", keys);
      const mixed = step(step(taken, 6106, 1), 6106, 1);
      expect(problems, "added", mountShort(size(mixed, 1)), [
        ["mob", 6104, [6], null],
        ["made-1", 6105, [4], "mob"],
        ["made-2", 6106, [2], "mob"],
      ]);
      const cyboars = [1, 2, 3].reduce((army) => step(army, 6106, 1), mixed);
      expect(problems, "all the second", mountShort(cyboars), [
        ["mob", 6104, [5], null],
        ["made-2", 6106, [5], "mob"],
      ]);
      const grown = size(cyboars, 1);
      expect(problems, "added anew", mountShort(grown), [
        ["mob", 6104, [6], null],
        ["made-2", 6106, [5], "mob"],
        ["made-3", 6105, [1], "mob"],
      ]);
      expect(problems, "first given up", mountShort(size(grown, -1)), [
        ["mob", 6104, [5], null],
        ["made-2", 6106, [5], "mob"],
      ]);
      const seven = step(size(grown, 1), 6106, 1);
      expect(problems, "seven", mountShort(seven), [
        ["mob", 6104, [7], null],
        ["made-2", 6106, [6], "mob"],
        ["made-3", 6105, [1], "mob"],
      ]);
      expect(
        problems,
        "then the second",
        mountShort(size(size(seven, -1), -1)),
        [
          ["mob", 6104, [5], null],
          ["made-2", 6106, [5], "mob"],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-208",
    label:
      "a squad with a mounted floor drops to it on taking its mounts, may be stepped up from there and not below, and goes back to its floor on foot when it gives them up below it (LB-257)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const size = (army: UnitTaken[], by: 1 | -1) =>
        mountStep(army, "troupe", "61092", by, keys);
      const fields = (unit: UnitTaken) =>
        countFields(mountCatalogues, unit).map((field) => [
          field.label,
          field.min,
          field.value,
        ]);
      const twelve = [1, 2].reduce(
        (unit) => stepCount(mountCatalogues, unit, "61092", 1),
        mountAdd(6109, "troupe"),
      );
      expect(problems, "on foot", fields(twelve), [["Player", 9, 11]]);
      const riding = mountTake([twelve], "troupe", keys);
      expect(problems, "riding", mountShort(riding), [
        ["troupe", 6109, [1, 4], null],
        ["made-1", 6110, 5, "troupe"],
      ]);
      expect(problems, "floor", fields(riding[0]), [["Player", 4, 4]]);
      expect(
        problems,
        "not below",
        mountShort(size(riding, -1)),
        mountShort(riding),
      );
      const seven = size(size(riding, 1), 1);
      expect(problems, "seven", mountShort(seven), [
        ["troupe", 6109, [1, 6], null],
        ["made-1", 6110, 7, "troupe"],
      ]);
      expect(
        problems,
        "given up at seven",
        mountShort(dropMounts(mountCatalogues, mountList, seven, "troupe")),
        [["troupe", 6109, [1, 9], null]],
      );
      const eleven = [1, 2, 3, 4].reduce((army) => size(army, 1), seven);
      expect(
        problems,
        "given up at eleven",
        mountShort(dropMounts(mountCatalogues, mountList, eleven, "troupe")),
        [["troupe", 6109, [1, 10], null]],
      );
      const five = mountTake([mountAdd(6102, "squad")], "squad", keys);
      expect(problems, "no floor row", fields(five[0]), [["Trooper", 4, 4]]);
      return problems;
    },
  },
  {
    id: "LE-209",
    label:
      "the editor's row for a mount option leaves out the words bought from Support and keeps the rest of the note (LB-256)",
    source: MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const note = (entryId: number) => {
        const unit = mountAdd(entryId, "unit");
        return mountOffer(
          mountCatalogues,
          mountList,
          unit,
          [unit],
          mountPrices([unit]),
        )?.option.note;
      };
      expect(problems, "plain", note(6102), "May ride Bikes.");
      expect(
        problems,
        "linked",
        note(6109),
        'May ride <a href="/x">Jetbikes</a>. A squad on Jetbikes needs only five models.',
      );
      expect(
        problems,
        "stored",
        mountCatalogues.get(61)?.unitOptions.find((row) => row.id === 691)
          ?.note,
        "May ride Bikes bought from Support.",
      );
      return problems;
    },
  },
];

const cardMountCatalogues = new Map([
  [
    61,
    {
      ...mountCatalogues.get(61),
      availabilities: AVAILABILITIES,
      vehicleCards: VEHICLE_CARDS,
      vehicleCardEligibility: VEHICLE_CARD_ELIGIBILITY,
    } as unknown as Catalogue,
  ],
]);

const SEARCHLIGHT = 10;
const REINFORCED_ARMOUR = 7;

const cardAdd = (entryId: number, key: string) =>
  unitToAdd(
    cardMountCatalogues,
    mountList,
    entryId,
    undefined,
    key,
  ) as UnitTaken;

const cardPrices = (army: UnitTaken[]) =>
  new Map(
    priceList(cardMountCatalogues, army).units.map((price) => [
      price.unitKey,
      price,
    ]),
  );

const apartBlock = (unit: UnitTaken, army: UnitTaken[]) => {
  const prices = cardPrices(army);
  return blockGroups(
    cardMountCatalogues,
    mountList,
    unit,
    prices.get(unit.key),
    army,
    prices,
  ).map((group) => [
    group.label,
    group.lines.map((line) =>
      line.kind === "mountOption"
        ? [line.kind, line.line.label, line.line.price]
        : line.kind === "mountApart"
          ? [line.kind, line.line.name, line.line.price]
          : line.kind === "vehicleCard"
            ? [
                line.kind,
                line.line.label,
                line.line.price,
                line.of ?? null,
                line.indent ?? 0,
              ]
            : [line.kind],
    ),
  ]);
};

const cardGroups = (unit: UnitTaken, army: UnitTaken[]) =>
  mountOffer(
    cardMountCatalogues,
    mountList,
    unit,
    army,
    cardPrices(army),
  )?.groups.map((group) => [
    group.name,
    group.apart,
    group.offer === null
      ? null
      : group.offer.decks
          .flatMap((deck) => deck.cards)
          .some((card) => card.name === "Searchlight" && card.open),
  ]);

const apartShort = (army: UnitTaken[]) =>
  army.map((unit) => [
    unit.key,
    unit.vehicles ?? Object.values(unit.models),
    unit.mountFor ?? null,
    (unit.vehicleCards ?? []).map((card) => card.cardId),
  ]);

const cardRiding = (entryId: number, keys: () => string) =>
  takeMounts(
    cardMountCatalogues,
    mountList,
    [cardAdd(entryId, "squad")],
    "squad",
    keys,
  );

const setApart = (
  army: UnitTaken[],
  mountKey: string,
  cardId: number,
  keys: () => string,
) =>
  setMountApart(
    cardMountCatalogues,
    mountList,
    army,
    "squad",
    mountKey,
    cardId,
    keys,
  );

const cardChange = (
  army: UnitTaken[],
  key: string,
  next: (unit: UnitTaken) => UnitTaken,
  keys: () => string,
) =>
  reconcileMounts(
    cardMountCatalogues,
    mountList,
    army.map((unit) =>
      unit.key === key
        ? reconcileVehicleCards(cardMountCatalogues, next(unit))
        : unit,
    ),
    keys,
  );

const cardStep = (army: UnitTaken[], by: 1 | -1, keys: () => string) =>
  cardChange(
    army,
    "squad",
    (unit) => stepCount(cardMountCatalogues, unit, "61022", by),
    keys,
  );

const CARD_MOUNT_SOURCE = "LB-255, LB-258";

const cardMountCases: ListEditorCase[] = [
  {
    id: "LE-210",
    label:
      "a card taken on the counted mounts sets one mount apart as a unit of one tied to the squad, with its own line and its card beneath (LB-255)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const army = cardRiding(6102, keys);
      const apart = setApart(army, "made-1", SEARCHLIGHT, keys);
      expect(problems, "army", apartShort(apart), [
        ["squad", [1, 4], null, []],
        ["made-1", 4, "squad", []],
        ["made-2", 1, "squad", [SEARCHLIGHT]],
      ]);
      expect(problems, "block", apartBlock(apart[0], apart), [
        [
          "Vehicle",
          [
            ["mountOption", "Bike ×4", "80pts"],
            ["mountApart", "Bike", "20pts"],
            ["vehicleCard", "Searchlight", "5pts", "made-2", 1],
          ],
        ],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(cardPrices(apart), apart, apart[0])?.total,
        155,
      );
      expect(
        problems,
        "breaches",
        checkRequirements(cardMountCatalogues, apart, { hostListId: 61 }),
        [],
      );
      expect(problems, "fits", fitsCatalogue(cardMountCatalogues, apart), true);
      expect(
        problems,
        "a card not offered",
        setApart(army, "made-1", 9999, keys) === army,
        true,
      );
      expect(
        problems,
        "a mount set apart already",
        setApart(apart, "made-2", REINFORCED_ARMOUR, keys) === apart,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-211",
    label:
      "a squad on one kind has a line in the panel for its counted mounts once their cards are offered, and one for each mount set apart (LB-255, LB-258)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const foot = cardAdd(6102, "squad");
      expect(problems, "on foot", cardGroups(foot, [foot]), []);
      const army = cardRiding(6102, keys);
      expect(problems, "riding", cardGroups(army[0], army), [
        ["Bike ×5", false, true],
      ]);
      const apart = setApart(army, "made-1", SEARCHLIGHT, keys);
      expect(problems, "one apart", cardGroups(apart[0], apart), [
        ["Bike ×4", false, true],
        ["Bike with Searchlight", true, null],
      ]);
      const plain = mountTake([mountAdd(6102, "squad")], "squad", mountKeys());
      expect(
        problems,
        "no cards offered",
        mountOffer(
          mountCatalogues,
          mountList,
          plain[0],
          plain,
          mountPrices(plain),
        )?.groups,
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-212",
    label:
      "a mount set apart takes a second card under its own name, and a second mount set apart is a second line (LB-255)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const one = setApart(cardRiding(6102, keys), "made-1", SEARCHLIGHT, keys);
      const two = cardChange(
        one,
        "made-2",
        (unit) =>
          stepVehicleCard(
            cardMountCatalogues,
            mountList,
            unit,
            REINFORCED_ARMOUR,
            1,
          ),
        keys,
      );
      const three = setApart(two, "made-1", SEARCHLIGHT, keys);
      expect(problems, "army", apartShort(three), [
        ["squad", [1, 4], null, []],
        ["made-1", 3, "squad", []],
        ["made-2", 1, "squad", [SEARCHLIGHT, REINFORCED_ARMOUR]],
        ["made-3", 1, "squad", [SEARCHLIGHT]],
      ]);
      expect(problems, "panel", cardGroups(three[0], three), [
        ["Bike ×3", false, true],
        ["Bike with Searchlight, Reinforced Armour", true, null],
        ["Bike with Searchlight", true, null],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(cardPrices(three), three, three[0])?.total,
        170,
      );
      return problems;
    },
  },
  {
    id: "LE-213",
    label:
      "a mount set apart that gives up its last card goes back among the counted ones; one that keeps a card stays apart (LB-255)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const apart = setApart(
        cardRiding(6102, keys),
        "made-1",
        SEARCHLIGHT,
        keys,
      );
      const back = cardChange(
        apart,
        "made-2",
        (unit) => removeVehicleCard(cardMountCatalogues, unit, SEARCHLIGHT),
        keys,
      );
      expect(problems, "back", apartShort(back), [
        ["squad", [1, 4], null, []],
        ["made-1", 5, "squad", []],
      ]);
      const two = cardChange(
        apart,
        "made-2",
        (unit) =>
          stepVehicleCard(
            cardMountCatalogues,
            mountList,
            unit,
            REINFORCED_ARMOUR,
            1,
          ),
        keys,
      );
      const kept = cardChange(
        two,
        "made-2",
        (unit) => removeVehicleCard(cardMountCatalogues, unit, SEARCHLIGHT),
        keys,
      );
      expect(problems, "kept", apartShort(kept), [
        ["squad", [1, 4], null, []],
        ["made-1", 4, "squad", []],
        ["made-2", 1, "squad", [REINFORCED_ARMOUR]],
      ]);
      return problems;
    },
  },
  {
    id: "LE-214",
    label:
      "the counted mounts take the squad's steps up and down before any mount set apart (LB-255)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const apart = setApart(
        cardRiding(6102, keys),
        "made-1",
        SEARCHLIGHT,
        keys,
      );
      const up = cardStep(apart, 1, keys);
      expect(problems, "up", apartShort(up), [
        ["squad", [1, 5], null, []],
        ["made-1", 5, "squad", []],
        ["made-2", 1, "squad", [SEARCHLIGHT]],
      ]);
      const down = cardStep(up, -1, keys);
      expect(problems, "down", apartShort(down), apartShort(apart));
      return problems;
    },
  },
  {
    id: "LE-215",
    label:
      "with every mount set apart the block's line names the mount with no count, and a model added is counted again (LB-255)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      let army = cardRiding(6102, keys);
      for (let made = 0; made < 5; made++) {
        army = setApart(army, "made-1", SEARCHLIGHT, keys);
      }
      expect(
        problems,
        "all apart",
        apartShort(army).map(([key, count]) => [key, count]),
        [
          ["squad", [1, 4]],
          ["made-2", 1],
          ["made-3", 1],
          ["made-4", 1],
          ["made-5", 1],
          ["made-6", 1],
        ],
      );
      expect(problems, "the line", apartBlock(army[0], army)[0][1][0], [
        "mountOption",
        "Bike",
        null,
      ]);
      expect(
        problems,
        "panel",
        cardGroups(army[0], army)?.map(([name]) => name),
        Array(5).fill("Bike with Searchlight"),
      );
      const up = cardStep(army, 1, keys);
      expect(problems, "up", apartShort(up).at(-1), ["made-7", 1, "squad", []]);
      expect(
        problems,
        "down",
        apartShort(cardStep(up, -1, keys)),
        apartShort(army),
      );
      return problems;
    },
  },
  {
    id: "LE-216",
    label:
      "a priced mount option's price is split by count between the counted mounts and each mount set apart (LB-255, BF-54)",
    source: CARD_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const army = cardRiding(6107, keys);
      expect(problems, "riding", apartBlock(army[0], army), [
        ["Vehicle", [["mountOption", "Warbike ×5", "175pts"]]],
      ]);
      const apart = setApart(army, "made-1", SEARCHLIGHT, keys);
      expect(problems, "apart", apartBlock(apart[0], apart), [
        [
          "Vehicle",
          [
            ["mountOption", "Warbike ×4", "140pts"],
            ["mountApart", "Warbike", "35pts"],
            ["vehicleCard", "Searchlight", "5pts", "made-2", 1],
          ],
        ],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(cardPrices(apart), apart, apart[0])?.total,
        240,
      );
      return problems;
    },
  },
];

const LAUNCHER = 9602;
const FRAG = 9611;
const BLIND = 9612;
const CANNON = 9604;

const weaponMountCatalogues = new Map([
  [
    61,
    {
      ...cardMountCatalogues.get(61),
      datafaxWeapons: [
        fax(9601, 6103, 1, 0, {
          quantity: 2,
          linked_group: 1,
          name_as_printed: "Boltgun",
        }),
        fax(LAUNCHER, 6103, 2, 1, {
          optional: true,
          points: 5,
          name_as_printed: "Auto-Launcher",
          datafax_weapon_ammunition: [
            faxLoad(FRAG, "Frag", 0),
            faxLoad(BLIND, "Blind", 1),
          ],
        }),
        fax(9603, 6110, 3, 0, {
          quantity: 2,
          linked_group: 1,
          alternative: 1,
          name_as_printed: "Shuriken Catapult",
        }),
        fax(CANNON, 6110, 4, 1, {
          alternative: 1,
          points: 5,
          name_as_printed: "Shuriken Shrieker Cannon",
        }),
        fax(9605, 6108, 5, 0, {
          quantity: 2,
          linked_group: 1,
          name_as_printed: "Autocannon",
        }),
      ],
      requirements: [
        ...(cardMountCatalogues.get(61) as unknown as Catalogue).requirements,
        {
          ...mountNeed(8, 6110, 6109),
          target_datafax_weapon_id: CANNON,
          count: 3,
        },
      ],
    } as unknown as Catalogue,
  ],
]);

const weaponPrices = (army: UnitTaken[]) =>
  new Map(
    priceList(weaponMountCatalogues, army).units.map((price) => [
      price.unitKey,
      price,
    ]),
  );

const weaponRiding = (entryId: number, keys: () => string) =>
  takeMounts(
    weaponMountCatalogues,
    mountList,
    [
      unitToAdd(
        weaponMountCatalogues,
        mountList,
        entryId,
        undefined,
        "squad",
      ) as UnitTaken,
    ],
    "squad",
    keys,
  );

const weaponChange = (
  army: UnitTaken[],
  key: string,
  next: (unit: UnitTaken) => UnitTaken,
  keys: () => string,
) =>
  reconcileMounts(
    weaponMountCatalogues,
    mountList,
    army.map((unit) =>
      unit.key === key
        ? reconcileVehicleCards(weaponMountCatalogues, next(unit))
        : unit,
    ),
    keys,
  );

const weaponSteps = (
  army: UnitTaken[],
  field: string,
  times: number,
  by: 1 | -1,
  keys: () => string,
) => {
  let held = army;
  for (let step = 0; step < times; step += 1) {
    held = weaponChange(
      held,
      "squad",
      (unit) => stepCount(weaponMountCatalogues, unit, field, by),
      keys,
    );
  }
  return held;
};

const weaponStep = (
  army: UnitTaken[],
  rowId: number,
  load: number | null,
  by: 1 | -1,
  times = 1,
) => {
  let held = army;
  for (let step = 0; step < times; step += 1) {
    held = stepCountedWeapon(
      weaponMountCatalogues,
      held,
      "squad",
      rowId,
      load,
      by,
    );
  }
  return held;
};

const weaponOffer = (army: UnitTaken[]) =>
  mountOffer(
    weaponMountCatalogues,
    mountList,
    army[0],
    army,
    weaponPrices(army),
  )?.weapons.map((group) => [
    group.head,
    group.rows.map((row) => [
      row.name,
      row.price,
      row.count,
      row.free,
      row.more,
      row.loads.map((load) => [load.name, load.price, load.count, load.more]),
    ]),
  ]);

const weaponBlock = (army: UnitTaken[]) => {
  const prices = weaponPrices(army);
  return blockGroups(
    weaponMountCatalogues,
    mountList,
    army[0],
    prices.get(army[0].key),
    army,
    prices,
  ).map((group) => [
    group.label,
    group.lines.map((line) =>
      line.kind === "plain"
        ? [line.kind, line.label]
        : line.kind === "datafax"
          ? [line.kind, line.line.label, line.line.price, line.of ?? null]
          : line.kind === "mountOption"
            ? [line.kind, line.line.label, line.line.price]
            : line.kind === "mountApart"
              ? [line.kind, line.line.name, line.line.price]
              : [line.kind],
    ),
  ]);
};

const weaponPicks = (army: UnitTaken[], key: string) =>
  (army.find((unit) => unit.key === key)?.datafaxWeapons ?? []).map((pick) => [
    pick.rowId,
    pick.ammunitionId ?? null,
    pick.vehicles ?? null,
  ]);

const weaponApart = (army: UnitTaken[], cardId: number, keys: () => string) =>
  setMountApart(
    weaponMountCatalogues,
    mountList,
    army,
    "squad",
    "made-1",
    cardId,
    keys,
  );

const WEAPON_MOUNT_SOURCE = "LB-253, LB-254, LB-259 to LB-261";

const weaponMountCases: ListEditorCase[] = [
  {
    id: "LE-217",
    label:
      "a squad on Bikes is offered the launcher beneath the option, its loads stepped one launcher at a time; the block holds the launchers as one line with their loads, price and the mounts' own key (LB-254, LB-259)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const ten = weaponSteps(weaponRiding(6102, keys), "61022", 5, 1, keys);
      expect(problems, "offer before", weaponOffer(ten), [
        [
          null,
          [
            [
              "Auto-Launcher",
              "5pts",
              0,
              false,
              true,
              [
                ["Frag", null, 0, true],
                ["Blind", null, 0, true],
              ],
            ],
          ],
        ],
      ]);
      const armed = weaponStep(
        weaponStep(ten, LAUNCHER, FRAG, 1, 3),
        LAUNCHER,
        BLIND,
        1,
      );
      expect(problems, "picks", weaponPicks(armed, "made-1"), [
        [LAUNCHER, FRAG, 3],
        [LAUNCHER, BLIND, 1],
      ]);
      expect(problems, "block", weaponBlock(armed), [
        [
          "Vehicle",
          [
            ["mountOption", "Bike ×10", "200pts"],
            ["plain", "2 × Boltgun"],
            [
              "datafax",
              "Auto-Launcher ×4 (3 Frag, 1 Blind)",
              "20pts",
              "made-1",
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "block price",
        blockPrice(weaponPrices(armed), armed, armed[0])?.total,
        320,
      );
      expect(
        problems,
        "breaches",
        checkRequirements(weaponMountCatalogues, armed, { hostListId: 61 }),
        [],
      );
      expect(
        problems,
        "fits",
        fitsCatalogue(weaponMountCatalogues, armed),
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-218",
    label:
      'the launchers never exceed the mounts: at five of five "+" is off and a step up does nothing; a step down takes one off and stops at none (LB-254)',
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const five = weaponRiding(6102, keys);
      const full = weaponStep(five, LAUNCHER, FRAG, 1, 5);
      expect(problems, "full", weaponPicks(full, "made-1"), [
        [LAUNCHER, FRAG, 5],
      ]);
      expect(
        problems,
        "a sixth",
        weaponStep(full, LAUNCHER, BLIND, 1) === full,
        true,
      );
      expect(
        problems,
        "rows off",
        mountOffer(
          weaponMountCatalogues,
          mountList,
          full[0],
          full,
          weaponPrices(full),
        )?.weapons[0].rows[0].loads.map((load) => [
          load.name,
          load.price,
          load.count,
          load.more,
        ]),
        [
          ["Frag", null, 5, false],
          ["Blind", null, 0, false],
        ],
      );
      const down = weaponStep(full, LAUNCHER, FRAG, -1);
      expect(problems, "one off", weaponPicks(down, "made-1"), [
        [LAUNCHER, FRAG, 4],
      ]);
      expect(
        problems,
        "none of Blind to take off",
        weaponStep(down, LAUNCHER, BLIND, -1) === down,
        true,
      );
      expect(
        problems,
        "a load that is not the launcher's",
        weaponStep(five, LAUNCHER, 9999, 1) === five,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-219",
    label:
      'one launcher reads with its load alone, and the block\'s "×" gives up every launcher on the counted mounts (LB-259)',
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const one = weaponStep(weaponRiding(6102, keys), LAUNCHER, BLIND, 1);
      expect(problems, "block", weaponBlock(one)[0][1].slice(1), [
        ["plain", "2 × Boltgun"],
        ["datafax", "Auto-Launcher (Blind)", "5pts", "made-1"],
      ]);
      const four = weaponStep(
        weaponStep(one, LAUNCHER, FRAG, 1, 3),
        LAUNCHER,
        BLIND,
        -1,
      );
      const gone = weaponChange(
        four,
        "made-1",
        (unit) => dropDatafax(weaponMountCatalogues, unit, LAUNCHER),
        keys,
      );
      expect(problems, "picks", weaponPicks(gone, "made-1"), []);
      expect(problems, "block", weaponBlock(gone)[0][1].slice(1), [
        ["plain", "2 × Boltgun"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-220",
    label:
      "a squad on Jetbikes takes the cannon in place of the Catapults one mount at a time, held to one in three by the list's limit; the block counts the Catapults kept once some are given up (LB-253, LB-83)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const five = weaponRiding(6109, keys);
      expect(problems, "offer", weaponOffer(five), [
        [
          "Must take one of",
          [
            ["2 × Shuriken Catapult", null, 5, true, false, []],
            ["Shuriken Shrieker Cannon", "5pts", 0, false, true, []],
          ],
        ],
      ]);
      expect(problems, "block bare", weaponBlock(five)[0][1].slice(1), [
        ["plain", "2 × Shuriken Catapult"],
      ]);
      const one = weaponStep(five, CANNON, null, 1);
      expect(
        problems,
        "a second past the limit",
        weaponStep(one, CANNON, null, 1) === one,
        true,
      );
      expect(problems, "block", weaponBlock(one)[0][1].slice(1), [
        ["plain", "2 × Shuriken Catapult ×4"],
        ["datafax", "Shuriken Shrieker Cannon", "5pts", "made-1"],
      ]);
      const six = weaponSteps(one, "61092", 1, 1, keys);
      const two = weaponStep(six, CANNON, null, 1);
      expect(
        problems,
        "picks at six",
        weaponPicks(two, "made-1").filter((pick) => pick[0] === CANNON),
        [[CANNON, null, 2]],
      );
      expect(problems, "block at six", weaponBlock(two)[0][1].slice(1), [
        ["plain", "2 × Shuriken Catapult ×4"],
        ["datafax", "Shuriken Shrieker Cannon ×2", "10pts", "made-1"],
      ]);
      expect(
        problems,
        "breaches",
        checkRequirements(weaponMountCatalogues, two, { hostListId: 61 }),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-221",
    label:
      "a squad stepped down gives up what no longer fits: the cannon past the list's limit, and a launcher past the mounts, the last taken first (LB-253's default, LB-254)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const jet = weaponStep(
        weaponSteps(weaponRiding(6109, keys), "61092", 1, 1, keys),
        CANNON,
        null,
        1,
        2,
      );
      const down = weaponSteps(jet, "61092", 1, -1, keys);
      expect(
        problems,
        "cannon",
        weaponPicks(down, "made-1").filter((pick) => pick[0] === CANNON),
        [[CANNON, null, 1]],
      );
      const bikes = weaponStep(
        weaponStep(
          weaponSteps(weaponRiding(6102, keys), "61022", 1, 1, keys),
          LAUNCHER,
          FRAG,
          1,
          4,
        ),
        LAUNCHER,
        BLIND,
        1,
        2,
      );
      const fewer = weaponSteps(bikes, "61022", 1, -1, keys);
      expect(problems, "launchers", weaponPicks(fewer, fewer[1].key), [
        [LAUNCHER, FRAG, 4],
        [LAUNCHER, BLIND, 1],
      ]);
      return problems;
    },
  },
  {
    id: "LE-222",
    label:
      "a mount set apart takes with it a launcher the counted mounts can no longer hold, with the load taken last; with room left it goes without (LB-261)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const full = weaponStep(
        weaponStep(weaponRiding(6102, keys), LAUNCHER, FRAG, 1, 4),
        LAUNCHER,
        BLIND,
        1,
      );
      const apart = weaponApart(full, SEARCHLIGHT, keys);
      expect(problems, "counted", weaponPicks(apart, "made-1"), [
        [LAUNCHER, FRAG, 4],
      ]);
      expect(problems, "set apart", weaponPicks(apart, "made-2"), [
        [LAUNCHER, BLIND, null],
      ]);
      expect(problems, "block", weaponBlock(apart), [
        [
          "Vehicle",
          [
            ["mountOption", "Bike ×4", "80pts"],
            ["plain", "2 × Boltgun"],
            ["datafax", "Auto-Launcher ×4 (4 Frag)", "20pts", "made-1"],
            ["mountApart", "Bike", "20pts"],
            ["plain", "2 × Boltgun"],
            ["datafax", "Auto-Launcher (Blind)", "5pts", "made-2"],
            ["vehicleCard"],
          ],
        ],
      ]);
      const some = weaponStep(
        weaponRiding(6102, mountKeys()),
        LAUNCHER,
        FRAG,
        1,
        2,
      );
      const roomy = weaponApart(some, SEARCHLIGHT, mountKeys());
      expect(problems, "roomy counted", weaponPicks(roomy, "made-1"), [
        [LAUNCHER, FRAG, 2],
      ]);
      expect(problems, "roomy set apart", weaponPicks(roomy, "made-2"), []);
      return problems;
    },
  },
  {
    id: "LE-223",
    label:
      "a mount set apart that gives up its last card goes back with its launcher, which joins the counted mounts' own (LB-260)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const some = weaponStep(weaponRiding(6102, keys), LAUNCHER, FRAG, 1, 2);
      const apart = weaponApart(some, SEARCHLIGHT, keys);
      const armed = weaponChange(
        apart,
        "made-2",
        (unit) =>
          loadDatafax(
            weaponMountCatalogues,
            stepDatafax(weaponMountCatalogues, unit, LAUNCHER, 1),
            LAUNCHER,
            FRAG,
          ),
        keys,
      );
      expect(problems, "set apart armed", weaponPicks(armed, "made-2"), [
        [LAUNCHER, FRAG, null],
      ]);
      const back = weaponChange(
        armed,
        "made-2",
        (unit) => removeVehicleCard(weaponMountCatalogues, unit, SEARCHLIGHT),
        keys,
      );
      expect(
        problems,
        "army",
        back.map((unit) => unit.key),
        ["squad", "made-1"],
      );
      expect(problems, "picks", weaponPicks(back, "made-1"), [
        [LAUNCHER, FRAG, 3],
      ]);
      expect(problems, "block", weaponBlock(back)[0][1], [
        ["mountOption", "Bike ×5", "100pts"],
        ["plain", "2 × Boltgun"],
        ["datafax", "Auto-Launcher ×3 (3 Frag)", "15pts", "made-1"],
      ]);
      return problems;
    },
  },
  {
    id: "LE-224",
    label:
      "a squad on Warbikes is offered no weapon, and its block keeps the fixed Autocannon (LB-259)",
    source: WEAPON_MOUNT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = mountKeys();
      const mob = weaponRiding(6107, keys);
      expect(problems, "offer", weaponOffer(mob), []);
      expect(problems, "block", weaponBlock(mob)[0][1].slice(1), [
        ["plain", "2 × Autocannon"],
      ]);
      return problems;
    },
  },
];

const JOIN_SOURCE = "LB-262 to LB-264";

const joinReq = (
  id: number,
  mode: "leads" | "must" | "may",
  entry_id: number,
  target_entry_id: number | null,
  target_set_id: number | null,
  count: number | null = null,
  label: string | null = null,
) => ({
  id,
  kind: "attachment",
  mode,
  entry_id,
  target_entry_id,
  target_set_id,
  count,
  label,
  subject_profile_id: null,
  variant_id: null,
  under_variant: false,
});

const SPLIT_SOURCE = "LB-265 to LB-268, LB-270; Codex Space Wolves p58";

const splitCatalogues = new Map([
  [
    63,
    offerCatalogue(63, 631, {
      bands: [
        { id: 631, category: "Squads", position: 1 },
        { id: 632, category: "Support", position: 2 },
      ],
      entries: [
        entry(6301, 631, 1, PER_ENTRY, 260),
        rideEntry(6302, 632, 1, SEE_DATAFAX, null, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
      ],
      units: [
        unitRow(
          6301,
          "Blood Claw Pack",
          profiles([
            [63011, "Sergeant", 1, 1],
            [63012, "Blood Claw", 9, 9],
          ]),
          { unit_type_id: 2 },
        ),
        rideVehicle(6302, "Bike", 20),
      ],
      requirements: [mountNeed(1, 6302, 6301)],
      datafaxWeapons: [
        fax(6341, 6302, 1, 0, {
          quantity: 2,
          linked_group: 1,
          name_as_printed: "Boltgun",
        }),
        fax(6342, 6302, 2, 1, {
          optional: true,
          points: 5,
          name_as_printed: "Auto-Launcher",
          datafax_weapon_ammunition: [
            faxLoad(6351, "Frag", 0),
            faxLoad(6352, "Blind", 1),
          ],
        }),
      ],
      weapons: [
        { id: 6311, name: "Melta Bomb" },
        { id: 6312, name: "Krak Grenade" },
      ],
      wargearCards: [{ id: 6321, name: "Jump Pack", points: null }],
      unitOptions: [
        offeredOption(6331, 6301, {
          wargear_card_id: 6321,
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
        offeredOption(6332, 6301, {
          weapon_id: 6311,
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
        offeredOption(6333, 6301, {
          weapon_id: 6312,
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
        offeredOption(6334, 6301, {
          note: "May split before the battle into two battle packs of five.",
          option_group: "special",
          whole_unit: true,
          quantity: 1,
        }),
        offeredOption(6335, 6301, {
          name: "Bikes",
          note: "May ride Bikes bought from Support.",
          option_group: "support",
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
      ],
      entryOptions: [
        optionPrice(1, 6301, 6331, 50, PER_ENTRY),
        optionPrice(2, 6301, 6332, 50, PER_ENTRY),
        optionPrice(3, 6301, 6333, 30, PER_ENTRY),
      ],
    }),
  ],
]);

const splitList = listOf({ armyListId: 63 });

const pack = () =>
  unitToAdd(splitCatalogues, splitList, 6301, undefined, "p") as UnitTaken;

const splitPrice = (unit: UnitTaken) =>
  priceList(splitCatalogues, [unit]).units[0];

const splitPanel = (unit: UnitTaken) =>
  optionPanel(splitCatalogues, unit)?.groups.map((group) => [
    group.label,
    group.options.map((offered) => [
      offered.name,
      offered.cost,
      offered.taken,
      offered.splits,
      offered.halves &&
        offered.halves.map((half) => [half.label, half.cost, half.taken]),
    ]),
  ]);

const splitLines = (unit: UnitTaken) =>
  takenLines(splitCatalogues, unit, splitPrice(unit)).map((line) => [
    line.label,
    line.price,
  ]);

const half = (unit: UnitTaken, optionId: number, which: "a" | "b", on = true) =>
  stepHalf(splitCatalogues, unit, optionId, which, on);

const splitKeys = () => {
  let made = 0;
  return () => `bike-${++made}`;
};

const bikesOf = (army: UnitTaken[]) =>
  army.filter((unit) => unit.mountFor === "p").map((unit) => unit.vehicles);

const splitMounts = (army: UnitTaken[]) => {
  const unit = army.find((each) => each.key === "p") as UnitTaken;
  const prices = new Map(
    priceList(splitCatalogues, army).units.map((price) => [
      price.unitKey,
      price,
    ]),
  );
  const offer = mountOffer(splitCatalogues, splitList, unit, army, prices);
  const line = blockGroups(
    splitCatalogues,
    splitList,
    unit,
    prices.get("p"),
    army,
    prices,
  )
    .flatMap((group) => group.lines)
    .find((each) => each.kind === "mountOption");
  return [
    offer?.name,
    offer?.taken,
    offer?.halves?.map((half) => [half.label, half.cost, half.taken]) ?? null,
    line && line.kind === "mountOption"
      ? [line.line.label, line.line.price]
      : null,
    bikesOf(army),
  ];
};

const halfMount = (
  army: UnitTaken[],
  which: "a" | "b",
  on: boolean,
  keys: () => string,
) => stepMountHalf(splitCatalogues, splitList, army, "p", which, on, keys);

const splitArmy = (army: UnitTaken[], on: boolean) =>
  splitSquad(splitCatalogues, splitList, army, "p", on);

const splitCases: ListEditorCase[] = [
  {
    id: "LE-235",
    label:
      "a whole pack offers its per-half wargear at the pack price and the split as a row under Special (LB-265, LB-266)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "panel", splitPanel(pack()), [
        [
          "Wargear",
          [
            ["Jump Pack", "50pts", false, false, null],
            ["Melta Bomb", "50pts", false, false, null],
            ["Krak Grenade", "30pts", false, false, null],
          ],
        ],
        ["Special", [["", null, false, true, null]]],
      ]);
      expect(
        problems,
        "models",
        modelsLine(splitCatalogues, pack()),
        "Sergeant ×1, Blood Claw ×9",
      );
      expect(
        problems,
        "no packs",
        battlePackLines(splitCatalogues, pack()),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-236",
    label:
      "once split, each per-half option is a head with a row for each battle pack at half price, and the models line becomes two (LB-266, LB-270)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const split = splitPack(splitCatalogues, pack(), true);
      expect(problems, "split", split.split, true);
      const rows = (cost: string) => [
        ["First battle pack", cost, false],
        ["Second battle pack", cost, false],
      ];
      expect(problems, "panel", splitPanel(split), [
        [
          "Wargear",
          [
            ["Jump Pack", "50pts", false, false, rows("25pts")],
            ["Melta Bomb", "50pts", false, false, rows("25pts")],
            ["Krak Grenade", "30pts", false, false, rows("15pts")],
          ],
        ],
        ["Special", [["", null, true, true, null]]],
      ]);
      expect(problems, "packs", battlePackLines(splitCatalogues, split), [
        "First battle pack – Sergeant ×1, Blood Claw ×4",
        "Second battle pack – Blood Claw ×5",
      ]);
      expect(problems, "price", splitPrice(split).total, 260);
      return problems;
    },
  },
  {
    id: "LE-237",
    label:
      "an option for one battle pack is counted for five, named for its battle pack and priced at half; one for both reads as unsplit (LB-266, LB-267)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      let unit = splitPack(splitCatalogues, pack(), true);
      unit = half(unit, 6331, "a");
      unit = half(unit, 6333, "b");
      unit = half(half(unit, 6332, "a"), 6332, "b");
      expect(
        problems,
        "held",
        unit.options.map((taken) => [taken.unitOptionId, taken.half]),
        [
          [6331, "a"],
          [6333, "b"],
          [6332, "both"],
        ],
      );
      expect(problems, "lines", splitLines(unit), [
        ["Jump Pack ×5, first battle pack", "25pts"],
        ["Melta Bomb ×10", "50pts"],
        ["Krak Grenade ×5, second battle pack", "15pts"],
      ]);
      expect(problems, "total", splitPrice(unit).total, 350);
      const fewer = half(unit, 6332, "a", false);
      expect(
        problems,
        "one left",
        fewer.options.find((taken) => taken.unitOptionId === 6332)?.half,
        "b",
      );
      expect(
        problems,
        "none left",
        half(fewer, 6332, "b", false).options.some(
          (taken) => taken.unitOptionId === 6332,
        ),
        false,
      );
      expect(problems, "repeat", half(unit, 6331, "a"), unit);
      return problems;
    },
  },
  {
    id: "LE-238",
    label:
      "splitting carries whole-pack options to both battle packs, and rejoining carries them back and drops a single battle pack's (LB-268)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const whole = takeOption(splitCatalogues, pack(), 6332);
      const split = splitPack(splitCatalogues, whole, true);
      expect(problems, "carried", split.options, [
        { unitOptionId: 6332, half: "both" },
      ]);
      expect(problems, "line", splitLines(split), [
        ["Melta Bomb ×10", "50pts"],
      ]);
      const jumping = half(split, 6331, "a");
      expect(problems, "before", splitPrice(jumping).total, 335);
      const joined = splitPack(splitCatalogues, jumping, false);
      expect(problems, "rejoined", joined, whole);
      expect(problems, "after", splitPrice(joined).total, 310);
      expect(problems, "whole pack", half(whole, 6331, "a"), whole);
      return problems;
    },
  },
  {
    id: "LE-239",
    label:
      "a whole pack rides ten Bikes from one row; once split, Bikes is a head with a row for each battle pack (LB-266, the Bikes default)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = splitKeys();
      expect(problems, "offer", splitMounts([pack()]), [
        "Bikes",
        false,
        null,
        null,
        [],
      ]);
      const riding = takeMounts(
        splitCatalogues,
        splitList,
        [pack()],
        "p",
        keys,
      );
      expect(problems, "whole pack", splitMounts(riding), [
        "Bikes",
        true,
        null,
        ["Bike ×10", "200pts"],
        [10],
      ]);
      expect(problems, "split", splitMounts(splitArmy([pack()], true)), [
        "Bikes",
        false,
        [
          ["First battle pack", "100pts", false],
          ["Second battle pack", "100pts", false],
        ],
        null,
        [],
      ]);
      return problems;
    },
  },
  {
    id: "LE-240",
    label:
      "a battle pack on Bikes takes five tied to the pack and its line names the battle pack; both take ten (LB-266, LB-267, LB-84)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = splitKeys();
      let army = splitArmy([pack()], true);
      army = halfMount(army, "b", true, keys);
      expect(problems, "second", splitMounts(army), [
        "Bikes",
        true,
        [
          ["First battle pack", "100pts", false],
          ["Second battle pack", "100pts", true],
        ],
        ["Bike ×5, second battle pack", "100pts"],
        [5],
      ]);
      expect(problems, "held", army[0].options, [
        { unitOptionId: 6335, half: "b" },
      ]);
      army = halfMount(army, "a", true, keys);
      expect(problems, "both", splitMounts(army)[3], ["Bike ×10", "200pts"]);
      expect(problems, "both bikes", bikesOf(army), [10]);
      army = halfMount(army, "b", false, keys);
      expect(problems, "first", splitMounts(army)[3], [
        "Bike ×5, first battle pack",
        "100pts",
      ]);
      army = halfMount(army, "a", false, keys);
      expect(problems, "none", [army.length, army[0].options], [1, []]);
      return problems;
    },
  },
  {
    id: "LE-242",
    label:
      "dropping one battle pack's Bikes trims the Bikes' weapon picks to the five left (LB-266, LB-253)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = splitKeys();
      let army = halfMount(splitArmy([pack()], true), "a", true, keys);
      army = halfMount(army, "b", true, keys);
      for (let step = 0; step < 8; step += 1) {
        army = stepCountedWeapon(splitCatalogues, army, "p", 6342, 6351, 1);
      }
      const picks = (held: UnitTaken[]) =>
        held
          .filter((unit) => unit.mountFor === "p")
          .flatMap((unit) =>
            unit.datafaxWeapons
              .filter((pick) => pick.rowId === 6342)
              .map((pick) => [pick.ammunitionId, pick.vehicles]),
          );
      expect(
        problems,
        "ten",
        [bikesOf(army), picks(army)],
        [[10], [[6351, 8]]],
      );
      army = halfMount(army, "a", false, keys);
      expect(
        problems,
        "five",
        [bikesOf(army), picks(army)],
        [[5], [[6351, 5]]],
      );
      return problems;
    },
  },
  {
    id: "LE-241",
    label:
      "splitting keeps a whole pack's Bikes for both battle packs; rejoining drops one battle pack's Bikes and keeps both's (LB-268)",
    source: SPLIT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = splitKeys();
      const riding = takeMounts(
        splitCatalogues,
        splitList,
        [pack()],
        "p",
        keys,
      );
      const split = splitArmy(riding, true);
      expect(problems, "carried", split[0].options, [
        { unitOptionId: 6335, half: "both" },
      ]);
      expect(problems, "kept", bikesOf(split), [10]);
      expect(problems, "rejoined both", splitArmy(split, false), riding);
      const one = halfMount(splitArmy([pack()], true), "a", true, keys);
      const joined = splitArmy(one, false);
      expect(problems, "rejoined one", [joined.length, joined[0]], [1, pack()]);
      return problems;
    },
  },
];

const joinCatalogues = new Map([
  [
    62,
    offerCatalogue(62, 621, {
      bands: [
        { id: 621, category: "Command", position: 1 },
        { id: 622, category: "Battle Line", position: 2 },
      ],
      allowanceSetEntries: [
        { set_id: 1, army_list_entry_id: 6206 },
        { set_id: 1, army_list_entry_id: 6207 },
      ],
      entries: [
        entry(6201, 621, 1, PER_ENTRY, 110),
        entry(6202, 622, 1, PER_ENTRY, 100),
        entry(6203, 621, 2, PER_ENTRY, 50),
        entry(6204, 621, 3, PER_ENTRY, 32),
        entry(6205, 621, 4, PER_ENTRY, 30),
        entry(6206, 622, 2, PER_ENTRY, 60),
        entry(6207, 622, 3, PER_ENTRY, 70),
        entry(6208, 621, 5, PER_ENTRY, 20),
      ],
      units: [
        unitRow(6201, "Colonel Shaefer", profiles([[6201, "Shaefer", 1, 1]]), {
          named_character: true,
        }),
        unitRow(
          6202,
          "Imperial Guard Squad",
          profiles([[6202, "Guardsman", 10, 10]]),
        ),
        unitRow(6203, "Command HQ", profiles([[6203, "Officer", 5, 5]])),
        unitRow(6204, "Primaris Psyker", profiles([[6204, "Psyker", 1, 1]])),
        unitRow(6205, "Nork Deddog", profiles([[6205, "Nork", 1, 1]]), {
          named_character: true,
        }),
        unitRow(6206, "Boyz Mob", profiles([[6206, "Boy", 10, 10]])),
        unitRow(6207, "Goff Mob", profiles([[6207, "Goff", 10, 10]])),
        unitRow(6208, "Nob", profiles([[6208, "Nob", 1, 1]])),
      ],
      requirements: [
        joinReq(1, "leads", 6201, 6202, null, null, "Penal Squad"),
        joinReq(2, "must", 6205, 6203, null),
        joinReq(3, "must", 6204, 6203, null, 1),
        joinReq(4, "leads", 6208, null, 1),
        joinReq(5, "must", 6208, 6207, null),
      ],
    }),
  ],
]);

const joinList = listOf({ armyListId: 62 });

const joinAdd = (entryId: number, key: string) =>
  unitToAdd(joinCatalogues, joinList, entryId, undefined, key) as UnitTaken;

const joinView = (army: UnitTaken[], key: string) => {
  const unit = army.find((each) => each.key === key) as UnitTaken;
  const offer = joinOffer(joinCatalogues, joinList, unit, army);
  return (
    offer && [
      offer.head,
      offer.rows.map((row) => [
        row.unitKey,
        row.name,
        row.mode,
        row.taken,
        row.open,
        row.heldBy &&
          [row.heldBy.led, row.heldBy.joined].map((holders) =>
            holders.map((holder) => holder.name),
          ),
      ]),
      offer.none,
    ]
  );
};

const joinLinesOf = (army: UnitTaken[], key: string) =>
  joinLines(
    joinCatalogues,
    joinList,
    army.find((each) => each.key === key) as UnitTaken,
    army,
  );

const join = (army: UnitTaken[], key: string, target: string) =>
  joinUnit(joinCatalogues, joinList, army, key, target);

const joinCases: ListEditorCase[] = [
  {
    id: "LE-225",
    label:
      "Shaefer is offered either Imperial Guard Squad and leads one at a time (LB-262, LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = [joinAdd(6201, "c"), joinAdd(6202, "s1"), joinAdd(6202, "s2")];
      expect(problems, "offer", joinView(army, "c"), [
        "Leads one of",
        [
          ["s1", "Imperial Guard Squad 1", "leads", false, true, null],
          ["s2", "Imperial Guard Squad 2", "leads", false, true, null],
        ],
        null,
      ]);
      army = join(army, "c", "s1");
      expect(problems, "tie", army[0].attachedTo, {
        unitKey: "s1",
        mode: "leads",
      });
      expect(problems, "after", joinView(army, "c"), [
        "Leads one of",
        [
          ["s1", "Imperial Guard Squad 1", "leads", true, true, null],
          ["s2", "Imperial Guard Squad 2", "leads", false, false, null],
        ],
        null,
      ]);
      expect(problems, "second refused", join(army, "c", "s2"), army);
      return problems;
    },
  },
  {
    id: "LE-226",
    label:
      "the Penal Squad's name stands on both lines and the other squad has none (LB-263)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = join(
        [joinAdd(6201, "c"), joinAdd(6202, "s1"), joinAdd(6202, "s2")],
        "c",
        "s1",
      );
      expect(problems, "Shaefer", joinLinesOf(army, "c"), {
        joins: {
          verb: "Leading",
          target: { key: "s1", name: "Imperial Guard Squad 1" },
          label: "Penal Squad",
        },
        joined: null,
      });
      expect(problems, "his squad", joinLinesOf(army, "s1"), {
        joins: null,
        joined: {
          label: "Penal Squad",
          led: [{ key: "c", name: "Colonel Shaefer" }],
          joined: [],
        },
      });
      expect(problems, "the other", joinLinesOf(army, "s2"), {
        joins: null,
        joined: null,
      });
      return problems;
    },
  },
  {
    id: "LE-227",
    label:
      "a second Nob joins a Goff Mob that a Nob leads, as a member (LB-68, LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = [
        joinAdd(6208, "n1"),
        joinAdd(6208, "n2"),
        joinAdd(6206, "boyz"),
        joinAdd(6207, "goff"),
      ];
      army = join(army, "n1", "goff");
      expect(problems, "first", army[0].attachedTo, {
        unitKey: "goff",
        mode: "leads",
      });
      expect(problems, "second's offer", joinView(army, "n2"), [
        "Leads one of",
        [
          ["boyz", "Boyz Mob", "leads", false, true, null],
          ["goff", "Goff Mob", "must", false, true, null],
        ],
        null,
      ]);
      army = join(army, "n2", "goff");
      expect(problems, "second", army[1].attachedTo, {
        unitKey: "goff",
        mode: "must",
      });
      expect(problems, "second's line", joinLinesOf(army, "n2").joins, {
        verb: "Attached to",
        target: { key: "goff", name: "Goff Mob" },
        label: null,
      });
      expect(problems, "mob", joinLinesOf(army, "goff").joined, {
        label: null,
        led: [{ key: "n1", name: "Nob 1" }],
        joined: [{ key: "n2", name: "Nob 2" }],
      });
      return problems;
    },
  },
  {
    id: "LE-228",
    label:
      "a mob another Nob leads is off, with the leader named beneath (BF-32, LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = join(
        [joinAdd(6208, "n1"), joinAdd(6208, "n2"), joinAdd(6206, "boyz")],
        "n1",
        "boyz",
      );
      expect(problems, "offer", joinView(army, "n2"), [
        null,
        [["boyz", "Boyz Mob", "leads", false, false, [["Nob 1"], []]]],
        null,
      ]);
      expect(problems, "refused", join(army, "n2", "boyz"), army);
      return problems;
    },
  },
  {
    id: "LE-229",
    label:
      "one Primaris Psyker to a Command HQ; Nork Deddog joins beside it (LB-69, LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = [
        joinAdd(6203, "hq"),
        joinAdd(6204, "p1"),
        joinAdd(6204, "p2"),
        joinAdd(6205, "nork"),
      ];
      army = join(army, "p1", "hq");
      expect(problems, "second psyker", joinView(army, "p2"), [
        null,
        [
          [
            "hq",
            "Command HQ",
            "must",
            false,
            false,
            [[], ["Primaris Psyker 1"]],
          ],
        ],
        null,
      ]);
      army = join(army, "nork", "hq");
      expect(problems, "Nork", army[3].attachedTo, {
        unitKey: "hq",
        mode: "must",
      });
      expect(problems, "HQ", joinLinesOf(army, "hq").joined, {
        label: null,
        led: [],
        joined: [
          { key: "p1", name: "Primaris Psyker 1" },
          { key: "nork", name: "Nork Deddog" },
        ],
      });
      return problems;
    },
  },
  {
    id: "LE-230",
    label:
      "with nothing to join, one line names the entry or says there is no unit (LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "Shaefer", joinView([joinAdd(6201, "c")], "c"), [
        "Leads one of",
        [],
        "The army has no Imperial Guard Squad.",
      ]);
      expect(problems, "Nob", joinView([joinAdd(6208, "n")], "n"), [
        "Leads one of",
        [],
        "The army has no unit to lead.",
      ]);
      expect(problems, "psyker", joinView([joinAdd(6204, "p")], "p"), [
        "Joins one of",
        [],
        "The army has no Command HQ.",
      ]);
      expect(problems, "squad", joinView([joinAdd(6202, "s")], "s"), null);
      return problems;
    },
  },
  {
    id: "LE-234",
    label:
      "the tie's lines stand last under Special in both blocks (LB-262 · Later)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = join(
        join(
          [joinAdd(6203, "hq"), joinAdd(6205, "nork"), joinAdd(6204, "p")],
          "nork",
          "hq",
        ),
        "p",
        "hq",
      );
      const special = (key: string) => {
        const unit = army.find((each) => each.key === key) as UnitTaken;
        const prices = new Map(
          priceList(joinCatalogues, army).units.map((price) => [
            price.unitKey,
            price,
          ]),
        );
        return blockGroups(
          joinCatalogues,
          joinList,
          unit,
          prices.get(key),
          army,
          prices,
        )
          .filter((group) => group.label === "Special")
          .map((group) => group.lines.map((line) => line.kind));
      };
      expect(problems, "Nork", special("nork"), [["joins"]]);
      expect(problems, "HQ", special("hq"), [["joined"]]);
      expect(problems, "HQ's line", joinLinesOf(army, "hq").joined, {
        label: null,
        led: [],
        joined: [
          { key: "nork", name: "Nork Deddog" },
          { key: "p", name: "Primaris Psyker" },
        ],
      });
      return problems;
    },
  },
  {
    id: "LE-233",
    label:
      "with one unit to join there is no head, and the row names the unit as the block line does (LB-264 · Later)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = [joinAdd(6201, "c"), joinAdd(6202, "s1")];
      const offer = () =>
        joinOffer(joinCatalogues, joinList, army[0], army) as NonNullable<
          ReturnType<typeof joinOffer>
        >;
      expect(problems, "head", offer().head, null);
      expect(
        problems,
        "row",
        offer().rows.map((row) => [row.holder, row.mode, row.open]),
        [[{ key: "s1", name: "Imperial Guard Squad" }, "leads", true]],
      );
      army = [...army, joinAdd(6202, "s2")];
      expect(problems, "two squads", offer().head, "Leads one of");
      return problems;
    },
  },
  {
    id: "LE-231",
    label:
      "removing the squad or pressing × drops the tie and both lines (LB-264)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = join(
        [joinAdd(6201, "c"), joinAdd(6202, "s1"), joinAdd(6206, "boyz")],
        "c",
        "s1",
      );
      const removed = withoutUnit(army, "s1");
      expect(problems, "removed", removed[0].attachedTo, undefined);
      expect(problems, "kept", removed.length, 2);
      const left = leaveUnit(army, "c");
      expect(problems, "left", left[0].attachedTo, undefined);
      expect(problems, "lines", joinLinesOf(left, "s1"), {
        joins: null,
        joined: null,
      });
      expect(
        problems,
        "other units untouched",
        withoutUnit(army, "boyz")[0].attachedTo,
        { unitKey: "s1", mode: "leads" },
      );
      return problems;
    },
  },
  {
    id: "LE-232",
    label:
      "a tie no row admits is dropped, and a draft naming a missing unit does not fit (LB-67)",
    source: JOIN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const good = join(
        [joinAdd(6201, "c"), joinAdd(6202, "s1"), joinAdd(6203, "hq")],
        "c",
        "s1",
      );
      expect(
        problems,
        "kept",
        reconcileJoins(joinCatalogues, joinList, good),
        good,
      );
      const bad = good.map((unit) =>
        unit.key === "c"
          ? { ...unit, attachedTo: { unitKey: "hq", mode: "leads" as const } }
          : unit,
      );
      expect(
        problems,
        "dropped",
        reconcileJoins(joinCatalogues, joinList, bad)[0].attachedTo,
        undefined,
      );
      const lost = [
        {
          ...good[0],
          attachedTo: { unitKey: "gone", mode: "leads" as const },
        },
      ];
      expect(problems, "fits", fitsCatalogue(joinCatalogues, lost), false);
      expect(problems, "fits good", fitsCatalogue(joinCatalogues, good), true);
      return problems;
    },
  },
];

const NAME_SOURCE = "LB-277, LB-280";

const givenNameCases: ListEditorCase[] = [
  {
    id: "LE-245",
    label:
      "a given name stands in place of the default, without the; the unit keeps its number and no other number moves (LB-277, LB-280)",
    source: "LB-277, LB-279, LB-280",
    run: () => {
      const problems: string[] = [];
      const plain = [
        joinAdd(6201, "c"),
        joinAdd(6202, "s1"),
        joinAdd(6202, "s2"),
        joinAdd(6203, "hq"),
      ];
      const army = join(
        plain.map((unit) =>
          unit.key === "s1"
            ? withGivenName(unit, "Gaunt's Ghosts")
            : unit.key === "hq"
              ? withGivenName(unit, "the old guard")
              : unit,
        ),
        "c",
        "s1",
      );
      expect(
        problems,
        "names",
        army.map((unit) => [
          defaultName(joinCatalogues, army, unit),
          shownName(joinCatalogues, army, unit),
          holderName(joinCatalogues, army, unit),
        ]),
        [
          ["Colonel Shaefer", "Colonel Shaefer", "Colonel Shaefer"],
          ["Imperial Guard Squad 1", "Gaunt's Ghosts", "Gaunt's Ghosts"],
          [
            "Imperial Guard Squad 2",
            "Imperial Guard Squad 2",
            "Imperial Guard Squad 2",
          ],
          ["Command HQ", "the old guard", "the old guard"],
        ],
      );
      expect(problems, "Shaefer", joinLinesOf(army, "c").joins?.target, {
        key: "s1",
        name: "Gaunt's Ghosts",
      });
      expect(
        problems,
        "the squad's line",
        joinLinesOf(army, "s1").joined?.led,
        [{ key: "c", name: "Colonel Shaefer" }],
      );
      return problems;
    },
  },
  {
    id: "LE-246",
    label:
      "a name loses the spaces at its ends and stops at 60 characters; an emptied name gives the default again (LB-279, the defaults)",
    source: "LB-277, LB-279, LB-280",
    run: () => {
      const problems: string[] = [];
      const squad = joinAdd(6202, "s1");
      expect(
        problems,
        "trimmed",
        withGivenName(squad, "  Red Maw ").givenName,
        "Red Maw",
      );
      expect(
        problems,
        "sixty",
        withGivenName(squad, `${"x".repeat(59)} yz`).givenName,
        "x".repeat(59),
      );
      const named = withGivenName(squad, "Red Maw");
      expect(problems, "emptied", withGivenName(named, "   "), squad);
      expect(
        problems,
        "default again",
        shownName(joinCatalogues, [withGivenName(named, "")], squad),
        "Imperial Guard Squad",
      );
      return problems;
    },
  },
];

const nameCases: ListEditorCase[] = [
  {
    id: "LE-243",
    label:
      "same-named units are numbered in the army's order, without the; a name that appears once is unchanged (LB-277)",
    source: NAME_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = [
        joinAdd(6202, "s1"),
        joinAdd(6201, "c"),
        joinAdd(6203, "hq"),
        joinAdd(6202, "s2"),
        joinAdd(6202, "s3"),
      ];
      const names = (units: UnitTaken[]) =>
        units.map((unit) => [
          unitNumber(joinCatalogues, units, unit),
          defaultName(joinCatalogues, units, unit),
          holderName(joinCatalogues, units, unit),
        ]);
      expect(problems, "five", names(army), [
        [1, "Imperial Guard Squad 1", "Imperial Guard Squad 1"],
        [null, "Colonel Shaefer", "Colonel Shaefer"],
        [null, "Command HQ", "the Command HQ"],
        [2, "Imperial Guard Squad 2", "Imperial Guard Squad 2"],
        [3, "Imperial Guard Squad 3", "Imperial Guard Squad 3"],
      ]);
      const tied = join(army, "c", "s2");
      const fewer = withoutUnit(tied, "s1");
      expect(problems, "renumbered", names(fewer), [
        [null, "Colonel Shaefer", "Colonel Shaefer"],
        [null, "Command HQ", "the Command HQ"],
        [1, "Imperial Guard Squad 1", "Imperial Guard Squad 1"],
        [2, "Imperial Guard Squad 2", "Imperial Guard Squad 2"],
      ]);
      expect(
        problems,
        "the tie follows the key",
        joinLinesOf(fewer, "c").joins?.target,
        { key: "s2", name: "Imperial Guard Squad 1" },
      );
      expect(problems, "one left", names(withoutUnit(fewer, "s2")).at(-1), [
        null,
        "Imperial Guard Squad",
        "the Imperial Guard Squad",
      ]);
      return problems;
    },
  },
  {
    id: "LE-244",
    label:
      "a ride has no block and takes no number, and does not count towards one (LB-277, the default)",
    source: NAME_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = [
        rideAdd(6001, "a"),
        rideAdd(6001, "b"),
        rideAdd(6005, "rhino"),
      ];
      army = rideTake(army, "a", 6005, "rhino-a");
      army = rideTake(army, "b", 6003, "bike-b");
      expect(
        problems,
        "names",
        army.map((unit) => [
          unit.key,
          unitNumber(rideCatalogues, army, unit),
          defaultName(rideCatalogues, army, unit),
        ]),
        [
          ["a", 1, "Captain 1"],
          ["rhino-a", null, "Rhino"],
          ["b", 2, "Captain 2"],
          ["bike-b", null, "Bike"],
          ["rhino", null, "Rhino"],
        ],
      );
      return problems;
    },
  },
];

const PACK_SOURCE =
  "LB-269 with its Laters, LB-271, LB-272; Codex Space Wolves pp20, 57";

const packCatalogues = new Map([
  [
    64,
    offerCatalogue(64, 641, {
      bands: [
        { id: 641, category: "Characters", position: 1 },
        { id: 642, category: "Squads", position: 2 },
      ],
      allowanceSetEntries: [
        { set_id: 1, army_list_entry_id: 6401 },
        { set_id: 1, army_list_entry_id: 6402 },
      ],
      entries: [
        entry(6401, 642, 1, PER_ENTRY, 260),
        entry(6402, 642, 2, PER_ENTRY, 300),
        entry(6403, 641, 1, PER_ENTRY, 31),
        entry(6404, 641, 2, PER_ENTRY, 90),
      ],
      units: [
        unitRow(
          6401,
          "Blood Claw Pack",
          profiles([
            [64011, "Sergeant", 1, 1],
            [64012, "Blood Claw", 9, 9],
          ]),
          { unit_type_id: 2 },
        ),
        unitRow(
          6402,
          "Grey Hunter Pack",
          profiles([[6402, "Grey Hunter", 10, 10]]),
        ),
        unitRow(
          6403,
          "Wolf Guard Champion",
          profiles([[6403, "Wolf Guard Champion", 1, 1]]),
        ),
        unitRow(
          6404,
          "Durfast of Mordrak",
          profiles([[6404, "Durfast", 1, 1]]),
          { named_character: true },
        ),
      ],
      weapons: [{ id: 6411, name: "Krak Grenade" }],
      unitOptions: [
        offeredOption(6431, 6401, {
          weapon_id: 6411,
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
        offeredOption(6434, 6401, {
          note: "May split before the battle into two battle packs of five.",
          option_group: "special",
          whole_unit: true,
          quantity: 1,
        }),
      ],
      entryOptions: [optionPrice(1, 6401, 6431, 30, PER_ENTRY)],
      requirements: [
        joinReq(1, "leads", 6403, null, 1),
        joinReq(2, "leads", 6404, null, 1),
      ],
    }),
  ],
]);

const packList = listOf({ armyListId: 64 });

const packAdd = (entryId: number, key: string) =>
  unitToAdd(packCatalogues, packList, entryId, undefined, key) as UnitTaken;

const packSplit = (army: UnitTaken[], on: boolean) =>
  splitSquad(packCatalogues, packList, army, "p", on);

const packView = (army: UnitTaken[], key: string) => {
  const unit = army.find((each) => each.key === key) as UnitTaken;
  const offer = joinOffer(packCatalogues, packList, unit, army);
  return (
    offer && [
      offer.head,
      offer.rows.map((row) => [
        row.name,
        row.battlePack,
        row.half,
        row.taken,
        row.open,
        row.heldBy && row.heldBy.led.map((holder) => holder.name),
      ]),
    ]
  );
};

const packLinesOf = (army: UnitTaken[], key: string) =>
  joinLines(
    packCatalogues,
    packList,
    army.find((each) => each.key === key) as UnitTaken,
    army,
  );

const lead = (army: UnitTaken[], key: string, which: "a" | "b" | null = null) =>
  joinUnit(packCatalogues, packList, army, key, "p", which);

const tiesOf = (army: UnitTaken[]) =>
  army.map((unit) => [unit.key, unit.attachedTo ?? null]);

const packCases: ListEditorCase[] = [
  {
    id: "LE-247",
    label:
      "a split pack is offered as its two battle packs under the head, even where it is the army's only pack (LB-269 · Later)",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = packSplit([packAdd(6403, "c"), packAdd(6401, "p")], true);
      expect(problems, "alone", packView(army, "c"), [
        "Leads one of",
        [
          ["Blood Claw Pack", "First battle pack", "a", false, true, null],
          ["Blood Claw Pack", "Second battle pack", "b", false, true, null],
        ],
      ]);
      expect(problems, "no half refused", lead(army, "c"), army);
      army = [...army, packAdd(6402, "h")];
      expect(problems, "beside a whole pack", packView(army, "c"), [
        "Leads one of",
        [
          ["Blood Claw Pack", "First battle pack", "a", false, true, null],
          ["Blood Claw Pack", "Second battle pack", "b", false, true, null],
          ["Grey Hunter Pack", null, null, false, true, null],
        ],
      ]);
      army = lead(army, "c", "b");
      expect(problems, "tie", army[0].attachedTo, {
        unitKey: "p",
        mode: "leads",
        half: "b",
      });
      expect(problems, "taken", packView(army, "c"), [
        "Leads one of",
        [
          ["Blood Claw Pack", "First battle pack", "a", false, false, null],
          ["Blood Claw Pack", "Second battle pack", "b", true, true, null],
          ["Grey Hunter Pack", null, null, false, false, null],
        ],
      ]);
      expect(problems, "left", tiesOf(leaveUnit(army, "c"))[0], ["c", null]);
      return problems;
    },
  },
  {
    id: "LE-248",
    label:
      "a Champion's line names his battle pack and whose it is, and the pack's line names him under that battle pack (LB-269 · Later (2))",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = lead(
        packSplit([packAdd(6403, "c"), packAdd(6401, "p")], true),
        "c",
        "b",
      );
      expect(problems, "Champion", packLinesOf(army, "c"), {
        joins: {
          verb: "Leading",
          target: { key: "p", name: "Blood Claw Pack" },
          label: null,
          battlePack: "second battle pack",
        },
        joined: null,
      });
      expect(problems, "pack", packLinesOf(army, "p"), {
        joins: null,
        joined: null,
        packs: [
          {
            half: "b",
            label: "Second battle pack",
            led: [{ key: "c", name: "Wolf Guard Champion" }],
            joined: [],
          },
        ],
      });
      const prices = priceList(packCatalogues, army);
      expect(
        problems,
        "block",
        blockGroups(
          packCatalogues,
          packList,
          army[1],
          prices.units[1],
          army,
          new Map(prices.units.map((price) => [price.unitKey, price])),
        )
          .filter((group) => group.label === "Special")
          .flatMap((group) => group.lines.map((line) => [line.kind, line.key])),
        [["joined", "joined-b"]],
      );
      return problems;
    },
  },
  {
    id: "LE-249",
    label:
      "each battle pack takes a leader of its own; one another character leads is off, with his name beneath (LB-271)",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = packSplit(
        [
          packAdd(6403, "c1"),
          packAdd(6403, "c2"),
          packAdd(6404, "d"),
          packAdd(6401, "p"),
        ],
        true,
      );
      army = lead(army, "c1", "a");
      expect(problems, "second Champion", packView(army, "c2"), [
        "Leads one of",
        [
          [
            "Blood Claw Pack",
            "First battle pack",
            "a",
            false,
            false,
            ["Wolf Guard Champion 1"],
          ],
          ["Blood Claw Pack", "Second battle pack", "b", false, true, null],
        ],
      ]);
      expect(problems, "led one refused", lead(army, "c2", "a"), army);
      army = lead(army, "c2", "b");
      expect(problems, "ties", tiesOf(army), [
        ["c1", { unitKey: "p", mode: "leads", half: "a" }],
        ["c2", { unitKey: "p", mode: "leads", half: "b" }],
        ["d", null],
        ["p", null],
      ]);
      expect(problems, "a third", packView(army, "d"), [
        "Leads one of",
        [
          [
            "Blood Claw Pack",
            "First battle pack",
            "a",
            false,
            false,
            ["Wolf Guard Champion 1"],
          ],
          [
            "Blood Claw Pack",
            "Second battle pack",
            "b",
            false,
            false,
            ["Wolf Guard Champion 2"],
          ],
        ],
      ]);
      expect(problems, "pack", packLinesOf(army, "p").packs, [
        {
          half: "a",
          label: "First battle pack",
          led: [{ key: "c1", name: "Wolf Guard Champion 1" }],
          joined: [],
        },
        {
          half: "b",
          label: "Second battle pack",
          led: [{ key: "c2", name: "Wolf Guard Champion 2" }],
          joined: [],
        },
      ]);
      return problems;
    },
  },
  {
    id: "LE-250",
    label:
      "a Champion leading a pack when it splits carries to the first battle pack, and a later step does not move him back (LB-269, the default)",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = lead([packAdd(6403, "c"), packAdd(6401, "p")], "c");
      expect(problems, "whole", tiesOf(army)[0], [
        "c",
        { unitKey: "p", mode: "leads" },
      ]);
      expect(problems, "whole line", packLinesOf(army, "c").joins, {
        verb: "Leading",
        target: { key: "p", name: "Blood Claw Pack" },
        label: null,
      });
      army = packSplit(army, true);
      expect(problems, "split", tiesOf(army)[0], [
        "c",
        { unitKey: "p", mode: "leads", half: "a" },
      ]);
      army = lead(leaveUnit(army, "c"), "c", "b");
      army = reconcileJoins(packCatalogues, packList, army);
      expect(problems, "moved and kept", tiesOf(army)[0], [
        "c",
        { unitKey: "p", mode: "leads", half: "b" },
      ]);
      return problems;
    },
  },
  {
    id: "LE-251",
    label:
      "on rejoining, the first battle pack's leader leads the whole pack and the second's loses his tie; a lone leader is kept whichever he led (LB-272)",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      const split = packSplit(
        [packAdd(6403, "c1"), packAdd(6404, "d"), packAdd(6401, "p")],
        true,
      );
      const both = lead(lead(split, "d", "b"), "c1", "a");
      const joined = packSplit(both, false);
      expect(problems, "two", tiesOf(joined), [
        ["c1", { unitKey: "p", mode: "leads" }],
        ["d", null],
        ["p", null],
      ]);
      expect(problems, "offered again", packView(joined, "d"), [
        null,
        [
          [
            "Blood Claw Pack",
            null,
            null,
            false,
            false,
            ["Wolf Guard Champion"],
          ],
        ],
      ]);
      expect(
        problems,
        "one on the second",
        tiesOf(packSplit(lead(split, "d", "b"), false)),
        [
          ["c1", null],
          ["d", { unitKey: "p", mode: "leads" }],
          ["p", null],
        ],
      );
      expect(problems, "the pack's line", packLinesOf(joined, "p"), {
        joins: null,
        joined: {
          label: null,
          led: [{ key: "c1", name: "Wolf Guard Champion" }],
          joined: [],
        },
      });
      return problems;
    },
  },
  {
    id: "LE-252",
    label:
      "a pack led whole offers its second battle pack to another leader once it splits (LB-271)",
    source: PACK_SOURCE,
    run: () => {
      const problems: string[] = [];
      let army = lead(
        [packAdd(6403, "c"), packAdd(6404, "d"), packAdd(6401, "p")],
        "c",
      );
      expect(problems, "whole", packView(army, "d"), [
        null,
        [
          [
            "Blood Claw Pack",
            null,
            null,
            false,
            false,
            ["Wolf Guard Champion"],
          ],
        ],
      ]);
      army = packSplit(army, true);
      expect(problems, "split", packView(army, "d"), [
        "Leads one of",
        [
          [
            "Blood Claw Pack",
            "First battle pack",
            "a",
            false,
            false,
            ["Wolf Guard Champion"],
          ],
          ["Blood Claw Pack", "Second battle pack", "b", false, true, null],
        ],
      ]);
      army = lead(army, "d", "b");
      expect(problems, "Durfast", packLinesOf(army, "p").packs?.[1], {
        half: "b",
        label: "Second battle pack",
        led: [{ key: "d", name: "Durfast of Mordrak" }],
        joined: [],
      });
      return problems;
    },
  },
];

const LEADER_SOURCE = "LB-273 with its Later, LB-274, BF-48";

const ridesWith = (id: number, entry_id: number, target_entry_id: number) => ({
  id,
  kind: "unit_composition",
  mode: "mounted_with",
  entry_id,
  target_entry_id,
  target_set_id: null,
  count: null,
});

const leaderCatalogues = new Map([
  [
    65,
    offerCatalogue(65, 651, {
      bands: [
        { id: 651, category: "Characters", position: 1 },
        { id: 652, category: "Squads", position: 2 },
        { id: 653, category: "Support", position: 3 },
      ],
      allowanceSetEntries: [
        { set_id: 1, army_list_entry_id: 6501 },
        { set_id: 1, army_list_entry_id: 6502 },
      ],
      vehicleCardEligibility: [],
      allies: [],
      entries: [
        rideEntry(6501, 652, 1, PER_ENTRY, 260),
        rideEntry(6502, 652, 2, PER_ENTRY, 300),
        rideEntry(6503, 651, 1, PER_ENTRY, 31),
        rideEntry(6504, 651, 2, PER_ENTRY, 90),
        rideEntry(6505, 653, 1, SEE_DATAFAX, null, {
          mount_scope: "characters_and_squads",
          requires_rider: true,
        }),
        rideEntry(6506, 653, 2, SEE_DATAFAX, null, {
          transport_scope: "characters",
        }),
      ],
      units: [
        unitRow(
          6501,
          "Blood Claw Pack",
          profiles([
            [65011, "Sergeant", 1, 1],
            [65012, "Blood Claw", 9, 9],
          ]),
          { unit_type_id: 2 },
        ),
        unitRow(
          6502,
          "Grey Hunter Pack",
          profiles([[6502, "Grey Hunter", 10, 10]]),
          { unit_type_id: 2 },
        ),
        unitRow(
          6503,
          "Wolf Guard Champion",
          profiles([[6503, "Wolf Guard Champion", 1, 1]]),
          { unit_type_id: 1 },
        ),
        unitRow(
          6504,
          "Durfast of Mordrak",
          profiles([[6504, "Durfast", 1, 1]]),
          {
            unit_type_id: 1,
            named_character: true,
          },
        ),
        rideVehicle(6505, "Bike", 20),
        rideVehicle(6506, "Rhino", 50),
      ],
      unitOptions: [
        offeredOption(6534, 6501, {
          note: "May split before the battle into two battle packs of five.",
          option_group: "special",
          whole_unit: true,
          quantity: 1,
        }),
        offeredOption(6535, 6501, {
          name: "Bikes",
          note: "May ride Bikes bought from Support.",
          option_group: "support",
          whole_unit: true,
          quantity: 1,
          per_half: true,
        }),
      ],
      requirements: [
        joinReq(1, "leads", 6503, null, 1),
        joinReq(2, "leads", 6504, null, 1),
        mountNeed(3, 6505, 6501),
        ridesWith(6, 6503, 6501),
        ridesWith(7, 6504, 6501),
        {
          id: 4,
          kind: "band_reassignment",
          mode: "rider",
          entry_id: null,
          unit_category_id: 653,
          target_category_id: 651,
        },
        {
          id: 5,
          kind: "band_reassignment",
          mode: "carried",
          entry_id: null,
          unit_category_id: 653,
          target_category_id: 651,
        },
      ],
    }),
  ],
]);

const leaderList = listOf({ armyListId: 65 });

const leaderAdd = (entryId: number, key: string) =>
  unitToAdd(leaderCatalogues, leaderList, entryId, undefined, key) as UnitTaken;

const leaderKeys = () => {
  let made = 0;
  return () => `bikes-${++made}`;
};

const footView = (army: UnitTaken[], key: string) => {
  const unit = army.find((each) => each.key === key) as UnitTaken;
  const offer = rideOffer(leaderCatalogues, leaderList, unit, army);
  return (
    offer && [
      offer.rides.map((ride) => [ride.name, ride.rideKey, ride.open]),
      offer.onFoot && [
        offer.onFoot.holder.name,
        offer.onFoot.battlePack,
        offer.onFoot.never,
      ],
    ]
  );
};

const leadUnit = (
  army: UnitTaken[],
  key: string,
  target: string,
  which: "a" | "b" | null = null,
) => joinUnit(leaderCatalogues, leaderList, army, key, target, which);

const leaderRide = (army: UnitTaken[], key: string, entryId: number) =>
  takeRide(
    leaderCatalogues,
    leaderList,
    army,
    key,
    entryId,
    `${key}-${entryId}`,
  );

const packBikes = (army: UnitTaken[], keys: () => string) =>
  takeMounts(leaderCatalogues, leaderList, army, "p", keys);

const packHalf = (
  army: UnitTaken[],
  which: "a" | "b",
  on: boolean,
  keys: () => string,
) => stepMountHalf(leaderCatalogues, leaderList, army, "p", which, on, keys);

const tiedRides = (army: UnitTaken[]) =>
  army
    .filter((unit) => (unit.mountFor ?? unit.transportFor) !== undefined)
    .map((unit) => [
      unit.key,
      unit.mountFor ?? unit.transportFor,
      unit.vehicles,
    ]);

const onFootBreaches = (army: UnitTaken[]) =>
  checkRequirements(leaderCatalogues, army, { hostListId: 65 })
    .filter((breach) => breach.kind === "leader_on_foot")
    .map((breach) => [breach.rows, breach.unitKeys]);

const leaderCases: ListEditorCase[] = [
  {
    id: "LE-253",
    label:
      "a leader's mount row is off with the unit named as its heading names it, and the transport stays open (LB-273, LB-273 · Later)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const alone = [leaderAdd(6503, "c"), leaderAdd(6501, "p")];
      expect(problems, "leading nothing", footView(alone, "c"), [
        [
          ["Bike", null, true],
          ["Rhino", null, true],
        ],
        null,
      ]);
      let army = leadUnit(alone, "c", "p");
      expect(problems, "on foot", footView(army, "c"), [
        [
          ["Bike", null, false],
          ["Rhino", null, true],
        ],
        ["Blood Claw Pack", null, false],
      ]);
      expect(problems, "Bike refused", leaderRide(army, "c", 6505), army);
      expect(problems, "Rhino taken", tiedRides(leaderRide(army, "c", 6506)), [
        ["c-6506", "c", 1],
      ]);
      army = [...army, leaderAdd(6501, "q")];
      expect(problems, "numbered", footView(army, "c")?.[1], [
        "Blood Claw Pack 1",
        null,
        false,
      ]);
      army = army.map((unit) =>
        unit.key === "p" ? withGivenName(unit, "Red Maw") : unit,
      );
      expect(problems, "given a name", footView(army, "c")?.[1], [
        "Red Maw",
        null,
        false,
      ]);
      const hunters = leadUnit(
        [leaderAdd(6503, "c"), leaderAdd(6502, "h")],
        "c",
        "h",
      );
      expect(problems, "a pack that cannot ride", footView(hunters, "c"), [
        [
          ["Bike", null, false],
          ["Rhino", null, true],
        ],
        ["Grey Hunter Pack", null, true],
      ]);
      return problems;
    },
  },
  {
    id: "LE-254",
    label:
      "the rows open when the pack takes its Bikes and no ride is added; the leader's Bike goes when the pack gives its own up (LB-273, LB-274)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = leaderKeys();
      let army = leadUnit(
        [leaderAdd(6503, "c"), leaderAdd(6501, "p")],
        "c",
        "p",
      );
      army = packBikes(army, keys);
      expect(problems, "no ride added", tiedRides(army), [
        ["bikes-1", "p", 10],
      ]);
      expect(problems, "open", footView(army, "c"), [
        [
          ["Bike", null, true],
          ["Rhino", null, true],
        ],
        null,
      ]);
      army = leaderRide(leaderRide(army, "c", 6505), "c", 6506);
      expect(problems, "riding", tiedRides(army), [
        ["c-6505", "c", 1],
        ["c-6506", "c", 1],
        ["bikes-1", "p", 10],
      ]);
      army = dropMounts(leaderCatalogues, leaderList, army, "p");
      expect(problems, "given up", tiedRides(army), [["c-6506", "c", 1]]);
      expect(problems, "tie kept", army[0].attachedTo, {
        unitKey: "p",
        mode: "leads",
      });
      return problems;
    },
  },
  {
    id: "LE-255",
    label:
      "a character who holds a Bike and then leads a unit on foot gives the Bike up and keeps the Rhino; one who leads nothing keeps both (LB-273)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const riding = leaderRide(
        leaderRide(
          [leaderAdd(6504, "d"), leaderAdd(6502, "h"), leaderAdd(6501, "p")],
          "d",
          6505,
        ),
        "d",
        6506,
      );
      expect(problems, "before", tiedRides(riding), [
        ["d-6505", "d", 1],
        ["d-6506", "d", 1],
      ]);
      expect(
        problems,
        "kept as it is",
        reconcileRides(leaderCatalogues, leaderList, riding),
        riding,
      );
      const joined = leadUnit(riding, "d", "h");
      expect(problems, "joined", tiedRides(joined), [["d-6506", "d", 1]]);
      const mounted = packBikes(riding, leaderKeys());
      expect(
        problems,
        "a riding pack",
        tiedRides(leadUnit(mounted, "d", "p")),
        [
          ["d-6505", "d", 1],
          ["d-6506", "d", 1],
          ["bikes-1", "p", 10],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-256",
    label:
      "on a split pack a leader follows the battle pack he leads, and the line names that battle pack (LB-273, LB-269)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = leaderKeys();
      const split = splitSquad(
        leaderCatalogues,
        leaderList,
        [leaderAdd(6503, "c"), leaderAdd(6504, "d"), leaderAdd(6501, "p")],
        "p",
        true,
      );
      let army = packHalf(
        leadUnit(leadUnit(split, "c", "p", "a"), "d", "p", "b"),
        "b",
        true,
        keys,
      );
      expect(problems, "bikes", tiedRides(army), [["bikes-1", "p", 5]]);
      expect(problems, "first battle pack", footView(army, "c"), [
        [
          ["Bike", null, false],
          ["Rhino", null, true],
        ],
        ["Blood Claw Pack", "first battle pack", false],
      ]);
      expect(problems, "second battle pack", footView(army, "d"), [
        [
          ["Bike", null, true],
          ["Rhino", null, true],
        ],
        null,
      ]);
      army = leaderRide(army, "d", 6505);
      const both = leaderRide(packHalf(army, "a", true, keys), "c", 6505);
      expect(problems, "both ride", tiedRides(both), [
        ["c-6505", "c", 1],
        ["d-6505", "d", 1],
        ["bikes-1", "p", 10],
      ]);
      expect(
        problems,
        "the first gives its Bikes up",
        tiedRides(packHalf(both, "a", false, keys)),
        [
          ["d-6505", "d", 1],
          ["bikes-1", "p", 5],
        ],
      );
      const last = packHalf(army, "b", false, keys);
      expect(problems, "the last gives its Bikes up", tiedRides(last), []);
      expect(problems, "on foot again", footView(last, "d")?.[1], [
        "Blood Claw Pack",
        "second battle pack",
        false,
      ]);
      return problems;
    },
  },
  {
    id: "LE-257",
    label:
      "rejoining a pack with one battle pack on Bikes takes the leader's Bike with them; splitting a riding pack keeps it (LB-273, LB-268, LB-272)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = leaderKeys();
      const whole = leaderRide(
        packBikes(
          leadUnit([leaderAdd(6503, "c"), leaderAdd(6501, "p")], "c", "p"),
          keys,
        ),
        "c",
        6505,
      );
      const split = splitSquad(leaderCatalogues, leaderList, whole, "p", true);
      expect(problems, "split", tiedRides(split), [
        ["c-6505", "c", 1],
        ["bikes-1", "p", 10],
      ]);
      expect(problems, "carried to the first", split[0].attachedTo, {
        unitKey: "p",
        mode: "leads",
        half: "a",
      });
      const half = packHalf(split, "b", false, keys);
      expect(problems, "one battle pack rides", tiedRides(half), [
        ["c-6505", "c", 1],
        ["bikes-1", "p", 5],
      ]);
      const joined = splitSquad(leaderCatalogues, leaderList, half, "p", false);
      expect(problems, "rejoined", tiedRides(joined), []);
      expect(problems, "still leading", joined[0].attachedTo, {
        unitKey: "p",
        mode: "leads",
      });
      expect(problems, "on foot", footView(joined, "c")?.[1], [
        "Blood Claw Pack",
        null,
        false,
      ]);
      return problems;
    },
  },
  {
    id: "LE-258",
    label:
      "a leader under a mounted_with row who is on foot while his unit or battle pack rides is reported on both units (LB-274)",
    source: LEADER_SOURCE,
    run: () => {
      const problems: string[] = [];
      const keys = leaderKeys();
      const row = (id: number) => [{ table: "army_list_requirements", id }];
      const foot = leadUnit(
        [leaderAdd(6503, "c"), leaderAdd(6504, "d"), leaderAdd(6501, "p")],
        "c",
        "p",
      );
      expect(problems, "all on foot", onFootBreaches(foot), []);
      const riding = packBikes(foot, keys);
      expect(problems, "the pack rides", onFootBreaches(riding), [
        [row(6), ["c", "p"]],
      ]);
      expect(
        problems,
        "the leader rides",
        onFootBreaches(leaderRide(riding, "c", 6505)),
        [],
      );
      const split = packHalf(
        leadUnit(
          splitSquad(leaderCatalogues, leaderList, riding, "p", true),
          "d",
          "p",
          "b",
        ),
        "a",
        false,
        keys,
      );
      expect(problems, "bikes", tiedRides(split), [["bikes-1", "p", 5]]);
      expect(problems, "the second battle pack rides", onFootBreaches(split), [
        [row(7), ["d", "p"]],
      ]);
      return problems;
    },
  },
];

const CLAN_SOURCE = "LB-281, LB-282, LB-283, BF-25, BF-52";

const SNAKEBITES = 1;
const GOFFS = 2;
const DEATHSKULLS = 3;
const BAD_MOONS = 4;
const TALLARN = 5;
const VALHALLAN = 6;

const clanEntry = (
  id: number,
  band: number,
  position: number,
  points: number,
  rest: object = {},
) =>
  rideEntry(id, band, position, band === 663 ? PER_MODEL : PER_ENTRY, points, {
    affiliation_id: null,
    affiliation_label: null,
    ...rest,
  });

const boar = { mount_scope: "characters_and_squads", requires_rider: true };

const clanCatalogues = new Map([
  [
    66,
    sectionCatalogue(66, 661, {
      bands: [
        { id: 661, category: "Characters", position: 1 },
        { id: 662, category: "Squads", position: 2 },
        { id: 663, category: "Support", position: 3 },
      ],
      affiliations: [
        { id: SNAKEBITES, name: "Snakebites", label: "clan", position: 1 },
        { id: GOFFS, name: "Goffs", label: "clan", position: 2 },
        { id: DEATHSKULLS, name: "Deathskulls", label: "clan", position: 3 },
        { id: BAD_MOONS, name: "Bad Moons", label: "clan", position: 4 },
        { id: TALLARN, name: "Tallarn", label: "regiment", position: 5 },
        { id: VALHALLAN, name: "Valhallan", label: "regiment", position: 6 },
      ],
      allowanceSetEntries: [
        { set_id: 1, army_list_entry_id: 6605 },
        { set_id: 1, army_list_entry_id: 6606 },
        { set_id: 1, army_list_entry_id: 6611 },
      ],
      vehicleCardEligibility: [],
      allies: [],
      entries: [
        clanEntry(6601, 661, 1, 80, { affiliation_label: "clan" }),
        clanEntry(6602, 661, 2, 150, { affiliation_id: GOFFS }),
        clanEntry(6603, 661, 3, 60, { affiliation_id: SNAKEBITES }),
        clanEntry(6604, 661, 4, 20),
        clanEntry(6605, 662, 1, 100, { affiliation_label: "clan" }),
        clanEntry(6606, 662, 2, 50, { affiliation_id: SNAKEBITES }),
        clanEntry(6607, 662, 3, 50, { affiliation_id: DEATHSKULLS }),
        clanEntry(6608, 663, 1, 6, { ...boar, affiliation_id: SNAKEBITES }),
        clanEntry(6609, 663, 2, 15, { ...boar, affiliation_id: SNAKEBITES }),
        clanEntry(6610, 662, 4, 70, { affiliation_label: "regiment" }),
        clanEntry(6611, 662, 5, 50),
      ],
      units: [
        unitRow(6601, "Warboss", profiles([[6601, "Warboss", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(6602, "Warlord", profiles([[6602, "Warlord", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(6603, "Runtmaster", profiles([[6603, "Runtmaster", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(6604, "Nob", profiles([[6604, "Nob", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(6605, "Nobz Mob", profiles([[6605, "Nob", 5, 5]]), {
          unit_type_id: 2,
        }),
        unitRow(6606, "Snakebite Mob", profiles([[6606, "Boy", 5, 5]]), {
          unit_type_id: 2,
        }),
        unitRow(6607, "Deathskulls Mob", profiles([[6607, "Boy", 5, 5]]), {
          unit_type_id: 2,
        }),
        unitRow(6608, "Warboar", profiles([[6608, "Warboar", 1, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(6609, "Cyboar", profiles([[6609, "Cyboar", 1, 20]]), {
          unit_type_id: 2,
        }),
        unitRow(6610, "Command", profiles([[6610, "Officer", 1, 1]]), {
          unit_type_id: 2,
        }),
        unitRow(6611, "Plain Mob", profiles([[6611, "Boy", 5, 5]]), {
          unit_type_id: 2,
        }),
      ],
      weapons: [
        { id: 6681, name: "Heavy Bolter" },
        { id: 6682, name: "Kustom Kombi-Weapon" },
      ],
      sections: [sectionRow(668, "Heavy Weapons", "unit", 1)],
      items: [
        sectionItem(66801, 668, 15, { weapon_id: 6681 }),
        sectionItem(66802, 668, 30, {
          weapon_id: 6682,
          affiliation_id: DEATHSKULLS,
          restriction: "Deathskulls only",
        }),
      ],
      unitOptions: [
        offeredOption(6651, 6605, { whole_unit: true, ...opening(668) }),
        offeredOption(6652, 6605, {
          whole_unit: true,
          affiliation_id: BAD_MOONS,
          restriction: "Bad Moons Nobz only.",
        }),
        {
          ...mountOptionRow(6653, 6605, "Warboars or Cyboars"),
          affiliation_id: SNAKEBITES,
          restriction: "Snakebite Nobz only.",
        },
        mountOptionRow(6654, 6606, "Warboars or Cyboars"),
        offeredOption(6655, 6606, { whole_unit: true, ...opening(668) }),
        offeredOption(6656, 6607, { whole_unit: true, ...opening(668) }),
        offeredOption(6657, 6610, {
          option_group: "special",
          whole_unit: true,
          alternative: 1,
          affiliation_id: TALLARN,
        }),
        offeredOption(6658, 6610, {
          option_group: "special",
          whole_unit: true,
          alternative: 1,
          affiliation_id: VALHALLAN,
        }),
        offeredOption(6659, 6611, { whole_unit: true, ...opening(668) }),
      ],
      entryOptions: [
        optionPrice(1, 6605, 6652, 10, PER_ENTRY),
        optionPrice(2, 6610, 6657, 5, PER_ENTRY),
        optionPrice(3, 6610, 6658, 5, PER_ENTRY),
      ],
      requirements: [
        {
          id: 1,
          kind: "band_reassignment",
          mode: "rider",
          entry_id: null,
          unit_category_id: 663,
          target_category_id: 661,
        },
        mountNeed(2, 6608, 6605),
        mountNeed(3, 6608, 6606),
        mountNeed(4, 6609, 6605),
        mountNeed(5, 6609, 6606),
        joinReq(6, "leads", 6604, null, 1),
      ],
    }),
  ],
]);

const clanList = listOf({ armyListId: 66 });

const clanAdd = (entryId: number, key: string) =>
  unitToAdd(clanCatalogues, clanList, entryId, undefined, key) as UnitTaken;

const clanSettle = (army: UnitTaken[]) =>
  reconcileAffiliations(clanCatalogues, army);

const clanChange = (
  army: UnitTaken[],
  key: string,
  next: (unit: UnitTaken) => UnitTaken,
) => clanSettle(army.map((unit) => (unit.key === key ? next(unit) : unit)));

const clanRide = (army: UnitTaken[], key: string, entryId: number) =>
  clanSettle(
    takeRide(clanCatalogues, clanList, army, key, entryId, `${key}-ride`),
  );

const clanRides = (army: UnitTaken[], key: string) =>
  rideOffer(
    clanCatalogues,
    clanList,
    army.find((unit) => unit.key === key) as UnitTaken,
    army,
  )?.rides.map((ride) => [ride.name, ride.open, ride.remark]) ?? null;

const clanPanel = (unit: UnitTaken) =>
  optionPanel(clanCatalogues, unit)?.groups.flatMap((group) =>
    group.options.map((offered) => [
      offered.id,
      offered.taken,
      offered.open,
      offered.option.restriction,
      offered.sections.flatMap((section) =>
        section.items.map((item) => [
          item.name,
          item.taken,
          item.open,
          item.item.restriction,
        ]),
      ),
    ]),
  );

const clanMounts = (army: UnitTaken[], key: string) => {
  const offer = mountOffer(
    clanCatalogues,
    clanList,
    army.find((unit) => unit.key === key) as UnitTaken,
    army,
    new Map(),
  );
  return offer && [offer.taken, offer.open, offer.option.restriction];
};

const clanKeys = () => {
  let made = 0;
  return () => `boars-${++made}`;
};

const clanOf = (army: UnitTaken[], key: string) =>
  army.find((unit) => unit.key === key)?.affiliationId ?? null;

const KOMBI = slot(66802, 6651);

const clanCases: ListEditorCase[] = [
  {
    id: "LE-259",
    label:
      "a labelled character is offered the boars with their condition as the remark, holds the clan while he holds one and none again when he gives it up (LB-281, LB-282, LB-283)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const boss = clanAdd(6601, "boss");
      expect(problems, "offer", clanRides([boss], "boss"), [
        ["Warboar", true, "Snakebites only"],
        ["Cyboar", true, "Snakebites only"],
      ]);
      expect(problems, "no clan", clanOf([boss], "boss"), null);
      const riding = clanRide([boss], "boss", 6608);
      expect(problems, "riding", clanOf(riding, "boss"), SNAKEBITES);
      expect(
        problems,
        "the boar holds none",
        clanOf(riding, "boss-ride"),
        null,
      );
      const saved = toSaveDocument(
        clanList,
        riding,
        [],
        priceList(clanCatalogues, riding),
        clanCatalogues,
        () => "",
      ).units.map((unit) => unit.affiliation_id);
      expect(problems, "saved", saved, [SNAKEBITES, null]);
      const down = clanSettle(dropRide(clanCatalogues, riding, "boss-ride"));
      expect(problems, "given up", down, [boss]);
      expect(problems, "settled", clanSettle([boss])[0] === boss, true);
      return problems;
    },
  },
  {
    id: "LE-260",
    label:
      "a character whose entry fixes another clan is offered no boar, and one whose entry fixes Snakebites is, and holds no value of his own (LB-282, the default; BF-52)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = clanAdd(6602, "lord");
      expect(problems, "Goffs", clanRides([lord], "lord"), null);
      const runt = clanAdd(6603, "runt");
      expect(problems, "Snakebites", clanRides([runt], "runt"), [
        ["Warboar", true, "Snakebites only"],
        ["Cyboar", true, "Snakebites only"],
      ]);
      const riding = clanRide([runt], "runt", 6609);
      expect(problems, "rides", riding.length, 2);
      expect(problems, "fixed, not held", clanOf(riding, "runt"), null);
      return problems;
    },
  },
  {
    id: "LE-261",
    label:
      "a character with no clan of his own is offered the boars only while he leads a Snakebite mob (BF-52, LB-273)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const nob = clanAdd(6604, "nob");
      const snakes = clanAdd(6606, "snakes");
      const plain = clanAdd(6611, "plain");
      const army = [nob, snakes, plain];
      expect(problems, "alone", clanRides(army, "nob"), null);
      const lead = (target: string) =>
        joinUnit(clanCatalogues, clanList, army, "nob", target, null);
      expect(
        problems,
        "leading no clan",
        clanRides(lead("plain"), "nob"),
        null,
      );
      const riding = takeMounts(
        clanCatalogues,
        clanList,
        lead("snakes"),
        "snakes",
        clanKeys(),
      );
      expect(problems, "leading Snakebites", clanRides(riding, "nob"), [
        ["Warboar", true, "Snakebites only"],
        ["Cyboar", true, "Snakebites only"],
      ]);
      expect(problems, "holds none", clanOf(clanSettle(riding), "nob"), null);
      return problems;
    },
  },
  {
    id: "LE-262",
    label:
      "a mob that may hold a clan is offered every gated thing, each with its condition; one whose entry fixes another clan, or that holds no label, is not offered the gated item (LB-281, LB-282)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const nobz = clanAdd(6605, "nobz");
      expect(problems, "Nobz Mob", clanPanel(nobz), [
        [
          6651,
          false,
          false,
          null,
          [
            ["Heavy Bolter", false, true, null],
            ["Kustom Kombi-Weapon", false, true, "Deathskulls only"],
          ],
        ],
        [6652, false, true, "Bad Moons Nobz only.", []],
      ]);
      expect(problems, "its mounts", clanMounts([nobz], "nobz"), [
        false,
        true,
        "Snakebite Nobz only.",
      ]);
      const items = (entryId: number) =>
        clanPanel(clanAdd(entryId, "mob"))?.flatMap((row) =>
          (row[4] as unknown[][]).map((item) => item[0]),
        );
      expect(problems, "Snakebite Mob", items(6606), ["Heavy Bolter"]);
      expect(problems, "Deathskulls Mob", items(6607), [
        "Heavy Bolter",
        "Kustom Kombi-Weapon",
      ]);
      expect(problems, "Plain Mob", items(6611), ["Heavy Bolter"]);
      const skulls = takeItem(
        clanCatalogues,
        clanAdd(6607, "skulls"),
        slot(66802, 6656),
      );
      expect(problems, "fixed takes it", skulls.items.length, 1);
      expect(
        problems,
        "fixed holds none",
        clanOf(clanSettle([skulls]), "skulls"),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-263",
    label:
      "a mob that takes one clan's thing holds that clan, and the rows that turn on another are off until it gives the thing up (LB-282)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const nobz = clanAdd(6605, "nobz");
      const moons = clanChange([nobz], "nobz", (unit) =>
        takeOption(clanCatalogues, unit, 6652),
      );
      expect(problems, "Bad Moons", clanOf(moons, "nobz"), BAD_MOONS);
      expect(problems, "panel", clanPanel(moons[0]), [
        [
          6651,
          false,
          false,
          null,
          [
            ["Heavy Bolter", false, true, null],
            ["Kustom Kombi-Weapon", false, false, "Deathskulls only"],
          ],
        ],
        [6652, true, false, "Bad Moons Nobz only.", []],
      ]);
      expect(problems, "mounts off", clanMounts(moons, "nobz"), [
        false,
        false,
        "Snakebite Nobz only.",
      ]);
      expect(
        problems,
        "item refused",
        takeItem(clanCatalogues, moons[0], KOMBI) === moons[0],
        true,
      );
      expect(
        problems,
        "mounts refused",
        takeMounts(clanCatalogues, clanList, moons, "nobz", clanKeys()) ===
          moons,
        true,
      );
      expect(
        problems,
        "the plain item stays open",
        takeItem(clanCatalogues, moons[0], slot(66801, 6651)).items.length,
        1,
      );
      const back = clanChange(moons, "nobz", (unit) =>
        removeOption(unit, 6652),
      );
      expect(problems, "given up", clanOf(back, "nobz"), null);
      expect(problems, "open again", clanMounts(back, "nobz"), [
        false,
        true,
        "Snakebite Nobz only.",
      ]);
      const skulls = clanChange(back, "nobz", (unit) =>
        takeItem(clanCatalogues, unit, KOMBI),
      );
      expect(problems, "Deathskulls", clanOf(skulls, "nobz"), DEATHSKULLS);
      expect(
        problems,
        "option refused",
        takeOption(clanCatalogues, skulls[0], 6652) === skulls[0],
        true,
      );
      const snakes = clanSettle(
        takeMounts(clanCatalogues, clanList, back, "nobz", clanKeys()),
      );
      expect(problems, "Snakebites", clanOf(snakes, "nobz"), SNAKEBITES);
      expect(problems, "riding", clanMounts(snakes, "nobz"), [
        true,
        true,
        "Snakebite Nobz only.",
      ]);
      expect(
        problems,
        "both off",
        clanPanel(snakes[0])?.map((row) => [
          row[0],
          row[2],
          (row[4] as unknown[][]).map((item) => item[2]),
        ]),
        [
          [6651, false, [true, false]],
          [6652, false, []],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-264",
    label:
      "two alternatives that each carry an affiliation stand as alternatives: taking the second gives the first up and the unit holds the second (LB-282, the default)",
    source: CLAN_SOURCE,
    run: () => {
      const problems: string[] = [];
      const command = clanAdd(6610, "hq");
      const first = clanChange([command], "hq", (unit) =>
        takeOption(clanCatalogues, unit, 6657),
      );
      expect(problems, "first", clanOf(first, "hq"), TALLARN);
      expect(
        problems,
        "both open",
        clanPanel(first[0])?.map((row) => [row[0], row[1], row[2]]),
        [
          [6657, true, false],
          [6658, false, true],
        ],
      );
      const second = clanChange(first, "hq", (unit) =>
        takeOption(clanCatalogues, unit, 6658),
      );
      expect(problems, "options", second[0].options, [{ unitOptionId: 6658 }]);
      expect(problems, "second", clanOf(second, "hq"), VALHALLAN);
      expect(problems, "fits", fitsCatalogue(clanCatalogues, second), true);
      return problems;
    },
  },
];

const officerCatalogues = new Map(
  [...cardCatalogues].map(([id, catalogue]) => [
    id,
    {
      ...catalogue,
      units: catalogue.units.map((unit) => ({
        ...unit,
        unit_profiles: unit.unit_profiles.map((profile) =>
          profile.id === 9 ? { ...profile, wargear_cards_max: 2 } : profile,
        ),
      })),
    } as unknown as Catalogue,
  ]),
);

const officerCases: ListEditorCase[] = [
  {
    id: "LE-265",
    label:
      "a model with a card limit of its own that is upgraded to another unit's profile gives up its card group and its cards; only the new model's group is offered",
    source: "LB-208, the default of 8 December on a card no longer offered",
    run: () => {
      const problems: string[] = [];
      const list = cardList(5);
      const groups = (unit: UnitTaken) =>
        cardOffer(officerCatalogues, list, unit).map((group) => [
          group.profileId,
          group.label,
          group.limit,
        ]);
      const squad = unitToAdd(
        officerCatalogues,
        list,
        11,
        undefined,
        "squad",
      ) as UnitTaken;
      expect(problems, "before", groups(squad), [[9, "Wargear cards", 2]]);
      const cardId = cardOffer(officerCatalogues, list, squad)[0].decks[0]
        .cards[0].cardId;
      const holding = stepCard(officerCatalogues, list, squad, 9, cardId, 1);
      expect(
        problems,
        "holding",
        (holding.wargearCards ?? []).map((taken) => taken.profileId),
        [9],
      );
      const upgraded = reconcileCards(
        officerCatalogues,
        list,
        takeOption(officerCatalogues, holding, 22),
      );
      expect(problems, "after", groups(upgraded), [[12, "Wargear cards", 1]]);
      expect(problems, "the old model's card", upgraded.wargearCards ?? [], []);
      const back = reconcileCards(
        officerCatalogues,
        list,
        removeOption(upgraded, 22),
      );
      expect(problems, "given up", groups(back), [[9, "Wargear cards", 2]]);
      return problems;
    },
  },
];

const COMMAND_SOURCE = "LB-285, LB-286 with its Later, LB-287, LB-288";

const led = (rows: Parameters<typeof profiles>[0], ld: string) =>
  profiles(rows).map((profile) => ({ ...profile, ld }));

const commandRow = (
  id: number,
  entry_id: number,
  count: number,
  mode: "must" | "may",
) => ({
  id,
  kind: "commander",
  mode,
  entry_id,
  count,
  variant_id: null,
  under_variant: false,
});

const commandCatalogues = new Map([
  [
    67,
    offerCatalogue(67, 671, {
      bands: [
        { id: 671, category: "Characters", position: 1 },
        { id: 672, category: "Squads", position: 2 },
      ],
      allies: [],
      entries: [
        rideEntry(6701, 671, 1, PER_ENTRY, 120),
        rideEntry(6702, 671, 2, PER_ENTRY, 200),
        rideEntry(6703, 671, 3, PER_ENTRY, 180),
        rideEntry(6704, 671, 4, PER_ENTRY, 40),
        rideEntry(6705, 671, 5, PER_ENTRY, 31),
        rideEntry(6706, 671, 6, PER_ENTRY, 90),
        rideEntry(6707, 671, 7, PER_ENTRY, 4),
      ],
      units: [
        unitRow(6701, "Wolf Lord", led([[6701, "Wolf Lord", 1, 1]], "10"), {
          unit_type_id: 1,
        }),
        unitRow(
          6702,
          "Ragnar Blackmane",
          led([[6702, "Ragnar Blackmane", 1, 1]], "10"),
          { unit_type_id: 1, named_character: true },
        ),
        unitRow(
          6703,
          "Kyrl Grimblood",
          led([[6703, "Kyrl Grimblood", 1, 1]], "10"),
          { unit_type_id: 1, named_character: true },
        ),
        unitRow(6704, "Iron Priest", led([[6704, "Iron Priest", 1, 1]], "9"), {
          unit_type_id: 1,
        }),
        unitRow(
          6705,
          "Wolf Guard Champion",
          led([[6705, "Wolf Guard Champion", 1, 1]], "9"),
          { unit_type_id: 1 },
        ),
        unitRow(
          6706,
          "Durfast of Mordrak",
          led([[6706, "Durfast", 1, 1]], "10"),
          { unit_type_id: 1, named_character: true },
        ),
        unitRow(6707, "Rocket Boyz", led([[6707, "Rocket Boy", 1, 10]], "10"), {
          unit_type_id: 1,
        }),
      ],
      requirements: [
        commandRow(1, 6701, 0, "must"),
        commandRow(2, 6702, 1, "may"),
        commandRow(3, 6703, 1, "may"),
      ],
    }),
  ],
]);

const commandList = listOf({ armyListId: 67, includeWhiteDwarf: false });

const commandAdd = (entryId: number, key: string) =>
  unitToAdd(
    commandCatalogues,
    commandList,
    entryId,
    undefined,
    key,
  ) as UnitTaken;

const commanderOf = (army: UnitTaken[], commander: string | null) =>
  reconcileCommander(commandCatalogues, commandList, army, commander);

const commandRows = (army: UnitTaken[], commander: string | null) =>
  army.map((unit) => {
    const offer = commanderOffer(
      commandCatalogues,
      commandList,
      unit,
      army,
      commander,
    );
    return offer ? `${offer.name} ${offer.taken ? "taken" : "open"}` : null;
  });

const commandLines = (
  army: UnitTaken[],
  key: string,
  commander: string | null,
) =>
  blockGroups(
    commandCatalogues,
    commandList,
    army.find((unit) => unit.key === key) as UnitTaken,
    undefined,
    army,
    new Map(),
    commander,
  ).map((group) => [
    group.label,
    group.lines.map((line) => (line.kind === "plain" ? line.label : line.kind)),
  ]);

const commandBar = (army: UnitTaken[]) =>
  summaryLine(commandList, priceList(commandCatalogues, army), []);

const commanding = (army: UnitTaken[], commander: string | null) =>
  commanderLine(commandCatalogues, commandList, army, commander);

const commandCases: ListEditorCase[] = [
  {
    id: "LE-266",
    label:
      "where one unit can command it is named without asking, has no row, and its block alone carries the line (LB-285, LB-287)",
    source: COMMAND_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = [commandAdd(6701, "lord"), commandAdd(6704, "priest")];
      expect(problems, "named", commanderOf(army, null), "lord");
      expect(problems, "rows", commandRows(army, "lord"), [null, null]);
      expect(
        problems,
        "the commander's block",
        commandLines(army, "lord", "lord"),
        [["Special", ["Commands the army."]]],
      );
      expect(
        problems,
        "another block",
        commandLines(army, "priest", "lord"),
        [],
      );
      expect(problems, "the bar", commandBar(army), "160 of 600 points");
      return problems;
    },
  },
  {
    id: "LE-267",
    label:
      "where several can command none is named, the commander's line says so and the bar does not, every row is live and a second row's press moves the nomination (LB-285, LB-287, LB-287 · Later (2))",
    source: COMMAND_SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = [commandAdd(6702, "ragnar"), commandAdd(6703, "kyrl")];
      expect(problems, "named", commanderOf(army, null), null);
      expect(problems, "the bar", commandBar(army), "380 of 600 points");
      expect(problems, "the commander's line", commanding(army, null), {
        holder: null,
      });
      expect(problems, "rows", commandRows(army, null), [
        "Ragnar Blackmane open",
        "Kyrl Grimblood open",
      ]);
      expect(
        problems,
        "a nomination kept",
        commanderOf(army, "ragnar"),
        "ragnar",
      );
      expect(problems, "rows, Ragnar commanding", commandRows(army, "ragnar"), [
        "Ragnar Blackmane taken",
        "Kyrl Grimblood open",
      ]);
      expect(
        problems,
        "the nomination moved",
        commanderOf(army, "kyrl"),
        "kyrl",
      );
      expect(
        problems,
        "the commander's line, nominated",
        commanding(army, "kyrl"),
        { holder: { key: "kyrl", name: "Kyrl Grimblood" } },
      );
      return problems;
    },
  },
  {
    id: "LE-268",
    label:
      "a nomination the army no longer allows is cleared, the one unit left is named, and none is named again where several are left (LB-285, LB-286 · Later)",
    source: COMMAND_SOURCE,
    run: () => {
      const problems: string[] = [];
      const level = [commandAdd(6704, "priest"), commandAdd(6705, "champion")];
      expect(problems, "level at 9", commandRows(level, "champion"), [
        "Iron Priest open",
        "Wolf Guard Champion taken",
      ]);
      const outranked = [...level, commandAdd(6706, "durfast")];
      expect(
        problems,
        "outranked",
        commanderOf(outranked, "champion"),
        "durfast",
      );
      expect(problems, "no rows", commandRows(outranked, "durfast"), [
        null,
        null,
        null,
      ]);
      expect(problems, "removed", commanderOf(level, "durfast"), null);
      expect(
        problems,
        "a unit gone",
        commanderOf([level[0]], "champion"),
        "priest",
      );
      expect(problems, "no units", commanderOf([], "priest"), null);
      return problems;
    },
  },
  {
    id: "LE-269",
    label:
      "a Character unit with no profile of exactly one model cannot command, and a list's row is read before Leadership (LB-288, LB-286 · Later)",
    source: COMMAND_SOURCE,
    run: () => {
      const problems: string[] = [];
      const boyz = [commandAdd(6707, "boyz"), commandAdd(6704, "priest")];
      expect(problems, "the priest", commanderOf(boyz, null), "priest");
      expect(problems, "not the boyz", commanderOf(boyz, "boyz"), "priest");
      expect(problems, "boyz alone", commanderOf([boyz[0]], null), null);
      expect(
        problems,
        "the bar, nobody to command",
        commandBar([boyz[0]]),
        "4 of 600 points",
      );
      const rows = [
        commandAdd(6701, "lord"),
        commandAdd(6702, "ragnar"),
        commandAdd(6706, "durfast"),
      ];
      expect(problems, "by the rows", commandRows(rows, null), [
        "Wolf Lord open",
        "Ragnar Blackmane open",
        null,
      ]);
      return problems;
    },
  },
];

const commanderCases: ListEditorCase[] = [
  {
    id: "LE-331",
    label:
      "the commander's line: the one unit that can command, or the one nominated, by its key and the name the page shows; none nominated where two can command and none is named; nothing where no unit can command; and the points line says nothing of a commander in any of them",
    source: "LB-287 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const one = [commandAdd(6701, "lord"), commandAdd(6704, "priest")];
      expect(problems, "one can command", commanding(one, "lord"), {
        holder: { key: "lord", name: "Wolf Lord" },
      });
      expect(problems, "one, none handed over", commanding(one, null), {
        holder: { key: "lord", name: "Wolf Lord" },
      });
      const two = [commandAdd(6702, "ragnar"), commandAdd(6703, "kyrl")];
      expect(problems, "two, none named", commanding(two, null), {
        holder: null,
      });
      expect(problems, "two, one named", commanding(two, "ragnar"), {
        holder: { key: "ragnar", name: "Ragnar Blackmane" },
      });
      expect(
        problems,
        "two, a unit named that cannot command",
        commanding([...two, commandAdd(6707, "boyz")], "boyz"),
        { holder: null },
      );
      const none = [commandAdd(6707, "boyz")];
      expect(problems, "none can command", commanding(none, null), null);
      expect(problems, "no units", commanding([], null), null);
      const named = [{ ...one[0], givenName: "Old Greymane" }, one[1]];
      expect(problems, "a given name", commanding(named, "lord"), {
        holder: { key: "lord", name: "Old Greymane" },
      });
      const twins = [commandAdd(6704, "first"), commandAdd(6704, "second")];
      expect(problems, "one of two of a name", commanding(twins, "second"), {
        holder: { key: "second", name: "Iron Priest 2" },
      });
      expect(
        problems,
        "the points line",
        [one, two, none, named, twins].map(commandBar),
        [
          "160 of 600 points",
          "380 of 600 points",
          "4 of 600 points",
          "160 of 600 points",
          "80 of 600 points",
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-332",
    label:
      "a chooser flattens to its army lists in the picker's order: the host's allies, faction by faction and list by list, then the other army lists the same way",
    source: "LB-305 · Later",
    run: () => {
      const problems: string[] = [];
      const offered = (id: number, allyId: number | null) => ({
        id,
        name: `List ${id}`,
        published: null,
        allyId,
      });
      expect(
        problems,
        "the order",
        chooserOrder({
          named: [
            { name: "Marines", lists: [offered(9, 52), offered(3, 52)] },
            { name: "Wolves", lists: [offered(4, 52)] },
          ],
          other: [
            { name: "Agents", lists: [offered(8, null)] },
            { name: "Eldar", lists: [offered(12, null), offered(5, null)] },
          ],
        }),
        [9, 3, 4, 8, 12, 5],
      );
      expect(
        problems,
        "nothing offered",
        chooserOrder({ named: [], other: [] }),
        [],
      );
      return problems;
    },
  },
];

const SNAPSHOT_SOURCE =
  "code brief: five small faults in the list builder, 27 December 2026";

const snapshotNames = (
  from: Parameters<typeof toSaveDocument>[4],
  unit: UnitTaken,
  kind: string,
) =>
  toSaveDocument(
    listOf({ armyListId: unit.listId }),
    [unit],
    [],
    priceList(from, [unit]),
    from,
    (ref) => choiceName(from, ref),
  )
    .choices.filter((choice) => choice.kind === kind)
    .map((choice) => choice.snapshot.name);

const detailsCases: ListEditorCase[] = [
  {
    id: "LE-299",
    label:
      "a list's name is applied without the spaces at its ends and its points limit as a whole number of 1 or more; any other value leaves what the list had",
    source: "LB-302",
    run: () => {
      const problems: string[] = [];
      const held = {
        name: "Cadian 600",
        pointsLimit: 600,
        includeWhiteDwarf: true,
        includeCitadelJournal: false,
        mode: "free" as const,
      };
      const applied = (typed: Parameters<typeof withListDetails>[1]) =>
        withListDetails(held, typed);
      expect(
        problems,
        "padded name",
        applied({ name: "  Test 9 " }).name,
        "Test 9",
      );
      expect(problems, "empty name", applied({ name: "" }) === held, true);
      expect(
        problems,
        "name of spaces",
        applied({ name: "   " }) === held,
        true,
      );
      expect(
        problems,
        "the same name",
        applied({ name: "Cadian 600 " }) === held,
        true,
      );
      expect(
        problems,
        "limit of 0",
        applied({ pointsLimit: "0" }) === held,
        true,
      );
      expect(
        problems,
        "a fraction",
        applied({ pointsLimit: "1500.5" }) === held,
        true,
      );
      expect(
        problems,
        "below 0",
        applied({ pointsLimit: "-5" }) === held,
        true,
      );
      expect(problems, "no limit", applied({ pointsLimit: "" }) === held, true);
      expect(
        problems,
        "not a number",
        applied({ pointsLimit: "lots" }) === held,
        true,
      );
      expect(problems, "a good limit", applied({ pointsLimit: "1500" }), {
        ...held,
        pointsLimit: 1500,
      });
      expect(
        problems,
        "a limit of 1",
        applied({ pointsLimit: "1" }).pointsLimit,
        1,
      );
      expect(
        problems,
        "magazines",
        applied({ includeWhiteDwarf: false, includeCitadelJournal: true }),
        { ...held, includeWhiteDwarf: false, includeCitadelJournal: true },
      );
      expect(
        problems,
        "together",
        applied({ name: " Test 9", pointsLimit: "0" }),
        { ...held, name: "Test 9" },
      );
      return problems;
    },
  },
];

const OTHER_LIST_SOURCE =
  "code brief: step 9, part 1, units from another army list, 28 December 2026";

const otherCatalogues = new Map([
  [
    201,
    offerCatalogue(201, 2010, {
      entries: [entry(2011, 2010, 1, PER_ENTRY, 50)],
      units: [
        unitRow(2011, "Rhino", profiles([[20111, "Rhino", 1, 1]]), {
          unit_type_id: 3,
        }),
      ],
    }),
  ],
  [
    202,
    offerCatalogue(202, 0, {
      bands: [
        { id: 2023, category: "Support", position: 3 },
        { id: 2024, category: "Auxilia", position: 4 },
        { id: 2021, category: "Characters", position: 1 },
        { id: 2022, category: "Squads", position: 2 },
      ],
      entries: [
        entry(2101, 2021, 1, PER_ENTRY, 90, {
          allowance_min: 1,
          allowance_max: 1,
        }),
        entry(2102, 2022, 1, PER_ENTRY, 120, { allowed_as_ally: false }),
        entry(2103, 2023, 2, PER_ENTRY, 40, { allowance_max: 3 }),
        entry(2104, 2023, 1, PER_ENTRY, 25, {
          allowance_min: 2,
          allowance_max: 4,
        }),
        entry(2105, 2023, 3, PER_ENTRY, 150),
        entry(2106, 2023, 4, PER_ENTRY, 60, { profile_reference_only: true }),
        entry(2107, 2023, 5, PER_ENTRY, 30, { requires_rider: true }),
        entry(2108, 2024, 1, PER_ENTRY, 35, { requires_rider: true }),
      ],
      units: (
        [
          [2101, "Captain", 1, false],
          [2102, "Tactical Squad", 2, false],
          [2103, "Rhino", 3, false],
          [2104, "Thudd Gun", 7, false],
          [2105, "Old Ironsides", 3, true],
          [2106, "Wreck", 3, false],
          [2107, "Bike", 3, false],
          [2108, "Jetbike", 3, false],
        ] as const
      ).map(([id, name, unit_type_id, named_character]) =>
        unitRow(id, name, profiles([[id * 10, name, 1, 1]]), {
          unit_type_id,
          named_character,
        }),
      ),
    }),
  ],
]);

const otherList = listOf({ armyListId: 201 });

const offeredFrom = (from: Parameters<typeof offeredBands>[2]) =>
  offeredBands(otherCatalogues, otherList, from).map((band) => [
    band.bandId,
    band.name,
    band.lines.map((line) => [line.name, line.allowance, line.price]),
  ]);

const liveLists = (
  [
    [1, 1, null],
    [2, 1, null],
    [3, 3, null],
    [4, 3, null],
    [5, 2, null],
    [6, 4, null],
    [7, 8, null],
    [8, 5, null],
    [9, 7, null],
    [10, 15, 7],
    [11, 6, null],
    [12, 14, 2],
    [13, 4, null],
    [14, 5, null],
  ] as const
).map(([id, faction_id, parent_faction_id]) => ({
  id,
  faction_id,
  parent_faction_id,
  entries: id !== 4,
}));

const allyRow = (
  id: number,
  position: number,
  rest: {
    ally_faction_id?: number;
    ally_army_list_id?: number;
    mode?: string;
  },
) => ({
  id,
  position,
  ally_faction_id: null,
  ally_army_list_id: null,
  mode: null,
  ...rest,
});

const opened = (result: ReturnType<typeof allyLists>) => ({
  named: result.named.map((each) => [each.listId, each.allyId]),
  looted: result.looted.map((each) => [each.listId, each.allyId]),
  other: result.other,
});

const otherListCases: ListEditorCase[] = [
  {
    id: "LE-300",
    label:
      "the lists a list's ally rows open, the lists its loot opens and every other list: the host, a list with no entries and an unnamed list of the host's own faction are in none",
    source: "LB-24, LB-18 · Later, LB-306, LB-311",
    run: () => {
      const problems: string[] = [];
      const lists = (
        [
          [9, 6, null, true],
          [1, 1, null, true],
          [2, 1, null, true],
          [3, 1, null, true],
          [4, 2, null, true],
          [5, 3, 2, true],
          [6, 4, null, false],
          [7, 5, null, true],
          [8, 6, null, true],
          [10, 7, null, true],
          [11, 8, null, true],
        ] as const
      ).map(([id, faction_id, parent_faction_id, entries]) => ({
        id,
        faction_id,
        parent_faction_id,
        entries,
      }));
      const rows = [
        allyRow(51, 6, { ally_faction_id: 6 }),
        allyRow(52, 1, { ally_faction_id: 2 }),
        allyRow(53, 2, { ally_army_list_id: 3 }),
        allyRow(54, 3, { ally_faction_id: 4 }),
        allyRow(55, 4, { ally_army_list_id: 8 }),
        allyRow(56, 5, { ally_faction_id: 7, mode: "looted" }),
        allyRow(57, 7, { ally_faction_id: 8 }),
        allyRow(58, 8, { ally_faction_id: 8, mode: "looted" }),
        allyRow(59, 9, { ally_army_list_id: 10, mode: "looted" }),
        allyRow(60, 10, { ally_faction_id: 1 }),
      ];
      expect(
        problems,
        "rows",
        opened(allyLists({ id: 1, faction_id: 1 }, rows, lists)),
        {
          named: [
            [2, 60],
            [3, 53],
            [4, 52],
            [5, 52],
            [8, 55],
            [9, 51],
            [11, 57],
          ],
          looted: [
            [10, 56],
            [11, 58],
          ],
          other: [7, 10],
        },
      );
      expect(
        problems,
        "no rows",
        opened(allyLists({ id: 1, faction_id: 1 }, [], lists)),
        { named: [], looted: [], other: [4, 5, 7, 8, 9, 10, 11] },
      );
      expect(
        problems,
        "one of the host's faction named",
        opened(allyLists({ id: 1, faction_id: 1 }, [rows[2]], lists)),
        { named: [[3, 53]], looted: [], other: [4, 5, 7, 8, 9, 10, 11] },
      );
      return problems;
    },
  },
  {
    id: "LE-301",
    label:
      "the lists opened on the shapes of the live rows, with lists 1, 3, 12 and 14 as hosts",
    source: OTHER_LIST_SOURCE,
    run: () => {
      const problems: string[] = [];
      const naming = (first: number, ...factions: number[]) =>
        factions.map((ally_faction_id, index) =>
          allyRow(first + index, index + 1, { ally_faction_id }),
        );
      expect(
        problems,
        "host 1",
        opened(
          allyLists({ id: 1, faction_id: 1 }, naming(1, 2, 3, 4, 8), liveLists),
        ),
        {
          named: [
            [3, 2],
            [5, 1],
            [6, 3],
            [7, 4],
            [12, 1],
            [13, 3],
          ],
          looted: [],
          other: [8, 9, 10, 11, 14],
        },
      );
      expect(
        problems,
        "host 3",
        opened(allyLists({ id: 3, faction_id: 3 }, [], liveLists)),
        {
          named: [],
          looted: [],
          other: [1, 2, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
        },
      );
      expect(
        problems,
        "host 12",
        opened(
          allyLists(
            { id: 12, faction_id: 14 },
            naming(21, 1, 2, 3, 4, 8),
            liveLists,
          ),
        ),
        {
          named: [
            [1, 21],
            [2, 21],
            [3, 23],
            [5, 22],
            [6, 24],
            [7, 25],
            [13, 24],
          ],
          looted: [],
          other: [8, 9, 10, 11, 14],
        },
      );
      expect(
        problems,
        "host 14",
        opened(
          allyLists(
            { id: 14, faction_id: 5 },
            [
              allyRow(38, 1, { ally_faction_id: 1, mode: "looted" }),
              allyRow(39, 2, { ally_faction_id: 2, mode: "looted" }),
            ],
            liveLists,
          ),
        ),
        {
          named: [],
          looted: [
            [1, 38],
            [2, 38],
            [5, 39],
            [12, 39],
          ],
          other: [1, 2, 3, 5, 6, 7, 9, 10, 11, 12, 13],
        },
      );
      return problems;
    },
  },
  {
    id: "LE-302",
    label:
      "another list's bands are offered by name in their order, an empty band dropped, each line's allowance without its minimum and its price by its own list",
    source: "LB-306, LB-66",
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "bands",
        offeredFrom({ listId: 202, allyId: 7, loot: false }),
        [
          [2021, "Characters", [["Captain", "0–1", "90pts"]]],
          [2022, "Squads", [["Tactical Squad", null, "120pts"]]],
          [
            2023,
            "Support",
            [
              ["Thudd Gun", "0–4", "25pts"],
              ["Rhino", "0–3", "40pts"],
              ["Old Ironsides", null, "150pts"],
            ],
          ],
        ],
      );
      expect(
        problems,
        "the host's own line",
        offeredLines(otherCatalogues, otherList, 2010).map((line) => [
          line.name,
          line.price,
        ]),
        [["Rhino", "50pts"]],
      );
      expect(
        problems,
        "the other list's own minimum",
        offeredLines(otherCatalogues, listOf({ armyListId: 202 }), 2021).map(
          (line) => line.allowance,
        ),
        ["1"],
      );
      expect(
        problems,
        "a list not held",
        offeredFrom({ listId: 299, allyId: null, loot: false }),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-303",
    label:
      "loot keeps a vehicle and a support weapon, and leaves out a character, a squad, a reference entry, a ride and a named vehicle",
    source: "LB-309, LB-312",
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "loot",
        offeredFrom({ listId: 202, allyId: 38, loot: true }),
        [
          [
            2023,
            "Support",
            [
              ["Thudd Gun", "0–4", "25pts"],
              ["Rhino", "0–3", "40pts"],
            ],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-304",
    label:
      "a unit made from another list is of that list and carries the ally row it came through; none is made for an entry of another list, or for a character asked as loot",
    source: "LB-38, LB-309",
    run: () => {
      const problems: string[] = [];
      const made = (
        entryId: number,
        from?: Parameters<typeof unitToAdd>[6],
      ) => {
        const unit = unitToAdd(
          otherCatalogues,
          otherList,
          entryId,
          undefined,
          "made",
          [],
          from,
        );
        return unit && [unit.listId, unit.entryId, unit.allyId ?? null];
      };
      const through = { listId: 202, allyId: 7, loot: false };
      const free = { listId: 202, allyId: null, loot: false };
      const loot = { listId: 202, allyId: 38, loot: true };
      expect(problems, "through a row", made(2103, through), [202, 2103, 7]);
      expect(problems, "through none", made(2103, free), [202, 2103, null]);
      expect(
        problems,
        "through none, no field",
        "allyId" in
          (unitToAdd(
            otherCatalogues,
            otherList,
            2103,
            undefined,
            "made",
            [],
            free,
          ) ?? {}),
        false,
      );
      expect(problems, "as loot", made(2103, loot), [202, 2103, 38]);
      expect(problems, "a support weapon", made(2104, loot), [202, 2104, 38]);
      expect(problems, "the host's own", made(2011), [201, 2011, null]);
      expect(problems, "the host's entry", made(2011, through), null);
      expect(problems, "the other's entry", made(2103), null);
      expect(problems, "a character as loot", made(2101, loot), null);
      expect(problems, "a character", made(2101, through), [202, 2101, 7]);
      expect(problems, "a named vehicle as loot", made(2105, loot), null);
      expect(
        problems,
        "a list not held",
        made(2103, { listId: 299, allyId: null, loot: false }),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-305",
    label:
      "an entry not allowed as an ally is offered from another list, and can be made",
    source: "LB-310",
    run: () => {
      const problems: string[] = [];
      const from = { listId: 202, allyId: null, loot: false };
      expect(
        problems,
        "offered",
        offeredLines(otherCatalogues, otherList, 2022, [], from).map(
          (line) => line.entryId,
        ),
        [2102],
      );
      expect(
        problems,
        "made",
        unitToAdd(otherCatalogues, otherList, 2102, undefined, "made", [], from)
          ?.listId,
        202,
      );
      return problems;
    },
  },
  {
    id: "LE-318",
    label:
      "the lists the Allies picker offers, in two groups by faction: the lists the ally rows open with their rows, then every other list with none; factions by name, lists by the newest published",
    source: "LB-306, LB-24, LB-18 · Later, LB-311",
    run: () => {
      const problems: string[] = [];
      const lists = (
        [
          [1, 1, null, true, "Codex: Guard", "Guard", 1995, 2],
          [2, 1, null, true, "Codex Army Lists: Guard", "Guard", 1993, 10],
          [3, 2, null, true, "Codex: Marines", "Marines", 1995, 8],
          [4, 3, 2, true, "Codex: Wolves", "Wolves", 1994, 2],
          [5, 4, null, true, "Codex: Eldar", "Eldar", 1994, 3],
          [6, 4, null, true, "Codex Army Lists: Eldar", "Eldar", 1993, 10],
          [7, 5, null, false, "Codex: Nobody", "Nobody", 1996, 1],
          [8, 6, null, true, "Codex Army Lists: Agents", "Agents", 1993, 10],
          [9, 7, null, true, "Codex: Orks", "Orks", 1994, 9],
          [10, 4, null, true, "Eldar of 1994", "Eldar", 1994, null],
          [11, 4, null, true, "Eldar undated", "Eldar", null, null],
          [12, 4, null, true, "Another Eldar", "Eldar", 1994, 3],
        ] as const
      ).map(
        ([
          id,
          faction_id,
          parent_faction_id,
          entries,
          name,
          faction,
          published_year,
          published_month,
        ]) => ({
          id,
          faction_id,
          parent_faction_id,
          entries,
          name,
          faction,
          published_year,
          published_month,
        }),
      );
      const rows = [
        allyRow(52, 1, { ally_faction_id: 2 }),
        allyRow(56, 2, { ally_faction_id: 7, mode: "looted" }),
      ];
      const shown = (result: ReturnType<typeof allyChooser>) =>
        [result.named, result.other].map((group) =>
          group.map((faction) => [
            faction.name,
            faction.lists.map((list) => [list.id, list.allyId]),
          ]),
        );
      const host = { id: 1, faction_id: 1 };
      const chooser = allyChooser(allyLists(host, rows, lists), lists);
      expect(problems, "groups", shown(chooser), [
        [
          ["Marines", [[3, 52]]],
          ["Wolves", [[4, 52]]],
        ],
        [
          ["Agents", [[8, null]]],
          [
            "Eldar",
            [
              [12, null],
              [5, null],
              [10, null],
              [6, null],
              [11, null],
            ],
          ],
          ["Orks", [[9, null]]],
        ],
      ]);
      expect(
        problems,
        "a list as it is offered",
        [chooser.named[0].lists[0], ...chooser.other[1].lists.slice(2, 5)],
        [
          {
            id: 3,
            name: "Codex: Marines",
            published: "August 1995",
            allyId: 52,
          },
          { id: 10, name: "Eldar of 1994", published: "1994", allyId: null },
          {
            id: 6,
            name: "Codex Army Lists: Eldar",
            published: "October 1993",
            allyId: null,
          },
          { id: 11, name: "Eldar undated", published: null, allyId: null },
        ],
      );
      expect(
        problems,
        "the host's faction, named",
        shown(
          allyChooser(
            allyLists(
              host,
              [...rows, allyRow(53, 3, { ally_army_list_id: 2 })],
              lists,
            ),
            lists,
          ),
        )[0],
        [
          ["Guard", [[2, 53]]],
          ["Marines", [[3, 52]]],
          ["Wolves", [[4, 52]]],
        ],
      );
      expect(
        problems,
        "no rows",
        shown(allyChooser(allyLists(host, [], lists), lists)).map((group) =>
          group.map(([name]) => name),
        ),
        [[], ["Agents", "Eldar", "Marines", "Orks", "Wolves"]],
      );
      return problems;
    },
  },
];

const VEHICLE = 3;
const WEAPON = 7;

const lootHead = (
  id: number,
  name: string,
  factionId: number,
  faction: string,
  parent: number | null = null,
) => ({
  list: {
    id,
    name,
    faction_id: factionId,
    factions: {
      id: factionId,
      name: faction,
      slug: faction.toLowerCase(),
      parent_faction_id: parent,
    },
  },
});

const lootVehicle = (
  id: number,
  name: string,
  points: number,
  rest: object = {},
) =>
  unitRow(id, name, profiles([]), {
    unit_type_id: VEHICLE,
    datafaxes: { id, points, motive_type_id: null },
    ...rest,
  });

const lootWeapon = (id: number, name: string, crew: number) =>
  unitRow(id, name, profiles([[id * 10, "Servitor", crew, crew]]), {
    unit_type_id: WEAPON,
  });

const lootFax = (unitId: number, bands: number[], rest: object[] = []) =>
  bands.map((band, index) =>
    entry(unitId * 10 + index, band, unitId, SEE_DATAFAX, null, {
      unit_id: unitId,
      ...rest[index],
    }),
  );

const lootRow = (id: number, ally_faction_id: number) => ({
  id,
  ally_faction_id,
  ally_army_list_id: null,
  display: true,
  mode: "looted",
  position: id,
});

const LOOT_WEAPONS = [{ id: 1, name: "Lascannon", category_id: null }];

const TANK = lootVehicle(9001, "Tank", 200);
const MARINE_SKIMMER = lootVehicle(9012, "Skimmer", 55);

const lootCatalogues = new Map([
  [
    301,
    offerCatalogue(301, 0, {
      ...lootHead(301, "Codex: Raiders", 30, "Raiders"),
      bands: [
        { id: 3011, category: "Mobs", position: 1 },
        { id: 3012, category: "Support", position: 2 },
      ],
      entries: [
        entry(30101, 3012, 1, SEE_DATAFAX, null, { unit_id: 9101 }),
        entry(30102, 3012, 2, PER_ENTRY, 0, {
          unit_id: 9102,
          profile_reference_only: true,
        }),
      ],
      units: [
        lootVehicle(9101, "Tank", 120),
        unitRow(
          9102,
          "Vehicle Crew",
          profiles([
            [91021, "Ork", 1, null],
            [91022, "Snotling", 1, null],
          ]).reverse(),
          { unit_type_id: WEAPON },
        ),
      ],
      weapons: LOOT_WEAPONS,
      datafaxWeapons: [fax(91011, 9101, 1, 0, { targeter: true })],
      allies: [lootRow(71, 31), lootRow(72, 32)],
    }),
  ],
  [
    302,
    offerCatalogue(302, 0, {
      ...lootHead(302, "Codex: Guard", 31, "Guard"),
      bands: [
        { id: 3021, category: "Battle Line", position: 1 },
        { id: 3022, category: "Support", position: 2 },
      ],
      entries: [
        ...lootFax(9001, [3021], [{ allowance_max: 3 }]),
        ...lootFax(9002, [3022]),
        entry(90030, 3022, 3, PER_ENTRY, 9, { unit_id: 9003 }),
        ...lootFax(9004, [3022]),
        entry(90050, 3021, 5, PER_ENTRY, 90, { unit_id: 9005 }),
        entry(90060, 3021, 6, PER_ENTRY, 100, { unit_id: 9006 }),
        entry(90070, 3022, 7, PER_ENTRY, 0, {
          unit_id: 9007,
          profile_reference_only: true,
        }),
        ...lootFax(9008, [3022], [{ requires_rider: true }]),
      ],
      units: [
        TANK,
        lootVehicle(9002, "Skimmer", 50),
        lootWeapon(9003, "Field Gun", 1),
        lootVehicle(9004, "Old Ironsides", 150, { named_character: true }),
        unitRow(9005, "Captain", profiles([[90051, "Captain", 1, 1]]), {
          unit_type_id: 1,
        }),
        unitRow(9006, "Squad", profiles([[90061, "Trooper", 5, 5]]), {
          unit_type_id: 2,
        }),
        unitRow(9007, "Vehicle Crew", profiles([[90071, "Trooper", 1, null]]), {
          unit_type_id: WEAPON,
        }),
        lootVehicle(9008, "Bike", 30),
      ],
      weapons: LOOT_WEAPONS,
      datafaxWeapons: [fax(90011, 9001, 1, 0, { targeter: true })],
    }),
  ],
  [
    303,
    offerCatalogue(303, 0, {
      ...lootHead(303, "Codex: Marines", 32, "Marines"),
      bands: [{ id: 3032, category: "Support", position: 1 }],
      entries: [
        ...lootFax(9001, [3032]).map((row) => ({ ...row, id: 90019 })),
        ...lootFax(9012, [3032]),
        entry(90130, 3032, 3, PER_ENTRY, 9, { unit_id: 9013 }),
        entry(90140, 3032, 4, PER_ENTRY, 73, { unit_id: 9014 }),
        ...lootFax(9015, [3032]),
      ],
      units: [
        TANK,
        MARINE_SKIMMER,
        lootWeapon(9013, "Field Gun", 1),
        lootWeapon(9014, "Laser", 2),
        lootVehicle(9015, "Carrier", 60, { source: "White Dwarf 200" }),
      ],
      weapons: LOOT_WEAPONS,
      datafaxWeapons: [
        fax(90011, 9001, 1, 0, { targeter: true }),
        fax(90151, 9015, 1, 0),
      ],
    }),
  ],
  [
    304,
    offerCatalogue(304, 0, {
      ...lootHead(304, "Codex: Wolves", 33, "Wolves", 32),
      bands: [{ id: 3042, category: "Support", position: 1 }],
      entries: lootFax(9012, [3042]).map((row) => ({ ...row, id: 90129 })),
      units: [MARINE_SKIMMER],
    }),
  ],
]);

const LOOTED = [
  { listId: 304, allyId: 72 },
  { listId: 302, allyId: 71 },
  { listId: 303, allyId: 72 },
];

const lootHost = listOf({ armyListId: 301, includeWhiteDwarf: false });

const lootUnit = (
  listId: number,
  entryId: number,
  allyId: number | null,
  loot = allyId !== null,
) => {
  const unit = unitToAdd(
    lootCatalogues,
    lootHost,
    entryId,
    undefined,
    `unit-${entryId}`,
    [],
    listId === 301 ? undefined : { listId, allyId, loot },
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
};

const lootCases: ListEditorCase[] = [
  {
    id: "LE-321",
    label:
      "the loot's lines: a unit sold by two looted lists is one line with the lower list's entry and ally row; two of one name with datafaxes are two, each with its faction; two of one name with none are one; they stand in name order, and the host's own lines are as built",
    source: "LB-309 · Later, LB-312",
    run: () => {
      const problems: string[] = [];
      const lines = lootLines(lootCatalogues, lootHost, LOOTED);
      expect(
        problems,
        "lines",
        lines.map((line) => [
          line.name,
          line.allowance,
          line.price,
          line.entryId,
          line.from && [line.from.listId, line.from.allyId, line.from.loot],
        ]),
        [
          ["Carrier", null, "60pts", 90150, [303, 72, true]],
          ["Field Gun", null, "9pts", 90030, [302, 71, true]],
          ["Laser", null, "73pts", 90140, [303, 72, true]],
          ["Skimmer", "Guard", "50pts", 90020, [302, 71, true]],
          ["Skimmer", "Marines", "55pts", 90120, [303, 72, true]],
          ["Tank", "0–3", "200pts", 90010, [302, 71, true]],
        ],
      );
      expect(
        problems,
        "the magazine's state",
        lines.map((line) => line.disabled?.initials ?? null),
        ["WD", null, null, null, null, null],
      );
      expect(
        problems,
        "as offered from its list",
        lines.map((line) => JSON.stringify({ ...line, allowance: null })),
        lines.map((line) =>
          JSON.stringify({
            ...offeredBands(lootCatalogues, lootHost, line.from!)
              .flatMap((band) => band.lines)
              .find((each) => each.entryId === line.entryId),
            allowance: null,
            from: line.from,
          }),
        ),
      );
      expect(
        problems,
        "the host's own",
        offeredLines(lootCatalogues, lootHost, 3012).map((line) => [
          line.name,
          line.entryId,
          line.from ?? null,
        ]),
        [["Tank", 30101, null]],
      );
      return problems;
    },
  },
  {
    id: "LE-322",
    label:
      "no loot line is given while a looted list's catalogue is not held, or on a host with no looted list",
    source: "LB-309 · Later, LB-315",
    run: () => {
      const problems: string[] = [];
      const without = (listId: number) =>
        new Map([...lootCatalogues].filter(([id]) => id !== listId));
      for (const listId of [302, 303, 304]) {
        expect(
          problems,
          `without ${listId}`,
          lootLines(without(listId), lootHost, LOOTED),
          [],
        );
      }
      expect(
        problems,
        "no looted list",
        lootLines(lootCatalogues, lootHost, []),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-323",
    label:
      "a unit made from a loot line is of the line's list and carries the line's ally row",
    source: "LB-309 · Later",
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "made",
        lootLines(lootCatalogues, lootHost, LOOTED)
          .filter((line) => !line.disabled)
          .map((line) => {
            const unit = unitToAdd(
              lootCatalogues,
              lootHost,
              line.entryId,
              undefined,
              "made",
              [],
              line.from,
            );
            return unit && [line.name, unit.listId, unit.entryId, unit.allyId];
          }),
        [
          ["Field Gun", 302, 90030, 71],
          ["Laser", 303, 90140, 72],
          ["Skimmer", 302, 90020, 71],
          ["Skimmer", 303, 90120, 72],
          ["Tank", 302, 90010, 71],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-324",
    label:
      "a looted unit's block says it is crewed by Orks under Special, and that it carries no Targeter where its datafax fits one or it is a support weapon; an ally, the host's own vehicle and a ride say neither",
    source: "LB-311 · Later, LB-311 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const special = (unit: UnitTaken, commander: string | null = null) =>
        blockGroups(
          lootCatalogues,
          lootHost,
          unit,
          priceList(lootCatalogues, [unit]).units[0],
          [unit],
          new Map(),
          commander,
        )
          .filter((group) => group.label === "Special")
          .flatMap((group) =>
            group.lines.map((line) =>
              line.kind === "plain" ? line.label : line.kind,
            ),
          );
      const kinds = [
        ["a Targeter on the datafax", 302, 90010, 71],
        ["a datafax with none", 303, 90150, 72],
        ["a support weapon", 303, 90140, 72],
      ] as const;
      expect(
        problems,
        "loot",
        kinds.map(([, listId, entryId, allyId]) =>
          special(lootUnit(listId, entryId, allyId)),
        ),
        [
          ["Crewed by Orks. Carries no Targeter."],
          ["Crewed by Orks."],
          ["Crewed by Orks. Carries no Targeter."],
        ],
      );
      for (const [what, listId, entryId] of kinds) {
        expect(
          problems,
          `an ally, ${what}`,
          special(lootUnit(listId, entryId, null)),
          [],
        );
      }
      expect(
        problems,
        "through a row that does not loot",
        special({ ...lootUnit(302, 90010, null), allyId: 99 }),
        [],
      );
      expect(
        problems,
        "the host's own",
        special(lootUnit(301, 30101, null)),
        [],
      );
      const tank = lootUnit(302, 90010, 71);
      expect(
        problems,
        "a ride",
        special({ ...tank, transportFor: "rider" }),
        [],
      );
      expect(problems, "before the Commander's", special(tank, tank.key), [
        "Crewed by Orks. Carries no Targeter.",
        "Commands the army.",
      ]);
      return problems;
    },
  },
  {
    id: "LE-325",
    label:
      "a looted support weapon's crew is named by the first profile of the host's Vehicle Crew in its own number, whatever other support weapon the host lists before it; as an ally, or on a host with no Vehicle Crew, it keeps its own",
    source: "LB-316",
    run: () => {
      const problems: string[] = [];
      const host = lootCatalogues.get(301);
      const hosted = (crewed: boolean) =>
        new Map([
          ...lootCatalogues,
          [
            301,
            {
              ...host,
              entries: [
                entry(30103, 3012, 3, PER_ENTRY, 15, { unit_id: 9103 }),
                ...(host?.entries ?? []).filter(
                  (row) => crewed || !row.profile_reference_only,
                ),
              ],
              units: [
                ...(host?.units ?? []),
                unitRow(
                  9103,
                  "Big Gun",
                  profiles([[91031, "Gretchin", 3, 3]]),
                  {
                    unit_type_id: WEAPON,
                  },
                ),
              ],
            } as Catalogue,
          ],
        ]);
      const crewed = hosted(true);
      const laser = lootUnit(303, 90140, 72);
      expect(problems, "loot", modelsLine(crewed, laser, lootHost), "Ork ×2");
      expect(
        problems,
        "one crew",
        modelsLine(crewed, lootUnit(302, 90030, 71), lootHost),
        "Ork ×1",
      );
      expect(
        problems,
        "an ally",
        modelsLine(crewed, lootUnit(303, 90140, null), lootHost),
        "Servitor ×2",
      );
      expect(
        problems,
        "no list given",
        modelsLine(crewed, laser),
        "Servitor ×2",
      );
      expect(
        problems,
        "a host with no Vehicle Crew",
        modelsLine(hosted(false), laser, lootHost),
        "Servitor ×2",
      );
      expect(
        problems,
        "a looted vehicle",
        modelsLine(crewed, lootUnit(302, 90010, 71), lootHost),
        null,
      );
      return problems;
    },
  },
];

const GUARD_SKIMMER = lootUnit(302, 90020, 71);
const SKIMMER = lootUnit(303, 90120, 72);
const LOOT_TANK = lootUnit(302, 90010, 71);
const without = (listId: number) =>
  new Map([...lootCatalogues].filter(([id]) => id !== listId));

const factionCases: ListEditorCase[] = [
  {
    id: "LE-327",
    label:
      "a looted block's faction: each of two units of one name with datafaxes has its own, taken alone or together; a unit sold by two looted lists, one of a name no other shares, a merged one, the host's own and an ally have none; nor has any while a looted catalogue is not held",
    source: "LB-309 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const faction = (unit: UnitTaken, catalogues = lootCatalogues) =>
        lootFaction(catalogues, lootHost, LOOTED, unit);
      expect(problems, "one of the two", faction(GUARD_SKIMMER), "Guard");
      expect(problems, "the other", faction(SKIMMER), "Marines");
      expect(
        problems,
        "the other, held through its higher list",
        faction(lootUnit(304, 90129, 72)),
        "Marines",
      );
      expect(problems, "sold by two looted lists", faction(LOOT_TANK), null);
      expect(
        problems,
        "a name no other shares",
        faction(lootUnit(303, 90140, 72)),
        null,
      );
      expect(
        problems,
        "merged, the line's own",
        faction(lootUnit(302, 90030, 71)),
        null,
      );
      expect(
        problems,
        "merged, the other",
        faction(lootUnit(303, 90130, 72)),
        null,
      );
      expect(
        problems,
        "the host's own",
        faction(lootUnit(301, 30101, null)),
        null,
      );
      expect(problems, "an ally", faction(lootUnit(302, 90020, null)), null);
      for (const listId of [302, 303, 304]) {
        expect(
          problems,
          `list ${listId} not held`,
          [GUARD_SKIMMER, SKIMMER]
            .filter((unit) => unit.listId !== listId)
            .map((unit) => faction(unit, without(listId))),
          listId === 304 ? [null, null] : [null],
        );
      }
      expect(
        problems,
        "no looted list given",
        lootFaction(lootCatalogues, lootHost, [], GUARD_SKIMMER),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-328",
    label:
      "a looted block has a faction exactly when the line that makes it has one, and the same one: over every looted line, with all the looted lists and with one of the two same-named units' lists not looted",
    source: "LB-309 · Later (2)",
    run: () => {
      const problems: string[] = [];
      for (const looted of [
        LOOTED,
        LOOTED.filter((opened) => opened.listId !== 302),
        LOOTED.filter((opened) => opened.listId === 302),
      ]) {
        const lines = lootLines(lootCatalogues, lootHost, looted);
        const onLine = lines.map((line) => {
          const plain = offeredBands(lootCatalogues, lootHost, line.from!)
            .flatMap((band) => band.lines)
            .find((each) => each.entryId === line.entryId);
          return line.allowance === plain?.allowance ? null : line.allowance;
        });
        const lists = looted.map((opened) => opened.listId).join(", ");
        expect(
          problems,
          `lists ${lists}: lines with a faction`,
          onLine.filter((each) => each !== null).length,
          looted === LOOTED ? 2 : 0,
        );
        expect(
          problems,
          `lists ${lists}: the blocks`,
          lines.map((line) => {
            const unit = unitToAdd(
              lootCatalogues,
              lootHost,
              line.entryId,
              undefined,
              `unit-${line.entryId}`,
              [],
              line.from,
            );
            return unit && lootFaction(lootCatalogues, lootHost, looted, unit);
          }),
          onLine,
        );
      }
      return problems;
    },
  },
  {
    id: "LE-329",
    label:
      "the small line above a block's name: the faction alone; a renamed unit's default name alone; or the default name, a middle dot and the faction; none where there is neither, and the name and the numbers are as built",
    source: "LB-309 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const named = (unit: UnitTaken) => ({ ...unit, givenName: "Da Flyer" });
      const line = (army: UnitTaken[], unit: UnitTaken) =>
        eyebrowLine(lootCatalogues, lootHost, LOOTED, army, unit);
      const both = [GUARD_SKIMMER, SKIMMER, LOOT_TANK];
      expect(problems, "one taken", line([SKIMMER], SKIMMER), "Marines");
      expect(
        problems,
        "both taken",
        both.map((unit) => line(both, unit)),
        ["Guard", "Marines", null],
      );
      expect(
        problems,
        "one taken, renamed",
        line([named(SKIMMER)], named(SKIMMER)),
        "Skimmer · Marines",
      );
      const renamed = both.map(named);
      expect(
        problems,
        "both taken, renamed",
        renamed.map((unit) => line(renamed, unit)),
        ["Skimmer 1 · Guard", "Skimmer 2 · Marines", "Tank"],
      );
      expect(
        problems,
        "renamed, a looted catalogue not held",
        eyebrowLine(without(304), lootHost, LOOTED, renamed, renamed[0]),
        "Skimmer 1",
      );
      expect(
        problems,
        "the names",
        both.map((unit) => shownName(lootCatalogues, both, unit)),
        ["Skimmer 1", "Skimmer 2", "Tank"],
      );
      expect(
        problems,
        "the names, renamed",
        renamed.map((unit) => shownName(lootCatalogues, renamed, unit)),
        ["Da Flyer", "Da Flyer", "Da Flyer"],
      );
      return problems;
    },
  },
  {
    id: "LE-330",
    label:
      "a list holds loot where a unit came through a looted row of a host with a Support band; the host's own units and allies are none, nor is any on a host with no Support band",
    source: "LB-309 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const own = { listId: 301 };
      const ally = { listId: 302, allyId: null };
      const loot = { listId: 302, allyId: 71 };
      expect(
        problems,
        "a looted unit among others",
        holdsLoot(lootCatalogues, lootHost, [own, ally, loot]),
        true,
      );
      expect(
        problems,
        "the host's own and an ally",
        holdsLoot(lootCatalogues, lootHost, [own, ally]),
        false,
      );
      expect(
        problems,
        "no units",
        holdsLoot(lootCatalogues, lootHost, []),
        false,
      );
      const host = lootCatalogues.get(301);
      const bandless = new Map([
        ...lootCatalogues,
        [
          301,
          {
            ...host,
            bands: host?.bands.filter((band) => band.category !== "Support"),
          } as Catalogue,
        ],
      ]);
      expect(
        problems,
        "a host with no Support band",
        holdsLoot(bandless, lootHost, [loot]),
        false,
      );
      return problems;
    },
  },
];

const snapshotCases: ListEditorCase[] = [
  {
    id: "LE-291",
    label: "a saved wargear card's snapshot holds the name its line shows",
    source: SNAPSHOT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = takingCards(cardUnit(12, 219), 227, 30);
      const shown = cardBlock(lord).map((line) => line.name);
      expect(problems, "line", shown, ["Storm Shield"]);
      expect(
        problems,
        "snapshot",
        snapshotNames(cardCatalogues, lord, "wargear_card"),
        shown,
      );
      return problems;
    },
  },
  {
    id: "LE-292",
    label: "a saved vehicle card's snapshot holds the name its line shows",
    source: SNAPSHOT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const sentinel = fitting(vehicleUnit(1, 204), 10);
      const shown = vehicleBlock(sentinel).taken.map((line) => line.name);
      expect(problems, "line", shown, ["Searchlight"]);
      expect(
        problems,
        "snapshot",
        snapshotNames(vehicleCatalogues, sentinel, "vehicle_card"),
        shown,
      );
      return problems;
    },
  },
  {
    id: "LE-293",
    label: "a saved wargear item's snapshot holds the name its line shows",
    source: SNAPSHOT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const squad = takeItem(
        startCatalogues,
        startUnit(13, 286, "guardians"),
        slot(1118, 18),
      );
      const shown = itemLines(startCatalogues, squad).map((line) => line.name);
      expect(problems, "line", shown, ["Shuriken Catapult"]);
      expect(
        problems,
        "snapshot",
        snapshotNames(startCatalogues, squad, "wargear_item"),
        shown,
      );
      return problems;
    },
  },
  {
    id: "LE-294",
    label:
      "a saved datafax weapon's snapshot holds the name its line shows, the printed name where the datafax gives one",
    source: SNAPSHOT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const shownOn = (unit: UnitTaken) =>
        datafaxLines(
          datafaxCatalogues,
          unit,
          priceList(datafaxCatalogues, [unit]).units[0],
        ).taken.map((line) => line.name);
      const speeder = faxStep(vehicle(410), 34);
      expect(problems, "line", shownOn(speeder), ["Lascannon"]);
      expect(
        problems,
        "snapshot",
        snapshotNames(datafaxCatalogues, speeder, "datafax_weapon"),
        shownOn(speeder),
      );
      const rhino = faxStep(vehicle(412), 60);
      expect(problems, "printed line", shownOn(rhino), ["Assault Launchers"]);
      expect(
        problems,
        "printed snapshot",
        snapshotNames(datafaxCatalogues, rhino, "datafax_weapon"),
        shownOn(rhino),
      );
      return problems;
    },
  },
];

const MODE_SOURCE = "LB-319";
const STRICT_SOURCE = "LB-320";

const modeCases: ListEditorCase[] = [
  {
    id: "LE-334",
    label:
      "a list is strict where its stored mode is strict and its own army list is marked; a stored strict list on an army list not marked, a free list on a marked one, and a list whose army list is not held are not",
    source: STRICT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const strict = cardList(12, { mode: "strict" });
      const ready = marked(cardCatalogues, 12);
      expect(problems, "strict, marked", isStrict(ready, strict), true);
      expect(
        problems,
        "strict, not marked",
        isStrict(cardCatalogues, strict),
        false,
      );
      expect(problems, "free, marked", isStrict(ready, cardList(12)), false);
      expect(
        problems,
        "strict, another army list marked",
        isStrict(marked(cardCatalogues, 14), strict),
        false,
      );
      expect(
        problems,
        "strict, no army list held",
        isStrict(new Map(), strict),
        false,
      );
      return problems;
    },
  },
  {
    id: "LE-335",
    label:
      "a stored strict list on an army list not marked is offered its cards as a free list is, a special character's Unique cards among them; the mark read is the list's own army list's, not the unit's",
    source: STRICT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lord = cardUnit(12, 219);
      const strict = cardList(12, { mode: "strict" });
      const names = (list: SavedList, from: ReadonlyMap<number, Catalogue>) =>
        decksOf(lord, list, from);
      expect(
        problems,
        "not marked",
        names(strict, cardCatalogues),
        decksOf(lord),
      );
      expect(
        problems,
        "the Unique cards",
        offeredCards(lord)
          .map((card) => card.name)
          .filter(
            (name) =>
              !offerOf(lord, strict, marked(cardCatalogues, 12))
                .flatMap((group) => group.decks.flatMap((deck) => deck.cards))
                .some((card) => card.name === name),
          ),
        ["Axe Morkai", "Frostfang", "Pelt of Wulfen"],
      );
      const axe = offeredCards(lord).find((card) => card.name === "Axe Morkai");
      const step = (from: ReadonlyMap<number, Catalogue>) =>
        stepCard(from, strict, lord, 227, axe?.cardId ?? 0, 1).wargearCards
          ?.length ?? 0;
      expect(problems, "taken, not marked", step(cardCatalogues), 1);
      expect(problems, "refused, marked", step(marked(cardCatalogues, 12)), 0);
      const hosted = cardList(14, { mode: "strict" });
      expect(
        problems,
        "the unit's army list marked, the list's not",
        names(hosted, marked(cardCatalogues, 12)),
        decksOf(lord, cardList(14)),
      );
      expect(
        problems,
        "the list's army list marked, the unit's not",
        names(hosted, marked(cardCatalogues, 14)),
        names(strict, marked(cardCatalogues, 12)),
      );
      return problems;
    },
  },
  {
    id: "LE-336",
    label:
      "a list's mode is applied where it is Strict or Free; any other value leaves what the list had, and the same mode leaves the details as they were",
    source: MODE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const held = {
        name: "Cadian 600",
        pointsLimit: 600,
        includeWhiteDwarf: true,
        includeCitadelJournal: false,
        mode: "free" as const,
      };
      const strict = withListDetails(held, { mode: "strict" });
      expect(problems, "to strict", strict, { ...held, mode: "strict" });
      expect(problems, "and back", withListDetails(strict, { mode: "free" }), {
        ...held,
        mode: "free",
      });
      expect(
        problems,
        "the same mode",
        withListDetails(held, { mode: "free" }) === held,
        true,
      );
      for (const mode of ["", "Strict", "loose"]) {
        expect(
          problems,
          `neither word: ${JSON.stringify(mode)}`,
          withListDetails(strict, { mode }) === strict,
          true,
        );
      }
      expect(
        problems,
        "another field leaves the mode",
        withListDetails(strict, { name: "Test 9" }),
        { ...held, name: "Test 9", mode: "strict" },
      );
      expect(
        problems,
        "the list's own",
        listDetails(cardList(12)).mode,
        "free",
      );
      return problems;
    },
  },
  {
    id: "LE-337",
    label:
      "the new list page's mode as the army list changes: none is picked before one is; a picked Strict goes to Free on an army list not marked; a Free the page picked is dropped on a marked one and a Free the player pressed stays",
    source: MODE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const none: PickedMode = { mode: null, byPage: false };
      const strict: PickedMode = { mode: "strict", byPage: false };
      const free: PickedMode = { mode: "free", byPage: false };
      const byPage: PickedMode = { mode: "free", byPage: true };
      expect(problems, "none, marked", modeForArmyList(none, true), none);
      expect(
        problems,
        "none, not marked",
        modeForArmyList(none, false),
        byPage,
      );
      expect(problems, "Strict, marked", modeForArmyList(strict, true), strict);
      expect(
        problems,
        "Strict, not marked",
        modeForArmyList(strict, false),
        byPage,
      );
      expect(
        problems,
        "Free pressed, marked",
        modeForArmyList(free, true),
        free,
      );
      expect(
        problems,
        "Free pressed, not marked",
        modeForArmyList(free, false),
        free,
      );
      expect(
        problems,
        "Free the page picked, marked",
        modeForArmyList(byPage, true),
        none,
      );
      expect(
        problems,
        "Free the page picked, not marked",
        modeForArmyList(byPage, false),
        byPage,
      );
      expect(
        problems,
        "Strict, not marked, then marked",
        modeForArmyList(modeForArmyList(strict, false), true),
        none,
      );
      expect(
        problems,
        "Free pressed, not marked, then marked",
        modeForArmyList(modeForArmyList(free, false), true),
        free,
      );
      return problems;
    },
  },
  {
    id: "LE-338",
    label:
      "the warnings' checks are handed the list's commander and its White Dwarf setting: a nominee named breaks nothing, none named does, and on a Space Marines list the setting changes who can command",
    source: MODE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const kinds = (
        from: ReadonlyMap<number, Catalogue>,
        army: UnitTaken[],
        rest: Partial<SavedList>,
      ) =>
        checkRequirements(
          from,
          army,
          warningContext({ ...commandList, ...rest }),
        )
          .map((breach) => breach.kind)
          .filter((kind) => kind.startsWith("commander"));
      const two = [commandAdd(6702, "ragnar"), commandAdd(6703, "kyrl")];
      expect(
        problems,
        "one named",
        kinds(commandCatalogues, two, { commanderUnitKey: "ragnar" }),
        [],
      );
      expect(
        problems,
        "none named",
        kinds(commandCatalogues, two, { commanderUnitKey: null }),
        ["commander_missing"],
      );
      const chapter = new Map(
        [...commandCatalogues].map(([id, catalogue]): [number, Catalogue] => [
          id,
          {
            ...catalogue,
            list: { ...catalogue.list, faction_id: 2 },
          },
        ]),
      );
      const pair = [commandAdd(6702, "ragnar"), commandAdd(6706, "durfast")];
      expect(
        problems,
        "without White Dwarf",
        kinds(chapter, pair, {
          commanderUnitKey: "durfast",
          includeWhiteDwarf: false,
        }),
        ["commander_not_allowed"],
      );
      expect(
        problems,
        "with White Dwarf",
        kinds(chapter, pair, {
          commanderUnitKey: "durfast",
          includeWhiteDwarf: true,
        }),
        [],
      );
      expect(
        problems,
        "the host and the variant",
        [
          warningContext({ ...commandList, variantId: 4 }).hostListId,
          warningContext({ ...commandList, variantId: 4 }).variantId,
        ],
        [67, 4],
      );
      return problems;
    },
  },
  {
    id: "LE-340",
    label:
      "the mute button is drawn only where the list was last saved free and its details say Free: not on a list saved strict and changed to Free, nor on one saved free and changed to Strict",
    source: MODE_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "saved free, held free",
        offersMute("free", "free"),
        true,
      );
      expect(
        problems,
        "saved free, held strict",
        offersMute("free", "strict"),
        false,
      );
      expect(
        problems,
        "saved strict, held free",
        offersMute("strict", "free"),
        false,
      );
      expect(
        problems,
        "saved strict, held strict",
        offersMute("strict", "strict"),
        false,
      );
      return problems;
    },
  },
];

const PAIRING_SOURCE =
  "code brief step 11, the pairings of part D, 2 January 2027; the rows take the six shapes the catalogue holds, and every id, name and price is made up";

const pairing = (id: number, mode: string, rest: object) => ({
  id,
  army_list_id: 88,
  kind: "pairing",
  mode,
  position: id,
  count: null,
  label: null,
  entry_id: null,
  set_id: null,
  unit_category_id: null,
  entry_option_id: null,
  unit_option_id: null,
  wargear_item_id: null,
  ally_id: null,
  subject_profile_id: null,
  target_entry_id: null,
  target_set_id: null,
  target_category_id: null,
  target_profile_id: null,
  target_wargear_item_id: null,
  target_unit_id: null,
  target_ally_id: null,
  target_unit_option_id: null,
  target_entry_option_id: null,
  target_datafax_weapon_id: null,
  variant_id: null,
  under_variant: false,
  ...rest,
});

const PAIRINGS = [
  pairing(1, "requires", { unit_option_id: 8822, target_unit_option_id: 8821 }),
  pairing(2, "requires", { unit_option_id: 8823, target_unit_option_id: 8821 }),
  pairing(3, "excludes", { unit_option_id: 8832, target_unit_option_id: 8831 }),
  pairing(4, "exclusive", { wargear_item_id: 88501 }),
  pairing(5, "exclusive", { wargear_item_id: 88502 }),
  pairing(6, "requires", {
    wargear_item_id: 88801,
    target_wargear_item_id: 88901,
  }),
  pairing(7, "exclusive", { wargear_item_id: 88902 }),
  pairing(8, "exclusive", { entry_id: 8805 }),
  pairing(14, "requires", {
    unit_option_id: 8825,
    target_unit_option_id: 8822,
  }),
  { ...pairing(13, "exclusive", { entry_id: 8806 }), kind: "transport" },
];

const PAIRINGS_NOT_BUILT = [
  pairing(9, "excludes", { wargear_item_id: 89001, target_entry_id: 8805 }),
  pairing(10, "excludes", { wargear_item_id: 88601, target_entry_id: 8806 }),
  pairing(11, "requires", {
    unit_option_id: 8852,
    target_unit_option_id: 8821,
  }),
  pairing(12, "exclusive", { wargear_item_id: 89001, target_entry_id: 8805 }),
];

const pairingCatalogues = (requirements: object[]) =>
  new Map([
    [
      88,
      sectionCatalogue(88, 880, {
        entries: [
          entry(8801, 880, 1, PER_ENTRY, 60, { mastery_level_max: 3 }),
          entry(8802, 880, 2, PER_ENTRY, 50),
          entry(8803, 880, 3, PER_ENTRY, 120),
          entry(8804, 880, 4, PER_MODEL, 30),
          entry(8805, 880, 5, SEE_DATAFAX, null),
          entry(8806, 880, 6, SEE_DATAFAX, null),
          entry(8807, 880, 7, PER_ENTRY, 40),
          entry(8808, 880, 8, PER_ENTRY, 70),
        ],
        units: [
          unitRow(8801, "Inquisitor", profiles([[8811, "Inquisitor", 1, 1]])),
          unitRow(8802, "Command HQ", profiles([[8812, "Guardsman", 4, 4]])),
          unitRow(8803, "Wolf Lord", profiles([[8813, "Wolf Lord", 1, 1]])),
          unitRow(
            8804,
            "Wolf Guard Pack",
            profiles([[8814, "Wolf Guard", 5, 20]]),
          ),
          unitRow(8805, "Vyper", profiles([]), {
            datafaxes: { id: 885, points: 50, motive_type_id: null },
          }),
          unitRow(8806, "Jetbike", profiles([]), {
            datafaxes: { id: 886, points: 40, motive_type_id: null },
          }),
          unitRow(
            8807,
            "Wolf Guard Champion",
            profiles([[8815, "Champion", 1, 1]]),
          ),
          unitRow(
            8808,
            "Grey Hunter Pack",
            profiles([
              [8816, "Sergeant", 1, 1],
              [8817, "Grey Hunter", 4, 4],
            ]),
          ),
        ],
        weapons: [
          { id: 8861, name: "Force Sword", category_id: null },
          { id: 8862, name: "Force Axe", category_id: null },
          { id: 8863, name: "Autocannon", category_id: null },
          { id: 8864, name: "Heavy Bolter", category_id: null },
          { id: 8865, name: "Flamer", category_id: null },
          { id: 8866, name: "Meltagun", category_id: null },
          { id: 8867, name: "Chainsword", category_id: null },
          { id: 8868, name: "Power Sword", category_id: null },
          { id: 8869, name: "Bolt Pistol", category_id: null },
          { id: 8870, name: "Thunder Hammer", category_id: null },
          { id: 8871, name: "Power Fist", category_id: null },
          { id: 8872, name: "Lightning Claws", category_id: null },
          { id: 8873, name: "Shuriken Catapult", category_id: null },
          { id: 8874, name: "Scatter Laser", category_id: null },
          { id: 8875, name: "Lascannon", category_id: null },
          { id: 8876, name: "Shuriken Cannon", category_id: null },
        ],
        armour: [
          { id: 8891, name: "Terminator Armour" },
          { id: 8892, name: "Storm Shield" },
        ],
        sections: [
          sectionRow(881, "Force Weapons", "model", 1),
          sectionRow(882, "Heavy Weapons", "team", 1),
          sectionRow(883, "Special Weapons", "model", 1),
          sectionRow(884, "Assault Weapons", "model", null),
          sectionRow(885, "Armour", "model", 1),
          sectionRow(886, "Close Combat Weapons", "model", null),
          sectionRow(887, "Pistols", "model", 1),
          sectionRow(888, "Terminator Weapons", "model", 1),
          sectionRow(889, "Terminator Special Weapons", "model", 1),
          sectionRow(890, "Pack Pistols", "model", 1),
          sectionRow(891, "Shields", "model", 1),
        ],
        items: [
          sectionItem(88101, 881, 10, { weapon_id: 8861 }),
          sectionItem(88102, 881, 12, { weapon_id: 8862 }),
          sectionItem(88201, 882, 16, { weapon_id: 8863 }),
          sectionItem(88202, 882, 10, { weapon_id: 8864 }),
          sectionItem(88301, 883, 5, { weapon_id: 8865 }),
          sectionItem(88302, 883, 8, { weapon_id: 8866 }),
          sectionItem(88401, 884, 2, { weapon_id: 8867 }),
          sectionItem(88402, 884, 6, { weapon_id: 8868 }),
          sectionItem(88501, 885, 50, { armour_id: 8891 }),
          sectionItem(88502, 885, 55, { armour_id: 8891, weapon_id: 8871 }),
          sectionItem(88601, 886, 6, { weapon_id: 8868 }),
          sectionItem(88602, 886, 2, { weapon_id: 8867 }),
          sectionItem(88701, 887, 1, { weapon_id: 8869 }),
          sectionItem(88801, 888, 15, { weapon_id: 8870 }),
          sectionItem(88802, 888, 10, { weapon_id: 8871 }),
          sectionItem(88901, 889, 5, { armour_id: 8892 }),
          sectionItem(88902, 889, 14, { weapon_id: 8872 }),
          sectionItem(89001, 890, 1, { weapon_id: 8869 }),
          sectionItem(89101, 891, 5, { armour_id: 8892 }),
        ],
        unitOptions: [
          offeredOption(8821, 8801, {
            name: "Mastery Level",
            option_group: "special",
          }),
          offeredOption(8822, 8801, {
            grant_mode: "take_any",
            restriction: "Psykers only.",
            ...opening(881),
          }),
          offeredOption(8823, 8801, {
            name: "Psychic Hood",
            option_group: "special",
            whole_unit: true,
            restriction: "Psykers only.",
          }),
          offeredOption(8824, 8801, {
            name: "Familiar",
            option_group: "special",
            whole_unit: true,
            restriction: "One in the army.",
          }),
          offeredOption(8825, 8801, {
            name: "Psychic Ward",
            option_group: "special",
            whole_unit: true,
            restriction: "Force weapon only.",
          }),
          offeredOption(8831, 8802, {
            unit_profile_id: 8812,
            grant_mode: "add",
            quantity: 2,
            models_min: 2,
            models_max: 4,
            models_per: 2,
            ...opening(882),
          }),
          offeredOption(8832, 8802, {
            unit_profile_id: 8812,
            grant_mode: "replace",
            quantity: 1,
            ...opening(883, 884),
          }),
          offeredOption(8841, 8803, {
            grant_mode: "take_any",
            ...opening(885, 886, 887),
          }),
          offeredOption(8851, 8804, {
            grant_mode: "add",
            ...opening(888, 889),
          }),
          offeredOption(8852, 8804, { grant_mode: "add", ...opening(890) }),
          offeredOption(8861, 8807, {
            grant_mode: "add",
            quantity: 1,
            ...opening(888, 889),
          }),
          offeredOption(8871, 8808, {
            unit_profile_id: 8816,
            grant_mode: "add",
            ...opening(885),
          }),
          offeredOption(8872, 8808, {
            unit_profile_id: 8817,
            grant_mode: "add",
            ...opening(890, 891),
          }),
        ],
        entryOptions: [
          optionPrice(881, 8801, 8821, 25, PER_MASTERY_LEVEL),
          optionPrice(882, 8801, 8823, 10, PER_ENTRY),
          optionPrice(883, 8801, 8824, 5, PER_ENTRY),
          optionPrice(884, 8801, 8825, 15, PER_ENTRY),
        ],
        datafaxWeapons: [
          fax(88051, 885, 8873, 0, { quantity: 2 }),
          fax(88052, 885, 8874, 1, {
            optional: true,
            alternative: 2,
            points: 35,
          }),
          fax(88053, 885, 8875, 2, {
            optional: true,
            alternative: 2,
            points: 35,
          }),
          fax(88054, 885, 8876, 3, { optional: true, points: 15 }),
          fax(88055, 885, 8874, 4, {
            optional: true,
            alternative: 3,
            alternative_max: 2,
            points: 35,
          }),
          fax(88056, 885, 8875, 5, {
            optional: true,
            alternative: 3,
            alternative_max: 2,
            points: 35,
          }),
          fax(88061, 886, 8873, 0, { quantity: 2 }),
          fax(88062, 886, 8876, 1, {
            optional: true,
            alternative: 2,
            points: 15,
          }),
          fax(88063, 886, 8874, 2, {
            optional: true,
            alternative: 2,
            points: 35,
          }),
        ],
        requirements,
      }),
    ],
  ]);

const paired = pairingCatalogues([...PAIRINGS, ...PAIRINGS_NOT_BUILT]);

function pairingUnit(
  entryId: number,
  key: string,
  from: ReadonlyMap<number, Catalogue> = paired,
): UnitTaken {
  const unit = unitToAdd(
    from,
    listOf({ armyListId: 88 }),
    entryId,
    undefined,
    key,
  );
  if (!unit) {
    throw new Error(`entry ${entryId} gave no unit to add`);
  }
  return unit;
}

const pairingRow = (unit: UnitTaken, optionId: number, from = paired) =>
  optionPanel(from, unit)
    ?.groups.flatMap((group) => group.options)
    .find((offered) => offered.id === optionId);

const pairingItems = (unit: UnitTaken, optionId: number) =>
  (pairingRow(unit, optionId)?.sections ?? []).map((section) => [
    section.name,
    section.items.map((item) => [item.name, item.taken, item.open]),
  ]);

const openItems = (unit: UnitTaken, optionId: number) =>
  (pairingRow(unit, optionId)?.sections ?? []).flatMap((section) =>
    section.items.filter((item) => item.open).map((item) => item.name),
  );

const heldItems = (unit: UnitTaken) =>
  unit.items.map((taken) => [taken.itemId, taken.holders]);

const steppingPair = (
  unit: UnitTaken,
  each: ItemSlot,
  times: number,
): UnitTaken =>
  times < 1
    ? unit
    : steppingPair(stepItem(paired, unit, each, 1), each, times - 1);

const pairingLines = (unit: UnitTaken) =>
  itemLines(paired, unit).map((line) => [
    line.label,
    line.price,
    line.stepped,
    line.more,
  ]);

const FORCE_SWORD = slot(88101, 8822);
const AUTOCANNON = slot(88201, 8831, 8812);
const HEAVY_BOLTER = slot(88202, 8831, 8812);
const FLAMER = slot(88301, 8832, 8812);
const MELTAGUN = slot(88302, 8832, 8812);
const CHAINSWORD = slot(88401, 8832, 8812);
const PLAIN_ARMOUR = slot(88501, 8841);
const FIST_ARMOUR = slot(88502, 8841);
const LORD_SWORD = slot(88601, 8841);
const LORD_PISTOL = slot(88701, 8841);
const HAMMER = slot(88801, 8851);
const FIST = slot(88802, 8851);
const SHIELD = slot(88901, 8851);
const CLAWS = slot(88902, 8851);
const PACK_PISTOL = slot(89001, 8852);

const NO_OTHER_ITEMS =
  "A character in Terminator Armour takes no other items from the wargear list.";
const NO_HEAVY_WEAPON =
  "A character takes the gunner's place, and the Vyper then carries no heavy weapon.";

const pairingCases: ListEditorCase[] = [
  {
    id: "LE-342",
    label:
      "an option that needs another is off, its restriction beneath it as the reason, until the unit holds the other",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const bare = pairingUnit(8801, "inquisitor");
      const psyker = stepOption(paired, bare, 8821, 1);
      const view = (unit: UnitTaken, optionId: number) => {
        const row = pairingRow(unit, optionId);
        return [row?.open, row?.reason, row?.option.restriction];
      };
      expect(problems, "without the level", view(bare, 8823), [
        false,
        "Psykers only.",
        null,
      ]);
      expect(
        problems,
        "a press is refused",
        [
          takeOption(paired, bare, 8823) === bare,
          stepOption(paired, bare, 8823, 1) === bare,
        ],
        [true, true],
      );
      expect(problems, "with the level", view(psyker, 8823), [
        true,
        "Psykers only.",
        null,
      ]);
      expect(
        problems,
        "taken",
        takeOption(paired, psyker, 8823).options.map(
          (taken) => taken.unitOptionId,
        ),
        [8821, 8823],
      );
      expect(
        problems,
        "a restriction with no such row keeps the old form",
        view(bare, 8824),
        [true, null, "One in the army."],
      );
      return problems;
    },
  },
  {
    id: "LE-343",
    label:
      "when the other comes off, the option that needs it and everything taken through it come off with it",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const psyker = takeItem(
        paired,
        takeOption(
          paired,
          stepOption(paired, pairingUnit(8801, "inquisitor"), 8821, 1),
          8823,
        ),
        FORCE_SWORD,
      );
      expect(
        problems,
        "held",
        [psyker.options.map((taken) => taken.unitOptionId), heldItems(psyker)],
        [[8821, 8823, 8822], [[88101, 1]]],
      );
      for (const [what, gone] of [
        ["removed", dropOption(paired, psyker, 8821)],
        ["stepped down", stepOption(paired, psyker, 8821, -1)],
      ] as const) {
        expect(problems, what, [gone.options, gone.items], [[], []]);
      }
      const warded = takeOption(paired, psyker, 8825);
      expect(
        problems,
        "an option that needs a section's option",
        warded.options.map((taken) => taken.unitOptionId),
        [8821, 8823, 8822, 8825],
      );
      expect(
        problems,
        "goes when the section's last item does",
        removeItem(paired, warded, FORCE_SWORD).options.map(
          (taken) => taken.unitOptionId,
        ),
        [8821, 8823],
      );
      expect(
        problems,
        "and all of it with the level",
        dropOption(paired, warded, 8821).options,
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-344",
    label:
      "a section that needs another option stays on the page with its rows off, the rule on the section's own line",
    source: `LB-317 · Later; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const bare = pairingUnit(8801, "inquisitor");
      const psyker = stepOption(paired, bare, 8821, 1);
      expect(problems, "without the level", pairingItems(bare, 8822), [
        [
          "Force Weapons",
          [
            ["Force Sword", false, false],
            ["Force Axe", false, false],
          ],
        ],
      ]);
      expect(
        problems,
        "the rule",
        [
          pairingRow(bare, 8822)?.reason,
          pairingRow(bare, 8822)?.option.restriction,
        ],
        ["Psykers only.", null],
      );
      expect(
        problems,
        "a press is refused",
        takeItem(paired, bare, FORCE_SWORD) === bare,
        true,
      );
      expect(problems, "with the level", openItems(psyker, 8822), [
        "Force Sword",
        "Force Axe",
      ]);
      return problems;
    },
  },
  {
    id: "LE-345",
    label:
      "an option counted in levels is held at one level as at three, and gone at none",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const bare = pairingUnit(8801, "inquisitor");
      const three = takeOption(
        paired,
        [1, 2, 3].reduce((held) => stepOption(paired, held, 8821, 1), bare),
        8823,
      );
      const one = [1, 2].reduce(
        (held) => stepOption(paired, held, 8821, -1),
        three,
      );
      expect(problems, "at three", three.options, [
        { unitOptionId: 8821, levels: 3 },
        { unitOptionId: 8823 },
      ]);
      expect(problems, "at one", one.options, [
        { unitOptionId: 8821, levels: 1 },
        { unitOptionId: 8823 },
      ]);
      expect(
        problems,
        "at none",
        stepOption(paired, one, 8821, -1).options,
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-346",
    label:
      "two options that share their models: two teams of two leave no model for the other option's items",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const hq = pairingUnit(8802, "hq");
      const teams = takeItem(
        paired,
        takeItem(paired, hq, AUTOCANNON),
        HEAVY_BOLTER,
      );
      expect(problems, "before", openItems(hq, 8832), [
        "Flamer",
        "Meltagun",
        "Chainsword",
        "Power Sword",
      ]);
      expect(problems, "teams", heldItems(teams), [
        [88201, 1],
        [88202, 1],
      ]);
      expect(problems, "after", openItems(teams, 8832), []);
      expect(
        problems,
        "a press is refused",
        takeItem(paired, teams, FLAMER) === teams,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-347",
    label:
      "one team of two leaves the other two models for the other option's items",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const team = takeItem(paired, pairingUnit(8802, "hq"), AUTOCANNON);
      const two = steppingPair(team, FLAMER, 3);
      expect(problems, "two and no more", heldItems(two), [
        [88201, 1],
        [88301, 2],
      ]);
      expect(problems, "nothing left", openItems(two, 8832), []);
      expect(
        problems,
        "one of each",
        heldItems(takeItem(paired, takeItem(paired, team, FLAMER), CHAINSWORD)),
        [
          [88201, 1],
          [88301, 1],
          [88401, 1],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-348",
    label:
      "the other option's items leave fewer teams: two models taken leave one team, three leave none",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const hq = pairingUnit(8802, "hq");
      const two = takeItem(paired, takeItem(paired, hq, FLAMER), CHAINSWORD);
      const team = takeItem(paired, two, AUTOCANNON);
      const three = takeItem(paired, two, MELTAGUN);
      expect(problems, "one team", heldItems(team), [
        [88301, 1],
        [88401, 1],
        [88201, 1],
      ]);
      expect(problems, "no second team", openItems(team, 8831), []);
      expect(problems, "three models", heldItems(three), [
        [88301, 1],
        [88401, 1],
        [88302, 1],
      ]);
      expect(problems, "no team", openItems(three, 8831), []);
      expect(
        problems,
        "a press is refused",
        takeItem(paired, three, AUTOCANNON) === three,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-349",
    label:
      "an item that allows no other, on one model: the other sections' rows go off once it is held, it goes off once another section's item is held, and a swap within its own section is still made",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const lord = pairingUnit(8803, "lord");
      const armoured = takeItem(paired, lord, PLAIN_ARMOUR);
      const armed = takeItem(paired, lord, LORD_SWORD);
      expect(problems, "armoured", pairingItems(armoured, 8841), [
        [
          "Armour",
          [
            ["Terminator Armour", true, false],
            ["Terminator Armour", false, true],
          ],
        ],
        [
          "Close Combat Weapons",
          [
            ["Power Sword", false, false],
            ["Chainsword", false, false],
          ],
        ],
        ["Pistols", [["Bolt Pistol", false, false]]],
      ]);
      expect(
        problems,
        "a press on another section is refused",
        [
          takeItem(paired, armoured, LORD_SWORD) === armoured,
          takeItem(paired, armoured, LORD_PISTOL) === armoured,
        ],
        [true, true],
      );
      expect(
        problems,
        "the swap",
        heldItems(takeItem(paired, armoured, FIST_ARMOUR)),
        [[88502, 1]],
      );
      expect(problems, "armed", pairingItems(armed, 8841), [
        [
          "Armour",
          [
            ["Terminator Armour", false, false],
            ["Terminator Armour", false, false],
          ],
        ],
        [
          "Close Combat Weapons",
          [
            ["Power Sword", true, true],
            ["Chainsword", false, true],
          ],
        ],
        ["Pistols", [["Bolt Pistol", false, true]]],
      ]);
      expect(
        problems,
        "a press on the armour is refused",
        takeItem(paired, armed, PLAIN_ARMOUR) === armed,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-350",
    label:
      "an item that allows no other, where holders are counted: with two of five models holding it, each other section totals three at most, and the reverse",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const pack = pairingUnit(8804, "pack");
      const clawed = steppingPair(pack, CLAWS, 2);
      const fists = steppingPair(clawed, FIST, 5);
      const pistols = steppingPair(fists, PACK_PISTOL, 5);
      expect(problems, "models", pack.models, { 8814: 5 });
      expect(problems, "n − c in each other section", heldItems(pistols), [
        [88902, 2],
        [88802, 3],
        [89001, 3],
      ]);
      expect(
        problems,
        "a third is refused while three others hold a Power Fist",
        stepItem(paired, fists, CLAWS, 1) === fists,
        true,
      );
      const broken: UnitTaken = {
        ...pack,
        options: [{ unitOptionId: 8851 }, { unitOptionId: 8852 }],
        items: [
          { itemId: 88902, holder: "model", holders: 2, viaOptionId: 8851 },
          { itemId: 88802, holder: "model", holders: 5, viaOptionId: 8851 },
          { itemId: 89001, holder: "model", holders: 1, viaOptionId: 8852 },
        ],
      };
      expect(
        problems,
        "a list that breaks the rule takes nothing more",
        takeItem(paired, broken, SHIELD) === broken,
        true,
      );
      expect(
        problems,
        "held as a limit is held, the last taken giving way",
        heldItems(removeItem(paired, broken, PACK_PISTOL)),
        [
          [88902, 2],
          [88802, 3],
        ],
      );
      const four = steppingPair(pack, FIST, 4);
      expect(problems, "the reverse", heldItems(steppingPair(four, CLAWS, 3)), [
        [88802, 4],
        [88902, 1],
      ]);
      expect(
        problems,
        "its own section is untouched",
        heldItems(steppingPair(steppingPair(pack, CLAWS, 2), SHIELD, 3)),
        [
          [88902, 2],
          [88901, 3],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-351",
    label:
      "where every item of a section allows no other and all share one armour, the rule is said once for the section; no other section says it",
    source: `LB-317 · Later; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const reasons = (unit: UnitTaken, optionId: number) =>
        (pairingRow(unit, optionId)?.sections ?? []).map((section) => [
          section.name,
          section.reason,
        ]);
      expect(
        problems,
        "the Wolf Lord",
        reasons(pairingUnit(8803, "lord"), 8841),
        [
          ["Armour", NO_OTHER_ITEMS],
          ["Close Combat Weapons", null],
          ["Pistols", null],
        ],
      );
      expect(
        problems,
        "one item of two",
        reasons(pairingUnit(8804, "pack"), 8851),
        [
          ["Terminator Weapons", null],
          ["Terminator Special Weapons", null],
        ],
      );
      expect(
        problems,
        "one armour and no such row",
        reasons(pairingUnit(8808, "hunters"), 8872),
        [
          ["Pack Pistols", null],
          ["Shields", null],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-352",
    label:
      "an item that must be taken with another is one row named for both at the sum of their prices; one press takes both and one removes both",
    source: `LB-321; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const pack = pairingUnit(8804, "pack");
      const row = (unit: UnitTaken, itemId: number) => {
        const item = pairingRow(unit, 8851)
          ?.sections.flatMap((section) => section.items)
          .find((each) => each.slot.itemId === itemId);
        return [item?.name, item?.needed, item?.price, item?.taken, item?.open];
      };
      const taken = takeItem(paired, pack, HAMMER);
      expect(problems, "the row", row(pack, 88801), [
        "Thunder Hammer, Storm Shield",
        "Storm Shield",
        "20pts",
        false,
        true,
      ]);
      expect(problems, "one press", heldItems(taken), [
        [88801, 1],
        [88901, 1],
      ]);
      expect(problems, "taken", row(taken, 88801).slice(3), [true, true]);
      expect(problems, "the other's own row", row(taken, 88901), [
        "Storm Shield",
        null,
        "5pts",
        false,
        true,
      ]);
      expect(
        problems,
        "one press removes both",
        heldItems(removeItem(paired, taken, HAMMER)),
        [],
      );
      expect(
        problems,
        "the price",
        priceOf([taken], "pack", paired),
        priceOf(
          [
            {
              ...pack,
              items: [
                {
                  itemId: 88801,
                  holder: "model",
                  holders: 1,
                  viaOptionId: 8851,
                },
                {
                  itemId: 88901,
                  holder: "model",
                  holders: 1,
                  viaOptionId: 8851,
                },
              ],
            },
          ],
          "pack",
          paired,
        ),
      );
      return problems;
    },
  },
  {
    id: "LE-353",
    label:
      "the pair's row steps both items up and down, and the other item's own row counts and steps only those beyond the pair's",
    source: `LB-321; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const pack = pairingUnit(8804, "pack");
      const two = steppingPair(pack, HAMMER, 2);
      const extra = takeItem(paired, two, SHIELD);
      expect(problems, "two", heldItems(two), [
        [88801, 2],
        [88901, 2],
      ]);
      expect(
        problems,
        "one down",
        heldItems(stepItem(paired, two, HAMMER, -1)),
        [
          [88801, 1],
          [88901, 1],
        ],
      );
      expect(
        problems,
        "the other's own row holds none to step down",
        stepItem(paired, two, SHIELD, -1) === two,
        true,
      );
      expect(problems, "one beyond", heldItems(extra), [
        [88801, 2],
        [88901, 3],
      ]);
      expect(problems, "lines", pairingLines(extra), [
        ["Thunder Hammer, Storm Shield ×2", "40pts", true, true],
        ["Storm Shield", "5pts", true, true],
      ]);
      expect(
        problems,
        "its own row steps down to the pair's",
        heldItems(stepItem(paired, extra, SHIELD, -1)),
        [
          [88801, 2],
          [88901, 2],
        ],
      );
      expect(
        problems,
        "its own row removed leaves the pair's",
        heldItems(removeItem(paired, extra, SHIELD)),
        [
          [88801, 2],
          [88901, 2],
        ],
      );
      expect(
        problems,
        "the pair removed leaves the one beyond",
        heldItems(removeItem(paired, extra, HAMMER)),
        [[88901, 1]],
      );
      expect(
        problems,
        "open while one more of each may be taken",
        heldItems(steppingPair(pack, HAMMER, 6)),
        [
          [88801, 5],
          [88901, 5],
        ],
      );
      const champion = pairingUnit(8807, "champion");
      expect(
        problems,
        "off where the option's count has room for one item and not both",
        [
          openItems(champion, 8861),
          takeItem(paired, champion, slot(88801, 8861)) === champion,
        ],
        [["Power Fist", "Storm Shield", "Lightning Claws"], true],
      );
      expect(
        problems,
        "off where the other has no room",
        stepItem(paired, steppingPair(pack, SHIELD, 5), HAMMER, 1).items.length,
        1,
      );
      return problems;
    },
  },
  {
    id: "LE-354",
    label:
      "the other item never has fewer holders than the item that needs it: a trim of one trims the pair",
    source: `LB-321; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const pack = pairingUnit(8804, "pack");
      const broken: UnitTaken = {
        ...pack,
        options: [{ unitOptionId: 8851 }],
        items: [
          { itemId: 88801, holder: "model", holders: 3, viaOptionId: 8851 },
          { itemId: 88901, holder: "model", holders: 1, viaOptionId: 8851 },
        ],
      };
      expect(
        problems,
        "after a press elsewhere",
        heldItems(takeItem(paired, broken, PACK_PISTOL)),
        [
          [88801, 1],
          [88901, 1],
          [89001, 1],
        ],
      );
      const five = steppingPair(pack, HAMMER, 5);
      const clawed = stepItem(paired, five, CLAWS, 1);
      expect(
        problems,
        "a full section refuses the item that allows no other",
        clawed === five,
        true,
      );
      return problems;
    },
  },
  {
    id: "LE-355",
    label:
      "on the unit's block the pair is one line with its count and the sum, and an item of the pair taken on its own has its own line",
    source: `LB-321; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const pack = pairingUnit(8804, "pack");
      const one = takeItem(paired, pack, HAMMER);
      const alone: UnitTaken = {
        ...pack,
        options: [{ unitOptionId: 8851 }],
        items: [
          { itemId: 88801, holder: "model", holders: 1, viaOptionId: 8851 },
        ],
      };
      expect(problems, "the pair", pairingLines(one), [
        ["Thunder Hammer, Storm Shield", "20pts", true, true],
      ]);
      expect(
        problems,
        "the pair's key is the needing item's",
        itemLines(paired, one).map((line) => line.key),
        [itemKey(HAMMER)],
      );
      expect(
        problems,
        "the shield alone",
        pairingLines(takeItem(paired, pack, SHIELD)),
        [["Storm Shield", "5pts", true, true]],
      );
      expect(
        problems,
        "a saved list that holds the hammer alone",
        pairingLines(alone),
        [["Thunder Hammer", "15pts", true, true]],
      );
      expect(
        problems,
        "and its row can be removed",
        heldItems(removeItem(paired, alone, HAMMER)),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-356",
    label:
      "a ride a character rides takes no optional datafax weapon: each optional row is off with the rule under the group's head, and a unit of the entry with no rider is untouched",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const vyper = pairingUnit(8805, "vyper");
      const ridden: UnitTaken = { ...vyper, mountFor: "farseer" };
      const view = (unit: UnitTaken) =>
        (optionPanel(paired, unit)?.datafax ?? []).map((group) => [
          group.head,
          group.reason,
          group.rows.map((row) => [row.name, row.open]),
        ]);
      expect(problems, "with no rider", view(vyper), [
        [
          "Vyper – one of",
          null,
          [
            ["Scatter Laser", true],
            ["Lascannon", true],
          ],
        ],
        [null, null, [["Shuriken Cannon", true]]],
        [
          "Up to 2 of",
          null,
          [
            ["Scatter Laser", true],
            ["Lascannon", true],
          ],
        ],
      ]);
      expect(problems, "with a rider", view(ridden), [
        [
          "Vyper – one of",
          NO_HEAVY_WEAPON,
          [
            ["Scatter Laser", false],
            ["Lascannon", false],
          ],
        ],
        [null, null, [["Shuriken Cannon", false]]],
        [
          "Up to 2 of",
          NO_HEAVY_WEAPON,
          [
            ["Scatter Laser", false],
            ["Lascannon", false],
          ],
        ],
      ]);
      expect(
        problems,
        "a press is refused",
        [88052, 88053, 88054, 88055].map(
          (rowId) => stepDatafax(paired, ridden, rowId, 1) === ridden,
        ),
        [true, true, true, true],
      );
      expect(
        problems,
        "with no rider a press is taken",
        stepDatafax(paired, vyper, 88052, 1).datafaxWeapons,
        [{ rowId: 88052 }],
      );
      const armed: UnitTaken = {
        ...ridden,
        datafaxWeapons: [{ rowId: 88055 }],
      };
      const more = (unit: UnitTaken) =>
        datafaxLines(paired, unit, undefined).taken.map((line) => [
          line.label,
          line.more,
        ]);
      expect(
        problems,
        "a saved list keeps what it holds, its line takes no more, and the row can be removed",
        [more(armed), dropDatafax(paired, armed, 88055).datafaxWeapons],
        [[["Scatter Laser", false]], []],
      );
      expect(
        problems,
        "with no rider the line takes one more",
        more({ ...vyper, datafaxWeapons: [{ rowId: 88055 }] }),
        [["Scatter Laser", true]],
      );
      return problems;
    },
  },
  {
    id: "LE-357",
    label:
      "a ride whose entry has no such row is unchanged when a character rides it",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const jetbike = pairingUnit(8806, "jetbike");
      const ridden: UnitTaken = { ...jetbike, mountFor: "farseer" };
      expect(
        problems,
        "the panel",
        optionPanel(paired, ridden)?.datafax,
        optionPanel(paired, jetbike)?.datafax,
      );
      expect(
        problems,
        "a press is taken",
        stepDatafax(paired, ridden, 88062, 1).datafaxWeapons,
        [{ rowId: 88062 }],
      );
      return problems;
    },
  },
  {
    id: "LE-358",
    label:
      "a row that names another entry, and a row whose two options are on different units, change nothing",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const without = pairingCatalogues(PAIRINGS);
      const none = pairingCatalogues([]);
      for (const [entryId, key] of [
        [8801, "inquisitor"],
        [8802, "hq"],
        [8803, "lord"],
        [8804, "pack"],
        [8805, "vyper"],
        [8806, "jetbike"],
        [8807, "champion"],
        [8808, "hunters"],
      ] as const) {
        const unit = pairingUnit(entryId, key);
        expect(
          problems,
          `the panel of ${key}`,
          optionPanel(paired, unit),
          optionPanel(without, unit),
        );
      }
      const pack = pairingUnit(8804, "pack");
      expect(
        problems,
        "the pistol is taken with a Vyper in the catalogue",
        heldItems(takeItem(paired, pack, PACK_PISTOL)),
        [[89001, 1]],
      );
      expect(
        problems,
        "with those three rows alone the panel is the panel with none",
        optionPanel(pairingCatalogues(PAIRINGS_NOT_BUILT), pack),
        optionPanel(none, pack),
      );
      return problems;
    },
  },
  {
    id: "LE-359",
    label:
      "an item that allows no other bars the models that can hold it and no others: another profile's rows stay on",
    source: `LB-317; ${PAIRING_SOURCE}`,
    run: () => {
      const problems: string[] = [];
      const hunters = pairingUnit(8808, "hunters");
      const armoured = takeItem(paired, hunters, slot(88501, 8871, 8816));
      expect(problems, "held", heldItems(armoured), [[88501, 1]]);
      expect(problems, "the Grey Hunters' rows", openItems(armoured, 8872), [
        "Bolt Pistol",
        "Storm Shield",
      ]);
      expect(
        problems,
        "taken",
        heldItems(steppingPair(armoured, slot(89001, 8872, 8817), 5)),
        [
          [88501, 1],
          [89001, 4],
        ],
      );
      return problems;
    },
  },
];

const bracketCases: ListEditorCase[] = [
  {
    id: "LE-341",
    label:
      "in the editor an item's bracket is a line of its own at 14px under the name; the army list page's stays beside it, and an item with no bracket gains nothing",
    source: "LB-322",
    run: () => {
      const problems: string[] = [];
      const markup = (itemId: number, rest: object = {}) => {
        const item = worded.items.find((each) => each.id === itemId);
        return item
          ? renderToStaticMarkup(
              createElement(ItemWords, {
                item: wordedItem(worded, item),
                links: false,
                ...rest,
              }),
            )
          : "";
      };
      const spans = (text: string) =>
        [...text.matchAll(/<span class="([^"]*)">/g)].map(([, name]) => name);
      expect(problems, "the editor's", spans(markup(103, { stacked: true })), [
        "whitespace-nowrap",
        "block text-sm",
      ]);
      expect(problems, "the army list page's", spans(markup(103)), [
        "whitespace-nowrap",
        "text-sm",
      ]);
      expect(
        problems,
        "the words are the same",
        markup(103, { stacked: true }).replace(/<[^>]*>/g, ""),
        markup(103).replace(/<[^>]*>/g, ""),
      );
      expect(
        problems,
        "a restriction alone",
        spans(markup(379, { stacked: true })),
        ["whitespace-nowrap", "block text-sm"],
      );
      expect(
        problems,
        "in place of another",
        spans(markup(103, { stacked: true, after: ", in place of Boltgun" })),
        ["whitespace-nowrap", "block text-sm"],
      );
      const plain = worded.items.find(
        (each) => bracketOf(markup(each.id)) === null,
      );
      expect(problems, "an item with no bracket", plain !== undefined, true);
      expect(
        problems,
        "no bracket, no line",
        spans(markup(plain?.id ?? 0, { stacked: true })),
        ["whitespace-nowrap"],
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
        team?.disabled?.why,
        "This list does not include Citadel Journal material.",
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
    label: "the Sentinel is bought one at a time (LB-243)",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const sentinel = add(204, "sentinel");
      expect(problems, "vehicles", sentinel.vehicles, 1);
      expect(problems, "price", priceOf([sentinel], "sentinel"), "75pts");
      expect(problems, "fields", countFields(catalogues, sentinel), []);
      const two = [sentinel, add(204, "sentinel-2")];
      expect(
        problems,
        "two: price",
        listTotal(priceList(catalogues, two), []),
        150,
      );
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
        "4 units · 455pts",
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
      expect(problems, "Leman Russ", modelsLine(catalogues, units[4]), null);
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
        "4 units · 390pts",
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
      expect(problems, "price", priceOf(units, "psyker"), "Not priced");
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
        "0 of 600 points. 1 unit is not priced.",
      );
      const two = [psyker, { ...psyker, key: "second" }, ...canvasList()];
      expect(
        problems,
        "two not priced",
        summaryLine(list, priceList(catalogues, two), []),
        "555 of 600 points. 2 units are not priced.",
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
  ...sectionCases,
  ...startCases,
  ...setCases,
  ...putDownCases,
  ...upgradeCases,
  ...datafaxCases,
  ...datafaxBlockCases,
  ...cardCases,
  ...countCases,
  ...vehicleCardCases,
  ...fittingCases,
  ...pairCases,
  ...blockCases,
  ...webCases,
  ...boughtCases,
  ...rideCases,
  ...mountCases,
  ...cardMountCases,
  ...weaponMountCases,
  ...joinCases,
  ...nameCases,
  ...packCases,
  ...givenNameCases,
  ...splitCases,
  ...leaderCases,
  ...clanCases,
  ...officerCases,
  ...commandCases,
  ...commanderCases,
  ...snapshotCases,
  ...detailsCases,
  ...otherListCases,
  ...lootCases,
  ...factionCases,
  ...modeCases,
  ...bracketCases,
  ...pairingCases,
];
