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
import { bandLimit } from "@/lib/totals";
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

const catalogues = new Map([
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
      const gone = [goneUnit("lost", "Characters", 250)];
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
        warningsLine(of(80, [], {}, gone)),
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
          false,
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
];
