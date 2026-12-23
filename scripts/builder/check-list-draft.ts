import type { Catalogue } from "@/lib/catalogue";
import {
  type DraftStorage,
  clearDrafts,
  goneId,
  readDraft,
  removeDraft,
  writeDraft,
} from "@/lib/list-draft";
import type { UnitTaken } from "@/lib/pricing";
import type { GoneRow } from "@/lib/saved-list";

type ListDraftCase = {
  id: string;
  label: string;
  run: () => string[];
};

const SAVED_AT = "2026-12-03T10:00:00.123456+00:00";
const KEY = "2ed1993:list-draft:list";

const catalogue = {
  list: { id: 1 },
  entries: [{ id: 10 }],
  units: [
    {
      id: 10,
      datafaxes: { datafax_locations: [{ id: 700 }] },
      unit_profiles: [
        { id: 100, unit_profile_weapons: [{ id: 1000, alternative: 0 }] },
        {
          id: 101,
          default_alternative: 0,
          unit_profile_weapons: [{ alternative: 0 }, { alternative: 1 }],
          unit_profile_armour: [],
        },
      ],
    },
  ],
  unitOptions: [{ id: 200 }],
  items: [{ id: 300 }],
  datafaxWeapons: [{ id: 400, datafax_weapon_ammunition: [{ id: 401 }] }],
  wargearCards: [{ id: 500 }],
  vehicleCards: [{ id: 600 }],
} as unknown as Catalogue;

const catalogues = new Map([[1, catalogue]]);

const unit = (rest: Partial<UnitTaken> = {}): UnitTaken => ({
  key: "squad",
  listId: 1,
  entryId: 10,
  models: { 100: 1, 101: 9 },
  options: [{ unitOptionId: 200, models: 2 }],
  items: [{ itemId: 300, holder: "model", holders: 1, viaOptionId: 200 }],
  datafaxWeapons: [{ rowId: 400, ammunitionId: 401 }],
  wargearCards: [{ cardId: 500, profileId: 100 }],
  vehicleCards: [{ cardId: 600, rows: [{ rowId: 400 }] }],
  allyId: null,
  ...rest,
});

const gone = [
  {
    unitId: "griffon",
    snapshot: { name: "Griffon", band: "Support", total: 50 },
  },
  {
    unitId: "squad",
    choiceId: "flamer",
    snapshot: { name: "Flamer", price: 5 },
  },
] as unknown as GoneRow[];

const memory = (entries: Record<string, string> = {}) => {
  const held = new Map(Object.entries(entries));
  const storage: DraftStorage & { held: Map<string, string> } = {
    held,
    get length() {
      return held.size;
    },
    key: (index) => [...held.keys()][index] ?? null,
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => {
      held.set(key, String(value));
    },
    removeItem: (key) => {
      held.delete(key);
    },
  };
  return storage;
};

const throwing: DraftStorage = {
  get length(): number {
    throw new Error("storage refused");
  },
  key: () => {
    throw new Error("storage refused");
  },
  getItem: () => {
    throw new Error("storage refused");
  },
  setItem: () => {
    throw new Error("storage refused");
  },
  removeItem: () => {
    throw new Error("storage refused");
  },
};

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

const stored = (
  rest: Record<string, unknown> = {},
  units: UnitTaken[] = [unit()],
) =>
  JSON.stringify({
    version: 1,
    base: SAVED_AT,
    units,
    gone: ["choice:flamer"],
    ...rest,
  });

