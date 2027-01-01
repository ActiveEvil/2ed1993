import type {
  Catalogue,
  RequirementKind,
  RequirementMode,
} from "@/lib/catalogue";
import {
  armyListName,
  bandGroups,
  bandNote,
  somethingToSave,
  summaryLine,
  unitToAdd,
} from "@/lib/list-editor";
import { listWarnings, statedBands, warningsLine } from "@/lib/list-warnings";
import { priceList } from "@/lib/pricing";
import { commanderRating } from "@/lib/requirements";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";
import { bandLimit, checkTotals } from "@/lib/totals";
import {
  type ListEditorCase,
  entry,
  expect,
  goneUnit,
  listOf,
  offerCatalogue,
  offeredOption,
  profiles,
  unitRow,
  vehicleCard,
  wargearCard,
} from "@/scripts/builder/list-editor-cases";

const SOURCE = "LB-290 and its Laters, LB-292 and its Later";
const REQUIREMENT_SOURCE = "army_list_requirements";
const COPY_SOURCE = "code brief: the list builder's copy, 27 December 2026";
const MAGAZINE_SOURCE = "LB-303";
const NO_WHITE_DWARF = "This list does not include White Dwarf material.";
const NO_JOURNAL = "This list does not include Citadel Journal material.";
const PER_ENTRY = 1;
const PER_MODEL_UPGRADE = 5;

const rule = (id: number, rest: object) => ({
  id,
  unit_category_id: null,
  army_list_entry_id: null,
  set_id: null,
  count: 1,
  min_count: null,
  per_count: 1,
  deduction: 0,
  per_entry_id: null,
  per_category_id: null,
  per_set_id: null,
  per_rule_id: null,
  at_least_one: false,
  note: null,
  qualifier: null,
  label: null,
  ...rest,
});

const set = (
  id: number,
  name: string | null,
  singular: string | null,
  shares_allowance = false,
) => ({ id, name, singular, position: id, shares_allowance });

const members = (set_id: number, ids: number[], heavy: number[] = []) =>
  ids.map((army_list_entry_id, position) => ({
    set_id,
    army_list_entry_id,
    position,
    count_as: heavy.includes(army_list_entry_id) ? 2 : 1,
  }));

type Row = [
  id: number,
  band: number,
  name: string,
  points: number,
  rest?: object,
];

const warned = (
  listId: number,
  bands: object[],
  rows: Row[],
  rest: object = {},
): Catalogue =>
  offerCatalogue(listId, 0, {
    bands: bands.map((band, position) => ({
      min_percent: null,
      max_percent: null,
      position,
      ...band,
    })),
    entries: rows.map(([id, band, , points, more], position) =>
      entry(id, band, position, PER_ENTRY, points, {
        requires_rider: false,
        ...more,
      }),
    ),
    units: rows.map(([id, , name]) =>
      unitRow(id, name, profiles([[id, name, 1, 1]]), { unit_type_id: 1 }),
    ),
    allowanceRules: [],
    allowanceSets: [],
    allowanceSetEntries: [],
    allies: [],
    ...rest,
  });

const ONE = { allowance_max: 1 };

const most = warned(
  70,
  [
    { id: 71, category: "Characters", max_percent: 50 },
    { id: 72, category: "Squads" },
    { id: 73, category: "Support" },
    { id: 74, category: "Auxilia" },
  ],
  [
    [701, 71, "Warlord", 100, ONE],
    [702, 71, "Priest", 10, ONE],
    [703, 71, "Old Tam", 10, ONE],
    [704, 71, "Drillboss", 10],
    [705, 71, "King", 10, ONE],
    [706, 71, "Queen", 10, ONE],
    [707, 71, "Herder", 10, ONE],
    [708, 71, "Zod", 10, ONE],
    [709, 71, "Kaptin", 10],
    [710, 71, "Badruk", 10, ONE],
    [711, 72, "Pack", 10],
    [712, 72, "Korps", 10],
    [713, 72, "Pirates", 10],
    [714, 73, "Tank", 10],
    [715, 73, "Great Tank", 10, ONE],
    [716, 73, "Rhino", 10],
    [717, 74, "Hounds", 10],
    [718, 73, "Gun", 10],
    [719, 71, "Regent", 10, { allowance_max: 2 }],
  ],
  {
    unitOptions: [
      offeredOption(790, 712, {
        unit_profile_id: 712,
        to_unit_profile_id: 704,
      }),
    ],
    allowanceSets: [
      set(1, "priests", "priest", true),
      set(2, "monarchs", "monarch"),
      set(3, null, null, true),
      set(4, "Kaptins", "Kaptin", true),
      set(5, "vehicles", "vehicle"),
    ],
    allowanceSetEntries: [
      ...members(1, [702, 703]),
      ...members(2, [705, 706, 719]),
      ...members(3, [707, 708]),
      ...members(4, [709, 710]),
      ...members(5, [714, 715, 716], [715]),
    ],
    allowanceRules: [
      rule(1, { army_list_entry_id: 702, per_entry_id: 711 }),
      rule(2, { army_list_entry_id: 704, per_entry_id: 712 }),
      rule(3, { set_id: 2, note: "The army takes at most one monarch" }),
      rule(4, { army_list_entry_id: 709, per_entry_id: 713 }),
      rule(5, { set_id: 5, per_entry_id: 711 }),
      rule(6, { unit_category_id: 74, per_entry_id: 701 }),
    ],
  },
);

const least = warned(
  80,
  [
    { id: 81, category: "Characters" },
    { id: 82, category: "Squads", min_percent: 25 },
  ],
  [
    [801, 81, "Warlord", 100, { allowance_min: 1 }],
    [802, 81, "Captain", 10],
    [803, 81, "Lord", 10],
    [804, 81, "Lady", 10],
    [805, 82, "Pirates", 10],
  ],
  {
    allowanceSets: [set(6, null, null)],
    allowanceSetEntries: members(6, [803, 804]),
    allowanceRules: [
      rule(7, { army_list_entry_id: 802, per_entry_id: 805, min_count: 1 }),
      rule(8, { set_id: 6, count: null, min_count: 1 }),
    ],
  },
);

const SERGEANT = 9;

const veteran = warned(
  90,
  [
    { id: 91, category: "Characters", max_percent: 1 },
    { id: 92, category: "Squads" },
    { id: 93, category: "Support" },
  ],
  [
    [
      SERGEANT,
      91,
      "Veteran Sergeant",
      10,
      { points_basis_id: PER_MODEL_UPGRADE },
    ],
    [902, 92, "Squad", 300],
    [903, 93, "Rhino", 50],
  ],
  {
    unitOptions: [
      offeredOption(990, 902, {
        unit_profile_id: 902,
        to_unit_profile_id: SERGEANT,
      }),
    ],
  },
);

const need = (
  id: number,
  kind: RequirementKind,
  mode: RequirementMode | null,
  entry_id: number,
  rest: object = {},
) => ({
  id,
  kind,
  mode,
  entry_id,
  set_id: null,
  unit_option_id: null,
  target_entry_id: null,
  target_set_id: null,
  target_datafax_weapon_id: null,
  count: null,
  label: null,
  subject_profile_id: null,
  variant_id: null,
  under_variant: false,
  ...rest,
});

const CHARACTER = 1;
const SQUAD = 2;
const RIDING = 9590;

const bound = warned(
  95,
  [
    { id: 951, category: "Characters" },
    { id: 952, category: "Squads" },
    { id: 953, category: "Support" },
  ],
  [
    [9501, 951, "Priest", 10],
    [9502, 951, "Smith", 10],
    [9503, 951, "Ranulf", 10],
    [9504, 951, "Guard", 10],
    [9505, 953, "Servitor", 10],
    [9506, 953, "Dreadnought", 10],
    [9507, 953, "Tank", 10],
    [9508, 951, "Acolyte", 10],
    [9509, 951, "Cub", 10],
    [9511, 952, "Pack", 10],
  ],
  {
    units: [
      [9501, "Priest"],
      [9502, "Smith"],
      [9503, "Ranulf"],
      [9504, "Guard"],
      [9505, "Servitor"],
      [9506, "Dreadnought"],
      [9507, "Tank"],
      [9508, "Acolyte"],
      [9509, "Cub"],
      [9511, "Pack"],
    ].map(([id, name]) =>
      unitRow(
        Number(id),
        String(name),
        profiles([[Number(id), String(name), 1, 1]]),
        {
          unit_type_id: id === 9511 ? SQUAD : CHARACTER,
        },
      ),
    ),
    unitOptions: [
      offeredOption(RIDING, 9511, {
        whole_unit: true,
        option_group: "support",
        optional: false,
      }),
    ],
    allowanceSets: [set(7, null, null), set(8, "priests", "priest")],
    allowanceSetEntries: [
      ...members(7, [9501, 9502]),
      ...members(8, [9501, 9502]),
    ],
    requirements: [
      need(1, "requires_unit", null, 9505, { target_entry_id: 9501 }),
      need(2, "requires_unit", null, 9507, { target_entry_id: 9501 }),
      need(3, "requires_unit", null, 9506, { target_set_id: 7 }),
      need(4, "attachment", "leads", 9503, { target_entry_id: 9511 }),
      need(5, "attachment", "must", 9504, { target_entry_id: 9501 }),
      need(6, "attachment", "must", 9508, { target_set_id: 8 }),
      need(7, "attachment", "may", 9505, { target_entry_id: 9501, count: 4 }),
      need(8, "attachment", "must", 9509, { target_entry_id: 9511 }),
      need(9, "attachment", "leads", 9509, { target_entry_id: 9511 }),
      need(10, "unit_composition", "mounted_with", 9503, {
        target_entry_id: 9511,
      }),
    ],
  },
);

