import { heldCards } from "./cards";
import { choicesLine } from "./choices";
import { NO_PRICE } from "./constants";
import { datafaxRows, settled } from "./datafax";
import { heldOf } from "./held";
import {
  SUPPORT_BAND,
  SUPPORT_TYPE,
  armyListName,
  defaultName,
  entryOf,
  isGoneChoice,
  isGoneUnit,
  magazineOff,
  priceLabel,
  standingOf,
  unitName,
} from "./names";
import { riderOf, ridesOf } from "./squads";
import {
  type BandGroup,
  type Catalogues,
  type GoneUnit,
  type ListGroup,
  type ListSource,
  type OfferedBand,
  type OfferedLine,
} from "./types";
import { type Catalogue, byId } from "@/lib/catalogue";
import { formatAllowance, formatPoints } from "@/lib/points";
import {
  type ListPrice,
  BASIS,
  priceList,
  smallestSelection,
  sum,
} from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";
import {
  type BandLimit,
  allyLimits,
  bandLimit,
  bandShares,
} from "@/lib/totals";

const VEHICLE_TYPE = 3;

const LOOT_TYPES: ReadonlySet<number | null> = new Set([
  VEHICLE_TYPE,
  SUPPORT_TYPE,
]);

const ALLIES = { key: "allies", name: "Allies" } as const;

// LB-309, LB-312
const lootable = (catalogue: Catalogue, unitId: number) => {
  const unit = byId(catalogue, "units", unitId);
  return (
    unit !== undefined &&
    LOOT_TYPES.has(unit.unit_type_id) &&
    !unit.named_character
  );
};

export function offeredLines(
  catalogues: Catalogues,
  list: SavedList,
  bandId: number,
  army: UnitTaken[] = [],
  from?: ListSource,
): OfferedLine[] {
  const catalogue = catalogues.get(from?.listId ?? list.armyListId);
  if (!catalogue) {
    return [];
  }
  const priced = (unit: UnitTaken) =>
    priceLabel(priceList(catalogues, [unit]).units[0]);
  return catalogue.entries
    .filter(
      (entry) =>
        entry.unit_category_id === bandId &&
        entry.points_basis_id !== BASIS.perModelUpgrade &&
        !entry.profile_reference_only &&
        !entry.requires_rider &&
        (!from?.loot || lootable(catalogue, entry.unit_id)),
    )
    .sort((a, b) => a.position - b.position)
    .map((entry): OfferedLine => {
      const unit = byId(catalogue, "units", entry.unit_id);
      const selection = smallestSelection(catalogue, entry.id);
      const disabled = magazineOff(list, unit?.source ?? null);
      const held = selection[0]
        ? heldCards(catalogues, selection[0], army)
        : [];
      return {
        entryId: entry.id,
        name: unit?.name ?? "",
        source: unit?.source ?? null,
        allowance: formatAllowance(
          from ? 0 : entry.allowance_min,
          entry.allowance_max,
        ),
        ...(entry.points_basis_id === null
          ? {
              grades: selection.map((taken) => ({
                profileId: taken.grade ?? 0,
                name:
                  unit?.unit_profiles.find(
                    (profile) => profile.id === taken.grade,
                  )?.name ?? "",
                price: priced(taken),
              })),
            }
          : { price: selection[0] ? priced(selection[0]) : NO_PRICE }),
        ...(disabled ? { disabled } : {}),
        ...(held.length > 0 ? { held } : {}),
      };
    });
}

// LB-306
export function offeredBands(
  catalogues: Catalogues,
  list: SavedList,
  from: ListSource,
  army: UnitTaken[] = [],
): OfferedBand[] {
  return [...(catalogues.get(from.listId)?.bands ?? [])]
    .sort((a, b) => a.position - b.position)
    .map((band) => ({
      bandId: band.id,
      name: band.category,
      lines: offeredLines(catalogues, list, band.id, army, from),
    }))
    .filter((band) => band.lines.length > 0);
}

type Loot = {
  line: OfferedLine;
  listId: number;
  unitId: number;
  faction: string;
  datafax: boolean;
};

const lootOrder = (a: Loot, b: Loot) =>
  a.line.name.localeCompare(b.line.name, "en-GB") || a.listId - b.listId;

const namedAs = (loot: Loot[], each: Loot) =>
  loot.filter((other) => other.line.name === each.line.name);

const mergedByName = (loot: Loot[]): Loot[] =>
  loot.filter((each) => {
    const same = namedAs(loot, each);
    return same.some((other) => other.datafax) || same[0] === each;
  });

const factionOf = (loot: Loot[], each: Loot) =>
  namedAs(loot, each).length > 1 ? each.faction : null;

type Looted = { listId: number; allyId: number }[];

