import { BATTLE_PACKS, MUST_TAKE_ONE_OF, NO_PRICE } from "./constants";
import { atFloor, onFoot } from "./counts";
import {
  type DatafaxRow,
  datafaxText,
  freeOf,
  isFixed,
  loadDatafax,
} from "./datafax";
import { heldOf } from "./held";
import { inEditor, priceLabel, profilesOf, unitName } from "./names";
import { halvesOf, removeOption, splitPack, stepHalf } from "./options";
import { reconcileJoins } from "./rides";
import {
  carriedBy,
  countedMounts,
  countedRows,
  cutFromEnd,
  fitted,
  isApart,
  isRiding,
  mountClashes,
  mountsIn,
  mountTarget,
  pinned,
  reconcileRides,
  regathered,
  rideUnit,
  ridingHalf,
  roomOn,
  sharedGroups,
  sharing,
  type Squad,
  squadMounts,
  squadOf,
  takenOn,
  tieOf,
  withMounts,
} from "./squads";
import {
  type Catalogues,
  type DatafaxLine,
  type Half,
  type OfferedHalf,
} from "./types";
import {
  stepDatafax,
  stepVehicleCard,
  type VehicleCardOffer,
  vehicleCardOffer,
} from "./vehicle-cards";
import { priceRow } from "@/lib/catalogue";
import {
  DASH,
  TIMES,
  type EquipmentOption,
  type SentenceProfile,
} from "@/lib/option-scope";
import { equipmentOption, optionName } from "@/lib/option-words";
import { formatOptionCost, formatPoints } from "@/lib/points";
import {
  type PriceLine,
  type UnitPrice,
  BASIS,
  priceList,
  sum,
} from "@/lib/pricing";
import type { SavedList } from "@/lib/saved-list";
import { type DatafaxPick, type UnitTaken } from "@/lib/taken";

export const RIDE_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "entry",
  "models",
  "datafax",
  "grade",
  "ride_replaced",
]);

export type MountOptionLine = {
  name: string;
  label: string;
  price: string | null;
};

export type MountApartLine = {
  name: string;
  label: string;
  price: string | null;
};

export type MountGroup = {
  key: string;
  mountKey: string;
  name: string;
  apart: boolean;
  offer: VehicleCardOffer | null;
};

export type MountLine = {
  key: string;
  entryId: number;
  name: string;
  label: string;
  price: string | null;
  stepped: boolean;
  fewer: boolean;
  more: boolean;
};

export type CountedLoad = {
  id: number;
  name: string;
  price: string | null;
  count: number;
  more: boolean;
};

export type CountedRow = {
  rowId: number;
  name: string;
  price: string | null;
  count: number;
  free: boolean;
  more: boolean;
  loads: CountedLoad[];
};

export type CountedGroup = {
  key: string;
  head: string | null;
  rows: CountedRow[];
};

export type MountOffer = {
  optionId: number;
  name: string;
  option: EquipmentOption;
  profiles: SentenceProfile[];
  unitId: number;
  cost: string | null;
  taken: boolean;
  open: boolean;
  mounts: MountLine[];
  groups: MountGroup[];
  weapons: CountedGroup[];
  halves: OfferedHalf[] | null;
};

export function stepCountedWeapon(
  catalogues: Catalogues,
  army: UnitTaken[],
  squadKey: string,
  rowId: number,
  ammunitionId: number | null,
  by: 1 | -1,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const mount = unit && countedMounts(army, unit)[0];
  if (!unit || !mount) {
    return army;
  }
  const row = countedRows(catalogues, mount).stepped.find(
    (each) => each.id === rowId,
  );
  const loads = row?.datafax_weapon_ammunition ?? [];
  const load =
    loads.length > 1
      ? loads.find((each) => each.id === ammunitionId)
      : loads[0];
  if (!row || (loads.length > 1 && !load)) {
    return army;
  }
  const same = (pick: DatafaxPick) =>
    pick.rowId === rowId && pick.ammunitionId === load?.id;
  const at = mount.datafaxWeapons.findIndex(same);
  const count = at < 0 ? 0 : carriedBy(mount.datafaxWeapons[at], mount);
  if (by > 0 ? roomOn(catalogues, army, unit, mount, row) <= 0 : count === 0) {
    return army;
  }
  const picks =
    at < 0
      ? [
          ...mount.datafaxWeapons,
          { rowId, ...(load ? { ammunitionId: load.id } : {}), vehicles: 1 },
        ]
      : count + by === 0
        ? mount.datafaxWeapons.filter((_, index) => index !== at)
        : mount.datafaxWeapons.map((pick, index) =>
            index === at ? { ...pick, vehicles: count + by } : pick,
          );
  return army.map((each) =>
    each.key === mount.key ? { ...each, datafaxWeapons: picks } : each,
  );
}

