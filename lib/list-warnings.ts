import { allowances, capitalise, join } from "@/lib/allowance";
import { type Catalogue, type RowRef, byId } from "@/lib/catalogue";
import { type AllowanceBreach, countAllowances } from "@/lib/counting";
import {
  type BandGroup,
  type UnitHolder,
  SUPPORT_BAND,
  armyListName,
  cardName,
  cardSource,
  isGoneUnit,
  isStrict,
  listTotal,
  magazineOff,
  removedPoints,
  shownName,
  standingOf,
  vehicleCardSource,
} from "@/lib/list-editor";
import type { ListPrice } from "@/lib/pricing";
import {
  type RequirementBreach,
  type RequirementContext,
  checkRequirements,
} from "@/lib/requirements";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import type { UnitTaken } from "@/lib/taken";
import { type TotalsBreach, checkTotals } from "@/lib/totals";

type Catalogues = ReadonlyMap<number, Catalogue>;

export type WarnedUnit = UnitHolder & { blockKey: string };

export type Warning = {
  key: string;
  count: string;
  rule: string | null;
  units: WarnedUnit[];
};

export type ListWarnings = {
  over: number;
  bands: ReadonlyMap<number, Warning[]>;
  allies: Warning[];
  count: number;
  strict: boolean;
};

const ENTRY = "army_list_entries";
const SET = "army_list_allowance_sets";
const BAND = "unit_categories";

const NONE = {
  over: 0,
  bands: new Map<number, Warning[]>(),
  allies: [],
  count: 0,
};

// LB-319
export const warningContext = (list: SavedList): RequirementContext => ({
  hostListId: list.armyListId,
  variantId: list.variantId,
  commanderUnitKey: list.commanderUnitKey,
  includeWhiteDwarf: list.includeWhiteDwarf,
});

const figure = (value: number) => value.toLocaleString("en-GB");

const stated = (
  minimum: boolean,
  lead: string | null,
  allowed: string,
  holder: string,
  taken: number,
  within: string | null = null,
) =>
  `${within ? `In ${within} the` : "The"} ${minimum ? "minimum" : "limit"}${lead ? ` for ${lead}` : ""} is ${allowed}. ${holder} has ${taken === 0 ? "none" : figure(taken)}.`;

export function warningsLine({ over, count }: ListWarnings): string | null {
  const outside = count - (over > 0 ? 1 : 0);
  const sentences = [
    ...(over > 0
      ? [
          `The list is ${figure(over)} ${over === 1 ? "point" : "points"} over its limit.`,
        ]
      : []),
    ...(outside > 0
      ? [
          `${over > 0 ? `It has ${outside} more` : `The list has ${outside}`} ${outside === 1 ? "warning" : "warnings"}.`,
        ]
      : []),
  ];
  return sentences.length > 0 ? sentences.join(" ") : null;
}

// LB-294
export const statedBands = (
  groups: BandGroup[],
  { bands }: ListWarnings,
  muted: boolean,
): BandGroup[] =>
  groups.filter(
    (group) =>
      group.count > 0 ||
      group.points > 0 ||
      (!muted && group.bandId !== null && bands.has(group.bandId)),
  );

const isMinimum = (kind: AllowanceBreach["kind"] | TotalsBreach["kind"]) =>
  kind.endsWith("_min");

const membersOf = (catalogue: Catalogue, setId: number) =>
  catalogue.allowanceSetEntries
    .filter((row) => row.set_id === setId)
    .map((row) => row.army_list_entry_id);

// LB-290 · Later (4)
function withoutCovered(
  catalogue: Catalogue,
  breaches: AllowanceBreach[],
): AllowanceBreach[] {
  const covered = new Set<AllowanceBreach>();
  for (const shared of breaches) {
    if (
      shared.governs.table !== SET ||
      (shared.kind !== "stand_in" && shared.kind !== "army_max")
    ) {
      continue;
    }
    const members = membersOf(catalogue, shared.governs.id);
    const own = breaches.filter(
      (each) =>
        (each.kind === "entry_max" || each.kind === "rule_max") &&
        each.governs.table === ENTRY &&
        members.includes(each.governs.id),
    );
    const covering = own.some(
      (each) =>
        each.allowed <= shared.allowed &&
        shared.unitKeys.every((key) => each.unitKeys.includes(key)),
    );
    if (covering) {
      covered.add(shared);
      continue;
    }
    for (const each of own) {
      if (shared.allowed <= each.allowed) {
        covered.add(each);
      }
    }
  }
  return breaches.filter((breach) => !covered.has(breach));
}