function lootSold(
  catalogues: Catalogues,
  list: SavedList,
  looted: Looted,
  army: UnitTaken[] = [],
): Loot[] {
  if (looted.some((opened) => !catalogues.has(opened.listId))) {
    return [];
  }
  const sold = [...looted]
    .sort((a, b) => a.listId - b.listId)
    .flatMap(({ listId, allyId }) => {
      const catalogue = catalogues.get(listId);
      const from: ListSource = { listId, allyId, loot: true };
      return offeredBands(catalogues, list, from, army).flatMap((band) =>
        band.lines.flatMap((line): Loot[] => {
          const unit = byId(
            catalogue,
            "units",
            byId(catalogue, "entries", line.entryId)?.unit_id,
          );
          return catalogue && unit
            ? [
                {
                  line: { ...line, from },
                  listId,
                  unitId: unit.id,
                  faction: catalogue.list.factions.name,
                  datafax: Boolean(unit.datafaxes),
                },
              ]
            : [];
        }),
      );
    });
  const units = sold.filter(
    (each, at) =>
      sold.findIndex((other) => other.unitId === each.unitId) === at,
  );
  return mergedByName(units).sort(lootOrder);
}

// LB-309 · Later
export function lootLines(
  catalogues: Catalogues,
  list: SavedList,
  looted: Looted,
  army: UnitTaken[] = [],
): OfferedLine[] {
  const loot = lootSold(catalogues, list, looted, army);
  return loot.map((each) => {
    const faction = factionOf(loot, each);
    return faction === null ? each.line : { ...each.line, allowance: faction };
  });
}

// LB-309 · Later (2)
export function lootFaction(
  catalogues: Catalogues,
  list: SavedList,
  looted: Looted,
  unit: UnitTaken,
): string | null {
  if (standingOf(catalogues, list, unit) !== "loot") {
    return null;
  }
  const catalogue = catalogues.get(unit.listId);
  const unitId = byId(catalogue, "entries", unit.entryId)?.unit_id;
  const loot = lootSold(catalogues, list, looted);
  const own = loot.find((each) => each.unitId === unitId);
  return own ? factionOf(loot, own) : null;
}

// LB-309 · Later (2)
export function eyebrowLine(
  catalogues: Catalogues,
  list: SavedList,
  looted: Looted,
  army: UnitTaken[],
  unit: UnitTaken,
): string | null {
  const faction = lootFaction(catalogues, list, looted, unit);
  if (unit.givenName === undefined) {
    return faction;
  }
  const own = defaultName(catalogues, army, unit);
  return faction === null ? own : `${own} · ${faction}`;
}

export function unitToAdd(
  catalogues: Catalogues,
  list: SavedList,
  entryId: number,
  grade: number | undefined,
  key: string,
  army: UnitTaken[] = [],
  from?: ListSource,
): UnitTaken | null {
  const catalogue = catalogues.get(from?.listId ?? list.armyListId);
  const entry = byId(catalogue, "entries", entryId);
  const unit =
    catalogue && entry && (!from?.loot || lootable(catalogue, entry.unit_id))
      ? smallestSelection(catalogue, entryId).find(
          (taken) => taken.grade === grade,
        )
      : undefined;
  if (!unit || heldCards(catalogues, unit, army).length > 0) {
    return null;
  }
  const held = heldOf(catalogues, unit);
  return {
    ...unit,
    key,
    datafaxWeapons: held
      ? settled(datafaxRows(held), unit.datafaxWeapons)
      : unit.datafaxWeapons,
    ...(from && from.allyId !== null ? { allyId: from.allyId } : {}),
  };
}

const unitsNote = (count: number) =>
  `${count} ${count === 1 ? "unit" : "units"}`;

export function bandNote(
  count: number,
  points: number,
  priced: boolean,
  limit: BandLimit | null = null,
) {
  const held = limit
    ? `${formatPoints(points)} · ${limit.kind === "min" ? "minimum" : "limit"} ${formatPoints(limit.points)}`
    : formatPoints(points);
  if (count === 0) {
    return points > 0 && priced ? held : null;
  }
  return `${unitsNote(count)} · ${priced ? held : "not priced"}`;
}

const goneBand = (
  catalogues: Catalogues,
  list: SavedList,
  row: GoneUnit,
): number | undefined => {
  const category =
    row.row.army_list_id === list.armyListId ? row.snapshot.band : SUPPORT_BAND;
  return catalogues
    .get(list.armyListId)
    ?.bands.find((band) => band.category === category)?.id;
};