function countedOffer(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): CountedGroup[] {
  const mount = countedMounts(army, unit)[0];
  if (!mount) {
    return [];
  }
  const { held, rows, stepped } = countedRows(catalogues, mount);
  if (!held) {
    return [];
  }
  const vehicle = held.vehicle?.unit.name ?? "";
  const rowOf = (row: DatafaxRow): CountedRow => {
    const free = freeOf(rows, row) === row;
    const room = free ? 0 : roomOn(catalogues, army, unit, mount, row);
    const picks = mount.datafaxWeapons.filter((pick) => pick.rowId === row.id);
    return {
      rowId: row.id,
      name: datafaxText(held.catalogue, row),
      price: row.points ? formatPoints(row.points) : null,
      count: free
        ? mountsIn(mount) - takenOn(mount, sharing(stepped, row))
        : takenOn(mount, [row.id]),
      free,
      more: room > 0,
      loads:
        row.datafax_weapon_ammunition.length > 1
          ? row.datafax_weapon_ammunition.map((load) => {
              const more = (load.points ?? row.points ?? 0) - (row.points ?? 0);
              return {
                id: load.id,
                name: load.weapon_profiles?.name ?? "",
                price: more > 0 ? `+${formatPoints(more)}` : null,
                count: sum(
                  picks
                    .filter((pick) => pick.ammunitionId === load.id)
                    .map((pick) => carriedBy(pick, mount)),
                ),
                more: room > 0,
              };
            })
          : [],
    };
  };
  const groups: CountedGroup[] = [];
  for (const row of rows) {
    if (row.built_in_of !== null || isFixed(row)) {
      continue;
    }
    if (row.alternative === 0) {
      groups.push({ key: `counted-${row.id}`, head: null, rows: [rowOf(row)] });
      continue;
    }
    const key = `counted-${row.optional ? "may" : "must"}-${row.alternative}`;
    const group = groups.find((each) => each.key === key);
    if (group) {
      group.rows.push(rowOf(row));
    } else {
      groups.push({
        key,
        head: row.optional ? `${vehicle} ${DASH} one of` : MUST_TAKE_ONE_OF,
        rows: [rowOf(row)],
      });
    }
  }
  return groups;
}

export function countedLines(
  catalogues: Catalogues,
  mount: UnitTaken,
  price: UnitPrice | undefined,
): { fixed: string | null; taken: DatafaxLine[] } {
  const { held, rows, stepped } = countedRows(catalogues, mount);
  if (!held) {
    return { fixed: null, taken: [] };
  }
  const { catalogue } = held;
  const all = mountsIn(mount);
  const fixed = rows
    .filter((row) => row.built_in_of === null)
    .flatMap((row) => {
      if (isFixed(row)) {
        return [datafaxText(catalogue, row)];
      }
      if (freeOf(rows, row) !== row) {
        return [];
      }
      const left = all - takenOn(mount, sharing(stepped, row));
      const text = datafaxText(catalogue, row);
      return left <= 0 ? [] : [left < all ? `${text} ${TIMES}${left}` : text];
    });
  const taken = stepped.flatMap((row): DatafaxLine[] => {
    const picks = mount.datafaxWeapons.filter((pick) => pick.rowId === row.id);
    const count = takenOn(mount, [row.id]);
    if (count === 0) {
      return [];
    }
    const name = datafaxText(catalogue, row);
    const loads =
      row.datafax_weapon_ammunition.length > 1
        ? row.datafax_weapon_ammunition.flatMap((load) => {
            const loaded = sum(
              picks
                .filter((pick) => pick.ammunitionId === load.id)
                .map((pick) => carriedBy(pick, mount)),
            );
            const loadName = load.weapon_profiles?.name ?? "";
            return loaded === 0
              ? []
              : [count === 1 ? loadName : `${loaded} ${loadName}`];
          })
        : [];
    const amount = sum(
      (price?.lines ?? [])
        .filter(
          (line) =>
            line.key === "datafax_weapon" &&
            line.rows.some(
              (ref) => ref.table === "datafax_weapons" && ref.id === row.id,
            ),
        )
        .map((line) => line.amount),
    );
    return [
      {
        rowId: row.id,
        name,
        label: `${count > 1 ? `${name} ${TIMES}${count}` : name}${loads.length > 0 ? ` (${loads.join(", ")})` : ""}`,
        price: amount === 0 ? NO_PRICE : formatPoints(amount),
        swapped: 0,
        stepped: false,
        more: false,
        holdFewer: false,
        holdMore: false,
      },
    ];
  });
  return { fixed: fixed.length > 0 ? fixed.join(", ") : null, taken };
}

