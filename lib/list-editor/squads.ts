import { BATTLE_PACKS } from "./constants";
import {
  type DatafaxRow,
  datafaxRows,
  freeOf,
  isFixed,
  settled,
} from "./datafax";
import { clashes, type Held, heldOf, mayHold } from "./held";
import { magazineOff, shownName } from "./names";
import { heldHalf } from "./options";
import {
  type Catalogues,
  type Entry,
  type Half,
  type OfferedRide,
  type OnFoot,
} from "./types";
import { dropDatafax } from "./vehicle-cards";
import { byId } from "@/lib/catalogue";
import { type CatalogueOption } from "@/lib/option-words";
import { smallestSelection, sum } from "@/lib/pricing";
import {
  isCharacterEntry,
  leadsHalf,
  mountOption,
  rideAllowed,
} from "@/lib/requirements";
import type { SavedList } from "@/lib/saved-list";
import { type DatafaxPick, type UnitTaken } from "@/lib/taken";

export const tieOf = (unit: UnitTaken) => unit.mountFor ?? unit.transportFor;

export const rideKind = (unit: UnitTaken) =>
  unit.mountFor !== undefined ? "mount" : "transport";

export const ridesOf = (army: UnitTaken[], riderKey: string): UnitTaken[] =>
  army.filter((unit) => tieOf(unit) === riderKey);

export const riderOf = (army: UnitTaken[], unit: UnitTaken) => {
  const key = tieOf(unit);
  return key === undefined ? undefined : army.find((each) => each.key === key);
};

export function rideUnit(
  catalogues: Catalogues,
  rider: UnitTaken,
  entryId: number,
  kind: OfferedRide["kind"],
  key: string,
): UnitTaken | null {
  const catalogue = catalogues.get(rider.listId);
  const base = catalogue ? smallestSelection(catalogue, entryId)[0] : undefined;
  if (!base) {
    return null;
  }
  const first = Object.keys(base.models)[0];
  const bare: UnitTaken = {
    ...base,
    key,
    models:
      base.vehicles === undefined && first !== undefined
        ? { [Number(first)]: 1 }
        : base.models,
    ...(kind === "mount"
      ? { mountFor: rider.key }
      : { transportFor: rider.key }),
  };
  const held = heldOf(catalogues, bare);
  return held
    ? { ...bare, datafaxWeapons: settled(datafaxRows(held), []) }
    : bare;
}

export type Squad = { held: Held; option: CatalogueOption; kinds: Entry[] };

export const mountsIn = (unit: UnitTaken) =>
  unit.vehicles ?? sum(Object.values(unit.models));

export const withMounts = (unit: UnitTaken, count: number): UnitTaken =>
  unit.vehicles !== undefined
    ? { ...unit, vehicles: count }
    : {
        ...unit,
        models: Object.fromEntries(
          Object.keys(unit.models)
            .slice(0, 1)
            .map((id) => [Number(id), count]),
        ),
      };

export function squadOf(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): Squad | null {
  const held = heldOf(catalogues, unit);
  if (
    !held ||
    tieOf(unit) !== undefined ||
    isCharacterEntry(catalogues, unit)
  ) {
    return null;
  }
  const option = mountOption(catalogues, unit);
  if (!option || !option.optional) {
    return null;
  }
  const kinds = held.catalogue.entries
    .filter(
      (entry) =>
        entry.id !== unit.entryId &&
        entry.mount_scope &&
        !entry.profile_reference_only,
    )
    .sort((a, b) => a.position - b.position)
    .filter((entry) => {
      const probe = rideUnit(catalogues, unit, entry.id, "mount", "probe");
      const row = byId(held.catalogue, "units", entry.unit_id);
      return (
        mayHold(held.catalogue, held.entry, entry.affiliation_id) &&
        probe !== null &&
        rideAllowed(catalogues, probe, unit, "mount") &&
        !magazineOff(list, row?.source ?? null)
      );
    });
  return kinds.length === 0 ? null : { held, option, kinds };
}

export const isRiding = (squad: Squad, unit: UnitTaken) =>
  unit.options.some((taken) => taken.unitOptionId === squad.option.id);

export const mountClashes = (squad: Squad, unit: UnitTaken) =>
  clashes(
    squad.held,
    unit,
    squad.option.affiliation_id || squad.kinds[0].affiliation_id || null,
  );

export const ridingHalf = (squad: Squad, unit: UnitTaken): Half | null => {
  const taken = unit.options.find(
    (each) => each.unitOptionId === squad.option.id,
  );
  return taken ? heldHalf(unit, squad.option, taken) : null;
};