const listDraftCases: ListDraftCase[] = [
  {
    id: "LD-1",
    label: "a draft written and read back",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const units = [unit(), unit({ key: "russ", models: {} })];
      writeDraft(storage, "list", {
        base: SAVED_AT,
        units,
        gone: [goneId(gone[1])],
      });
      const draft = readDraft(storage, "list", SAVED_AT, catalogues, gone);
      expect(problems, "units", draft?.units, units);
      expect(problems, "kept gone ids", draft?.gone, ["choice:flamer"]);
      expect(problems, "ids", gone.map(goneId), [
        "unit:griffon",
        "choice:flamer",
      ]);
      expect(
        problems,
        "the same instant written differently",
        readDraft(
          storage,
          "list",
          "2026-12-03T10:00:00.123Z",
          catalogues,
          gone,
        ) !== null,
        true,
      );
      return problems;
    },
  },
  {
    id: "LD-2",
    label: "a draft on another base is dropped",
    run: () => {
      const problems: string[] = [];
      const storage = memory({ [KEY]: stored() });
      expect(
        problems,
        "read",
        readDraft(
          storage,
          "list",
          "2026-12-03T11:00:00+00:00",
          catalogues,
          gone,
        ),
        null,
      );
      expect(problems, "held", storage.held.has(KEY), false);
      return problems;
    },
  },
  {
    id: "LD-3",
    label: "an unknown version and an unparsable draft are dropped",
    run: () => {
      const problems: string[] = [];
      for (const [what, value] of [
        ["version 2", stored({ version: 2 })],
        ["no version", stored({ version: undefined })],
        ["not JSON", "{units:"],
        ["wrong shape", stored({ units: [{ key: 1 }] })],
      ]) {
        const storage = memory({ [KEY]: value });
        expect(
          problems,
          `${what} read`,
          readDraft(storage, "list", SAVED_AT, catalogues, gone),
          null,
        );
        expect(problems, `${what} held`, storage.held.has(KEY), false);
      }
      return problems;
    },
  },
  {
    id: "LD-4",
    label: "a draft that does not fit the catalogue is dropped",
    run: () => {
      const problems: string[] = [];
      for (const [what, units] of [
        ["entry", [unit({ entryId: 11 })]],
        ["army list", [unit({ listId: 2 })]],
        ["profile", [unit({ models: { 102: 1 } })]],
        ["grade", [unit({ grade: 102 })]],
        ["option", [unit({ options: [{ unitOptionId: 201 }] })]],
        [
          "item",
          [
            unit({
              items: [
                { itemId: 301, holder: "model", holders: 1, viaOptionId: 200 },
              ],
            }),
          ],
        ],
        ["datafax row", [unit({ datafaxWeapons: [{ rowId: 499 }] })]],
        [
          "ammunition",
          [unit({ datafaxWeapons: [{ rowId: 400, ammunitionId: 402 }] })],
        ],
        [
          "wargear card",
          [unit({ wargearCards: [{ cardId: 501, profileId: 100 }] })],
        ],
        [
          "vehicle card row",
          [unit({ vehicleCards: [{ cardId: 600, rows: [{ rowId: 401 }] }] })],
        ],
      ] as [string, UnitTaken[]][]) {
        const storage = memory({
          [KEY]: stored({}, [unit({ key: "kept" }), ...units]),
        });
        expect(
          problems,
          `${what} read`,
          readDraft(storage, "list", SAVED_AT, catalogues, gone),
          null,
        );
        expect(problems, `${what} held`, storage.held.has(KEY), false);
      }
      const storage = memory({ [KEY]: stored({ gone: ["choice:lost"] }) });
      expect(
        problems,
        "a kept gone row no longer gone",
        readDraft(storage, "list", SAVED_AT, catalogues, gone),
        null,
      );
      return problems;
    },
  },
  {
    id: "LD-5",
    label: "clearing every draft leaves other keys",
    run: () => {
      const problems: string[] = [];
      const storage = memory({
        [KEY]: stored(),
        "2ed1993:list-draft:other": stored(),
        "sb-project-auth-token": "session",
        theme: "dark",
      });
      clearDrafts(storage);
      expect(
        problems,
        "keys",
        [...storage.held.keys()],
        ["sb-project-auth-token", "theme"],
      );
      return problems;
    },
  },
  {
    id: "LD-6",
    label: "storage that throws",
    run: () => {
      const problems: string[] = [];
      writeDraft(throwing, "list", { base: SAVED_AT, units: [], gone: [] });
      removeDraft(throwing, "list");
      clearDrafts(throwing);
      expect(
        problems,
        "read",
        readDraft(throwing, "list", SAVED_AT, catalogues, gone),
        null,
      );
      expect(
        problems,
        "no storage",
        readDraft(null, "list", SAVED_AT, catalogues, gone),
        null,
      );
      return problems;
    },
  },
  {
    id: "LD-7",
    label:
      "a draft's sets survive; a set the profile does not hold drops it (LB-175, LB-182)",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const split = unit({
        sets: [{ profileId: 101, alternative: 1, models: 3 }],
      });
      writeDraft(storage, "list", { base: SAVED_AT, units: [split], gone: [] });
      expect(
        problems,
        "units",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.units,
        [split],
      );
      for (const [what, sets] of [
        ["a set not held", [{ profileId: 101, alternative: 2, models: 3 }]],
        ["a profile not held", [{ profileId: 102, alternative: 1, models: 3 }]],
      ] as const) {
        const held = memory({
          [KEY]: stored({ gone: [] }, [unit({ sets: [...sets] })]),
        });
        expect(
          problems,
          what,
          readDraft(held, "list", SAVED_AT, catalogues, []),
          null,
        );
      }
      return problems;
    },
  },
  {
    id: "LD-8",
    label:
      "a draft's weapons put down survive; a row or option not held drops it (LB-179, LB-183)",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const down = unit({ putDown: [{ rowId: 1000, viaOptionId: 200 }] });
      writeDraft(storage, "list", { base: SAVED_AT, units: [down], gone: [] });
      expect(
        problems,
        "units",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.units,
        [down],
      );
      for (const [what, putDown] of [
        ["a row not held", [{ rowId: 1001, viaOptionId: 200 }]],
        ["an option not held", [{ rowId: 1000, viaOptionId: 201 }]],
      ] as const) {
        const held = memory({
          [KEY]: stored({ gone: [] }, [unit({ putDown: [...putDown] })]),
        });
        expect(
          problems,
          what,
          readDraft(held, "list", SAVED_AT, catalogues, []),
          null,
        );
      }
      return problems;
    },
  },
  {
    id: "LD-9",
    label:
      "a draft's fitted locations survive; a location not held drops it (LB-245)",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const webbed = unit({
        vehicleCards: [{ cardId: 600, locations: [700] }],
      });
      writeDraft(storage, "list", {
        base: SAVED_AT,
        units: [webbed],
        gone: [],
      });
      expect(
        problems,
        "units",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.units,
        [webbed],
      );
      for (const [what, locations] of [
        ["a location not held", [701]],
        ["not a list", 700],
        ["not a number", ["700"]],
      ] as const) {
        const held = memory({
          [KEY]: stored({ gone: [] }, [
            unit({
              vehicleCards: [{ cardId: 600, locations }],
            } as unknown as Partial<UnitTaken>),
          ]),
        });
        expect(
          problems,
          what,
          readDraft(held, "list", SAVED_AT, catalogues, []),
          null,
        );
      }
      return problems;
    },
  },
  {
    id: "LD-10",
    label:
      "a draft's given name survives; a name the save would refuse drops it (LB-277, LB-279)",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const named = unit({ givenName: "Gaunt's Ghosts" });
      writeDraft(storage, "list", { base: SAVED_AT, units: [named], gone: [] });
      expect(
        problems,
        "units",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.units,
        [named],
      );
      for (const [what, givenName] of [
        ["empty", ""],
        ["a space at the end", "Red Maw "],
        ["61 characters", "x".repeat(61)],
        ["not a string", 7],
      ] as const) {
        const held = memory({
          [KEY]: stored({ gone: [] }, [
            unit({ givenName } as unknown as Partial<UnitTaken>),
          ]),
        });
        expect(
          problems,
          what,
          readDraft(held, "list", SAVED_AT, catalogues, []),
          null,
        );
      }
      return problems;
    },
  },
  {
    id: "LD-11",
    label:
      "a draft's tie keeps its battle pack; a battle pack the save would refuse drops the draft (LB-269)",
    run: () => {
      const problems: string[] = [];
      const storage = memory();
      const units = [
        unit(),
        unit({
          key: "leader",
          attachedTo: { unitKey: "squad", mode: "leads", half: "b" },
        }),
      ];
      writeDraft(storage, "list", { base: SAVED_AT, units, gone: [] });
      expect(
        problems,
        "units",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.units,
        units,
      );
      const held = memory({
        [KEY]: stored({ gone: [] }, [
          unit(),
          unit({
            key: "leader",
            attachedTo: { unitKey: "squad", mode: "leads", half: "c" },
          } as unknown as Partial<UnitTaken>),
        ]),
      });
      expect(
        problems,
        "a third battle pack",
        readDraft(held, "list", SAVED_AT, catalogues, []),
        null,
      );
      return problems;
    },
  },
  {
    id: "LD-12",
    label:
      "a draft keeps the nomination; one naming no unit of the draft, or a draft without one, reads as none (LB-285)",
    run: () => {
      const problems: string[] = [];
      const units = [unit(), unit({ key: "russ", models: {} })];
      const read = (commander?: string | null) => {
        const storage = memory();
        writeDraft(storage, "list", {
          base: SAVED_AT,
          units,
          gone: [],
          ...(commander === undefined ? {} : { commander }),
        });
        return readDraft(storage, "list", SAVED_AT, catalogues, [])?.commander;
      };
      expect(problems, "kept", read("russ"), "russ");
      expect(problems, "none", read(null), null);
      expect(problems, "a unit not in the draft", read("gone"), null);
      expect(problems, "no field", read(), null);
      return problems;
    },
  },
  {
    id: "LD-13",
    label:
      "a draft keeps the mute; one without it says nothing of it, and one that is not a yes or no is not read (LB-291)",
    run: () => {
      const problems: string[] = [];
      const read = (muted?: unknown) =>
        readDraft(
          memory({
            [KEY]: stored(
              { gone: [], ...(muted === undefined ? {} : { muted }) },
              [unit()],
            ),
          }),
          "list",
          SAVED_AT,
          catalogues,
          [],
        );
      expect(problems, "muted", read(true)?.muted, true);
      expect(problems, "shown", read(false)?.muted, false);
      expect(problems, "no field", read()?.units.length, 1);
      expect(problems, "no field, muted", "muted" in (read() ?? {}), false);
      expect(problems, "not a yes or no", read("yes"), null);
      const storage = memory();
      const units = [unit()];
      writeDraft(storage, "list", {
        base: SAVED_AT,
        units,
        gone: [],
        muted: true,
      });
      expect(
        problems,
        "written",
        readDraft(storage, "list", SAVED_AT, catalogues, [])?.muted,
        true,
      );
      return problems;
    },
  },
  {
    id: "LD-14",
    label:
      "a draft's tie to a gone unit it keeps is read; to one it has removed, or one not gone, drops the draft",
    run: () => {
      const problems: string[] = [];
      const units = [
        unit({
          key: "leader",
          attachedTo: { unitKey: "griffon", mode: "leads" },
        }),
        unit({ key: "bike", mountFor: "griffon" }),
        unit({ key: "rhino", transportFor: "griffon" }),
      ];
      const read = (kept: string[], rows: GoneRow[] = gone) =>
        readDraft(
          memory({ [KEY]: stored({ gone: kept }, units) }),
          "list",
          SAVED_AT,
          catalogues,
          rows,
        );
      expect(problems, "kept", read(["unit:griffon"])?.units, units);
      expect(problems, "removed", read([]), null);
      expect(
        problems,
        "only a gone choice kept",
        read(["choice:flamer"]),
        null,
      );
      expect(problems, "no longer gone", read(["unit:griffon"], []), null);
      return problems;
    },
  },
];

let failures = 0;
for (const listDraftCase of listDraftCases) {
  let problems: string[];
  try {
    problems = listDraftCase.run();
  } catch (error) {
    problems = [error instanceof Error ? error.message : "case threw"];
  }
  console.log(
    `${problems.length === 0 ? "ok  " : "FAIL"} ${listDraftCase.id} ${listDraftCase.label}`,
  );
  for (const problem of problems) {
    console.log(`    ${problem}`);
  }
  if (problems.length > 0) {
    failures += 1;
  }
}
console.log(`cases failed ${failures} of ${listDraftCases.length}`);
process.exit(failures > 0 ? 1 : 0);