const printed = (catalogue: Catalogue, sources: Record<number, string>) => ({
  ...catalogue,
  units: catalogue.units.map((unit) => ({
    ...unit,
    source: sources[unit.id] ?? null,
  })),
});

const magazines = printed(
  warned(
    60,
    [
      { id: 61, category: "Characters" },
      { id: 62, category: "Squads" },
      { id: 63, category: "Support" },
    ],
    [
      [601, 61, "Captain", 50],
      [602, 62, "Centurius", 60],
      [603, 62, "Squad", 100],
      [604, 63, "Scout Bikes", 40],
      [605, 63, "Steed", 10],
    ],
    {
      wargearCards: [
        wargearCard(31, "Combi-Weapon", 5, 1, { origin: "White Dwarf 180" }),
        wargearCard(32, "Storm Shield", 8, 1),
      ],
      vehicleCards: [
        vehicleCard(41, "Smoke Launchers", 3, [1], {
          origin: "Citadel Journal 12",
        }),
        vehicleCard(42, "Searchlight", 1, [1]),
      ],
    },
  ),
  { 602: "White Dwarf 190", 604: "Citadel Journal 9", 605: "White Dwarf 191" },
);

const ALLIES_SOURCE = "LB-304, LB-305, LB-309";
const AVATAR = "Allies may not include an Avatar.";

const named = (
  catalogue: Catalogue,
  name: string,
  factionId: number,
  faction: string,
): Catalogue =>
  ({
    ...catalogue,
    list: {
      id: catalogue.list.id,
      name,
      faction_id: factionId,
      factions: {
        id: factionId,
        name: faction,
        slug: faction.toLowerCase(),
        parent_faction_id: null,
      },
    },
  }) as unknown as Catalogue;

const allyRow = (id: number, ally_faction_id: number, mode: string | null) => ({
  id,
  ally_faction_id,
  ally_army_list_id: null,
  display: true,
  mode,
  position: id,
});

const NAMES_FRIENDS = 31;
const NAMES_AGENTS = 32;
const LOOTS_MACHINES = 38;

const hosting = named(
  warned(
    21,
    [
      { id: 211, category: "Characters" },
      { id: 212, category: "Squads" },
      { id: 213, category: "Support", max_percent: 50 },
      { id: 214, category: "Auxilia" },
    ],
    [
      [2101, 211, "Warlord", 100],
      [2102, 211, "Captain", 50, ONE],
      [2103, 212, "Squad", 100],
      [2104, 213, "Tank", 80],
      [2105, 214, "Hounds", 30],
    ],
    {
      allies: [
        allyRow(NAMES_FRIENDS, 2, null),
        allyRow(NAMES_AGENTS, 5, null),
        allyRow(LOOTS_MACHINES, 3, "looted"),
      ],
      requirements: [
        need(61, "ally_scope", "points", 0, {
          entry_id: null,
          ally_id: NAMES_AGENTS,
          count: 25,
        }),
      ],
    },
  ),
  "Codex: Hosts",
  1,
  "Hosts",
);

const bare = named(
  warned(
    22,
    [
      { id: 221, category: "Characters" },
      { id: 222, category: "Squads" },
    ],
    [
      [2201, 221, "Chief", 100],
      [2202, 222, "Band", 60],
    ],
  ),
  "Codex: Bare",
  9,
  "Bare",
);

const friends = printed(
  named(
    warned(
      23,
      [
        { id: 232, category: "Squads" },
        { id: 231, category: "Characters" },
        { id: 233, category: "Support" },
      ],
      [
        [2301, 231, "Captain", 50, { allowance_min: 1, allowance_max: 1 }],
        [2302, 232, "Squad", 100],
        [2303, 231, "Avatar", 300, { ...ONE, allowed_as_ally: false }],
        [2304, 233, "Tank", 80],
        [2305, 231, "Command HQ", 40],
        [2306, 231, "Kamir", 45],
        [2307, 231, "Warboss", 60],
        [2308, 231, "Nazdreg", 65],
        [2309, 231, "Priest", 30, ONE],
        [2310, 231, "Old Tam", 35, ONE],
        [2311, 231, "Guard", 20],
        [2312, 232, "Centurius", 60],
      ],
      {
        allowanceSets: [
          set(11, "command HQs", "command HQ"),
          set(12, null, null),
          set(13, "priests", "priest", true),
        ],
        allowanceSetEntries: [
          ...members(11, [2305, 2306]),
          ...members(12, [2307, 2308]),
          ...members(13, [2309, 2310]),
        ],
        allowanceRules: [
          rule(21, { set_id: 11, min_count: 1 }),
          rule(22, { set_id: 12 }),
        ],
        requirements: [
          need(71, "attachment", "must", 2311, { target_entry_id: 2301 }),
        ],
      },
    ),
    "Codex: Friends",
    2,
    "Friends",
  ),
  { 2312: "White Dwarf 190" },
);

const cousins = named(
  warned(
    24,
    [{ id: 241, category: "Characters" }],
    [
      [2401, 241, "Captain", 55, ONE],
      [2402, 241, "Avatar", 310, { ...ONE, allowed_as_ally: false }],
    ],
  ),
  "Codex Army Lists: Friends",
  2,
  "Friends",
);

const machines = printed(
  named(
    warned(
      25,
      [
        { id: 251, category: "Characters" },
        { id: 253, category: "Support" },
      ],
      [
        [2501, 251, "Mek", 40],
        [2502, 253, "Wagon", 70],
        [2503, 253, "Gun", 25],
        [2504, 253, "Engine", 90, { allowed_as_ally: false }],
      ],
    ),
    "Codex: Machines",
    3,
    "Machines",
  ),
  { 2502: "White Dwarf 200" },
);

const agents = named(
  warned(
    26,
    [{ id: 261, category: "Characters" }],
    [
      [2601, 261, "Canoness", 77],
      [2602, 261, "Assassin", 100],
      [2603, 261, "Judge", 84],
      [2604, 261, "Preacher", 10, { points: null }],
    ],
  ),
  "Codex Army Lists: Agents",
  5,
  "Agents",
);

const catalogues = new Map([
  [21, hosting],
  [22, bare],
  [23, friends],
  [24, cousins],
  [25, machines],
  [26, agents],
  [60, magazines],
  [70, most],
  [80, least],
  [90, veteran],
  [95, bound],
]);

const taking = (listId: number, entryIds: number[]): UnitTaken[] =>
  entryIds.map((entryId, index) => {
    const unit = unitToAdd(
      catalogues,
      listOf({ armyListId: listId }),
      entryId,
      undefined,
      `${entryId}-${index}`,
    );
    if (!unit) {
      throw new Error(`entry ${entryId} gave no unit to add`);
    }
    return unit;
  });

const of = (
  listId: number,
  army: UnitTaken[],
  rest: Partial<SavedList> = {},
  gone: GoneRow[] = [],
) =>
  listWarnings(
    catalogues,
    listOf({ armyListId: listId, ...rest }),
    army,
    gone,
    priceList(catalogues, army),
  );

const lines = (result: ReturnType<typeof listWarnings>) =>
  [...result.bands].map(([band, held]) => [
    band,
    held.map(({ count, rule, units }) => [
      rule ? `${count} ${rule}` : count,
      units.map((unit) => unit.name),
    ]),
  ]);

const linked = (result: ReturnType<typeof listWarnings>) =>
  [...result.bands].map(([band, held]) => [
    band,
    held.map(({ count, units }) => [
      count,
      units.map((unit) => [unit.name, unit.blockKey]),
    ]),
  ]);

const through = (allyId: number, units: UnitTaken[]): UnitTaken[] =>
  units.map((unit) => ({ ...unit, allyId }));

const grouped = (
  listId: number,
  army: UnitTaken[],
  gone: GoneRow[] = [],
  rest: Partial<SavedList> = {},
  open?: boolean,
  order?: number[],
) =>
  bandGroups(
    catalogues,
    listOf({ armyListId: listId, pointsLimit: 1000, ...rest }),
    army,
    gone,
    priceList(catalogues, army),
    open,
    order,
  );