// LB-273
export function ledOnFoot(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): OnFoot | null {
  const tie = unit.attachedTo;
  const target = tie && army.find((each) => each.key === tie.unitKey);
  if (!tie || !target || tie.mode !== "leads") {
    return null;
  }
  const squad = squadOf(catalogues, list, target);
  if (squad && isRiding(squad, target)) {
    const half = ridingHalf(squad, target);
    if (half === null || half === leadsHalf(unit)) {
      return null;
    }
  }
  return {
    holder: { key: target.key, name: shownName(catalogues, army, target) },
    battlePack: target.split
      ? BATTLE_PACKS[leadsHalf(unit)].toLowerCase()
      : null,
    never: squad === null,
  };
}

// LB-273: a leader's mount goes when the unit led is on foot
export function reconcileRides(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): UnitTaken[] {
  const onFoot = new Set(
    army
      .filter(
        (unit) =>
          isCharacterEntry(catalogues, unit) &&
          ledOnFoot(catalogues, list, unit, army) !== null,
      )
      .map((unit) => unit.key),
  );
  return army.some(
    (unit) => unit.mountFor !== undefined && onFoot.has(unit.mountFor),
  )
    ? army.filter(
        (unit) => unit.mountFor === undefined || !onFoot.has(unit.mountFor),
      )
    : army;
}

// LB-84: one battle pack rides on five
export const mountTarget = (squad: Squad, unit: UnitTaken) =>
  sum(Object.values(unit.models)) / (ridingHalf(squad, unit) ? 2 : 1);

export const squadMounts = (army: UnitTaken[], unit: UnitTaken) =>
  army.filter((each) => each.mountFor === unit.key);

// LB-255
export const isApart = (mount: UnitTaken) =>
  (mount.vehicleCards ?? []).length > 0;

export const countedMounts = (army: UnitTaken[], unit: UnitTaken) =>
  squadMounts(army, unit).filter((mount) => !isApart(mount));

// LB-253, LB-254, LB-259
export function countedRows(catalogues: Catalogues, mount: UnitTaken) {
  const held = heldOf(catalogues, mount);
  const rows = held ? datafaxRows(held) : [];
  return {
    held,
    rows,
    stepped: rows.filter(
      (row) =>
        row.built_in_of === null && !isFixed(row) && freeOf(rows, row) !== row,
    ),
  };
}

export const carriedBy = (pick: DatafaxPick, mount: UnitTaken) =>
  pick.vehicles ?? mountsIn(mount);

export const takenOn = (mount: UnitTaken, ids: number[]) =>
  sum(
    mount.datafaxWeapons
      .filter((pick) => ids.includes(pick.rowId))
      .map((pick) => carriedBy(pick, mount)),
  );

export const sharing = (stepped: DatafaxRow[], row: DatafaxRow) =>
  (row.alternative === 0
    ? [row]
    : stepped.filter(
        (other) =>
          other.alternative === row.alternative &&
          other.optional === row.optional,
      )
  ).map((each) => each.id);

export const sharedGroups = (stepped: DatafaxRow[]) =>
  stepped.reduce<number[][]>(
    (groups, row) =>
      groups.some((ids) => ids.includes(row.id))
        ? groups
        : [...groups, sharing(stepped, row)],
    [],
  );

function limitRows(
  catalogues: Catalogues,
  unit: UnitTaken,
  entryId: number,
  rowId?: number,
) {
  return (catalogues.get(unit.listId)?.requirements ?? []).filter(
    (item) =>
      item.kind === "mount" &&
      item.mode === "squads" &&
      item.target_datafax_weapon_id !== null &&
      (rowId === undefined || item.target_datafax_weapon_id === rowId) &&
      item.count !== null &&
      item.target_entry_id === unit.entryId &&
      item.entry_id === entryId,
  );
}

// LB-83
function overLimit(
  army: UnitTaken[],
  unit: UnitTaken,
  item: { entry_id: number | null; count: number | null },
  rowId: number,
): number {
  const carriers = squadMounts(army, unit).filter(
    (mount) => mount.entryId === item.entry_id,
  );
  const allowed = Math.floor(sum(carriers.map(mountsIn)) / Number(item.count));
  const picked = sum(
    carriers.flatMap((mount) =>
      mount.datafaxWeapons
        .filter((pick) => pick.rowId === rowId)
        .map((pick) => carriedBy(pick, mount)),
    ),
  );
  return picked - allowed;
}

export function roomOn(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
  mount: UnitTaken,
  row: DatafaxRow,
): number {
  const { stepped } = countedRows(catalogues, mount);
  return Math.min(
    mountsIn(mount) - takenOn(mount, sharing(stepped, row)),
    ...limitRows(catalogues, unit, mount.entryId, row.id).map(
      (item) => -overLimit(army, unit, item, row.id),
    ),
  );
}