const entryName = (catalogue: Catalogue, entryId: number) => {
  const entry = byId(catalogue, "entries", entryId);
  return byId(catalogue, "units", entry?.unit_id)?.name ?? "";
};

function wording(catalogue: Catalogue) {
  const nameOf = (entryId: number) => entryName(catalogue, entryId);
  const rulesOn = (
    column: "army_list_entry_id" | "set_id" | "unit_category_id",
    id: number,
  ) => catalogue.allowanceRules.filter((rule) => rule[column] === id);
  const bands = catalogue.bands.map((band) => ({
    id: band.id,
    army_list_allowance_rules: rulesOn("unit_category_id", band.id),
    army_list_entries: catalogue.entries
      .filter((entry) => entry.unit_category_id === band.id)
      .sort((a, b) => a.position - b.position)
      .map((entry) => ({
        id: entry.id,
        allowance_max: entry.allowance_max,
        units: { name: nameOf(entry.id) },
        army_list_allowance_rules: rulesOn("army_list_entry_id", entry.id),
      })),
  }));
  const sets = catalogue.allowanceSets.map((set) => ({
    ...set,
    army_list_allowance_set_entries: catalogue.allowanceSetEntries.filter(
      (row) => row.set_id === set.id,
    ),
    army_list_allowance_rules: rulesOn("set_id", set.id),
  }));
  const listed = allowances(bands, sets);

  const subject = ({ kind, governs }: AllowanceBreach): string | null => {
    if (governs.table === ENTRY) {
      return nameOf(governs.id);
    }
    if (kind !== "stand_in") {
      return null;
    }
    const set = sets.find((row) => row.id === governs.id);
    return set?.name
      ? capitalise(set.name)
      : join(membersOf(catalogue, governs.id).map(nameOf), "or");
  };

  const lines = ({ kind, governs }: AllowanceBreach): string[] => {
    if (kind === "stand_in" || kind === "entry_max" || kind === "entry_min") {
      return [];
    }
    if (governs.table === ENTRY) {
      const entry = bands
        .flatMap((band) => band.army_list_entries)
        .find((row) => row.id === governs.id);
      return entry ? listed.entry(entry) : [];
    }
    if (governs.table === SET) {
      const set = sets.find((row) => row.id === governs.id);
      return set ? listed.set(set) : [];
    }
    const band = bands.find((row) => row.id === governs.id);
    return band ? listed.bandAlone(band) : [];
  };

  return (breach: AllowanceBreach): Pick<Warning, "count" | "rule"> => {
    const rule = lines(breach)
      .map((sentence) => `${sentence}.`)
      .join(" ");
    return {
      count: stated(
        isMinimum(breach.kind),
        subject(breach),
        figure(breach.allowed),
        "The army",
        breach.taken,
      ),
      rule: rule === "" ? null : rule,
    };
  };
}

// LB-314
function alliedWording(catalogue: Catalogue, within: string) {
  const subject = ({ governs }: AllowanceBreach): string | null => {
    if (governs.table === ENTRY) {
      return entryName(catalogue, governs.id);
    }
    if (governs.table === SET) {
      const set = byId(catalogue, "allowanceSets", governs.id);
      return set?.name
        ? capitalise(set.name)
        : join(
            membersOf(catalogue, governs.id).map((entryId) =>
              entryName(catalogue, entryId),
            ),
            "or",
          );
    }
    return byId(catalogue, "bands", governs.id)?.category ?? null;
  };
  return (breach: AllowanceBreach): Pick<Warning, "count" | "rule"> => ({
    count: stated(
      isMinimum(breach.kind),
      subject(breach),
      figure(breach.allowed),
      "The army",
      breach.taken,
      within,
    ),
    rule: null,
  });
}

function placeOf(
  catalogue: Catalogue,
  governs: RowRef,
): { bandId: number; order: number } | null {
  if (governs.table === BAND) {
    return { bandId: governs.id, order: -1 };
  }
  const ids =
    governs.table === ENTRY ? [governs.id] : membersOf(catalogue, governs.id);
  const [first] = catalogue.entries
    .filter((entry) => ids.includes(entry.id))
    .sort((a, b) => a.position - b.position);
  return first
    ? {
        bandId: first.unit_category_id,
        order: first.position + (governs.table === SET ? 0.5 : 0),
      }
    : null;
}

type Placed = { at: { bandId: number; order: number }; warning: Warning };