const orderOf = (groups: ReturnType<typeof bandGroups>) =>
  groups.flatMap((group) => group.units).map((unit) => unit.key);

const heads = (groups: ReturnType<typeof bandGroups>) =>
  groups.map((group) => [group.name, group.note]);

const standingIn = (groups: ReturnType<typeof bandGroups>, name: string) => {
  const group = groups.find((each) => each.name === name);
  return (
    group && {
      units: group.units.map((unit) => unit.key),
      gone: group.gone.map((row) => row.unitId),
      lists: group.lists.map((each) => [
        each.listId,
        each.name,
        each.note,
        each.units.map((unit) => unit.key),
        each.gone.map((row) => row.unitId),
      ]),
    }
  );
};

const underAllies = (result: ReturnType<typeof listWarnings>) =>
  result.allies.map(({ count, rule, units }) => [
    count,
    rule,
    units.map((unit) => [unit.name, unit.blockKey]),
  ]);

const tied = (
  unit: UnitTaken,
  target: UnitTaken,
  mode: NonNullable<UnitTaken["attachedTo"]>["mode"],
): UnitTaken => ({ ...unit, attachedTo: { unitKey: target.key, mode } });

const upgraded = (unit: UnitTaken, unitOptionId: number): UnitTaken => ({
  ...unit,
  options: [...unit.options, { unitOptionId, models: 1 }],
});