const placedAfter = (
  army: UnitTaken[],
  riderKey: string,
  unit: UnitTaken,
): UnitTaken[] => {
  const last = army.findLastIndex(
    (each) => each.key === riderKey || tieOf(each) === riderKey,
  );
  return [...army.slice(0, last + 1), unit, ...army.slice(last + 1)];
};

function inStep(
  catalogues: Catalogues,
  squad: Squad,
  unit: UnitTaken,
  army: UnitTaken[],
  keyOf: () => string,
): UnitTaken[] {
  const mounts = squadMounts(army, unit);
  let spare = sum(mounts.map(mountsIn)) - mountTarget(squad, unit);
  if (mounts.length === 0 || spare === 0) {
    return army;
  }
  if (spare < 0) {
    const first = squad.kinds[0];
    const held = mounts.find(
      (mount) => mount.entryId === first.id && !isApart(mount),
    );
    if (held) {
      return army.map((each) =>
        each.key === held.key ? withMounts(each, mountsIn(each) - spare) : each,
      );
    }
    const made = rideUnit(catalogues, unit, first.id, "mount", keyOf());
    return made ? placedAfter(army, unit.key, withMounts(made, -spare)) : army;
  }
  const place = (mount: UnitTaken) =>
    squad.kinds.findIndex((entry) => entry.id === mount.entryId);
  const order = (mount: UnitTaken) => mounts.indexOf(mount);
  const left = new Map<string, number>();
  for (const mount of [...mounts].sort(
    (a, b) =>
      Number(isApart(a)) - Number(isApart(b)) ||
      (isApart(a) ? order(b) - order(a) : place(a) - place(b)),
  )) {
    const cut = Math.min(spare, mountsIn(mount));
    left.set(mount.key, mountsIn(mount) - cut);
    spare -= cut;
  }
  return army.flatMap((each) => {
    const count = left.get(each.key);
    return count === undefined
      ? [each]
      : count === 0
        ? []
        : [withMounts(each, count)];
  });
}

// LB-247
export function reconcileMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  keyOf: () => string,
): UnitTaken[] {
  return army.reduce((held, each) => {
    const unit = held.find((candidate) => candidate.key === each.key);
    if (!unit || squadMounts(held, unit).length === 0) {
      return held;
    }
    const squad = squadOf(catalogues, list, unit);
    return squad && isRiding(squad, unit)
      ? fitted(
          catalogues,
          inStep(
            catalogues,
            squad,
            unit,
            regathered(catalogues, held, unit),
            keyOf,
          ),
          unit,
        )
      : held;
  }, army);
}

// LB-255
export function setMountApart(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  mountKey: string,
  cardId: number,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  const counted =
    unit && countedMounts(army, unit).find((mount) => mount.key === mountKey);
  if (!unit || !squad || !isRiding(squad, unit) || !counted) {
    return army;
  }
  const made = rideUnit(catalogues, unit, counted.entryId, "mount", keyOf());
  const carded =
    made && stepVehicleCard(catalogues, list, withMounts(made, 1), cardId, 1);
  if (!carded || !isApart(carded)) {
    return army;
  }
  const left = mountsIn(counted) - 1;
  let staying = pinned(catalogues, counted);
  let leaving = carded;
  // LB-261
  for (const ids of sharedGroups(countedRows(catalogues, counted).stepped)) {
    if (takenOn(staying, ids) <= left) {
      continue;
    }
    const last = staying.datafaxWeapons.findLast((pick) =>
      ids.includes(pick.rowId),
    );
    if (!last) {
      continue;
    }
    staying = { ...staying, datafaxWeapons: cutFromEnd(staying, ids, 1) };
    const armed = stepDatafax(catalogues, leaving, last.rowId, 1);
    leaving =
      last.ammunitionId === undefined
        ? armed
        : loadDatafax(catalogues, armed, last.rowId, last.ammunitionId);
  }
  return placedAfter(
    army.flatMap((each) =>
      each.key !== counted.key
        ? [each]
        : left === 0
          ? []
          : [withMounts(staying, left)],
    ),
    squadKey,
    leaving,
  );
}