export function cutFromEnd(
  mount: UnitTaken,
  ids: number[],
  over: number,
): DatafaxPick[] {
  let left = over;
  const picks = [...mount.datafaxWeapons];
  for (let at = picks.length - 1; at >= 0 && left > 0; at -= 1) {
    const pick = picks[at];
    if (!ids.includes(pick.rowId)) {
      continue;
    }
    const cut = Math.min(carriedBy(pick, mount), left);
    left -= cut;
    const kept = carriedBy(pick, mount) - cut;
    if (kept === 0) {
      picks.splice(at, 1);
    } else {
      picks[at] = { ...pick, vehicles: kept };
    }
  }
  return picks;
}

export function pinned(catalogues: Catalogues, mount: UnitTaken): UnitTaken {
  const ids = countedRows(catalogues, mount).stepped.map((row) => row.id);
  const loose = (pick: DatafaxPick) =>
    ids.includes(pick.rowId) && pick.vehicles === undefined;
  return mount.datafaxWeapons.some(loose)
    ? {
        ...mount,
        datafaxWeapons: mount.datafaxWeapons.map((pick) =>
          loose(pick) ? { ...pick, vehicles: mountsIn(mount) } : pick,
        ),
      }
    : mount;
}

// LB-260
function joined(
  catalogues: Catalogues,
  into: UnitTaken,
  from: UnitTaken,
): DatafaxPick[] {
  const ids = countedRows(catalogues, from).stepped.map((row) => row.id);
  return from.datafaxWeapons
    .filter((pick) => ids.includes(pick.rowId))
    .reduce((picks, pick) => {
      const count = carriedBy(pick, from);
      const at = picks.findIndex(
        (each) =>
          each.rowId === pick.rowId && each.ammunitionId === pick.ammunitionId,
      );
      return at < 0
        ? [...picks, { ...pick, vehicles: count }]
        : picks.map((each, index) =>
            index === at
              ? { ...each, vehicles: carriedBy(each, into) + count }
              : each,
          );
    }, into.datafaxWeapons);
}

export function regathered(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitTaken[] {
  const kept = new Map<number, UnitTaken>();
  const gone = new Set<string>();
  for (const mount of countedMounts(army, unit)) {
    const first = kept.get(mount.entryId);
    if (!first) {
      kept.set(mount.entryId, pinned(catalogues, mount));
      continue;
    }
    kept.set(
      mount.entryId,
      withMounts(
        { ...first, datafaxWeapons: joined(catalogues, first, mount) },
        mountsIn(first) + mountsIn(mount),
      ),
    );
    gone.add(mount.key);
  }
  const byKey = new Map([...kept.values()].map((mount) => [mount.key, mount]));
  const moved =
    gone.size > 0 ||
    army.some((each) => byKey.has(each.key) && byKey.get(each.key) !== each);
  return moved
    ? army.flatMap((each) =>
        gone.has(each.key) ? [] : [byKey.get(each.key) ?? each],
      )
    : army;
}

export function fitted(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitTaken[] {
  let held = army;
  const swap = (mount: UnitTaken, picks: DatafaxPick[]) => {
    held = held.map((each) =>
      each.key === mount.key ? { ...each, datafaxWeapons: picks } : each,
    );
  };
  for (const mount of countedMounts(held, unit)) {
    const { stepped } = countedRows(catalogues, mount);
    let current = mount;
    for (const ids of sharedGroups(stepped)) {
      const over = takenOn(current, ids) - mountsIn(current);
      if (over > 0) {
        current = {
          ...current,
          datafaxWeapons: cutFromEnd(current, ids, over),
        };
      }
    }
    if (current !== mount) {
      swap(mount, current.datafaxWeapons);
    }
  }
  const entries = [...new Set(squadMounts(held, unit).map((m) => m.entryId))];
  for (const entryId of entries) {
    for (const item of limitRows(catalogues, unit, entryId)) {
      const rowId = Number(item.target_datafax_weapon_id);
      let over = overLimit(held, unit, item, rowId);
      const counted = countedMounts(held, unit).filter(
        (mount) => mount.entryId === entryId,
      );
      for (const mount of counted) {
        if (over <= 0) {
          break;
        }
        const before = takenOn(mount, [rowId]);
        swap(mount, cutFromEnd(mount, [rowId], over));
        over -= before;
      }
      const apart = squadMounts(held, unit)
        .filter((mount) => mount.entryId === entryId && isApart(mount))
        .reverse();
      for (const mount of apart) {
        if (over <= 0) {
          break;
        }
        if (takenOn(mount, [rowId]) > 0) {
          const dropped = dropDatafax(catalogues, mount, rowId);
          held = held.map((each) => (each.key === mount.key ? dropped : each));
          over -= 1;
        }
      }
    }
  }
  return held;
}