export const listWarningCases: ListEditorCase[] = [
  {
    id: "LE-270",
    label: "an entry over its own allowance, its units numbered and named",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const [first, second] = taking(70, [701, 701]);
      const result = of(70, [first, { ...second, givenName: "Yarrick" }]);
      expect(problems, "lines", lines(result), [
        [
          71,
          [
            [
              "The limit for Warlord is 1. The army has 2.",
              ["Warlord 1", "Yarrick"],
            ],
          ],
        ],
      ]);
      expect(problems, "bar", warningsLine(result), "The list has 1 warning.");
      return problems;
    },
  },
  {
    id: "LE-271",
    label:
      "where one limit covers another one warning shows, and otherwise both",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const priest = "Up to one more per Pack.";
      expect(problems, "own covers", lines(of(70, taking(70, [702, 702]))), [
        [
          71,
          [
            [
              `The limit for Priest is 1. The army has 2. ${priest}`,
              ["Priest 1", "Priest 2"],
            ],
          ],
        ],
      ]);
      expect(problems, "mixed", lines(of(70, taking(70, [702, 703]))), [
        [
          71,
          [
            [
              "The limit for Priests is 1. The army has 2.",
              ["Priest", "Old Tam"],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "shared covers",
        lines(of(70, taking(70, [702, 702, 703]))),
        [
          [
            71,
            [
              [
                "The limit for Priests is 1. The army has 3.",
                ["Priest 1", "Priest 2", "Old Tam"],
              ],
            ],
          ],
        ],
      );
      const neither = of(70, taking(70, [709, 709, 710]));
      expect(problems, "neither covers", lines(neither), [
        [
          71,
          [
            [
              "The limit for Kaptin is 0. The army has 2. Up to one per Pirates.",
              ["Kaptin 1", "Kaptin 2"],
            ],
            [
              "The limit for Kaptins is 1. The army has 3.",
              ["Kaptin 1", "Kaptin 2", "Badruk"],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "neither, bar",
        warningsLine(neither),
        "The list has 2 warnings.",
      );
      return problems;
    },
  },
  {
    id: "LE-272",
    label:
      "an army rule takes no subject, and one entry's excess shows as the entry's",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "mixed", lines(of(70, taking(70, [705, 706]))), [
        [
          71,
          [
            [
              "The limit is 1. The army has 2. The army takes at most one monarch.",
              ["King", "Queen"],
            ],
          ],
        ],
      ]);
      expect(problems, "one entry", lines(of(70, taking(70, [705, 705]))), [
        [
          71,
          [["The limit for King is 1. The army has 2.", ["King 1", "King 2"]]],
        ],
      ]);
      expect(
        problems,
        "the army's limit is the lower",
        lines(of(70, taking(70, [719, 719, 719]))),
        [
          [
            71,
            [
              [
                "The limit is 1. The army has 3. The army takes at most one monarch.",
                ["Regent 1", "Regent 2", "Regent 3"],
              ],
            ],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-273",
    label: "a stand-in set with no name takes its members' names",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "lines", lines(of(70, taking(70, [707, 708]))), [
        [
          71,
          [
            [
              "The limit for Herder or Zod is 1. The army has 2.",
              ["Herder", "Zod"],
            ],
          ],
        ],
      ]);
      return problems;
    },
  },
  {
    id: "LE-274",
    label:
      "a rule on a set or a band opens with the count, and a unit's own limit stands beside it",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const vehicles =
        "Vehicles (Tank, Great Tank, which counts as two and Rhino): up to one per Pack.";
      const lone = lines(of(70, taking(70, [711, 715])));
      expect(problems, "counts as two", lone, [
        [73, [[`The limit is 1. The army has 2. ${vehicles}`, ["Great Tank"]]]],
      ]);
      expect(problems, "both", lines(of(70, taking(70, [715, 715]))), [
        [
          73,
          [
            [
              `The limit is 0. The army has 4. ${vehicles}`,
              ["Great Tank 1", "Great Tank 2"],
            ],
            [
              "The limit for Great Tank is 1. The army has 2.",
              ["Great Tank 1", "Great Tank 2"],
            ],
          ],
        ],
      ]);
      expect(problems, "band", lines(of(70, taking(70, [717]))), [
        [
          74,
          [
            [
              "The limit is 0. The army has 1. Up to one per Warlord.",
              ["Hounds"],
            ],
          ],
        ],
      ]);
      return problems;
    },
  },
  {
    id: "LE-275",
    label:
      "a unit counted through its upgrade is named under the limit's band, and a ride links to its rider's block",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const [korps, boss] = taking(70, [712, 704]);
      expect(problems, "upgrade", lines(of(70, [upgraded(korps, 790), boss])), [
        [
          71,
          [
            [
              "The limit for Drillboss is 1. The army has 2. Up to one per Korps.",
              ["Korps", "Drillboss"],
            ],
          ],
        ],
      ]);
      const [lord, rhino] = taking(70, [701, 716]);
      const ride = of(70, [lord, { ...rhino, transportFor: lord.key }]);
      expect(problems, "ride", ride.bands.get(73)?.[0].units, [
        { key: rhino.key, name: "Rhino", blockKey: lord.key },
      ]);
      return problems;
    },
  },
  {
    id: "LE-276",
    label: "a band's points stand first, and the points line leads the bar's",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const army = taking(70, [701, 701]);
      const both = of(70, army, { pointsLimit: 199 });
      expect(problems, "lines", lines(both), [
        [
          71,
          [
            ["The limit for Characters is 99.5 points. The army has 200.", []],
            [
              "The limit for Warlord is 1. The army has 2.",
              ["Warlord 1", "Warlord 2"],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "bar",
        warningsLine(both),
        "The list is 1 point over its limit. It has 2 more warnings.",
      );
      expect(problems, "count", both.count, 3);
      const [pack] = taking(70, [711]);
      const alone = of(70, [pack], { pointsLimit: 5 });
      expect(
        problems,
        "alone",
        warningsLine(alone),
        "The list is 5 points over its limit.",
      );
      expect(
        problems,
        "at the limit",
        of(70, [pack], { pointsLimit: 10 }).count,
        0,
      );
      expect(problems, "nothing", warningsLine(of(70, [pack])), null);
      return problems;
    },
  },
  {
    id: "LE-277",
    label:
      "every minimum warns from the first unit, naming none, and an empty list is silent",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(problems, "empty", of(80, []).count, 0);
      expect(problems, "empty, lines", lines(of(80, [])), []);
      expect(problems, "one unit", lines(of(80, taking(80, [805]))), [
        [82, [["The minimum for Squads is 150 points. The army has 10.", []]]],
        [
          81,
          [
            ["The minimum for Warlord is 1. The army has none.", []],
            [
              "The minimum for Captain is 1. The army has none. Exactly one per Pirates.",
              [],
            ],
            [
              "The minimum is 1. The army has none. The army takes at least one Lord or Lady.",
              [],
            ],
          ],
        ],
      ]);
      return problems;
    },
  },
  {
    id: "LE-278",
    label:
      "a unit no longer in the army list counts in the points limit and its band's",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const gone = [goneUnit("lost", "Characters", 250, { army_list_id: 70 })];
      const result = of(70, taking(70, [701]), { pointsLimit: 340 }, gone);
      expect(problems, "lines", lines(result), [
        [
          71,
          [["The limit for Characters is 170 points. The army has 350.", []]],
        ],
      ]);
      expect(
        problems,
        "bar",
        warningsLine(result),
        "The list is 10 points over its limit. It has 1 more warning.",
      );
      expect(
        problems,
        "alone",
        warningsLine(
          of(80, [], {}, [
            goneUnit("lost", "Characters", 250, { army_list_id: 80 }),
          ]),
        ),
        "The list has 3 warnings.",
      );
      return problems;
    },
  },
  {
    id: "LE-279",
    label:
      "a band's head gives the points its limit is checked against, with or without a unit",
    source: SOURCE,
    run: () => {
      const problems: string[] = [];
      const [squad, rhino] = taking(90, [902, 903]);
      const army = [
        upgraded(squad, 990),
        { ...rhino, transportFor: squad.key },
      ];
      const list = listOf({ armyListId: 90 });
      expect(
        problems,
        "heads",
        bandGroups(catalogues, list, army, [], priceList(catalogues, army)).map(
          (group) => [group.name, group.note],
        ),
        [
          ["Characters", "10pts · limit 6pts"],
          ["Squads", "1 unit · 300pts"],
          ["Support", "50pts"],
        ],
      );
      expect(problems, "strip", lines(of(90, army)), [
        [91, [["The limit for Characters is 6 points. The army has 10.", []]]],
      ]);
      expect(problems, "nothing held", bandNote(0, 0, false), null);
      return problems;
    },
  },
  {
    id: "LE-280",
    label: "a muted list's bar counts every warning, and says nothing of none",
    source: "LB-291, LB-292",
    run: () => {
      const problems: string[] = [];
      const army = taking(70, [711]);
      const bar = (muted: number) =>
        summaryLine(
          listOf({ armyListId: 70 }),
          priceList(catalogues, army),
          [],
          0,
          muted,
        );
      expect(problems, "none", bar(0), "10 of 600 points");
      expect(problems, "one", bar(1), "10 of 600 points. 1 warning is muted.");
      expect(
        problems,
        "three",
        bar(3),
        "10 of 600 points. 3 warnings are muted.",
      );
      return problems;
    },
  },
  {
    id: "LE-281",
    label: "a warning holds its count apart from its rule, and no rule as none",
    source: "LB-292 · Later (2)",
    run: () => {
      const problems: string[] = [];
      const parts = (result: ReturnType<typeof listWarnings>) =>
        [...result.bands.values()].flatMap((held) =>
          held.map(({ count, rule }) => [count, rule]),
        );
      const [korps, boss] = taking(70, [712, 704]);
      expect(problems, "rule", parts(of(70, [upgraded(korps, 790), boss])), [
        [
          "The limit for Drillboss is 1. The army has 2.",
          "Up to one per Korps.",
        ],
      ]);
      expect(
        problems,
        "none",
        parts(of(70, taking(70, [701, 701]), { pointsLimit: 199 })),
        [
          ["The limit for Characters is 99.5 points. The army has 200.", null],
          ["The limit for Warlord is 1. The army has 2.", null],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-282",
    label:
      "a band's head sets its points against its limit, and a band with no limit stays as built",
    source: "LB-290 · Later (7)",
    run: () => {
      const problems: string[] = [];
      const heads = (listId: number, army: UnitTaken[], rest = {}) =>
        bandGroups(
          catalogues,
          listOf({ armyListId: listId, ...rest }),
          army,
          [],
          priceList(catalogues, army),
        ).map((group) => [group.name, group.note]);
      expect(problems, "max", heads(70, taking(70, [701, 702, 711])), [
        ["Characters", "2 units · 110pts · limit 300pts"],
        ["Squads", "1 unit · 10pts"],
        ["Support", null],
        ["Auxilia", null],
      ]);
      expect(
        problems,
        "min",
        heads(80, taking(80, [801, 805]), { pointsLimit: 2000 }),
        [
          ["Characters", "1 unit · 100pts"],
          ["Squads", "1 unit · 10pts · minimum 500pts"],
        ],
      );
      expect(problems, "nothing held", heads(80, taking(80, [801]))[1], [
        "Squads",
        null,
      ]);
      const variant = {
        ...least,
        requirements: [{ kind: "army_variant", id: 5 }],
      } as unknown as Catalogue;
      expect(problems, "limit", bandLimit(least, 82, 600), {
        kind: "min",
        points: 150,
      });
      expect(problems, "variant", bandLimit(variant, 82, 600, 5), null);
      expect(problems, "no band", bandLimit(least, 81, 600), null);
      const limit = { kind: "max" as const, points: 150 };
      expect(
        problems,
        "points and no unit",
        bandNote(0, 50, true, limit),
        "50pts · limit 150pts",
      );
      expect(problems, "no points", bandNote(0, 0, true, limit), null);
      return problems;
    },
  },
  {
    id: "LE-283",
    label:
      "the page's Strategy Rating is the commander's own where their profile holds one",
    source: "LB-122 · Later",
    run: () => {
      const problems: string[] = [];
      const rated = new Map([
        [
          80,
          {
            ...least,
            units: least.units.map((unit) =>
              unit.id === 801
                ? {
                    ...unit,
                    unit_profiles: unit.unit_profiles.map((profile) => ({
                      ...profile,
                      strategy_rating: 5,
                    })),
                  }
                : unit,
            ),
          } as unknown as Catalogue,
        ],
      ]);
      const army = taking(80, [801, 802, 805]);
      const [warlord, captain, pirates] = army.map((unit) => unit.key);
      expect(problems, "own", commanderRating(rated, army, warlord), 5);
      expect(
        problems,
        "none held",
        commanderRating(rated, army, captain),
        null,
      );
      expect(problems, "a squad", commanderRating(rated, army, pirates), null);
      expect(
        problems,
        "no commander",
        commanderRating(rated, army, null),
        null,
      );
      expect(
        problems,
        "not in the army",
        commanderRating(rated, [army[1]], warlord),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-284",
    label:
      "a list holds something to save while it has unsaved changes, a moved price or a moved row",
    source: "LB-127 · Later (3)",
    run: () => {
      const problems: string[] = [];
      expect(problems, "nothing", somethingToSave(false, 0, 0), false);
      expect(problems, "unsaved", somethingToSave(true, 0, 0), true);
      expect(problems, "a price", somethingToSave(false, 1, 0), true);
      expect(problems, "a row", somethingToSave(false, 0, 2), true);
      return problems;
    },
  },
  {
    id: "LE-285",
    label:
      "the page leaves out a band with no units, no points and no warning to show",
    source: "LB-294",
    run: () => {
      const problems: string[] = [];
      const stated = (listId: number, army: UnitTaken[], muted = false) => {
        const list = listOf({ armyListId: listId });
        const prices = priceList(catalogues, army);
        return statedBands(
          bandGroups(catalogues, list, army, [], prices),
          listWarnings(catalogues, list, army, [], prices),
          muted,
        ).map((group) => group.name);
      };
      const warlord = taking(80, [801]);
      expect(problems, "empty", stated(70, taking(70, [701, 711])), [
        "Characters",
        "Squads",
      ]);
      expect(problems, "a warning", stated(80, warlord), [
        "Characters",
        "Squads",
      ]);
      expect(problems, "muted", stated(80, warlord, true), ["Characters"]);
      const [squad] = taking(90, [902]);
      expect(problems, "points", stated(90, [upgraded(squad, 990)], true), [
        "Characters",
        "Squads",
      ]);
      expect(problems, "no units", stated(80, []), []);
      return problems;
    },
  },
  {
    id: "LE-286",
    label:
      "a unit the army needs and lacks warns once in its own band, naming the units that need it",
    source: REQUIREMENT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const lacking = of(95, taking(95, [9505, 9507, 9506]));
      expect(problems, "lacking", lines(lacking), [
        [
          951,
          [
            [
              "The minimum for Priest is 1. The army has none.",
              ["Servitor", "Tank"],
            ],
            [
              "The minimum for Priest or Smith is 1. The army has none.",
              ["Dreadnought"],
            ],
          ],
        ],
      ]);
      expect(
        problems,
        "bar",
        warningsLine(lacking),
        "The list has 2 warnings.",
      );
      expect(problems, "count", lacking.count, 2);
      expect(
        problems,
        "one of the set",
        lines(of(95, taking(95, [9506, 9502]))),
        [],
      );
      expect(
        problems,
        "met",
        lines(of(95, taking(95, [9505, 9507, 9506, 9501]))),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-287",
    label:
      "a unit that leads or joins another and does neither warns under its own name, like units together",
    source: REQUIREMENT_SOURCE,
    run: () => {
      const problems: string[] = [];
      expect(
        problems,
        "apart",
        lines(of(95, taking(95, [9503, 9503, 9504, 9508, 9511, 9501]))),
        [
          [
            951,
            [
              ["Ranulf must lead Pack.", ["Ranulf 1", "Ranulf 2"]],
              ["Guard must join Priest.", ["Guard"]],
              ["Acolyte must join priest.", ["Acolyte"]],
            ],
          ],
        ],
      );
      const [ranulf, pack] = taking(95, [9503, 9511]);
      expect(
        problems,
        "leading",
        lines(of(95, [tied(ranulf, pack, "leads"), pack])),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-288",
    label:
      "a short bodyguard, a unit joined to one with no leader, two leaders and a leader on foot each warn",
    source: REQUIREMENT_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [priest, servitor] = taking(95, [9501, 9505]);
      expect(
        problems,
        "bodyguard",
        lines(of(95, [priest, tied(servitor, priest, "may")])),
        [
          [
            953,
            [
              [
                "The minimum for Servitor is 4. Priest has 1.",
                ["Priest", "Servitor"],
              ],
            ],
          ],
        ],
      );
      const [pack, cub, first, second] = taking(95, [9511, 9509, 9503, 9503]);
      expect(
        problems,
        "no leader",
        lines(of(95, [pack, tied(cub, pack, "must")])),
        [
          [
            951,
            [
              [
                "Cub is attached to Pack, which has no leader.",
                ["Cub", "Pack"],
              ],
            ],
          ],
        ],
      );
      expect(
        problems,
        "led",
        lines(
          of(95, [pack, tied(cub, pack, "must"), tied(first, pack, "leads")]),
        ),
        [],
      );
      expect(
        problems,
        "two leaders",
        lines(
          of(95, [
            pack,
            tied(first, pack, "leads"),
            tied(second, pack, "leads"),
          ]),
        ),
        [
          [
            952,
            [
              [
                "Pack has 2 leaders. The limit is 1.",
                ["Pack", "Ranulf 1", "Ranulf 2"],
              ],
            ],
          ],
        ],
      );
      const riding = upgraded(pack, RIDING);
      expect(
        problems,
        "on foot",
        lines(of(95, [riding, tied(first, riding, "leads")])),
        [
          [
            951,
            [
              [
                "Ranulf is on foot and leads Pack, which is mounted.",
                ["Ranulf", "Pack"],
              ],
            ],
          ],
        ],
      );
      return problems;
    },
  },
  {
    id: "LE-289",
    label: "a band under its minimum with nothing in it says none",
    source: COPY_SOURCE,
    run: () => {
      const problems: string[] = [];
      const result = of(80, taking(80, [801]));
      expect(
        problems,
        "none",
        result.bands.get(82)?.map((warning) => warning.count),
        ["The minimum for Squads is 150 points. The army has none."],
      );
      expect(problems, "bar", warningsLine(result), "The list has 2 warnings.");
      return problems;
    },
  },
  {
    id: "LE-290",
    label:
      "a note names the unit's own army list, the host's where that is not loaded, and no name where neither is",
    source: COPY_SOURCE,
    run: () => {
      const problems: string[] = [];
      const named = new Map([
        [70, { ...most, list: { ...most.list, name: "Codex: Most" } }],
        [80, { ...least, list: { ...least.list, name: "Codex: Least" } }],
      ]);
      const host = listOf({ armyListId: 70 });
      expect(problems, "own", armyListName(named, host, 80), "Codex: Least");
      expect(problems, "host", armyListName(named, host, 99), "Codex: Most");
      expect(
        problems,
        "neither",
        armyListName(new Map(), host, 70),
        "The army list",
      );
      return problems;
    },
  },
  {
    id: "LE-295",
    label:
      "a White Dwarf unit on a list without White Dwarf is warned of under its band by name, and not where the list includes it",
    source: MAGAZINE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [captain, centurius] = taking(60, [601, 602]);
      const army = [captain, { ...centurius, givenName: "Old Faithful" }];
      const off = of(60, army, { includeWhiteDwarf: false });
      expect(problems, "off", linked(off), [
        [62, [[NO_WHITE_DWARF, [["Old Faithful", centurius.key]]]]],
      ]);
      expect(
        problems,
        "no rule line",
        off.bands.get(62)?.map((warning) => warning.rule),
        [null],
      );
      expect(problems, "bar", warningsLine(off), "The list has 1 warning.");
      const on = of(60, army, { includeWhiteDwarf: true });
      expect(problems, "on", linked(on), []);
      expect(problems, "bar, on", warningsLine(on), null);
      return problems;
    },
  },
  {
    id: "LE-296",
    label:
      "a held card from a magazine that is off is named by the card and linked to its holder's block; a ride and a ride's card link to the rider's",
    source: MAGAZINE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [captain, squad, steed] = taking(60, [601, 603, 605]);
      const armed: UnitTaken = {
        ...squad,
        wargearCards: [
          { cardId: 32, profileId: 603 },
          { cardId: 31, profileId: 603 },
        ],
        vehicleCards: [{ cardId: 42 }],
      };
      expect(
        problems,
        "a wargear card",
        linked(of(60, [captain, armed], { includeWhiteDwarf: false })),
        [[62, [[NO_WHITE_DWARF, [["Combi-Weapon", squad.key]]]]]],
      );
      const ridden: UnitTaken = {
        ...steed,
        mountFor: captain.key,
        vehicleCards: [{ cardId: 41 }],
      };
      expect(
        problems,
        "a ride and its card",
        linked(of(60, [captain, ridden], { includeWhiteDwarf: false })),
        [
          [
            61,
            [
              [NO_WHITE_DWARF, [["Steed", captain.key]]],
              [NO_JOURNAL, [["Smoke Launchers", captain.key]]],
            ],
          ],
        ],
      );
      expect(
        problems,
        "both on",
        linked(
          of(60, [captain, armed, ridden], { includeCitadelJournal: true }),
        ),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-297",
    label: "a Citadel Journal unit takes the Journal's sentence",
    source: MAGAZINE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [bikes] = taking(60, [604]);
      expect(problems, "off", linked(of(60, [bikes])), [
        [63, [[NO_JOURNAL, [["Scout Bikes", bikes.key]]]]],
      ]);
      expect(
        problems,
        "on",
        linked(of(60, [bikes], { includeCitadelJournal: true })),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-298",
    label:
      "a unit and a card in one band share one strip in the army's order, it stands after the band's other warnings, and the bar counts it",
    source: MAGAZINE_SOURCE,
    run: () => {
      const problems: string[] = [];
      const limited = new Map([
        [
          60,
          {
            ...magazines,
            entries: magazines.entries.map((row) =>
              row.id === 602 ? { ...row, allowance_max: 1 } : row,
            ),
          },
        ],
      ]);
      const [squad, first, second] = taking(60, [603, 602, 602]);
      const army: UnitTaken[] = [
        { ...squad, wargearCards: [{ cardId: 31, profileId: 603 }] },
        first,
        second,
      ];
      const result = listWarnings(
        limited,
        listOf({ armyListId: 60, includeWhiteDwarf: false }),
        army,
        [],
        priceList(limited, army),
      );
      expect(problems, "strips", linked(result), [
        [
          62,
          [
            [
              "The limit for Centurius is 1. The army has 2.",
              [
                ["Centurius 1", first.key],
                ["Centurius 2", second.key],
              ],
            ],
            [
              NO_WHITE_DWARF,
              [
                ["Combi-Weapon", squad.key],
                ["Centurius 1", first.key],
                ["Centurius 2", second.key],
              ],
            ],
          ],
        ],
      ]);
      expect(problems, "count", result.count, 2);
      expect(problems, "bar", warningsLine(result), "The list has 2 warnings.");
      return problems;
    },
  },
  {
    id: "LE-306",
    label:
      "Allies stands directly after Support, last on a host with no Support band, and not at all with no ally; its head is its count, and the allied points are in Support's",
    source: ALLIES_SOURCE,
    run: () => {
      const problems: string[] = [];
      const own = taking(21, [2101, 2104, 2105]);
      const allied = through(NAMES_FRIENDS, taking(23, [2301, 2302]));
      expect(problems, "with allies", heads(grouped(21, [...own, ...allied])), [
        ["Characters", "1 unit · 100pts"],
        ["Squads", null],
        ["Support", "1 unit · 230pts · limit 500pts"],
        ["Allies", "2 units"],
        ["Auxilia", "1 unit · 30pts"],
      ]);
      expect(problems, "one ally", heads(grouped(21, [allied[0]])).at(-2), [
        "Allies",
        "1 unit",
      ]);
      expect(
        problems,
        "no ally",
        heads(grouped(21, own)).map(([name]) => name),
        ["Characters", "Squads", "Support", "Auxilia"],
      );
      const groups = grouped(21, [...own, ...allied]);
      expect(
        problems,
        "points",
        groups.find((each) => each.key === "allies")?.points,
        0,
      );
      expect(
        problems,
        "not in a host band of the same name",
        [
          standingIn(groups, "Characters")?.units,
          standingIn(groups, "Squads")?.units,
          standingIn(groups, "Allies")?.units,
        ],
        [[own[0].key], [], [allied[1].key, allied[0].key]],
      );
      const lost = goneUnit("lost", "Auxilia", 20, { army_list_id: 22 });
      expect(
        problems,
        "no Support band",
        heads(
          grouped(22, [...taking(22, [2201]), ...taking(23, [2302])], [lost]),
        ),
        [
          ["Characters", "1 unit · 100pts"],
          ["Squads", null],
          ["Auxilia", "1 unit · 20pts"],
          ["Allies", "1 unit"],
        ],
      );
      expect(
        problems,
        "the order saved",
        bandGroups(
          catalogues,
          listOf({ armyListId: 21 }),
          [...allied, ...own],
          [],
          priceList(catalogues, [...allied, ...own]),
        )
          .flatMap((group) => group.units)
          .map((unit) => unit.key),
        [own[0].key, own[1].key, allied[1].key, allied[0].key, own[2].key],
      );
      return problems;
    },
  },
  {
    id: "LE-307",
    label:
      "two allied lists make two groups in list order, each under its army list's name with its units in its own list's order, band and then entry",
    source: ALLIES_SOURCE,
    run: () => {
      const problems: string[] = [];
      const [mek, gun] = taking(25, [2501, 2503]);
      const [tank, captain, squad, guard] = through(
        NAMES_FRIENDS,
        taking(23, [2304, 2301, 2302, 2311]),
      );
      const groups = grouped(21, [mek, tank, gun, guard, captain, squad]);
      expect(problems, "Allies", standingIn(groups, "Allies"), {
        units: [squad.key, captain.key, guard.key, tank.key, mek.key, gun.key],
        gone: [],
        lists: [
          [
            23,
            "Codex: Friends",
            null,
            [squad.key, captain.key, guard.key, tank.key],
            [],
          ],
          [25, "Codex: Machines", null, [mek.key, gun.key], []],
        ],
      });
      expect(problems, "a host band has none", standingIn(groups, "Support"), {
        units: [],
        gone: [],
        lists: [],
      });
      return problems;
    },
  },
  {
    id: "LE-308",
    label:
      "loot stands in Support after the host's own units, in name order under no head; the same list's units taken as allies stand in Allies",
    source: "LB-309, LB-304",
    run: () => {
      const problems: string[] = [];
      const [tank] = taking(21, [2104]);
      const [wagon, gun, mek, second] = taking(25, [2502, 2503, 2501, 2502]);
      const loot = through(LOOTS_MACHINES, [wagon, gun]);
      const groups = grouped(21, [mek, ...loot, second, tank]);
      expect(problems, "Support", standingIn(groups, "Support"), {
        units: [tank.key, gun.key, wagon.key],
        gone: [],
        lists: [],
      });
      expect(problems, "Allies", standingIn(groups, "Allies"), {
        units: [mek.key, second.key],
        gone: [],
        lists: [[25, "Codex: Machines", null, [mek.key, second.key], []]],
      });
      expect(problems, "heads", heads(groups).slice(2, 4), [
        ["Support", "3 units · 285pts · limit 500pts"],
        ["Allies", "2 units"],
      ]);
      expect(
        problems,
        "loot on a host with no Support band",
        standingIn(grouped(22, loot), "Allies")?.units,
        [wagon.key, gun.key],
      );
      return problems;
    },
  },
  {
    id: "LE-309",
    label:
      "a removed ally stands in Allies under its list and a removed looted unit in Support, by its saved row; each adds to Support's points and to the totals checked",
    source: "LB-304, LB-309",
    run: () => {
      const problems: string[] = [];
      const [tank] = taking(21, [2104]);
      const ally = goneUnit("ally", "Characters", 150, {
        army_list_id: 23,
        ally_id: NAMES_FRIENDS,
      });
      const loot = goneUnit("loot", "Squads", 300, {
        army_list_id: 25,
        ally_id: LOOTS_MACHINES,
      });
      const groups = grouped(21, [tank], [ally, loot]);
      expect(problems, "heads", heads(groups), [
        ["Characters", null],
        ["Squads", null],
        ["Support", "2 units · 530pts · limit 500pts"],
        ["Allies", "1 unit"],
        ["Auxilia", null],
      ]);
      expect(problems, "Support", standingIn(groups, "Support"), {
        units: [tank.key],
        gone: ["loot"],
        lists: [],
      });
      expect(problems, "Allies", standingIn(groups, "Allies"), {
        units: [],
        gone: ["ally"],
        lists: [[23, "Codex: Friends", null, [], ["ally"]]],
      });
      const result = of(21, [tank], { pointsLimit: 1000 }, [ally, loot]);
      expect(problems, "checked", lines(result), [
        [213, [["The limit for Support is 500 points. The army has 530.", []]]],
      ]);
      expect(problems, "nothing under Allies", underAllies(result), []);
      expect(
        problems,
        "stated",
        statedBands(groups, result, false).map((group) => group.name),
        ["Support", "Allies"],
      );
      return problems;
    },
  },
  {
    id: "LE-310",
    label:
      "a list no ally row names is warned of under Allies by its faction: two lists of one faction share a strip, two factions make two, and a named list makes none",
    source: "LB-307",
    run: () => {
      const problems: string[] = [];
      const [mek] = taking(25, [2501]);
      const [squad] = taking(23, [2302]);
      const [captain] = taking(24, [2401]);
      const [chief] = taking(22, [2201]);
      const result = of(22, [chief, mek, captain, squad]);
      expect(problems, "strips", underAllies(result), [
        [
          "Codex: Bare does not name Friends as allies.",
          null,
          [
            ["Captain", captain.key],
            ["Squad", squad.key],
          ],
        ],
        [
          "Codex: Bare does not name Machines as allies.",
          null,
          [["Mek", mek.key]],
        ],
      ]);
      expect(problems, "bands", lines(result), []);
      expect(problems, "bar", warningsLine(result), "The list has 2 warnings.");
      expect(
        problems,
        "named",
        underAllies(of(21, through(NAMES_FRIENDS, [squad, captain]))),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-311",
    label:
      "the quarter an ally row sets on a list's points: silent under it, warned over it in the band's sentence with the group's head giving the limit, undecided with a unit not priced, and unchecked on a host with no such row",
    source: "LB-308",
    run: () => {
      const problems: string[] = [];
      const [warlord] = taking(21, [2101]);
      const [canoness, assassin, judge, preacher] = through(
        NAMES_AGENTS,
        taking(26, [2601, 2602, 2603, 2604]),
      );
      const [squad] = through(NAMES_FRIENDS, taking(23, [2302]));
      const limit = { pointsLimit: 1000 };
      const notes = (army: UnitTaken[], listId = 21) =>
        standingIn(grouped(listId, army), "Allies")?.lists.map(
          ([, name, note]) => [name, note],
        );
      const under = [warlord, squad, canoness, assassin];
      expect(problems, "under", underAllies(of(21, under, limit)), []);
      expect(problems, "under, heads", notes(under), [
        ["Codex: Friends", null],
        ["Codex Army Lists: Agents", "2 units · 177pts · limit 250pts"],
      ]);
      const over = [...under, judge];
      const result = of(21, over, limit);
      expect(problems, "over", underAllies(result), [
        [
          "The limit for Codex Army Lists: Agents is 250 points. The army has 261.",
          null,
          [],
        ],
      ]);
      expect(problems, "over, heads", notes(over)?.[1], [
        "Codex Army Lists: Agents",
        "3 units · 261pts · limit 250pts",
      ]);
      expect(
        problems,
        "over, bar",
        warningsLine(result),
        "The list has 1 warning.",
      );
      expect(
        problems,
        "not priced, under",
        underAllies(of(21, [...under, preacher], limit)),
        [],
      );
      expect(
        problems,
        "not priced, over",
        underAllies(of(21, [...over, preacher], limit)).map(([count]) => count),
        [
          "The limit for Codex Army Lists: Agents is 250 points. The army has 261.",
        ],
      );
      const removed = goneUnit("lost", "Characters", 90, {
        army_list_id: 26,
        ally_id: NAMES_AGENTS,
      });
      expect(
        problems,
        "with a removed unit",
        underAllies(of(21, under, limit, [removed])).map(([count]) => count),
        [
          "The limit for Codex Army Lists: Agents is 250 points. The army has 267.",
        ],
      );
      expect(
        problems,
        "with a removed unit, head",
        standingIn(grouped(21, under, [removed]), "Allies")?.lists[1]?.[2],
        "3 units · 267pts · limit 250pts",
      );
      const loose = taking(26, [2601, 2602, 2603]);
      expect(
        problems,
        "a host with no such row",
        underAllies(of(22, loose, limit)).map(([count]) => count),
        ["Codex: Bare does not name Agents as allies."],
      );
      expect(problems, "a host with no such row, head", notes(loose, 22), [
        ["Codex Army Lists: Agents", null],
      ]);
      return problems;
    },
  },
  {
    id: "LE-312",
    label:
      "an entry not allowed as an ally is warned of in one strip for every such unit, beside the strip for a faction not named; loot raises none",
    source: "LB-310 and its Later",
    run: () => {
      const problems: string[] = [];
      const [first] = taking(23, [2303]);
      const [second] = taking(24, [2402]);
      const roomy = { pointsLimit: 2000 };
      const named = of(21, through(NAMES_FRIENDS, [first, second]), roomy);
      expect(problems, "one strip", underAllies(named), [
        [
          AVATAR,
          null,
          [
            ["Avatar 1", first.key],
            ["Avatar 2", second.key],
          ],
        ],
      ]);
      expect(problems, "bar", warningsLine(named), "The list has 1 warning.");
      const unnamed = of(22, [first, second], roomy);
      expect(
        problems,
        "beside a faction not named",
        underAllies(unnamed).map(([count]) => count),
        ["Codex: Bare does not name Friends as allies.", AVATAR],
      );
      expect(
        problems,
        "bar, two",
        warningsLine(unnamed),
        "The list has 2 warnings.",
      );
      const [engine] = taking(25, [2504]);
      const looted = of(21, through(LOOTS_MACHINES, [engine]));
      expect(problems, "loot", underAllies(looted), []);
      expect(problems, "loot, bar", warningsLine(looted), null);
      expect(
        problems,
        "the same entry as an ally",
        underAllies(of(21, [engine])).map(([count]) => count),
        ["Codex: Hosts does not name Machines as allies.", AVATAR],
      );
      return problems;
    },
  },
  {
    id: "LE-313",
    label:
      "an allied entry over its maximum is warned of under Allies with its army list named first, apart from the host's own entry of the same name and from another allied list's",
    source: "LB-313, LB-314",
    run: () => {
      const problems: string[] = [];
      const own = taking(21, [2102, 2102]);
      const friendly = through(NAMES_FRIENDS, taking(23, [2301, 2301]));
      const cousinly = through(NAMES_FRIENDS, taking(24, [2401, 2401]));
      const result = of(21, [...own, ...friendly, ...cousinly]);
      expect(problems, "the host's own", linked(result), [
        [
          211,
          [
            [
              "The limit for Captain is 1. The army has 2.",
              [
                ["Captain 1", own[0].key],
                ["Captain 2", own[1].key],
              ],
            ],
          ],
        ],
      ]);
      expect(problems, "allied", underAllies(result), [
        [
          "In Codex: Friends the limit for Captain is 1. The army has 2.",
          null,
          [
            ["Captain 3", friendly[0].key],
            ["Captain 4", friendly[1].key],
          ],
        ],
        [
          "In Codex Army Lists: Friends the limit for Captain is 1. The army has 2.",
          null,
          [
            ["Captain 5", cousinly[0].key],
            ["Captain 6", cousinly[1].key],
          ],
        ],
      ]);
      expect(problems, "bar", warningsLine(result), "The list has 3 warnings.");
      expect(
        problems,
        "one of each",
        warningsLine(of(21, [own[0], friendly[0], cousinly[0]])),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-314",
    label:
      "an allied list's army-wide cap and stand-in are worded with the set as subject, by its name or its members, and no rule line; the allied list's minima raise nothing",
    source: "LB-314, LB-66",
    run: () => {
      const problems: string[] = [];
      const allied = (...entryIds: number[]) =>
        through(NAMES_FRIENDS, taking(23, entryIds));
      const capped = allied(2305, 2306, 2307, 2308, 2309, 2310, 2301);
      expect(
        problems,
        "caps",
        underAllies(of(21, capped)).map(([count, rule, units]) => [
          count,
          rule,
          (units as string[][]).map(([name]) => name),
        ]),
        [
          [
            "In Codex: Friends the limit for Command HQs is 1. The army has 2.",
            null,
            ["Command HQ", "Kamir"],
          ],
          [
            "In Codex: Friends the limit for Warboss or Nazdreg is 1. The army has 2.",
            null,
            ["Warboss", "Nazdreg"],
          ],
          [
            "In Codex: Friends the limit for Priests is 1. The army has 2.",
            null,
            ["Priest", "Old Tam"],
          ],
        ],
      );
      expect(
        problems,
        "the host's own cap keeps its rule line",
        lines(of(23, taking(23, [2305, 2306, 2301]))),
        [
          [
            231,
            [
              [
                "The limit is 1. The army has 2. The army takes exactly one command HQ (Command HQ or Kamir).",
                ["Command HQ", "Kamir"],
              ],
            ],
          ],
        ],
      );
      expect(
        problems,
        "minima, as the host",
        warningsLine(of(23, taking(23, [2302]))),
        "The list has 2 warnings.",
      );
      expect(problems, "minima, allied", underAllies(of(21, allied(2302))), []);
      expect(
        problems,
        "minima, allied, bar",
        warningsLine(of(21, allied(2302))),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-315",
    label:
      "an allied character whose attachment row is unmet is warned of under Allies in the built sentence",
    source: "LB-313",
    run: () => {
      const problems: string[] = [];
      const [guard, captain] = through(NAMES_FRIENDS, taking(23, [2311, 2301]));
      const result = of(21, [guard, captain]);
      expect(problems, "unmet", underAllies(result), [
        ["Guard must join Captain.", null, [["Guard", guard.key]]],
      ]);
      expect(problems, "bands", lines(result), []);
      expect(problems, "bar", warningsLine(result), "The list has 1 warning.");
      expect(
        problems,
        "met",
        underAllies(of(21, [tied(guard, captain, "must"), captain])),
        [],
      );
      return problems;
    },
  },
  {
    id: "LE-316",
    label:
      "a magazine unit taken as an ally with the magazine off is warned of last under Allies, and taken as loot under Support",
    source: "LB-303, LB-313",
    run: () => {
      const problems: string[] = [];
      const off = { includeWhiteDwarf: false };
      const [centurius] = through(NAMES_FRIENDS, taking(23, [2312]));
      const [wagon] = taking(25, [2502]);
      const allied = of(21, [centurius, wagon], off);
      expect(problems, "allies", underAllies(allied), [
        [
          "Codex: Hosts does not name Machines as allies.",
          null,
          [["Wagon", wagon.key]],
        ],
        [
          NO_WHITE_DWARF,
          null,
          [
            ["Centurius", centurius.key],
            ["Wagon", wagon.key],
          ],
        ],
      ]);
      expect(problems, "allies, bands", lines(allied), []);
      const looted = of(21, through(LOOTS_MACHINES, [wagon]), off);
      expect(problems, "loot", linked(looted), [
        [213, [[NO_WHITE_DWARF, [["Wagon", wagon.key]]]]],
      ]);
      expect(problems, "loot, allies", underAllies(looted), []);
      expect(
        problems,
        "on",
        warningsLine(of(21, [centurius, ...through(LOOTS_MACHINES, [wagon])])),
        null,
      );
      return problems;
    },
  },
  {
    id: "LE-317",
    label:
      "under the Allies head the quarter stands first, then the factions not named, the entry not allowed, each list's own and the magazine's; the bar counts them with a band's",
    source: "LB-313, LB-303",
    run: () => {
      const problems: string[] = [];
      const own = taking(21, [2102, 2102]);
      const quarter = through(NAMES_AGENTS, taking(26, [2601, 2602, 2603]));
      const friendly = through(
        NAMES_FRIENDS,
        taking(23, [2303, 2311, 2301, 2301, 2312]),
      );
      const cousinly = through(NAMES_FRIENDS, taking(24, [2401, 2401]));
      const [mek] = taking(25, [2501]);
      const army = [...own, ...quarter, ...friendly, ...cousinly, mek];
      const result = of(21, army, {
        pointsLimit: 1000,
        includeWhiteDwarf: false,
      });
      expect(
        problems,
        "order",
        result.allies.map((warning) => warning.count),
        [
          "The limit for Codex Army Lists: Agents is 250 points. The army has 261.",
          "Codex: Hosts does not name Machines as allies.",
          AVATAR,
          "In Codex: Friends the limit for Captain is 1. The army has 2.",
          "Guard must join Captain.",
          "In Codex Army Lists: Friends the limit for Captain is 1. The army has 2.",
          NO_WHITE_DWARF,
        ],
      );
      expect(
        problems,
        "keys apart",
        new Set(result.allies.map((warning) => warning.key)).size,
        7,
      );
      expect(
        problems,
        "bands",
        lines(result).map(([band, held]) => [
          band,
          (held as unknown[][]).map(([count]) => count),
        ]),
        [
          [213, ["The limit for Support is 500 points. The army has 891."]],
          [211, ["The limit for Captain is 1. The army has 2."]],
        ],
      );
      expect(problems, "count", result.count, 9);
      expect(problems, "bar", warningsLine(result), "The list has 9 warnings.");
      expect(
        problems,
        "bar, over the limit as well",
        warningsLine(
          of(21, army, { pointsLimit: 900, includeWhiteDwarf: false }),
        ),
        "The list is 91 points over its limit. It has 9 more warnings.",
      );
      const groups = grouped(21, army);
      expect(
        problems,
        "stated",
        statedBands(groups, result, false).map((group) => group.name),
        ["Characters", "Support", "Allies"],
      );
      return problems;
    },
  },
  {
    id: "LE-319",
    label:
      "where the Allies section is open it stands with no ally taken, after Support or last, with no note and no groups; where it is not, or an ally is taken, the bands are as they were",
    source: "LB-304, LB-306",
    run: () => {
      const problems: string[] = [];
      const own = taking(21, [2101]);
      const open = grouped(21, own, [], {}, true);
      expect(problems, "open", heads(open), [
        ["Characters", "1 unit · 100pts"],
        ["Squads", null],
        ["Support", null],
        ["Allies", null],
        ["Auxilia", null],
      ]);
      const allies = open.find((group) => group.key === "allies");
      expect(
        problems,
        "the group",
        allies && [
          allies.bandId,
          allies.count,
          allies.points,
          allies.units,
          allies.gone,
          allies.lists,
          allies.lines,
        ],
        [null, 0, 0, [], [], [], []],
      );
      expect(
        problems,
        "open, nothing taken",
        heads(grouped(21, [], [], {}, true)).map(([name]) => name),
        ["Characters", "Squads", "Support", "Allies", "Auxilia"],
      );
      const lost = goneUnit("lost", "Auxilia", 20, { army_list_id: 22 });
      expect(
        problems,
        "open, no Support band",
        heads(grouped(22, taking(22, [2201]), [lost], {}, true)),
        [
          ["Characters", "1 unit · 100pts"],
          ["Squads", null],
          ["Auxilia", "1 unit · 20pts"],
          ["Allies", null],
        ],
      );
      for (const flag of [undefined, false]) {
        expect(
          problems,
          `not open (${flag})`,
          heads(grouped(21, own, [], {}, flag)).map(([name]) => name),
          ["Characters", "Squads", "Support", "Auxilia"],
        );
      }
      const army = [...own, ...through(NAMES_FRIENDS, taking(23, [2302]))];
      expect(
        problems,
        "with an ally",
        JSON.stringify(grouped(21, army, [], {}, true)) ===
          JSON.stringify(grouped(21, army)),
        true,
      );
      expect(
        problems,
        "with an ally, the head",
        heads(grouped(21, army, [], {}, true))[3],
        ["Allies", "1 unit"],
      );
      expect(
        problems,
        "the order saved",
        orderOf(open),
        own.map((unit) => unit.key),
      );
      return problems;
    },
  },
  {
    id: "LE-320",
    label:
      "the quarter is left undecided where a unit it counts is not fully priced and the points known are under it",
    source: "LB-308",
    run: () => {
      const problems: string[] = [];
      const [warlord] = taking(21, [2101]);
      const allied = through(NAMES_AGENTS, taking(26, [2601, 2604]));
      const check = (army: UnitTaken[]) => {
        const result = checkTotals(
          catalogues,
          army,
          priceList(catalogues, army),
          {
            hostListId: 21,
            pointsLimit: 1000,
          },
        );
        const quarter = ({ kind }: { kind: string }) => kind === "ally_points";
        return {
          breaches: result.breaches
            .filter(quarter)
            .map((breach) => [breach.allowed, breach.taken]),
          unchecked: result.unchecked
            .filter(quarter)
            .map((each) => [each.governs, each.unitKeys]),
        };
      };
      expect(problems, "not priced, under", check([warlord, ...allied]), {
        breaches: [],
        unchecked: [
          [{ table: "army_list_allies", id: NAMES_AGENTS }, [allied[1].key]],
        ],
      });
      expect(problems, "priced, under", check([warlord, allied[0]]), {
        breaches: [],
        unchecked: [],
      });
      const over = through(NAMES_AGENTS, taking(26, [2601, 2602, 2603, 2604]));
      expect(problems, "not priced, over", check([warlord, ...over]), {
        breaches: [[250, 261]],
        unchecked: [],
      });
      return problems;
    },
  },
  {
    id: "LE-326",
    label:
      "Support's blocks are the host's own and then the loot by name, two of one name in the order held, under no head; its removed units are the host's own and then the loot's; its head counts them all",
    source: "LB-309 · Later",
    run: () => {
      const problems: string[] = [];
      const [tank] = taking(21, [2104]);
      const [second, gun, first, engine] = through(
        LOOTS_MACHINES,
        taking(25, [2502, 2503, 2502, 2504]),
      );
      const own = goneUnit("own", "Support", 40, { army_list_id: 21 });
      const loot = goneUnit("loot", "Squads", 300, {
        army_list_id: 25,
        ally_id: LOOTS_MACHINES,
      });
      const groups = grouped(
        21,
        [second, gun, tank, first, engine],
        [loot, own],
      );
      expect(problems, "Support", standingIn(groups, "Support"), {
        units: [tank.key, engine.key, gun.key, second.key, first.key],
        gone: ["own", "loot"],
        lists: [],
      });
      expect(problems, "head", heads(groups)[2], [
        "Support",
        "7 units · 675pts · limit 500pts",
      ]);
      expect(
        problems,
        "no Allies",
        heads(groups).map(([name]) => name),
        ["Characters", "Squads", "Support", "Auxilia"],
      );
      expect(problems, "the order saved", orderOf(groups), [
        tank.key,
        engine.key,
        gun.key,
        second.key,
        first.key,
      ]);
      return problems;
    },
  },
  {
    id: "LE-333",
    label:
      "the Allies section's groups stand in the order handed over, a group whose army list it does not hold after the others by id, and the order saved follows; with no order they stand by id",
    source: "LB-305 · Later",
    run: () => {
      const problems: string[] = [];
      const [mek] = taking(25, [2501]);
      const [squad] = through(NAMES_FRIENDS, taking(23, [2302]));
      const [captain] = through(NAMES_FRIENDS, taking(24, [2401]));
      const [judge] = taking(26, [2603]);
      const lists = (army: UnitTaken[], order?: number[]) => {
        const groups = grouped(21, army, [], {}, undefined, order);
        return [
          groups
            .find((group) => group.name === "Allies")
            ?.lists.map((each) => each.listId),
          orderOf(groups),
        ];
      };
      const two = [squad, mek];
      expect(problems, "two, reversed", lists(two, [25, 23]), [
        [25, 23],
        [mek.key, squad.key],
      ]);
      expect(problems, "two, no order", lists(two), [
        [23, 25],
        [squad.key, mek.key],
      ]);
      const three = [squad, captain, judge];
      expect(problems, "three", lists(three, [26, 24, 25, 23]), [
        [26, 24, 23],
        [judge.key, captain.key, squad.key],
      ]);
      expect(problems, "three, no order", lists(three), [
        [23, 24, 26],
        [squad.key, captain.key, judge.key],
      ]);
      const four = [mek, squad, captain, judge];
      expect(problems, "two absent from the order", lists(four, [26, 24]), [
        [26, 24, 23, 25],
        [judge.key, captain.key, squad.key, mek.key],
      ]);
      expect(problems, "one absent from the order", lists(two, [25]), [
        [25, 23],
        [mek.key, squad.key],
      ]);
      const gone = grouped(
        21,
        [squad],
        [goneUnit("lost", "Characters", 40, { army_list_id: 26 })],
        {},
        undefined,
        [26, 23],
      );
      expect(
        problems,
        "a group of removed units alone",
        standingIn(gone, "Allies")?.lists.map(([listId]) => listId),
        [26, 23],
      );
      return problems;
    },
  },
  {
    id: "LE-339",
    label:
      "the warnings say whether the list is strict: a stored strict list on a marked army list is, one on an army list not marked and a free list on a marked one are not, and an empty army says the same",
    source: "LB-320",
    run: () => {
      const problems: string[] = [];
      const ready = new Map(
        [...catalogues].map(([id, catalogue]): [number, Catalogue] => [
          id,
          id === 21
            ? ({
                ...catalogue,
                list: { ...catalogue.list, strict_ready: true },
              } as Catalogue)
            : catalogue,
        ]),
      );
      const army = taking(21, [2103]);
      const said = (
        from: ReadonlyMap<number, Catalogue>,
        mode: SavedList["mode"],
        units: UnitTaken[],
      ) =>
        listWarnings(
          from,
          listOf({ armyListId: 21, mode }),
          units,
          [],
          priceList(from, units),
        ).strict;
      expect(problems, "strict, marked", said(ready, "strict", army), true);
      expect(
        problems,
        "strict, not marked",
        said(catalogues, "strict", army),
        false,
      );
      expect(problems, "free, marked", said(ready, "free", army), false);
      expect(
        problems,
        "empty, strict, marked",
        said(ready, "strict", []),
        true,
      );
      expect(
        problems,
        "empty, strict, not marked",
        said(catalogues, "strict", []),
        false,
      );
      expect(problems, "empty, free, marked", said(ready, "free", []), false);
      expect(
        problems,
        "no army list held",
        said(new Map(), "strict", []),
        false,
      );
      return problems;
    },
  },
];