export function takeMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (!unit || !squad || isRiding(squad, unit) || mountClashes(squad, unit)) {
    return army;
  }
  const riding = atFloor(catalogues, {
    ...unit,
    options: [...unit.options, { unitOptionId: squad.option.id }],
  });
  const made = rideUnit(
    catalogues,
    riding,
    squad.kinds[0].id,
    "mount",
    keyOf(),
  );
  return made
    ? placedAfter(
        army.map((each) => (each.key === squadKey ? riding : each)),
        squadKey,
        withMounts(made, mountTarget(squad, riding)),
      )
    : army;
}

// LB-266, LB-84
export function stepMountHalf(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  half: Half,
  on: boolean,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (!unit || !squad || !unit.split || !squad.option.per_half) {
    return army;
  }
  const stepped = stepHalf(catalogues, unit, squad.option.id, half, on);
  if (stepped === unit) {
    return army;
  }
  if (!isRiding(squad, stepped)) {
    return dropMounts(catalogues, list, army, squadKey);
  }
  const next = army.map((each) => (each.key === squadKey ? stepped : each));
  if (!isRiding(squad, unit)) {
    const made = rideUnit(
      catalogues,
      stepped,
      squad.kinds[0].id,
      "mount",
      keyOf(),
    );
    return made
      ? placedAfter(
          next,
          squadKey,
          withMounts(made, mountTarget(squad, stepped)),
        )
      : army;
  }
  return reconcileRides(
    catalogues,
    list,
    fitted(
      catalogues,
      inStep(catalogues, squad, stepped, next, keyOf),
      stepped,
    ),
  );
}

// LB-268
export function splitSquad(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  on: boolean,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  if (!unit) {
    return army;
  }
  const squad = squadOf(catalogues, list, unit);
  const held =
    !on && squad && ridingHalf(squad, unit) !== null
      ? dropMounts(catalogues, list, army, squadKey)
      : army;
  return reconcileJoins(
    catalogues,
    list,
    held.map((each) =>
      each.key === squadKey ? splitPack(catalogues, each, on) : each,
    ),
  );
}

// LB-248
export function stepMount(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
  entryId: number,
  by: 1 | -1,
  keyOf: () => string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  if (
    !unit ||
    !squad ||
    !isRiding(squad, unit) ||
    !squad.kinds.some((entry) => entry.id === entryId)
  ) {
    return army;
  }
  const mounts = squadMounts(army, unit);
  const of = (id: number) => mounts.find((mount) => mount.entryId === id);
  const other = squad.kinds.find(
    (entry) => entry.id !== entryId && (by < 0 || of(entry.id)),
  );
  const giver = of(by > 0 ? (other?.id ?? 0) : entryId);
  const to = by > 0 ? entryId : other?.id;
  if (!giver || to === undefined) {
    return army;
  }
  const taker = of(to);
  const made = taker
    ? undefined
    : rideUnit(catalogues, unit, to, "mount", keyOf());
  if (!taker && !made) {
    return army;
  }
  const moved = army.flatMap((each) =>
    each.key === giver.key
      ? mountsIn(each) === 1
        ? []
        : [withMounts(each, mountsIn(each) - 1)]
      : each.key === taker?.key
        ? [withMounts(each, mountsIn(each) + 1)]
        : [each],
  );
  return made ? placedAfter(moved, unit.key, made) : moved;
}

export function dropMounts(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  squadKey: string,
): UnitTaken[] {
  const unit = army.find((each) => each.key === squadKey);
  const squad = unit && squadOf(catalogues, list, unit);
  return squad
    ? reconcileRides(
        catalogues,
        list,
        army
          .filter((each) => each.mountFor !== squadKey)
          .map((each) =>
            each.key === squadKey
              ? onFoot(catalogues, removeOption(each, squad.option.id))
              : each,
          ),
      )
    : army;
}