const REPORTED: ReadonlySet<RequirementBreach["kind"]> = new Set([
  "required_unit_missing",
  "attachment_missing",
  "leader_on_foot",
  "bodyguard_short",
  "subordinate_without_leader",
  "leads_twice",
]);

function requirementWarnings(
  catalogue: Catalogue,
  army: UnitTaken[],
  breaches: RequirementBreach[],
  warned: (key: string) => WarnedUnit[],
): Placed[] {
  const nameOf = (entryId: number) => entryName(catalogue, entryId);
  const setOf = (setId: number) => byId(catalogue, "allowanceSets", setId);
  const memberNames = (setId: number) =>
    join(membersOf(catalogue, setId).map(nameOf), "or");
  const rowsOf = (breach: RequirementBreach) =>
    breach.rows.flatMap(
      (ref) => catalogue.requirements.find((row) => row.id === ref.id) ?? [],
    );
  const targetOf = (row: Catalogue["requirements"][number]) => {
    if (row.target_entry_id !== null) {
      const name = nameOf(row.target_entry_id);
      return {
        governs: { table: ENTRY, id: row.target_entry_id },
        heading: name,
        named: name,
      };
    }
    if (row.target_set_id !== null) {
      const set = setOf(row.target_set_id);
      const names = memberNames(row.target_set_id);
      return {
        governs: { table: SET, id: row.target_set_id },
        heading: set?.name ? capitalise(set.name) : names,
        named: set?.singular ?? set?.name ?? names,
      };
    }
    return null;
  };
  const unitOf = (key: string | undefined) =>
    army.find((each) => each.key === key);
  const own = (unit: UnitTaken) =>
    placeOf(catalogue, { table: ENTRY, id: unit.entryId });

  const worded = (
    breach: RequirementBreach,
  ): { at: Placed["at"] | null; key: string; count: string } | null => {
    const [first, second] = breach.unitKeys.map(unitOf);
    if (breach.kind === "required_unit_missing") {
      const [row] = rowsOf(breach);
      const target = row && targetOf(row);
      return target
        ? {
            at: placeOf(catalogue, target.governs),
            key: `${target.governs.table}-${target.governs.id}`,
            count: stated(true, target.heading, "1", "The army", 0),
          }
        : null;
    }
    if (!first) {
      return null;
    }
    const name = nameOf(first.entryId);
    if (breach.kind === "attachment_missing") {
      const rows = rowsOf(breach);
      const targets = [
        ...new Set(rows.flatMap((row) => targetOf(row)?.named ?? [])),
      ];
      const verb = rows.some((row) => row.mode === "leads") ? "lead" : "join";
      const count = `${name} must ${verb} ${join(targets, "or")}.`;
      return { at: own(first), key: count, count };
    }
    if (breach.kind === "leads_twice") {
      return {
        at: own(first),
        key: breach.unitKeys.join("+"),
        count: `${name} has ${figure(breach.taken ?? 0)} leaders. The limit is ${figure(breach.allowed ?? 0)}.`,
      };
    }
    if (!second) {
      return null;
    }
    const other = nameOf(second.entryId);
    const key = breach.unitKeys.join("+");
    if (breach.kind === "bodyguard_short") {
      return {
        at: own(second),
        key,
        count: stated(
          true,
          other,
          figure(breach.allowed ?? 0),
          name,
          breach.taken ?? 0,
        ),
      };
    }
    return {
      at: own(first),
      key,
      count:
        breach.kind === "leader_on_foot"
          ? `${name} is on foot and leads ${other}, which is mounted.`
          : `${name} is attached to ${other}, which has no leader.`,
    };
  };

  const placed = new Map<string, Placed & { keys: string[] }>();
  for (const breach of breaches) {
    const word = worded(breach);
    if (!word?.at) {
      continue;
    }
    const key = `${breach.kind}-${word.key}`;
    const keys = [
      ...new Set([...(placed.get(key)?.keys ?? []), ...breach.unitKeys]),
    ];
    placed.set(key, {
      at: word.at,
      keys,
      warning: {
        key,
        count: word.count,
        rule: null,
        units: keys.flatMap(warned),
      },
    });
  }
  return [...placed.values()];
}