// LB-304
export function removedPoints(
  catalogues: Catalogues,
  list: SavedList,
  gone: GoneRow[],
): { bands: Map<number, number>; allies: Map<number, number> } {
  const bands = new Map<number, number>();
  const allies = new Map<number, number>();
  const add = (to: Map<number, number>, id: number, points: number) =>
    to.set(id, (to.get(id) ?? 0) + points);
  for (const row of gone.filter(isGoneUnit)) {
    const bandId = goneBand(catalogues, list, row);
    if (bandId !== undefined) {
      add(bands, bandId, row.snapshot.total);
    }
    if (row.row.army_list_id !== list.armyListId && row.row.ally_id !== null) {
      add(allies, row.row.ally_id, row.snapshot.total);
    }
  }
  return { bands, allies };
}

export function bandGroups(
  catalogues: Catalogues,
  list: SavedList,
  units: UnitTaken[],
  gone: GoneRow[],
  prices: ListPrice,
  alliesOpen = false,
  order: number[] = [],
): BandGroup[] {
  const bands = [...(catalogues.get(list.armyListId)?.bands ?? [])].sort(
    (a, b) => a.position - b.position,
  );
  const priceOf = new Map(prices.units.map((price) => [price.unitKey, price]));
  const bandOf = (unit: UnitTaken) =>
    byId(
      catalogues.get(unit.listId),
      "bands",
      entryOf(catalogues, unit)?.unit_category_id,
    );
  const placeOf = (unit: UnitTaken) =>
    entryOf(catalogues, unit)?.position ?? Number.MAX_SAFE_INTEGER;
  const goneUnits = gone.filter(isGoneUnit);
  const host = catalogues.get(list.armyListId);
  const shares = host && bandShares(host, units, prices, list.variantId);
  const shareOf = (unit: UnitTaken, bandId: number | null) =>
    shares?.get(unit.key)?.get(bandId ?? undefined);
  const supportId = host?.bands.find(
    (band) => band.category === SUPPORT_BAND,
  )?.id;
  const standing = (unit: UnitTaken) => standingOf(catalogues, list, unit);
  const goneStanding = (row: GoneUnit) =>
    standingOf(catalogues, list, {
      listId: row.row.army_list_id,
      allyId: row.row.ally_id,
    });
  const blocks = units.filter((unit) => !riderOf(units, unit));
  const own = blocks.filter((unit) => standing(unit) === "host");
  const ownGone = goneUnits.filter((row) => goneStanding(row) === "host");
  const loot = blocks
    .filter((unit) => standing(unit) === "loot")
    .sort((a, b) =>
      unitName(catalogues, a).localeCompare(unitName(catalogues, b), "en-GB"),
    );
  const lootGone = goneUnits.filter((row) => goneStanding(row) === "loot");
  const names = new Set(bands.map((band) => band.category));
  const strays = [
    ...new Set(
      [
        ...own.map((unit) => bandOf(unit)?.category ?? ""),
        ...ownGone.map((row) => row.snapshot.band),
      ].filter((name) => !names.has(name)),
    ),
  ];
  const limits = host
    ? allyLimits(
        host,
        units,
        prices,
        list.pointsLimit,
        list.variantId,
        removedPoints(catalogues, list, gone).allies,
      )
    : [];

  const placeIn = (listId: number) =>
    order.includes(listId) ? order.indexOf(listId) : order.length;

  // LB-305, LB-305 · Later
  const byList = (): ListGroup[] => {
    const live = blocks.filter((unit) => standing(unit) === "ally");
    const lost = goneUnits.filter((row) => goneStanding(row) === "ally");
    return [
      ...new Set([
        ...live.map((unit) => unit.listId),
        ...lost.map((row) => row.row.army_list_id),
      ]),
    ]
      .sort((a, b) => placeIn(a) - placeIn(b) || a - b)
      .map((listId) => {
        const held = live
          .filter((unit) => unit.listId === listId)
          .sort(
            (a, b) =>
              (bandOf(a)?.position ?? Number.MAX_SAFE_INTEGER) -
                (bandOf(b)?.position ?? Number.MAX_SAFE_INTEGER) ||
              placeOf(a) - placeOf(b),
          );
        const removed = lost.filter((row) => row.row.army_list_id === listId);
        const limit = limits.find(
          (each) =>
            held.some((unit) => unit.allyId === each.allyId) ||
            removed.some((row) => row.row.ally_id === each.allyId),
        );
        return {
          listId,
          name: armyListName(catalogues, list, listId),
          units: held,
          gone: removed,
          note: limit
            ? bandNote(
                held.length + removed.length,
                limit.taken,
                removed.length > 0 ||
                  held.some((unit) => priceOf.get(unit.key)?.complete),
                { kind: "max", points: limit.allowed },
              )
            : null,
        };
      });
  };

  const ridesOn = (live: UnitTaken[]) =>
    units.filter((unit) => {
      const rider = riderOf(units, unit);
      return rider !== undefined && live.includes(rider);
    });

  const group = (
    key: string,
    bandId: number | null,
    name: string,
  ): BandGroup => {
    const inBand = (unit: UnitTaken) =>
      bandId !== null
        ? entryOf(catalogues, unit)?.unit_category_id === bandId
        : (bandOf(unit)?.category ?? "") === name;
    const looted = bandId !== null && bandId === supportId;
    const live = [
      ...own.filter(inBand).sort((a, b) => placeOf(a) - placeOf(b)),
      ...(looted ? loot : []),
    ];
    const lost = [
      ...ownGone.filter((row) => row.snapshot.band === name),
      ...(looted ? lootGone : []),
    ];
    const fed =
      bandId === null
        ? lost
        : goneUnits.filter((row) => goneBand(catalogues, list, row) === bandId);
    const count = live.length + lost.length;
    const counted = units.filter(
      (unit) =>
        shareOf(unit, bandId) !== undefined &&
        (bandId !== null || (standing(unit) === "host" && inBand(unit))),
    );
    const points =
      sum(counted.map((unit) => shareOf(unit, bandId) ?? 0)) +
      sum(fed.map((row) => row.snapshot.total));
    const priced =
      fed.length > 0 || counted.some((unit) => priceOf.get(unit.key)?.complete);
    return {
      key,
      bandId,
      name,
      units: live,
      rides: ridesOn(live),
      gone: lost,
      count,
      points,
      note: bandNote(
        count,
        points,
        priced,
        host && bandId !== null
          ? bandLimit(host, bandId, list.pointsLimit, list.variantId)
          : null,
      ),
      lines: [],
      lists: [],
    };
  };

  // LB-304
  const allies = (): BandGroup[] => {
    const lists = byList();
    const live = lists.flatMap((each) => each.units);
    const lost = lists.flatMap((each) => each.gone);
    const count = live.length + lost.length;
    return count === 0 && !alliesOpen
      ? []
      : [
          {
            key: ALLIES.key,
            bandId: null,
            name: ALLIES.name,
            units: live,
            rides: ridesOn(live),
            gone: lost,
            count,
            points: 0,
            note: count === 0 ? null : unitsNote(count),
            lines: [],
            lists,
          },
        ];
  };

  const inBands = bands.map((band) =>
    group(`band-${band.id}`, band.id, band.category),
  );
  const support = inBands.findIndex((band) => band.bandId === supportId);
  const after = support === -1 ? inBands.length : support + 1;
  const stray = strays.map((name) => group(`stray-${name}`, null, name));
  const groups =
    support === -1
      ? [...inBands, ...stray, ...allies()]
      : [
          ...inBands.slice(0, after),
          ...allies(),
          ...inBands.slice(after),
          ...stray,
        ];
  const army = orderForSaving(groups);
  return groups
    .map((band) =>
      band.bandId === null
        ? band
        : {
            ...band,
            lines: offeredLines(catalogues, list, band.bandId, army),
          },
    )
    .filter(
      (band) =>
        band.count > 0 ||
        band.points > 0 ||
        band.lines.length > 0 ||
        (alliesOpen && band.key === ALLIES.key),
    );
}

