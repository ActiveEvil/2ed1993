import type { RowRef } from "@/lib/catalogue";
import type { RequirementBreach, RequirementContext } from "@/lib/requirements";
import type { UnitTaken } from "@/lib/taken";

export type RequirementCase = {
  id: string;
  label: string;
  listIds: number[];
  units: UnitTaken[];
  context: RequirementContext;
  expected: RequirementBreach[];
  source: string;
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

const ref = (id: number): RowRef => ({ table: "army_list_requirements", id });

const entryRef = (id: number): RowRef => ({ table: "army_list_entries", id });

const optionRef = (id: number): RowRef => ({ table: "unit_options", id });

const guardians = (count: number) => ({ 267: 1, 268: count - 1 });

const to = (unitKey: string, mode: "leads" | "must" | "may") => ({
  attachedTo: { unitKey, mode },
});

const hearthguard = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    unit(`hg-${index + 1}`, 7, 39, to("warlord", "may")),
  );

export const requirementCases: RequirementCase[] = [
  {
    id: "att-1",
    label: "List 1, Primaris Lord in the Command HQ",
    listIds: [1],
    units: [
      unit("hq", 1, 193),
      unit("lord", 1, 196, { grade: 207, ...to("hq", "must") }),
    ],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [],
    source: "LB-67, LB-69; row 19",
  },
  {
    id: "att-2",
    label: "List 1, Primaris Lord and Master in one Command HQ",
    listIds: [1],
    units: [
      unit("hq", 1, 193),
      unit("lord", 1, 196, { grade: 207, ...to("hq", "must") }),
      unit("master", 1, 196, { grade: 206, ...to("hq", "must") }),
    ],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [
      {
        kind: "attachment_over_count",
        listId: 1,
        rows: [ref(19), ref(47), ref(48), ref(49)],
        unitKeys: ["hq", "lord", "master"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "LB-69; rows 19, 47 to 49",
  },
  {
    id: "att-3",
    label: "List 1, Primaris Lord in a Command Squad",
    listIds: [1],
    units: [
      unit("cs", 1, 194),
      unit("lord", 1, 196, { grade: 207, ...to("cs", "must") }),
    ],
    context: { hostListId: 1, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 1,
        rows: [ref(19)],
        unitKeys: ["lord", "cs"],
      },
    ],
    source: "LB-67, XL-13; row 19",
  },
  {
    id: "att-4",
    label: "List 1, Primaris Psyker taken alone",
    listIds: [1],
    units: [unit("psyker", 1, 196, { grade: 204 })],
    context: { hostListId: 1, commanderUnitKey: "psyker" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 1,
        rows: [ref(47)],
        unitKeys: ["psyker"],
      },
    ],
    source: "XL-13; row 47",
  },
  {
    id: "att-5",
    label: "List 1, Primaris Master in a Command Squad",
    listIds: [1],
    units: [
      unit("cs", 1, 194),
      unit("master", 1, 196, { grade: 206, ...to("cs", "must") }),
    ],
    context: { hostListId: 1, commanderUnitKey: "master" },
    expected: [],
    source: "LB-67, LB-69; row 49, set 1",
  },
  {
    id: "att-6",
    label: "List 1, Nork Deddog in a Command Squad",
    listIds: [1],
    units: [unit("cs", 1, 194), unit("nork", 1, 207, to("cs", "must"))],
    context: { hostListId: 1, commanderUnitKey: "nork" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 1,
        rows: [ref(21)],
        unitKeys: ["nork", "cs"],
      },
    ],
    source: "LB-67; row 21",
  },
  {
    id: "att-7",
    label: "List 1, Primaris Lord with Kamir's Rough Rider Command HQ",
    listIds: [1],
    units: [
      unit("rr", 1, 195, { options: [{ unitOptionId: 266 }] }),
      unit("lord", 1, 196, { grade: 207, ...to("rr", "must") }),
    ],
    context: { hostListId: 1, commanderUnitKey: "rr" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 1,
        rows: [ref(19)],
        unitKeys: ["lord", "rr"],
      },
    ],
    source: "LB-67, BF-40; rows 19, 50; option 266",
  },
  {
    id: "att-8",
    label: "List 1, Command HQ with Al'Rahem and Chenkov",
    listIds: [1],
    units: [
      unit("hq", 1, 193, {
        options: [{ unitOptionId: 264 }, { unitOptionId: 265 }],
      }),
    ],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [
      {
        kind: "leads_twice",
        listId: 1,
        rows: [ref(51), ref(52)],
        unitKeys: ["hq"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "BF-32, BF-41; rows 51, 52; options 264, 265",
  },
  {
    id: "att-9",
    label: "List 1, Commissar joined to a squad",
    listIds: [1],
    units: [
      unit("squad", 1, 1),
      unit("commissar", 1, 197, to("squad", "must")),
    ],
    context: { hostListId: 1, commanderUnitKey: "commissar" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 1,
        rows: [],
        unitKeys: ["commissar", "squad"],
      },
    ],
    source: "LB-67; no row",
  },
  {
    id: "att-10",
    label: "List 13, Exodite Lord as a Hero leading Dragon Knights",
    listIds: [13],
    units: [
      unit("knights", 13, 297),
      unit("lord", 13, 284, { grade: 261, ...to("knights", "leads") }),
    ],
    context: { hostListId: 13, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 13,
        rows: [],
        unitKeys: ["lord", "knights"],
      },
    ],
    source: "LB-67, XL-13; row 96",
  },
  {
    id: "att-11",
    label: "List 13, Exodite Lord as a Champion, alone",
    listIds: [13],
    units: [unit("lord", 13, 284, { grade: 260 })],
    context: { hostListId: 13, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 13,
        rows: [ref(96)],
        unitKeys: ["lord"],
      },
    ],
    source: "XL-13; row 96",
  },
  {
    id: "att-12",
    label: "List 14, Goff Boyz Mob with a leading Nob and a second Nob",
    listIds: [14],
    units: [
      unit("goffs", 14, 376),
      unit("nob-1", 14, 359, to("goffs", "leads")),
      unit("nob-2", 14, 359, to("goffs", "must")),
    ],
    context: { hostListId: 14, commanderUnitKey: "nob-1" },
    expected: [],
    source: "BF-34, LB-68; rows 218, 219",
  },
  {
    id: "att-13",
    label: "List 14, Goff Boyz Mob with one Nob, not leading",
    listIds: [14],
    units: [unit("goffs", 14, 376), unit("nob", 14, 359, to("goffs", "must"))],
    context: { hostListId: 14, commanderUnitKey: "nob" },
    expected: [
      {
        kind: "subordinate_without_leader",
        listId: 14,
        rows: [ref(218), ref(219)],
        unitKeys: ["nob", "goffs"],
      },
    ],
    source: "LB-68; rows 218, 219",
  },
  {
    id: "att-14",
    label: "List 14, Goff Boyz Mob with two leading Nobs",
    listIds: [14],
    units: [
      unit("goffs", 14, 376),
      unit("nob-1", 14, 359, to("goffs", "leads")),
      unit("nob-2", 14, 359, to("goffs", "leads")),
    ],
    context: { hostListId: 14, commanderUnitKey: "nob-1" },
    expected: [
      {
        kind: "leads_twice",
        listId: 14,
        rows: [ref(218)],
        unitKeys: ["goffs", "nob-1", "nob-2"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "BF-32; row 218",
  },
  {
    id: "att-15",
    label: "List 14, Stormboyz Korps with a Drillboss option and a Drillboss",
    listIds: [14],
    units: [
      unit("korps", 14, 373, { options: [{ unitOptionId: 466 }] }),
      unit("drillboss", 14, 358, to("korps", "leads")),
    ],
    context: { hostListId: 14, commanderUnitKey: "drillboss" },
    expected: [
      {
        kind: "leads_twice",
        listId: 14,
        rows: [ref(220)],
        unitKeys: ["korps", "drillboss"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "BF-32, BF-41; row 220; option 466",
  },
  {
    id: "att-16",
    label: "List 7, Warlord with three Hearthguard",
    listIds: [7],
    units: [unit("warlord", 7, 37), ...hearthguard(3)],
    context: { hostListId: 7, commanderUnitKey: "warlord" },
    expected: [
      {
        kind: "bodyguard_short",
        listId: 7,
        rows: [ref(7)],
        unitKeys: ["warlord", "hg-1", "hg-2", "hg-3"],
        allowed: 4,
        taken: 3,
      },
    ],
    source: "A25; row 7",
  },
  {
    id: "att-17",
    label: "List 7, Warlord with four Hearthguard",
    listIds: [7],
    units: [unit("warlord", 7, 37), ...hearthguard(4)],
    context: { hostListId: 7, commanderUnitKey: "warlord" },
    expected: [],
    source: "A25; row 7",
  },
  {
    id: "att-18",
    label: "List 7, Hearthguard taken alone",
    listIds: [7],
    units: [unit("hg", 7, 39)],
    context: { hostListId: 7, commanderUnitKey: "hg" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 7,
        rows: [ref(6)],
        unitKeys: ["hg"],
      },
    ],
    source: "A24, A25; rows 6, 7",
  },
  {
    id: "att-19",
    label: "List 8 host, allied Chaos Champion alone",
    listIds: [8, 11],
    units: [unit("champion", 11, 103)],
    context: { hostListId: 8, commanderUnitKey: "champion" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 11,
        rows: [ref(28)],
        unitKeys: ["champion"],
      },
    ],
    source: "LB-66; row 28",
  },
  {
    id: "att-20",
    label: "List 8 host, allied Chaos Champion with an allied Terminator Squad",
    listIds: [8, 11],
    units: [
      unit("terminators", 11, 108),
      unit("champion", 11, 103, to("terminators", "leads")),
    ],
    context: { hostListId: 8, commanderUnitKey: "champion" },
    expected: [],
    source: "LB-66; row 28, set 19",
  },
  {
    id: "att-21",
    label: "List 8 host, allied Chaos Champion leading the host's Goff Mob",
    listIds: [8, 11],
    units: [
      unit("goffs", 8, 79),
      unit("champion", 11, 103, to("goffs", "leads")),
    ],
    context: { hostListId: 8, commanderUnitKey: "champion" },
    expected: [
      {
        kind: "attachment_not_allowed",
        listId: 11,
        rows: [ref(28)],
        unitKeys: ["champion", "goffs"],
      },
    ],
    source: "LB-66, LB-67; row 28",
  },
  {
    id: "att-22",
    label: "List 1, two faults in one army",
    listIds: [1],
    units: [
      unit("hq", 1, 193),
      unit("cs", 1, 194),
      unit("psyker", 1, 196, { grade: 204 }),
      unit("nork", 1, 207, to("cs", "must")),
    ],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 1,
        rows: [ref(47)],
        unitKeys: ["psyker"],
      },
      {
        kind: "attachment_not_allowed",
        listId: 1,
        rows: [ref(21)],
        unitKeys: ["nork", "cs"],
      },
    ],
    source: "LB-67, XL-13; rows 21, 47",
  },
  {
    id: "att-23",
    label: "List 12, split Blood Claw Pack with a Champion on each battle pack",
    listIds: [12],
    units: [
      unit("claws", 12, 225, { split: true }),
      unit("wg-1", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "a" },
      }),
      unit("wg-2", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "b" },
      }),
    ],
    context: { hostListId: 12, commanderUnitKey: "wg-1" },
    expected: [],
    source: "LB-271, BF-32; row 154; Codex Space Wolves pp20, 57",
  },
  {
    id: "att-24",
    label:
      "List 12, split Blood Claw Pack with two Champions on one battle pack",
    listIds: [12],
    units: [
      unit("claws", 12, 225, { split: true }),
      unit("wg-1", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "b" },
      }),
      unit("wg-2", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "b" },
      }),
    ],
    context: { hostListId: 12, commanderUnitKey: "wg-1" },
    expected: [
      {
        kind: "leads_twice",
        listId: 12,
        rows: [ref(154)],
        unitKeys: ["claws", "wg-1", "wg-2"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "LB-271, BF-32; row 154",
  },
  {
    id: "lof-1",
    label: "List 12, Champion on foot leading a Blood Claw Pack on Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        options: [{ unitOptionId: 282 }],
      }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "claws" }),
      unit("wg", 12, 223, to("claws", "leads")),
    ],
    context: { hostListId: 12, commanderUnitKey: "wg" },
    expected: [
      {
        kind: "leader_on_foot",
        listId: 12,
        rows: [ref(157)],
        unitKeys: ["wg", "claws"],
      },
    ],
    source: "LB-274, LB-23, BF-48; row 157; option 282",
  },
  {
    id: "lof-2",
    label: "List 12, Champion on a Bike leading a Blood Claw Pack on Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        options: [{ unitOptionId: 282 }],
      }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "claws" }),
      unit("wg", 12, 223, to("claws", "leads")),
      unit("bike", 12, 234, { mountFor: "wg" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "wg" },
    expected: [],
    source: "LB-274, BF-48; rows 152, 157; option 282",
  },
  {
    id: "lof-3",
    label:
      "List 12, split Blood Claw Pack with its second battle pack on Bikes and both Champions on foot",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        split: true,
        options: [{ unitOptionId: 282, half: "b" }],
      }),
      unit("bikes", 12, 234, { vehicles: 5, mountFor: "claws" }),
      unit("wg-1", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "a" },
      }),
      unit("wg-2", 12, 223, {
        attachedTo: { unitKey: "claws", mode: "leads", half: "b" },
      }),
    ],
    context: { hostListId: 12, commanderUnitKey: "wg-1" },
    expected: [
      {
        kind: "leader_on_foot",
        listId: 12,
        rows: [ref(157)],
        unitKeys: ["wg-2", "claws"],
      },
    ],
    source: "LB-274, LB-269, LB-271; row 157; option 282",
  },
  {
    id: "ru-1",
    label: "List 12, Rhino carrying a Grey Hunter Pack, no Iron Priest",
    listIds: [12],
    units: [
      unit("hunters", 12, 224, { options: [{ unitOptionId: 276 }] }),
      unit("rhino", 12, 236, { transportFor: "hunters" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-66, LB-71, LB-79, A6; rows 169, 175; option 276",
  },
  {
    id: "ru-2",
    label: "List 12, Rhino taken alone, no Iron Priest",
    listIds: [12],
    units: [unit("rhino", 12, 236)],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(169)],
        unitKeys: ["rhino"],
      },
    ],
    source: "LB-71, A6; row 169",
  },
  {
    id: "ru-3",
    label: "List 12, Rhino carrying a Wolf Lord, no Iron Priest",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("rhino", 12, 236, { transportFor: "lord" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(169)],
        unitKeys: ["rhino"],
      },
    ],
    source: "LB-71, A6; rows 169, 175, 176, 177",
  },
  {
    id: "ru-4",
    label: "List 12, Land Raider for a Wolf Scout Pack, no Iron Priest",
    listIds: [12],
    units: [
      unit("scouts", 12, 227),
      unit("raider", 12, 235, { transportFor: "scouts" }),
    ],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(170)],
        unitKeys: ["raider"],
      },
      {
        kind: "transport_not_allowed",
        listId: 12,
        rows: [ref(173), ref(174)],
        unitKeys: ["raider", "scouts"],
      },
    ],
    source: "LB-71, LB-86, LB-87, LB-108, A6; rows 170, 173, 174",
  },
  {
    id: "ru-5",
    label: "List 12, two Rhinos taken alone and a Predator, no Iron Priest",
    listIds: [12],
    units: [
      unit("rhino-1", 12, 236),
      unit("rhino-2", 12, 236),
      unit("predator", 12, 238),
    ],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(168)],
        unitKeys: ["predator"],
      },
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(169)],
        unitKeys: ["rhino-1", "rhino-2"],
      },
    ],
    source: "LB-71, A3, A6; rows 168, 169",
  },
  {
    id: "ru-6",
    label: "List 12, Predator and Servitor Bodyguard with an Iron Priest",
    listIds: [12],
    units: [
      unit("priest", 12, 222),
      unit("predator", 12, 238),
      unit("servitors", 12, 231),
    ],
    context: { hostListId: 12, commanderUnitKey: "priest" },
    expected: [],
    source: "LB-71, A1, A3; rows 168, 171",
  },
  {
    id: "ru-7",
    label: "List 14, Dreadnought with Mad Doc Grotsnik, no Mekaniak",
    listIds: [14],
    units: [unit("doc", 14, 398), unit("dread", 14, 384)],
    context: { hostListId: 14, commanderUnitKey: "doc" },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 14,
        rows: [ref(241)],
        unitKeys: ["dread"],
      },
    ],
    source: "LB-71, A2; rows 240, 241",
  },
  {
    id: "ru-8",
    label: "List 14, Dreadnought with a Painboy and Notsnick",
    listIds: [14],
    units: [
      unit("painboy", 14, 361),
      unit("notsnick", 14, 415),
      unit("dread", 14, 384),
    ],
    context: { hostListId: 14, commanderUnitKey: "painboy" },
    expected: [],
    source: "LB-71, A2; rows 240, 241",
  },
  {
    id: "ru-9",
    label: "List 14, two Rocket Boyz units with Notsnick, no Painboy",
    listIds: [14],
    units: [
      unit("notsnick", 14, 415),
      unit("rb-1", 14, 416),
      unit("rb-2", 14, 416),
    ],
    context: { hostListId: 14, commanderUnitKey: "notsnick" },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 14,
        rows: [ref(258)],
        unitKeys: ["rb-1", "rb-2"],
      },
    ],
    source: "LB-71, A1, A2; rows 257, 258",
  },
  {
    id: "ru-10",
    label: "List 14, Squig Katapult alone",
    listIds: [14],
    units: [unit("katapult", 14, 388)],
    context: { hostListId: 14 },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 14,
        rows: [ref(242)],
        unitKeys: ["katapult"],
      },
      {
        kind: "required_unit_missing",
        listId: 14,
        rows: [ref(243)],
        unitKeys: ["katapult"],
      },
    ],
    source: "LB-71, A4; rows 242, 243",
  },
  {
    id: "ru-11",
    label: "List 14, Gretchin Mob taking option 480, no Zodgrod",
    listIds: [14],
    units: [unit("mob", 14, 378, { options: [{ unitOptionId: 480 }] })],
    context: { hostListId: 14 },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 14,
        rows: [ref(246)],
        unitKeys: ["mob"],
      },
    ],
    source: "LB-71, A5; row 246",
  },
  {
    id: "ru-12",
    label: "List 8, Ogryn Mob taking option 175 with a Blood Axe Mob",
    listIds: [8],
    units: [
      unit("axes", 8, 76),
      unit("ogryns", 8, 88, { options: [{ unitOptionId: 175 }] }),
    ],
    context: { hostListId: 8 },
    expected: [],
    source: "LB-71, A5; row 13",
  },
  {
    id: "ru-13",
    label: "List 3, Servitor Squad with a Tech-Priest Magos",
    listIds: [3],
    units: [unit("magos", 3, 49, { grade: 67 }), unit("servitors", 3, 60)],
    context: { hostListId: 3, commanderUnitKey: "magos" },
    expected: [],
    source: "LB-71, A2; row 58",
  },
  {
    id: "ru-14",
    label:
      "List 8 host, allied List 14 Dreadnought with no Painboy or Mekaniak",
    listIds: [8, 14],
    units: [unit("dread", 14, 384)],
    context: { hostListId: 8 },
    expected: [],
    source: "LB-66; rows 240, 241",
  },
  {
    id: "ru-15",
    label: "List 8 host Dreadnought with an allied List 14 Painboy only",
    listIds: [8, 14],
    units: [unit("dread", 8, 187), unit("painboy", 14, 361)],
    context: { hostListId: 8, commanderUnitKey: "painboy" },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 8,
        rows: [ref(11)],
        unitKeys: ["dread"],
      },
    ],
    source: "LB-66, LB-71, A1; row 11",
  },
  {
    id: "ru-16",
    label: "List 12, Wolf Guard Champion alone and a Rhino alone",
    listIds: [12],
    units: [unit("champion", 12, 223), unit("rhino", 12, 236)],
    context: { hostListId: 12, commanderUnitKey: "champion" },
    expected: [
      {
        kind: "attachment_missing",
        listId: 12,
        rows: [ref(154)],
        unitKeys: ["champion"],
      },
      {
        kind: "required_unit_missing",
        listId: 12,
        rows: [ref(169)],
        unitKeys: ["rhino"],
      },
    ],
    source: "LB-67, LB-71, A6; rows 154, 169",
  },
  {
    id: "cmd-1",
    label: "List 1, Macharius, Yarrick and a Command HQ, Macharius nominated",
    listIds: [1],
    units: [
      unit("macharius", 1, 205),
      unit("yarrick", 1, 206),
      unit("hq", 1, 193),
    ],
    context: { hostListId: 1, commanderUnitKey: "macharius" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 22, 23, 24",
  },
  {
    id: "cmd-2",
    label: "List 1, Macharius, Yarrick and a Command HQ, Yarrick nominated",
    listIds: [1],
    units: [
      unit("macharius", 1, 205),
      unit("yarrick", 1, 206),
      unit("hq", 1, 193),
    ],
    context: { hostListId: 1, commanderUnitKey: "yarrick" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 1,
        rows: [ref(23)],
        unitKeys: ["yarrick", "macharius"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 22, 23, 24",
  },
  {
    id: "cmd-3",
    label: "List 1, Yarrick and a Command HQ, Yarrick nominated",
    listIds: [1],
    units: [unit("yarrick", 1, 206), unit("hq", 1, 193)],
    context: { hostListId: 1, commanderUnitKey: "yarrick" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 22, 24",
  },
  {
    id: "cmd-4",
    label: "List 1, Yarrick and a Command HQ, the HQ nominated",
    listIds: [1],
    units: [unit("yarrick", 1, 206), unit("hq", 1, 193)],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 22, 24",
  },
  {
    id: "cmd-5",
    label: "List 1, Yarrick and a Command HQ, nobody nominated",
    listIds: [1],
    units: [unit("yarrick", 1, 206), unit("hq", 1, 193)],
    context: { hostListId: 1 },
    expected: [
      {
        kind: "commander_missing",
        listId: 1,
        rows: [ref(22), ref(24)],
        unitKeys: ["yarrick", "hq"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 22, 24",
  },
  {
    id: "cmd-6",
    label: "List 1, Kamir's squad and Yarrick, nobody nominated",
    listIds: [1],
    units: [
      unit("rr", 1, 195, { options: [{ unitOptionId: 266 }] }),
      unit("yarrick", 1, 206),
    ],
    context: { hostListId: 1 },
    expected: [
      {
        kind: "commander_missing",
        listId: 1,
        rows: [ref(24), ref(25)],
        unitKeys: ["rr", "yarrick"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 24, 25",
  },
  {
    id: "cmd-7",
    label: "List 2, Colonel, the nomination naming no unit",
    listIds: [2],
    units: [unit("colonel", 2, 23)],
    context: { hostListId: 2, commanderUnitKey: "gone" },
    expected: [
      {
        kind: "commander_missing",
        listId: 2,
        rows: [ref(43)],
        unitKeys: ["colonel"],
      },
    ],
    source: "LB-72, LB-77; row 43",
  },
  {
    id: "cmd-8",
    label: "List 6, Farseer and Avatar, the Farseer nominated",
    listIds: [6],
    units: [unit("farseer", 6, 130), unit("avatar", 6, 131)],
    context: { hostListId: 6, commanderUnitKey: "farseer" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 6,
        rows: [ref(40)],
        unitKeys: ["farseer", "avatar"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 39, 40",
  },
  {
    id: "cmd-9",
    label: "List 6, Exarch and Warlock, nobody nominated",
    listIds: [6],
    units: [unit("exarch", 6, 132), unit("warlock", 6, 133)],
    context: { hostListId: 6 },
    expected: [
      {
        kind: "commander_missing",
        listId: 6,
        rows: [],
        unitKeys: ["exarch"],
      },
    ],
    source: "LB-72, LB-77, LB-73, LB-286 · Later",
  },
  {
    id: "cmd-10",
    label: "List 10, Patriarch and Magus, the Magus nominated",
    listIds: [10],
    units: [unit("patriarch", 10, 96), unit("magus", 10, 97)],
    context: { hostListId: 10, commanderUnitKey: "magus" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 3, 4",
  },
  {
    id: "cmd-11",
    label:
      "List 10 host, Patriarch and an allied Chaos Space Marine Commander, the ally nominated",
    listIds: [10, 11],
    units: [unit("patriarch", 10, 96), unit("chaos", 11, 101)],
    context: { hostListId: 10, commanderUnitKey: "chaos" },
    expected: [],
    source: "LB-72, LB-77, LB-19, LB-286; rows 3, 46",
  },
  {
    id: "cmd-12",
    label: "List 12, Wolf Lord, Ragnar and Kyrl, Kyrl nominated",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("ragnar", 12, 240),
      unit("kyrl", 12, 245),
    ],
    context: { hostListId: 12, commanderUnitKey: "kyrl" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 147, 149, 150",
  },
  {
    id: "cmd-13",
    label: "List 12, Logan Grimnar and Ragnar, Ragnar nominated",
    listIds: [12],
    units: [unit("logan", 12, 242), unit("ragnar", 12, 240)],
    context: { hostListId: 12, commanderUnitKey: "ragnar" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 12,
        rows: [ref(148)],
        unitKeys: ["ragnar", "logan"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 148, 149",
  },
  {
    id: "cmd-14",
    label: "List 12, Iron Priest and a Rhino, the Rhino nominated",
    listIds: [12],
    units: [unit("priest", 12, 222), unit("rhino", 12, 236)],
    context: { hostListId: 12, commanderUnitKey: "rhino" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 12,
        rows: [],
        unitKeys: ["rhino", "priest"],
      },
    ],
    source: "LB-72, LB-77, LB-73; row 169",
  },
  {
    id: "cmd-15",
    label: "List 13, Harlequin army, two Great Harlequins, nobody nominated",
    listIds: [13],
    units: [unit("gh-1", 13, 308), unit("gh-2", 13, 308)],
    context: { hostListId: 13, variantId: 89 },
    expected: [
      {
        kind: "commander_missing",
        listId: 13,
        rows: [ref(95)],
        unitKeys: ["gh-1", "gh-2"],
      },
    ],
    source: "LB-72, LB-77, LB-19; row 95",
  },
  {
    id: "cmd-16",
    label:
      "List 13, Farseer and Great Harlequin, the Great Harlequin nominated",
    listIds: [13],
    units: [unit("farseer", 13, 281), unit("gh", 13, 308)],
    context: { hostListId: 13, commanderUnitKey: "gh" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 13,
        rows: [ref(92)],
        unitKeys: ["gh", "farseer"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 92, 95",
  },
  {
    id: "cmd-17",
    label:
      "List 13, Harlequin army, Farseer and Great Harlequin, the Farseer nominated",
    listIds: [13],
    units: [unit("farseer", 13, 281), unit("gh", 13, 308)],
    context: { hostListId: 13, variantId: 89, commanderUnitKey: "farseer" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 13,
        rows: [ref(95)],
        unitKeys: ["farseer", "gh"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 92, 95",
  },
  {
    id: "cmd-18",
    label: "List 14, Warboss and Ghazghkull, the Warboss nominated",
    listIds: [14],
    units: [unit("warboss", 14, 353), unit("ghazghkull", 14, 399)],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 14,
        rows: [ref(217)],
        unitKeys: ["warboss", "ghazghkull"],
      },
    ],
    source: "LB-72, LB-77, LB-19; rows 215, 217",
  },
  {
    id: "cmd-19",
    label: "List 14, Nazdreg and Ghazghkull, Nazdreg nominated",
    listIds: [14],
    units: [unit("nazdreg", 14, 396), unit("ghazghkull", 14, 399)],
    context: { hostListId: 14, commanderUnitKey: "nazdreg" },
    expected: [],
    source: "LB-72, LB-77, LB-19; rows 216, 217",
  },
  {
    id: "cmd-20",
    label:
      "List 5, White Dwarf on, Commander and Captain, the Captain nominated",
    listIds: [5],
    units: [unit("commander", 5, 2), unit("captain", 5, 4)],
    context: {
      hostListId: 5,
      includeWhiteDwarf: true,
      commanderUnitKey: "captain",
    },
    expected: [],
    source: "LB-72, LB-77, LB-76; row 41",
  },
  {
    id: "cmd-21",
    label:
      "List 5, White Dwarf off, Commander and Captain, the Captain nominated",
    listIds: [5],
    units: [unit("commander", 5, 2), unit("captain", 5, 4)],
    context: { hostListId: 5, commanderUnitKey: "captain" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 5,
        rows: [ref(41)],
        unitKeys: ["captain", "commander"],
      },
    ],
    source: "LB-72, LB-77, LB-76; row 41",
  },
  {
    id: "cmd-22",
    label: "List 5, White Dwarf on, Commander and Captain, nobody nominated",
    listIds: [5],
    units: [unit("commander", 5, 2), unit("captain", 5, 4)],
    context: { hostListId: 5, includeWhiteDwarf: true },
    expected: [
      {
        kind: "commander_missing",
        listId: 5,
        rows: [ref(41)],
        unitKeys: ["commander", "captain"],
      },
    ],
    source: "LB-72, LB-74, LB-77, LB-76; row 41",
  },
  {
    id: "cmd-23",
    label:
      "List 12, White Dwarf on, Wolf Lord and Iron Priest, the Iron Priest nominated",
    listIds: [12],
    units: [unit("lord", 12, 219), unit("priest", 12, 222)],
    context: {
      hostListId: 12,
      includeWhiteDwarf: true,
      commanderUnitKey: "priest",
    },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 12,
        rows: [ref(147)],
        unitKeys: ["priest", "lord"],
      },
    ],
    source: "LB-72, LB-77, LB-76 · Later; row 147",
  },
  {
    id: "cmd-24",
    label:
      "List 5 host, White Dwarf on, Commander and an allied Inquisitor, the ally nominated",
    listIds: [5, 3],
    units: [unit("commander", 5, 2), unit("inquisitor", 3, 64)],
    context: {
      hostListId: 5,
      includeWhiteDwarf: true,
      commanderUnitKey: "inquisitor",
    },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 5,
        rows: [ref(41)],
        unitKeys: ["inquisitor", "commander"],
      },
    ],
    source: "LB-72, LB-74, LB-77, LB-76; row 41",
  },
  {
    id: "cmd-25",
    label: "List 6, Exarch and Warlock, the Warlock nominated",
    listIds: [6],
    units: [unit("exarch", 6, 132), unit("warlock", 6, 133)],
    context: { hostListId: 6, commanderUnitKey: "warlock" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 6,
        rows: [],
        unitKeys: ["warlock", "exarch"],
      },
    ],
    source: "LB-286 · Later",
  },
  {
    id: "cmd-26",
    label: "List 6, two Exarchs, nobody nominated",
    listIds: [6],
    units: [unit("exarch-1", 6, 132), unit("exarch-2", 6, 132)],
    context: { hostListId: 6 },
    expected: [
      {
        kind: "commander_missing",
        listId: 6,
        rows: [],
        unitKeys: ["exarch-1", "exarch-2"],
      },
    ],
    source: "LB-286 · Later",
  },
  {
    id: "cmd-27",
    label:
      "List 14, Notsnick, a Painboy and Rocket Boyz, the Rocket Boyz nominated",
    listIds: [14],
    units: [
      unit("notsnick", 14, 415),
      unit("painboy", 14, 361),
      unit("rb", 14, 416),
    ],
    context: { hostListId: 14, commanderUnitKey: "rb" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 14,
        rows: [],
        unitKeys: ["rb", "notsnick", "painboy"],
      },
    ],
    source: "LB-288",
  },
  {
    id: "cmd-28",
    label: "List 14, Gretchin Assistants alone",
    listIds: [14],
    units: [unit("assistants", 14, 366)],
    context: { hostListId: 14 },
    expected: [],
    source: "LB-288, BF-57",
  },
  {
    id: "cmd-29",
    label: "List 5, a Tactical Squad with a Veteran Sergeant, nobody nominated",
    listIds: [5],
    units: [
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
        options: [{ unitOptionId: 22 }],
      }),
    ],
    context: { hostListId: 5 },
    expected: [
      {
        kind: "commander_missing",
        listId: 5,
        rows: [],
        unitKeys: ["tactical"],
      },
    ],
    source: "LB-288, LB-286 · Later",
  },
  {
    id: "cmd-30",
    label:
      "List 5, White Dwarf on, Commander and a Veteran Sergeant's squad, the squad nominated",
    listIds: [5],
    units: [
      unit("commander", 5, 2),
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
        options: [{ unitOptionId: 22 }],
      }),
    ],
    context: {
      hostListId: 5,
      includeWhiteDwarf: true,
      commanderUnitKey: "tactical",
    },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 5,
        rows: [ref(41)],
        unitKeys: ["tactical", "commander"],
      },
    ],
    source: "LB-76 · Later, LB-288; row 41",
  },
  {
    id: "cmd-31",
    label: "List 12, White Dwarf on, Logan Grimnar and Ulrik, Ulrik nominated",
    listIds: [12],
    units: [unit("logan", 12, 242), unit("ulrik", 12, 239)],
    context: {
      hostListId: 12,
      includeWhiteDwarf: true,
      commanderUnitKey: "ulrik",
    },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 12,
        rows: [ref(148)],
        unitKeys: ["ulrik", "logan"],
      },
    ],
    source: "LB-76 · Later; row 148",
  },
  {
    id: "cmd-32",
    label: "List 12, White Dwarf on, Wolf Lord and Ulrik, Ulrik nominated",
    listIds: [12],
    units: [unit("lord", 12, 219), unit("ulrik", 12, 239)],
    context: {
      hostListId: 12,
      includeWhiteDwarf: true,
      commanderUnitKey: "ulrik",
    },
    expected: [],
    source: "LB-76 · Later; row 147",
  },
  {
    id: "cmd-33",
    label:
      "List 1 host, Command HQ under a Colonel and an allied Inquisitor, the ally nominated",
    listIds: [1, 3],
    units: [unit("hq", 1, 193), unit("inquisitor", 3, 64)],
    context: { hostListId: 1, commanderUnitKey: "inquisitor" },
    expected: [],
    source: "LB-286; row 22",
  },
  {
    id: "cmd-34",
    label:
      "List 1 host, Command HQ under a Colonel and an allied Inquisitor Lord, the Command HQ nominated",
    listIds: [1, 3],
    units: [unit("hq", 1, 193), unit("lord", 3, 64, { grade: 6 })],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 1,
        rows: [ref(22)],
        unitKeys: ["hq", "lord"],
      },
    ],
    source: "LB-286; row 22",
  },
  {
    id: "cmd-35",
    label:
      "List 1 host, Command HQ under a Captain and an allied Inquisitor, the Command HQ nominated",
    listIds: [1, 3],
    units: [unit("hq", 1, 193, { grade: 197 }), unit("inquisitor", 3, 64)],
    context: { hostListId: 1, commanderUnitKey: "hq" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 1,
        rows: [ref(22)],
        unitKeys: ["hq", "inquisitor"],
      },
    ],
    source: "LB-286, the grade taken; row 22",
  },
  {
    id: "mt-1",
    label: "List 13, Jetbike tied to a unit that is not in the army",
    listIds: [13],
    units: [unit("jetbikes", 13, 307, { mountFor: "gone" })],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_for_unknown",
        listId: 13,
        rows: [],
        unitKeys: ["jetbikes"],
      },
    ],
    source: "LB-78, LB-82, LB-86; entry 307",
  },
  {
    id: "mt-2",
    label: "List 13, Jetbike taken alone",
    listIds: [13],
    units: [unit("jetbikes", 13, 307)],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_without_rider",
        listId: 13,
        rows: [entryRef(307)],
        unitKeys: ["jetbikes"],
      },
    ],
    source: "LB-78, LB-82, LB-86; entry 307",
  },
  {
    id: "mt-3",
    label: "List 14, Warbike taken alone",
    listIds: [14],
    units: [unit("warbike", 14, 395)],
    context: { hostListId: 14 },
    expected: [],
    source: "LB-78, LB-82, LB-86; entry 395",
  },
  {
    id: "mt-4",
    label: "List 14, Warboar taken alone",
    listIds: [14],
    units: [unit("boars", 14, 382, { models: { 301: 3 } })],
    context: { hostListId: 14 },
    expected: [
      {
        kind: "mount_without_rider",
        listId: 14,
        rows: [entryRef(382)],
        unitKeys: ["boars"],
      },
    ],
    source: "LB-78, LB-82, LB-86; entry 382",
  },
  {
    id: "mt-5",
    label: "Lists 13 and 6, Guardian Squad on Jetbikes of list 6",
    listIds: [13, 6],
    units: [
      unit("squad", 13, 286, {
        models: guardians(5),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 6, 181, { vehicles: 5, mountFor: "squad" }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_other_list",
        listId: 6,
        rows: [],
        unitKeys: ["jetbikes", "squad"],
      },
      {
        kind: "mount_missing",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad"],
      },
    ],
    source: "LB-80, LB-87, LB-108; entry 181; option 345",
  },
  {
    id: "mt-6",
    label: "Lists 13 and 6, Guardian Squad of 10 on five Jetbikes of each list",
    listIds: [13, 6],
    units: [
      unit("squad", 13, 286, {
        models: guardians(10),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 13, 307, { vehicles: 5, mountFor: "squad" }),
      unit("jetbikes-6", 6, 181, { vehicles: 5, mountFor: "squad" }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_other_list",
        listId: 6,
        rows: [],
        unitKeys: ["jetbikes-6", "squad"],
      },
      {
        kind: "mount_count",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad", "jetbikes"],
        allowed: 10,
        taken: 5,
      },
    ],
    source: "LB-80, LB-87, LB-108; entries 181, 307; option 345",
  },
  {
    id: "mt-7",
    label: "List 12, Grey Hunter Pack on Bikes with no option taken",
    listIds: [12],
    units: [
      unit("hunters", 12, 224, { models: { 235: 1, 236: 9 } }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "hunters" }),
    ],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 12,
        rows: [ref(172)],
        unitKeys: ["bikes", "hunters"],
      },
    ],
    source: "A11, A13, b.9, LB-108; row 172",
  },
  {
    id: "mt-8",
    label: "List 13, Avatar on a Jetbike",
    listIds: [13],
    units: [
      unit("avatar", 13, 280),
      unit("jetbike", 13, 307, { mountFor: "avatar" }),
    ],
    context: { hostListId: 13, commanderUnitKey: "avatar" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 13,
        rows: [ref(106)],
        unitKeys: ["jetbike", "avatar"],
      },
    ],
    source: "A11, A13, b.9; row 106",
  },
  {
    id: "mt-9",
    label: "List 13, Farseer on a Jetbike with a shuriken cannon",
    listIds: [13],
    units: [
      unit("farseer", 13, 281),
      unit("jetbike", 13, 307, {
        mountFor: "farseer",
        datafaxWeapons: [{ rowId: 73 }],
      }),
    ],
    context: { hostListId: 13, commanderUnitKey: "farseer" },
    expected: [],
    source: "BF-45; rows 73, 106",
  },
  {
    id: "mt-10",
    label: "List 14, Warboss on a Warbike",
    listIds: [14],
    units: [
      unit("warboss", 14, 353),
      unit("warbike", 14, 395, { mountFor: "warboss" }),
    ],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 14,
        rows: [entryRef(395)],
        unitKeys: ["warbike", "warboss"],
      },
    ],
    source: "A11, A13, b.9; entry 395",
  },
  {
    id: "mt-11",
    label: "List 13, Guardian Squad on Jetbikes with no option taken",
    listIds: [13],
    units: [
      unit("squad", 13, 286, { models: guardians(5) }),
      unit("jetbikes", 13, 307, { vehicles: 5, mountFor: "squad" }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_option_missing",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad", "jetbikes"],
      },
    ],
    source: "LB-79; option 345",
  },
  {
    id: "mt-12",
    label: "List 14, Evil Sunz Boyz Mob with its option and no mount",
    listIds: [14],
    units: [
      unit("mob", 14, 375, {
        models: { 330: 5 },
        options: [{ unitOptionId: 472 }],
      }),
    ],
    context: { hostListId: 14 },
    expected: [
      {
        kind: "mount_missing",
        listId: 14,
        rows: [optionRef(472)],
        unitKeys: ["mob"],
      },
    ],
    source: "LB-84; option 472",
  },
  {
    id: "mt-13",
    label:
      "List 13, Shining Spear Squad with its compulsory option and no mount",
    listIds: [13],
    units: [
      unit("spears", 13, 292, {
        models: { 274: 3 },
        options: [{ unitOptionId: 349 }],
      }),
    ],
    context: { hostListId: 13 },
    expected: [],
    source: "LB-84; option 349",
  },
  {
    id: "mt-14",
    label: "List 12, Blood Claw Pack on ten Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        options: [{ unitOptionId: 282 }],
      }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "claws" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-84; option 282",
  },
  {
    id: "mt-15",
    label: "List 12, split Blood Claw Pack, one half on five Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        split: true,
        options: [{ unitOptionId: 282, half: "a" }],
      }),
      unit("bikes", 12, 234, { vehicles: 5, mountFor: "claws" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-84; option 282",
  },
  {
    id: "mt-16",
    label: "List 12, split Blood Claw Pack, both halves on ten Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        split: true,
        options: [{ unitOptionId: 282, half: "both" }],
      }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "claws" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-84; option 282",
  },
  {
    id: "mt-17",
    label: "List 12, split Blood Claw Pack, one half on ten Bikes",
    listIds: [12],
    units: [
      unit("claws", 12, 225, {
        models: { 237: 1, 238: 9 },
        split: true,
        options: [{ unitOptionId: 282, half: "a" }],
      }),
      unit("bikes", 12, 234, { vehicles: 10, mountFor: "claws" }),
    ],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "mount_count",
        listId: 12,
        rows: [optionRef(282)],
        unitKeys: ["claws", "bikes"],
        allowed: 5,
        taken: 10,
      },
    ],
    source: "LB-84; option 282",
  },
  {
    id: "mt-18",
    label:
      "List 14, Snakebite Boyz Mob of 12 on eight Warboars and four Cyboars",
    listIds: [14],
    units: [
      unit("mob", 14, 377, {
        models: { 333: 12 },
        options: [{ unitOptionId: 479 }],
      }),
      unit("boars", 14, 382, { models: { 301: 8 }, mountFor: "mob" }),
      unit("cyboars", 14, 383, { models: { 302: 4 }, mountFor: "mob" }),
    ],
    context: { hostListId: 14 },
    expected: [],
    source: "LB-84; option 479",
  },
  {
    id: "mt-19",
    label: "List 13, Guardian Squad of 7 on six Jetbikes",
    listIds: [13],
    units: [
      unit("squad", 13, 286, {
        models: guardians(7),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 13, 307, { vehicles: 6, mountFor: "squad" }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_count",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad", "jetbikes"],
        allowed: 7,
        taken: 6,
      },
    ],
    source: "LB-84; option 345",
  },
  {
    id: "mt-20",
    label: "List 14, Evil Sunz Boyz Mob of 5 on five Warbikes",
    listIds: [14],
    units: [
      unit("mob", 14, 375, {
        models: { 330: 5 },
        options: [{ unitOptionId: 472 }],
      }),
      unit("warbikes", 14, 395, { vehicles: 5, mountFor: "mob" }),
    ],
    context: { hostListId: 14 },
    expected: [],
    source: "LB-84; option 472",
  },
  {
    id: "mt-21",
    label: "List 13, Guardian Squad of 5 with one cannon on five Jetbikes",
    listIds: [13],
    units: [
      unit("squad", 13, 286, {
        models: guardians(5),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 13, 307, {
        vehicles: 5,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73, vehicles: 1 }],
      }),
    ],
    context: { hostListId: 13 },
    expected: [],
    source: "LB-83; row 102",
  },
  {
    id: "mt-22",
    label: "List 13, Guardian Squad of 5 with two cannon on five Jetbikes",
    listIds: [13],
    units: [
      unit("squad", 13, 286, {
        models: guardians(5),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 13, 307, {
        vehicles: 5,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73, vehicles: 2 }],
      }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_weapon_over",
        listId: 13,
        rows: [ref(102)],
        unitKeys: ["squad", "jetbikes"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "LB-83; row 102",
  },
  {
    id: "mt-23",
    label: "List 13, Guardian Squad of 6 with two cannon on six Jetbikes",
    listIds: [13],
    units: [
      unit("squad", 13, 286, {
        models: guardians(6),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes", 13, 307, {
        vehicles: 6,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73, vehicles: 2 }],
      }),
    ],
    context: { hostListId: 13 },
    expected: [],
    source: "LB-83; row 102",
  },
  {
    id: "mt-24",
    label:
      "List 13, Guardian Squad of 10 with four cannon on two units of five Jetbikes",
    listIds: [13],
    units: [
      unit("squad", 13, 286, {
        models: guardians(10),
        options: [{ unitOptionId: 345 }],
      }),
      unit("jetbikes-1", 13, 307, {
        vehicles: 5,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73, vehicles: 2 }],
      }),
      unit("jetbikes-2", 13, 307, {
        vehicles: 5,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73, vehicles: 2 }],
      }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_weapon_over",
        listId: 13,
        rows: [ref(102)],
        unitKeys: ["squad", "jetbikes-1", "jetbikes-2"],
        allowed: 3,
        taken: 4,
      },
    ],
    source: "LB-83; row 102",
  },
  {
    id: "mt-25",
    label: "List 6, Guardian Squad on five Jetbikes with a cannon",
    listIds: [6],
    units: [
      unit("squad", 6, 145, {
        models: { 175: 1, 11: 4 },
        options: [{ unitOptionId: 542 }],
      }),
      unit("jetbikes", 6, 181, {
        vehicles: 5,
        mountFor: "squad",
        datafaxWeapons: [{ rowId: 73 }],
      }),
    ],
    context: { hostListId: 6 },
    expected: [],
    source: "BF-45; rows 36, 73",
  },
  {
    id: "mt-26",
    label: "Lists 14 and 5, Evil Sunz Boyz Mob of 5 on looted Bikes",
    listIds: [14, 5],
    units: [
      unit("mob", 14, 375, {
        models: { 330: 5 },
        options: [{ unitOptionId: 472 }],
      }),
      unit("bikes", 5, 16, { vehicles: 5, mountFor: "mob", allyId: 39 }),
    ],
    context: { hostListId: 14 },
    expected: [],
    source: "LB-80, LB-81; row 227",
  },
  {
    id: "mt-27",
    label: "Lists 14 and 5, Warboss on a looted Bike",
    listIds: [14, 5],
    units: [
      unit("warboss", 14, 353),
      unit("bike", 5, 16, { vehicles: 1, mountFor: "warboss", allyId: 39 }),
    ],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [],
    source: "LB-80, LB-81; row 228",
  },
  {
    id: "mt-28",
    label: "Lists 14 and 5, Snakebite Boyz Mob on looted Bikes",
    listIds: [14, 5],
    units: [
      unit("mob", 14, 377, {
        models: { 333: 5 },
        options: [{ unitOptionId: 479 }],
      }),
      unit("bikes", 5, 16, { vehicles: 5, mountFor: "mob", allyId: 39 }),
    ],
    context: { hostListId: 14 },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 5,
        rows: [ref(227), ref(228)],
        unitKeys: ["bikes", "mob"],
      },
      {
        kind: "mount_missing",
        listId: 14,
        rows: [optionRef(479)],
        unitKeys: ["mob"],
      },
    ],
    source: "LB-80, LB-81, LB-108; rows 227, 228; option 479",
  },
  {
    id: "mt-29",
    label: "List 13, Guardian Squad of 7 on six Jetbikes with no option taken",
    listIds: [13],
    units: [
      unit("squad", 13, 286, { models: guardians(7) }),
      unit("jetbikes", 13, 307, { vehicles: 6, mountFor: "squad" }),
    ],
    context: { hostListId: 13 },
    expected: [
      {
        kind: "mount_option_missing",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad", "jetbikes"],
      },
      {
        kind: "mount_count",
        listId: 13,
        rows: [optionRef(345)],
        unitKeys: ["squad", "jetbikes"],
        allowed: 7,
        taken: 6,
      },
    ],
    source: "LB-88; option 345",
  },
  {
    id: "mt-30",
    label: "List 12, Wolf Lord with a Rhino tied to the Wolf Lord",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("priest", 12, 222),
      unit("rhino", 12, 236, { mountFor: "lord" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 12,
        rows: [entryRef(236)],
        unitKeys: ["rhino", "lord"],
      },
    ],
    source: "LB-94, LB-100; entry 236",
  },
  {
    id: "mt-31",
    label: "List 12, Wolf Lord with a Predator tied to the Wolf Lord",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("priest", 12, 222),
      unit("predator", 12, 238, { mountFor: "lord" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 12,
        rows: [entryRef(238)],
        unitKeys: ["predator", "lord"],
      },
    ],
    source: "LB-94, LB-100; entry 238",
  },
  {
    id: "mt-32",
    label: "List 11, Chaos Space Marine Hero on a Juggernaut",
    listIds: [11],
    units: [
      unit("hero", 11, 102),
      unit("juggernauts", 11, 117, { models: { 148: 1 }, mountFor: "hero" }),
    ],
    context: { hostListId: 11, commanderUnitKey: "hero" },
    expected: [],
    source: "LB-99, LB-104; row 274",
  },
  {
    id: "mt-33",
    label: "List 11, Bloodthirster on a Juggernaut",
    listIds: [11],
    units: [
      unit("thirster", 11, 114),
      unit("juggernauts", 11, 117, {
        models: { 148: 1 },
        mountFor: "thirster",
      }),
    ],
    context: { hostListId: 11, commanderUnitKey: "thirster" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 11,
        rows: [ref(274)],
        unitKeys: ["juggernauts", "thirster"],
      },
    ],
    source: "LB-99, LB-104; row 274",
  },
  {
    id: "mt-34",
    label: "List 11, Chaos Space Marine Hero on five Juggernauts",
    listIds: [11],
    units: [
      unit("hero", 11, 102),
      unit("juggernauts", 11, 117, { models: { 148: 5 }, mountFor: "hero" }),
    ],
    context: { hostListId: 11, commanderUnitKey: "hero" },
    expected: [
      {
        kind: "mount_count",
        listId: 11,
        rows: [],
        unitKeys: ["hero", "juggernauts"],
        allowed: 1,
        taken: 5,
      },
    ],
    source: "LB-106; row 274",
  },
  {
    id: "mt-35",
    label: "List 5, Captain on a unit of three Bikes",
    listIds: [5],
    units: [
      unit("captain", 5, 4),
      unit("bikes", 5, 16, { vehicles: 3, mountFor: "captain" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "captain" },
    expected: [
      {
        kind: "mount_count",
        listId: 5,
        rows: [],
        unitKeys: ["captain", "bikes"],
        allowed: 1,
        taken: 3,
      },
    ],
    source: "LB-106; row 269",
  },
  {
    id: "mt-36",
    label: "List 5, Captain on two Bike units",
    listIds: [5],
    units: [
      unit("captain", 5, 4),
      unit("bikes-1", 5, 16, { mountFor: "captain" }),
      unit("bikes-2", 5, 16, { mountFor: "captain" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "captain" },
    expected: [
      {
        kind: "mount_count",
        listId: 5,
        rows: [],
        unitKeys: ["captain", "bikes-1", "bikes-2"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "LB-106; row 269",
  },
  {
    id: "mt-37",
    label: "List 13, Farseer on a Jetbike and a Vyper",
    listIds: [13],
    units: [
      unit("farseer", 13, 281),
      unit("jetbike", 13, 307, { mountFor: "farseer" }),
      unit("vyper", 13, 313, { mountFor: "farseer" }),
    ],
    context: { hostListId: 13, commanderUnitKey: "farseer" },
    expected: [
      {
        kind: "mount_count",
        listId: 13,
        rows: [],
        unitKeys: ["farseer", "jetbike", "vyper"],
        allowed: 1,
        taken: 2,
      },
    ],
    source: "LB-106; rows 106, 107",
  },
  {
    id: "mt-38",
    label: "List 5, Tactical Squad with a Veteran Sergeant on ten Bikes",
    listIds: [5],
    units: [
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
        options: [{ unitOptionId: 22 }, { unitOptionId: 515 }],
      }),
      unit("bikes", 5, 16, { vehicles: 10, mountFor: "tactical" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "tactical" },
    expected: [],
    source: "LB-65, LB-105; options 22, 515",
  },
  {
    id: "mt-39",
    label:
      "List 5, Tactical Squad with a Veteran Sergeant on ten Bikes with no option taken",
    listIds: [5],
    units: [
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
        options: [{ unitOptionId: 22 }],
      }),
      unit("bikes", 5, 16, { vehicles: 10, mountFor: "tactical" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "tactical" },
    expected: [
      {
        kind: "mount_option_missing",
        listId: 5,
        rows: [optionRef(515)],
        unitKeys: ["tactical", "bikes"],
      },
    ],
    source: "LB-65, LB-105; options 22, 515",
  },
  {
    id: "mt-40",
    label: "List 12, Wolf Lord on a Bike",
    listIds: [12],
    units: [unit("lord", 12, 219), unit("bike", 12, 234, { mountFor: "lord" })],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [],
    source: "LB-65; row 152",
  },
  {
    id: "mt-41",
    label: "List 14, Warboss on a Nobz Bike",
    listIds: [14],
    units: [
      unit("warboss", 14, 353),
      unit("nobz-bike", 14, 394, { mountFor: "warboss" }),
    ],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [],
    source: "LB-65; rows 228, 231",
  },
  {
    id: "mt-42",
    label: "List 12, Bike tied to a Predator",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("priest", 12, 222),
      unit("predator", 12, 238),
      unit("bike", 12, 234, { vehicles: 1, mountFor: "predator" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "mount_not_allowed",
        listId: 12,
        rows: [entryRef(234)],
        unitKeys: ["bike", "predator"],
      },
    ],
    source: "LB-107; entries 234, 238",
  },
  {
    id: "tp-1",
    label: "List 12, Rhino tied to a unit that is not in the army",
    listIds: [12],
    units: [
      unit("priest", 12, 222),
      unit("rhino", 12, 236, { transportFor: "gone" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "priest" },
    expected: [
      {
        kind: "transport_for_unknown",
        listId: 12,
        rows: [],
        unitKeys: ["rhino"],
      },
    ],
    source: "LB-86",
  },
  {
    id: "tp-2",
    label: "List 12, Grey Hunter Pack with a Rhino and no option taken",
    listIds: [12],
    units: [
      unit("hunters", 12, 224),
      unit("rhino", 12, 236, { transportFor: "hunters" }),
    ],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "transport_option_missing",
        listId: 12,
        rows: [optionRef(276)],
        unitKeys: ["hunters", "rhino"],
      },
    ],
    source: "LB-79",
  },
  {
    id: "tp-3",
    label: "List 12, Grey Hunter Pack with its option taken and no transport",
    listIds: [12],
    units: [unit("hunters", 12, 224, { options: [{ unitOptionId: 276 }] })],
    context: { hostListId: 12 },
    expected: [
      {
        kind: "transport_missing",
        listId: 12,
        rows: [optionRef(276)],
        unitKeys: ["hunters"],
      },
    ],
    source: "LB-84, LB-102; option 276",
  },
  {
    id: "tp-4",
    label: "List 12, Long Fang Pack with its option taken and a Land Raider",
    listIds: [12],
    units: [
      unit("fangs", 12, 226, {
        models: { 239: 1, 240: 4 },
        options: [{ unitOptionId: 284 }],
      }),
      unit("raider", 12, 235, { transportFor: "fangs" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-91, A6; row 174; option 284",
  },
  {
    id: "tp-5",
    label: "Lists 12 and 5, Rhino of list 12 tied to a Captain of list 5",
    listIds: [12, 5],
    units: [
      unit("priest", 12, 222),
      unit("captain", 5, 4),
      unit("rhino", 12, 236, { transportFor: "captain" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "priest" },
    expected: [
      {
        kind: "commander_not_allowed",
        listId: 12,
        rows: [],
        unitKeys: ["priest", "captain"],
      },
      {
        kind: "transport_other_list",
        listId: 12,
        rows: [],
        unitKeys: ["rhino", "captain"],
      },
    ],
    source: "LB-80, LB-286",
  },
  {
    id: "tp-6",
    label: "Lists 14 and 5, looted Rhino of list 5 tied to a Warboss",
    listIds: [14, 5],
    units: [
      unit("warboss", 14, 353),
      unit("rhino", 5, 22, { transportFor: "warboss", allyId: 39 }),
    ],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 5,
        rows: [{ table: "army_list_allies", id: 39 }],
        unitKeys: ["rhino", "warboss"],
      },
    ],
    source: "LB-80, LB-91, LB-101; ally 39",
  },
  {
    id: "tp-7",
    label: "List 12, Wolf Lord with a Predator tied to the Wolf Lord",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("priest", 12, 222),
      unit("predator", 12, 238, { transportFor: "lord" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 12,
        rows: [entryRef(238)],
        unitKeys: ["predator", "lord"],
      },
    ],
    source: "LB-94, LB-100; entry 238",
  },
  {
    id: "tp-8",
    label: "List 12, Wolf Lord with a Bike tied to the Wolf Lord by transport",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("bike", 12, 234, { transportFor: "lord" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "mount_without_rider",
        listId: 12,
        rows: [entryRef(234)],
        unitKeys: ["bike"],
      },
      {
        kind: "transport_not_allowed",
        listId: 12,
        rows: [entryRef(234)],
        unitKeys: ["bike", "lord"],
      },
    ],
    source: "LB-94, LB-100; entry 234",
  },
  {
    id: "tp-9",
    label: "List 5, Captain in a Rhino",
    listIds: [5],
    units: [
      unit("captain", 5, 4),
      unit("rhino", 5, 22, { transportFor: "captain" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "captain" },
    expected: [],
    source: "LB-94, LB-95; row 261",
  },
  {
    id: "tp-10",
    label: "List 8, Warboss in a Battlewagon",
    listIds: [8],
    units: [
      unit("warboss", 8, 65),
      unit("wagon", 8, 186, { transportFor: "warboss" }),
    ],
    context: { hostListId: 8, commanderUnitKey: "warboss" },
    expected: [
      {
        kind: "required_unit_missing",
        listId: 8,
        rows: [ref(12)],
        unitKeys: ["wagon"],
      },
    ],
    source: "LB-94, LB-95; rows 12, 263",
  },
  {
    id: "tp-11",
    label: "List 14, Warboss in a Battlewagon",
    listIds: [14],
    units: [
      unit("warboss", 14, 353),
      unit("notsnick", 14, 415),
      unit("wagon", 14, 390, { transportFor: "warboss" }),
    ],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [],
    source: "LB-94, LB-95; row 266",
  },
  {
    id: "tp-12",
    label: "List 11, Chaos Space Marine Hero in a Rhino",
    listIds: [11],
    units: [
      unit("hero", 11, 102),
      unit("rhino", 11, 168, { transportFor: "hero" }),
    ],
    context: { hostListId: 11, commanderUnitKey: "hero" },
    expected: [],
    source: "LB-94, LB-95; row 265",
  },
  {
    id: "tp-13",
    label: "List 11, Bloodthirster in a Rhino",
    listIds: [11],
    units: [
      unit("thirster", 11, 114),
      unit("rhino", 11, 168, { transportFor: "thirster" }),
    ],
    context: { hostListId: 11, commanderUnitKey: "thirster" },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 11,
        rows: [ref(265)],
        unitKeys: ["rhino", "thirster"],
      },
    ],
    source: "LB-94, LB-104; row 265",
  },
  {
    id: "tp-14",
    label: "List 5, Tactical Squad in a Rhino",
    listIds: [5],
    units: [
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
      }),
      unit("rhino", 5, 22, { transportFor: "tactical" }),
    ],
    context: { hostListId: 5 },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 5,
        rows: [entryRef(22)],
        unitKeys: ["rhino", "tactical"],
      },
    ],
    source: "LB-95, LB-98, LB-108; entry 22",
  },
  {
    id: "tp-15",
    label: "List 5, Tactical Squad with a Veteran Sergeant in a Rhino",
    listIds: [5],
    units: [
      unit("tactical", 5, 11, {
        models: { 9: 1, 10: 9 },
        options: [{ unitOptionId: 22 }],
      }),
      unit("rhino", 5, 22, { transportFor: "tactical" }),
    ],
    context: { hostListId: 5, commanderUnitKey: "tactical" },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 5,
        rows: [entryRef(22)],
        unitKeys: ["rhino", "tactical"],
      },
    ],
    source: "LB-65, LB-105, LB-108; option 22",
  },
  {
    id: "tp-16",
    label: "List 12, Wolf Scout Pack with its option taken and a Rhino",
    listIds: [12],
    units: [
      unit("scouts", 12, 227, { options: [{ unitOptionId: 287 }] }),
      unit("rhino", 12, 236, { transportFor: "scouts" }),
    ],
    context: { hostListId: 12 },
    expected: [],
    source: "LB-91, A6; row 177; option 287",
  },
  {
    id: "tp-17",
    label: "Lists 14 and 5, looted Rhino of list 5 with no tie",
    listIds: [14, 5],
    units: [unit("warboss", 14, 353), unit("rhino", 5, 22, { allyId: 39 })],
    context: { hostListId: 14, commanderUnitKey: "warboss" },
    expected: [],
    source: "LB-80, LB-91, LB-101; ally 39",
  },
  {
    id: "tp-18",
    label: "List 12, Rhino tied to a Predator",
    listIds: [12],
    units: [
      unit("lord", 12, 219),
      unit("priest", 12, 222),
      unit("predator", 12, 238),
      unit("rhino", 12, 236, { transportFor: "predator" }),
    ],
    context: { hostListId: 12, commanderUnitKey: "lord" },
    expected: [
      {
        kind: "transport_not_allowed",
        listId: 12,
        rows: [entryRef(236)],
        unitKeys: ["rhino", "predator"],
      },
    ],
    source: "LB-107; entries 236, 238",
  },
];