export function mountLines(
  catalogues: Catalogues,
  squad: Squad,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
  every = false,
): MountLine[] {
  const mounts = countedMounts(army, unit);
  const stepped = squad.kinds.length > 1;
  const all = sum(mounts.map(mountsIn));
  return squad.kinds.flatMap((entry): MountLine[] => {
    const held = mounts.filter((mount) => mount.entryId === entry.id);
    const count = sum(held.map(mountsIn));
    const one =
      count === 0
        ? rideUnit(catalogues, unit, entry.id, "mount", "probe")
        : held[0];
    if (!one || (count === 0 && !(every && stepped))) {
      return [];
    }
    const name = unitName(catalogues, one);
    if (count === 0) {
      return [
        {
          key: `mount-${entry.id}`,
          entryId: entry.id,
          name,
          label: name,
          price: priceLabel(priceList(catalogues, [one]).units[0]),
          stepped,
          fewer: false,
          more: all > 0,
        },
      ];
    }
    const amount = sum(
      held.flatMap((mount) =>
        (prices.get(mount.key)?.lines ?? [])
          .filter((line) => RIDE_LINE_KEYS.has(line.key))
          .map((line) => line.amount),
      ),
    );
    return [
      {
        key: `mount-${entry.id}`,
        entryId: entry.id,
        name,
        label: count > 1 ? `${name} ${TIMES}${count}` : name,
        price: amount === 0 ? null : formatPoints(amount),
        stepped,
        fewer: stepped,
        more: stepped && count < all,
      },
    ];
  });
}

export function mountOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): MountOffer | null {
  const squad = squadOf(catalogues, list, unit);
  if (!squad) {
    return null;
  }
  const { held, option } = squad;
  const row = priceRow(held.catalogue, held.entry.id, option.id);
  const taken = isRiding(squad, unit);
  const one = rideUnit(catalogues, unit, squad.kinds[0].id, "mount", "probe");
  const each = one && priceList(catalogues, [one]).units[0];
  const rate = row
    ? row
    : each?.complete
      ? {
          points: each.total,
          points_percent: null,
          points_basis_id: BASIS.perModelUpgrade,
        }
      : null;
  return {
    optionId: option.id,
    name: optionName(held.catalogue, option),
    option: equipmentOption(held.catalogue, {
      ...option,
      note: option.note === null ? null : inEditor(option.note),
    }),
    profiles: profilesOf(catalogues, unit),
    unitId: held.entry.unit_id,
    cost: rate
      ? formatOptionCost({
          points: rate.points,
          points_percent: rate.points_percent,
          points_bases:
            held.catalogue.pointsBases.find(
              (basis) => basis.id === rate.points_basis_id,
            ) ?? null,
        })
      : null,
    taken,
    open: taken || !mountClashes(squad, unit),
    mounts:
      taken && squad.kinds.length > 1
        ? mountLines(catalogues, squad, unit, army, prices, true)
        : [],
    groups:
      taken && squad.kinds.length === 1
        ? mountGroups(catalogues, list, unit, army)
        : [],
    weapons:
      taken && squad.kinds.length === 1
        ? countedOffer(catalogues, army, unit)
        : [],
    halves:
      option.per_half && unit.split
        ? (["a", "b"] as const).map((half) => ({
            half,
            label: BATTLE_PACKS[half],
            cost: each?.complete
              ? formatPoints((each.total * sum(Object.values(unit.models))) / 2)
              : null,
            taken: halvesOf(
              unit.options.find((each) => each.unitOptionId === option.id),
            ).includes(half),
          }))
        : null,
  };
}

function mountGroups(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): MountGroup[] {
  const mounts = squadMounts(army, unit).sort(
    (a, b) => Number(isApart(a)) - Number(isApart(b)),
  );
  return mounts.flatMap((mount): MountGroup[] => {
    const name = unitName(catalogues, mount);
    const key = `mount-${mount.key}`;
    if (isApart(mount)) {
      const cards = heldOf(catalogues, mount)?.catalogue.vehicleCards ?? [];
      const names = (mount.vehicleCards ?? []).map(
        (taken) => cards.find((card) => card.id === taken.cardId)?.name ?? "",
      );
      return [
        {
          key,
          mountKey: mount.key,
          name: `${name} with ${names.join(", ")}`,
          apart: true,
          offer: null,
        },
      ];
    }
    const offer = vehicleCardOffer(catalogues, list, withMounts(mount, 1));
    const count = mountsIn(mount);
    return offer
      ? [
          {
            key,
            mountKey: mount.key,
            name: count > 1 ? `${name} ${TIMES}${count}` : name,
            apart: false,
            offer,
          },
        ]
      : [];
  });
}