export const orderForSaving = (groups: BandGroup[]): UnitTaken[] =>
  groups.flatMap((group) =>
    group.units.flatMap((unit) => [unit, ...ridesOf(group.rides, unit.key)]),
  );

export function listTotal(prices: ListPrice, gone: GoneRow[]): number {
  const goneUnitIds = new Set(gone.filter(isGoneUnit).map((row) => row.unitId));
  return (
    prices.total +
    sum(gone.filter(isGoneUnit).map((row) => row.snapshot.total)) +
    sum(
      gone
        .filter(isGoneChoice)
        .filter((row) => !goneUnitIds.has(row.unitId))
        .map((row) => row.snapshot.price),
    )
  );
}

// LB-127 · Later (3)
export const somethingToSave = (
  unsaved: boolean,
  priceChanges: number,
  moved: number,
): boolean => unsaved || priceChanges > 0 || moved > 0;

export function summaryLine(
  list: SavedList,
  prices: ListPrice,
  gone: GoneRow[],
  toMake = 0,
  muted = 0,
): string {
  const unpriced = prices.units.filter((price) => !price.complete).length;
  const line = `${listTotal(prices, gone).toLocaleString("en-GB")} of ${list.pointsLimit.toLocaleString("en-GB")} points`;
  const sentences = [
    line,
    ...(unpriced === 0
      ? []
      : [`${unpriced} ${unpriced === 1 ? "unit is" : "units are"} not priced`]),
    ...(toMake === 0 ? [] : [choicesLine(toMake)]),
    ...(muted === 0
      ? []
      : [`${muted} ${muted === 1 ? "warning is" : "warnings are"} muted`]),
  ];
  return sentences.length === 1
    ? line
    : sentences.map((sentence) => `${sentence}.`).join(" ");
}
