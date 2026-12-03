import type { Catalogue } from "@/lib/catalogue";
import {
  type BandGroup,
  bandGroups,
  countFields,
  listTotal,
  modelsLine,
  offeredLines,
  orderForSaving,
  priceLabel,
  summaryLine,
  unitToAdd,
  withCount,
} from "@/lib/list-editor";
import { optionName } from "@/lib/option-words";
import { formatAllowance, formatPoints } from "@/lib/points";
import { type UnitTaken, priceList } from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";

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
  entries: [entry(901, 9, 1, 2, 10), entry(902, 9, 2, 2, 10)],
  units: [
    unitRow(901, "Counted", profiles([[9011, "Trooper", 5, 10]])),
    unitRow(902, "Open", profiles([[9021, "Trooper", 1, null]])),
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
        [["Vehicles", 1, 3, 1]],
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
];