// LB-303
function magazineWarnings(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  warned: (key: string) => WarnedUnit[],
): { bandId: number | null; warning: Warning }[] {
  const host = catalogues.get(list.armyListId);
  const bandOf = (unit: UnitTaken): number | null | undefined => {
    const standing = standingOf(catalogues, list, unit);
    if (standing === "ally") {
      return null;
    }
    return standing === "loot"
      ? host?.bands.find((band) => band.category === SUPPORT_BAND)?.id
      : byId(host, "entries", unit.entryId)?.unit_category_id;
  };
  const strips = new Map<string, { bandId: number | null; warning: Warning }>();
  for (const unit of army) {
    const catalogue = catalogues.get(unit.listId);
    const blockKey = unit.mountFor ?? unit.transportFor ?? unit.key;
    const block = army.find((each) => each.key === blockKey) ?? unit;
    const bandId = bandOf(block);
    if (!catalogue || bandId === undefined) {
      continue;
    }
    const row = byId(
      catalogue,
      "units",
      byId(catalogue, "entries", unit.entryId)?.unit_id,
    );
    const held: { source: string | null; units: WarnedUnit[] }[] = [
      { source: row?.source ?? null, units: warned(unit.key) },
      ...(unit.wargearCards ?? []).flatMap((taken) => {
        const card = byId(catalogue, "wargearCards", taken.cardId);
        return card
          ? [
              {
                source: cardSource(card),
                units: [
                  {
                    key: `${unit.key}-wargear-card-${card.id}`,
                    name: cardName(catalogue, card.id),
                    blockKey,
                  },
                ],
              },
            ]
          : [];
      }),
      ...(unit.vehicleCards ?? []).flatMap((taken) => {
        const card = byId(catalogue, "vehicleCards", taken.cardId);
        return card
          ? [
              {
                source: vehicleCardSource(card),
                units: [
                  {
                    key: `${unit.key}-vehicle-card-${card.id}`,
                    name: card.name,
                    blockKey,
                  },
                ],
              },
            ]
          : [];
      }),
    ];
    for (const { source, units } of held) {
      const off = magazineOff(list, source);
      if (!off) {
        continue;
      }
      const key = `magazine-${off.initials}`;
      const strip = strips.get(`${bandId}-${key}`) ?? {
        bandId,
        warning: { key, count: off.why, rule: null, units: [] },
      };
      strips.set(`${bandId}-${key}`, {
        bandId,
        warning: {
          ...strip.warning,
          units: [
            ...strip.warning.units,
            ...units.filter(
              (each) =>
                !strip.warning.units.some((had) => had.key === each.key),
            ),
          ],
        },
      });
    }
  }
  return [...strips.values()];
}

export function listWarnings(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  gone: GoneRow[],
  prices: ListPrice,
): ListWarnings {
  const catalogue = catalogues.get(list.armyListId);
  const lost = gone.filter(isGoneUnit);
  const strict = isStrict(catalogues, list);
  if (!catalogue || (army.length === 0 && lost.length === 0)) {
    return { ...NONE, strict };
  }
  const context = warningContext(list);
  const total = listTotal(prices, gone);
  const totals = checkTotals(catalogues, army, prices, {
    ...context,
    pointsLimit: list.pointsLimit,
    removed: {
      total: total - prices.total,
      ...removedPoints(catalogues, list, gone),
    },
  }).breaches;
  const counts = countAllowances(catalogues, army, context);
  const requirements = checkRequirements(catalogues, army, context).filter(
    (breach) => REPORTED.has(breach.kind),
  );

  const unitOf = (key: string) => army.find((each) => each.key === key);
  const warned = (key: string): WarnedUnit[] => {
    const unit = unitOf(key);
    return unit
      ? [
          {
            key,
            name: shownName(catalogues, army, unit),
            blockKey: unit.mountFor ?? unit.transportFor ?? key,
          },
        ]
      : [];
  };
  const standing = (unit: UnitTaken) => standingOf(catalogues, list, unit);
  const nameOf = (listId: number) => armyListName(catalogues, list, listId);

  const bands = new Map<number, Warning[]>();
  const place = (bandId: number, warning: Warning) =>
    bands.set(bandId, [...(bands.get(bandId) ?? []), warning]);
  const allies: Warning[] = [];
  const support = catalogue.bands.find(
    (band) => band.category === SUPPORT_BAND,
  )?.id;

  for (const breach of totals) {
    if (breach.governs?.table === BAND) {
      place(breach.governs.id, {
        key: breach.kind,
        count: stated(
          isMinimum(breach.kind),
          byId(catalogue, "bands", breach.governs.id)?.category ?? null,
          `${figure(breach.allowed)} points`,
          "The army",
          breach.taken,
        ),
        rule: null,
        units: [],
      });
    }
  }

  // LB-308
  for (const breach of totals) {
    if (breach.kind !== "ally_points" || !breach.governs) {
      continue;
    }
    const allyId = breach.governs.id;
    const listId =
      army.find((unit) => unit.allyId === allyId)?.listId ??
      lost.find((row) => row.row.ally_id === allyId)?.row.army_list_id;
    if (listId !== undefined) {
      allies.push({
        key: `${breach.kind}-${allyId}`,
        count: stated(
          false,
          nameOf(listId),
          `${figure(breach.allowed)} points`,
          "The army",
          breach.taken,
        ),
        rule: null,
        units: [],
      });
    }
  }

  // LB-307
  const unnamed = new Map<number, { first: number; warning: Warning }>();
  for (const breach of totals) {
    const faction =
      breach.kind === "no_ally_row" && breach.governs
        ? catalogues.get(breach.governs.id)?.list.factions
        : null;
    if (!breach.governs || !faction) {
      continue;
    }
    const strip = unnamed.get(faction.id);
    unnamed.set(faction.id, {
      first: Math.min(strip?.first ?? breach.governs.id, breach.governs.id),
      warning: {
        key: `${breach.kind}-${faction.id}`,
        count: `${nameOf(list.armyListId)} does not name ${faction.name} as allies.`,
        rule: null,
        units: [
          ...(strip?.warning.units ?? []),
          ...breach.unitKeys.flatMap(warned),
        ],
      },
    });
  }
  allies.push(
    ...[...unnamed.values()]
      .sort((a, b) => a.first - b.first)
      .map((strip) => strip.warning),
  );

  // LB-310
  const barred = army.filter(
    (unit) =>
      standing(unit) === "ally" &&
      byId(catalogues.get(unit.listId), "entries", unit.entryId)
        ?.allowed_as_ally === false,
  );
  if (barred.length > 0) {
    allies.push({
      key: "not_allowed_as_ally",
      count: "Allies may not include an Avatar.",
      rule: null,
      units: barred.flatMap((unit) => warned(unit.key)),
    });
  }

  // LB-313
  const raisedOn = (listId: number): Warning[] => {
    const own = catalogues.get(listId);
    if (!own) {
      return [];
    }
    const host = listId === list.armyListId;
    const counted = withoutCovered(
      own,
      counts.filter((breach) => breach.listId === listId),
    );
    const word =
      counted.length === 0
        ? null
        : host
          ? wording(own)
          : alliedWording(own, nameOf(listId));
    return [
      ...counted.flatMap((breach): Placed[] => {
        const at = placeOf(own, breach.governs);
        return at && word
          ? [
              {
                at,
                warning: {
                  key: `${breach.kind}-${breach.governs.table}-${breach.governs.id}`,
                  ...word(breach),
                  units: breach.unitKeys.flatMap(warned),
                },
              },
            ]
          : [];
      }),
      ...requirementWarnings(
        own,
        army,
        requirements.filter((breach) => breach.listId === listId),
        warned,
      ),
    ]
      .sort((a, b) => a.at.order - b.at.order)
      .map(({ at, warning }) =>
        host
          ? { at, warning }
          : { at, warning: { ...warning, key: `${listId}-${warning.key}` } },
      )
      .flatMap(({ at, warning }) => {
        if (host) {
          place(at.bandId, warning);
          return [];
        }
        const looted =
          support !== undefined &&
          warning.units.length > 0 &&
          warning.units.every((each) => {
            const unit = unitOf(each.key);
            return unit !== undefined && standing(unit) === "loot";
          });
        if (looted) {
          place(support, warning);
          return [];
        }
        return [warning];
      });
  };

  raisedOn(list.armyListId);
  allies.push(
    ...[...new Set(army.map((unit) => unit.listId))]
      .filter((listId) => listId !== list.armyListId)
      .sort((a, b) => a - b)
      .flatMap(raisedOn),
  );

  for (const { bandId, warning } of magazineWarnings(
    catalogues,
    list,
    army,
    warned,
  )) {
    if (bandId === null) {
      allies.push(warning);
    } else {
      place(bandId, warning);
    }
  }

  const over = totals.some((breach) => breach.kind === "points_limit")
    ? total - list.pointsLimit
    : 0;
  const inBands = [...bands.values()].reduce(
    (count, each) => count + each.length,
    0,
  );
  return {
    over,
    bands,
    allies,
    count: inBands + allies.length + (over > 0 ? 1 : 0),
    strict,
  };
}
