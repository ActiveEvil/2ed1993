import { BATTLE_PACKS, HALVES } from "./constants";
import { heldAffiliation, heldOf, mayHold, ownAffiliations } from "./held";
import { entryOf, inEditor, magazineOff, priceLabel, shownName } from "./names";
import { removeOption } from "./options";
import {
  ledOnFoot,
  reconcileRides,
  rideKind,
  riderOf,
  ridesOf,
  rideUnit,
  tieOf,
} from "./squads";
import {
  type Catalogues,
  type Entry,
  type Half,
  type OfferedRide,
  type OnFoot,
  type UnitHolder,
} from "./types";
import { type Catalogue, byId } from "@/lib/catalogue";
import { priceList } from "@/lib/pricing";
import {
  isCharacterEntry,
  joinRows,
  leaderCount,
  leadsHalf,
  commandOffer,
  type RequirementContext,
  rideAllowed,
  rowReaches,
  transportOption,
} from "@/lib/requirements";
import type { SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export type RideOffer = {
  head: string | null;
  rides: OfferedRide[];
  onFoot: OnFoot | null;
};

export type RideLine = {
  rideKey: string;
  name: string;
  label: string;
  price: string;
  stepped: false;
  more: false;
  holdFewer: false;
  holdMore: false;
};

// LB-283
const affiliationRemark = (catalogue: Catalogue, entry: Entry) => {
  const name = entry.affiliation_id
    ? byId(catalogue, "affiliations", entry.affiliation_id)?.name
    : undefined;
  return name === undefined ? null : `${name} only`;
};

// LB-282
export function reconcileAffiliations(
  catalogues: Catalogues,
  army: UnitTaken[],
): UnitTaken[] {
  const next = army.map((unit) => {
    const held = heldOf(catalogues, unit);
    const value =
      held && !held.entry.affiliation_id && held.entry.affiliation_label
        ? [
            ...ownAffiliations(held, unit),
            ...ridesOf(army, unit.key).flatMap((ride) => {
              const id = entryOf(catalogues, ride)?.affiliation_id;
              return id ? [id] : [];
            }),
          ].find((id) => mayHold(held.catalogue, held.entry, id))
        : undefined;
    if (value === unit.affiliationId) {
      return unit;
    }
    const rest = { ...unit };
    delete rest.affiliationId;
    return value === undefined ? rest : { ...rest, affiliationId: value };
  });
  return next.some((unit, index) => unit !== army[index]) ? next : army;
}

export function rideOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): RideOffer | null {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue || tieOf(unit) !== undefined) {
    return null;
  }
  const character = isCharacterEntry(catalogues, unit);
  const travel = character ? undefined : transportOption(catalogues, unit);
  if (!character && !travel) {
    return null;
  }
  const taken = ridesOf(army, unit.key);
  const foot = character ? ledOnFoot(catalogues, list, unit, army) : null;
  const own = entryOf(catalogues, unit);
  const led =
    unit.attachedTo?.mode === "leads"
      ? army.find((each) => each.key === unit.attachedTo?.unitKey)
      : undefined;
  const ledEntry = led && entryOf(catalogues, led);
  // BF-52
  const follows = own && !own.affiliation_id && !own.affiliation_label;
  const now = !own
    ? null
    : follows
      ? led && ledEntry
        ? heldAffiliation(ledEntry, led)
        : null
      : heldAffiliation(own, unit);
  const rides = catalogue.entries
    .filter(
      (entry) =>
        entry.id !== unit.entryId &&
        !entry.profile_reference_only &&
        (entry.mount_scope ? character : Boolean(entry.transport_scope)) &&
        (follows
          ? !entry.affiliation_id || entry.affiliation_id === now
          : mayHold(catalogue, own, entry.affiliation_id)),
    )
    .sort(
      (a, b) =>
        Number(!a.mount_scope) - Number(!b.mount_scope) ||
        a.position - b.position,
    )
    .flatMap((entry): OfferedRide[] => {
      const kind = entry.mount_scope ? "mount" : "transport";
      const probe = rideUnit(catalogues, unit, entry.id, kind, "probe");
      if (!probe || !rideAllowed(catalogues, probe, unit, kind)) {
        return [];
      }
      const row = byId(catalogue, "units", entry.unit_id);
      const disabled = magazineOff(list, row?.source ?? null);
      return [
        {
          kind,
          entryId: entry.id,
          name: row?.name ?? "",
          source: row?.source ?? null,
          price: priceLabel(priceList(catalogues, [probe]).units[0]),
          rideKey: taken.find((ride) => ride.entryId === entry.id)?.key ?? null,
          open:
            !disabled &&
            !taken.some((ride) => rideKind(ride) === kind) &&
            !(kind === "mount" && foot) &&
            (!entry.affiliation_id ||
              now === null ||
              now === entry.affiliation_id),
          remark: affiliationRemark(catalogue, entry),
          ...(disabled ? { disabled } : {}),
        },
      ];
    });
  return rides.length === 0
    ? null
    : {
        head:
          travel?.note && !travel.note.includes("<")
            ? inEditor(travel.note)
            : null,
        rides,
        onFoot: rides.some((ride) => ride.kind === "mount") ? foot : null,
      };
}

export function takeRide(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  riderKey: string,
  entryId: number,
  key: string,
): UnitTaken[] {
  const rider = army.find((unit) => unit.key === riderKey);
  const line = rider
    ? rideOffer(catalogues, list, rider, army)?.rides.find(
        (ride) => ride.entryId === entryId,
      )
    : undefined;
  if (!rider || !line || !line.open || line.rideKey !== null) {
    return army;
  }
  const ride = rideUnit(catalogues, rider, entryId, line.kind, key);
  if (!ride) {
    return army;
  }
  const travel =
    line.kind === "transport" ? transportOption(catalogues, rider) : undefined;
  const last = army.findLastIndex(
    (unit) => unit.key === riderKey || tieOf(unit) === riderKey,
  );
  return [
    ...army
      .slice(0, last + 1)
      .map((unit) =>
        unit.key === riderKey &&
        travel &&
        !unit.options.some((taken) => taken.unitOptionId === travel.id)
          ? { ...unit, options: [...unit.options, { unitOptionId: travel.id }] }
          : unit,
      ),
    ride,
    ...army.slice(last + 1),
  ];
}

export function dropRide(
  catalogues: Catalogues,
  army: UnitTaken[],
  rideKey: string,
): UnitTaken[] {
  const ride = army.find((unit) => unit.key === rideKey);
  const rider = ride ? riderOf(army, ride) : undefined;
  if (!ride || !rider) {
    return army;
  }
  const rest = army.filter((unit) => unit.key !== rideKey);
  const travel =
    rideKind(ride) === "transport" &&
    !rest.some((unit) => unit.transportFor === rider.key)
      ? transportOption(catalogues, rider)
      : undefined;
  return travel
    ? rest.map((unit) =>
        unit.key === rider.key ? removeOption(unit, travel.id) : unit,
      )
    : rest;
}

export const withoutUnit = (army: UnitTaken[], key: string): UnitTaken[] =>
  army
    .filter((unit) => unit.key !== key && tieOf(unit) !== key)
    .map((unit) => (unit.attachedTo?.unitKey === key ? detached(unit) : unit));

const detached = (unit: UnitTaken): UnitTaken => {
  const rest = { ...unit };
  delete rest.attachedTo;
  return rest;
};

const LEADS_ONE_OF = "Leads one of";

const JOINS_ONE_OF = "Joins one of";

type JoinMode = NonNullable<UnitTaken["attachedTo"]>["mode"];

export type JoinRow = {
  unitKey: string;
  name: string;
  holder: UnitHolder;
  mode: JoinMode;
  taken: boolean;
  open: boolean;
  heldBy: { led: UnitHolder[]; joined: UnitHolder[] } | null;
  half: Half | null;
  battlePack: string | null;
};

export type JoinOffer = {
  head: string | null;
  rows: JoinRow[];
  none: string | null;
};

// LB-285
const commanders = (
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): string[] =>
  commandOffer(catalogues, army, {
    hostListId: list.armyListId,
    variantId: list.variantId,
    includeWhiteDwarf: list.includeWhiteDwarf,
  }).nominees.map((unit) => unit.key);

export function reconcileCommander(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  commander: string | null,
): string | null {
  const keys = commanders(catalogues, list, army);
  if (commander !== null && keys.includes(commander)) {
    return commander;
  }
  return keys.length === 1 ? keys[0] : null;
}

// LB-287
export function commanderOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  commander: string | null,
): { taken: boolean; name: string } | null {
  const keys = commanders(catalogues, list, army);
  return keys.length > 1 && keys.includes(unit.key)
    ? { taken: commander === unit.key, name: shownName(catalogues, army, unit) }
    : null;
}

// LB-287 · Later (2)
export function commanderLine(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  commander: string | null,
): { holder: UnitHolder | null } | null {
  if (commanders(catalogues, list, army).length === 0) {
    return null;
  }
  const key = reconcileCommander(catalogues, list, army, commander);
  const unit = army.find((each) => each.key === key);
  return {
    holder: unit
      ? { key: unit.key, name: shownName(catalogues, army, unit) }
      : null,
  };
}

const joinContext = (list: SavedList): RequirementContext => ({
  hostListId: list.armyListId,
  variantId: list.variantId,
});

const attachedTo = (army: UnitTaken[], target: UnitTaken, except: string) =>
  army.filter(
    (unit) => unit.key !== except && unit.attachedTo?.unitKey === target.key,
  );

// LB-277 · Later
const holdersOf = (
  catalogues: Catalogues,
  army: UnitTaken[],
  units: UnitTaken[],
) =>
  units.map((unit) => ({
    key: unit.key,
    name: shownName(catalogues, army, unit),
  }));

// LB-262, LB-264
export function joinOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): JoinOffer | null {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue || tieOf(unit) !== undefined) {
    return null;
  }
  const context = joinContext(list);
  const rows = joinRows(catalogue, unit, context);
  if (rows.length === 0) {
    return null;
  }
  const leads = rows.some((row) => row.mode === "leads");
  const offered = army.flatMap((other): JoinRow[] => {
    if (
      other.key === unit.key ||
      other.listId !== unit.listId ||
      tieOf(other) !== undefined
    ) {
      return [];
    }
    const reaching = rows.filter((row) =>
      rowReaches(catalogue, row, other.entryId),
    );
    if (reaching.length === 0) {
      return [];
    }
    const name = shownName(catalogues, army, other);
    const holder = {
      key: other.key,
      name: shownName(catalogues, army, other),
    };
    const others = attachedTo(army, other, unit.key);
    const holders = {
      led: holdersOf(
        catalogues,
        army,
        others.filter((each) => each.attachedTo?.mode === "leads"),
      ),
      joined: holdersOf(
        catalogues,
        army,
        others.filter((each) => each.attachedTo?.mode !== "leads"),
      ),
    };
    const free = unit.attachedTo === undefined;
    const has = (mode: JoinMode) => reaching.some((row) => row.mode === mode);
    // LB-269, LB-271
    if (other.split && has("leads")) {
      const mine =
        unit.attachedTo?.unitKey === other.key ? leadsHalf(unit) : null;
      return HALVES.map((half): JoinRow => {
        const leaders = others.filter(
          (each) =>
            each.attachedTo?.mode === "leads" && leadsHalf(each) === half,
        );
        const led = leaderCount(
          catalogue,
          other,
          army.filter((each) => each.key !== unit.key),
          context,
          half,
        );
        return {
          unitKey: other.key,
          name,
          holder,
          mode: "leads",
          taken: mine === half,
          open: mine === half || (free && led === 0),
          heldBy:
            mine !== half && led > 0
              ? { led: holdersOf(catalogues, army, leaders), joined: [] }
              : null,
          half,
          battlePack: BATTLE_PACKS[half],
        };
      });
    }
    if (unit.attachedTo?.unitKey === other.key) {
      return [
        {
          unitKey: other.key,
          name,
          holder,
          mode: unit.attachedTo.mode,
          taken: true,
          open: true,
          heldBy: null,
          half: null,
          battlePack: null,
        },
      ];
    }
    const led = leaderCount(catalogue, other, army, context);
    const row = (mode: JoinMode, open: boolean, cause: boolean): JoinRow => ({
      unitKey: other.key,
      name,
      holder,
      mode,
      taken: false,
      open: free && open,
      heldBy: cause ? holders : null,
      half: null,
      battlePack: null,
    });
    if (has("leads") && led === 0) {
      return [row("leads", true, false)];
    }
    if (has("must")) {
      // LB-69
      const counts = reaching
        .filter((each) => each.mode === "must" && each.count !== null)
        .map((each) => Number(each.count));
      const same = others.filter(
        (each) =>
          each.entryId === unit.entryId && each.attachedTo?.mode === "must",
      ).length;
      const full = counts.length > 0 && same >= Math.min(...counts);
      return [row("must", !full, full)];
    }
    if (has("may")) {
      return [row("may", true, false)];
    }
    return [row("leads", false, true)];
  });
  const targets = new Set(rows.map((row) => row.target_entry_id));
  const single =
    rows.every((row) => row.target_set_id === null) && targets.size === 1
      ? [...targets][0]
      : null;
  const singleName =
    single === null
      ? null
      : byId(catalogue, "units", byId(catalogue, "entries", single)?.unit_id)
          ?.name;
  return {
    head: offered.length === 1 ? null : leads ? LEADS_ONE_OF : JOINS_ONE_OF,
    rows: offered,
    none:
      offered.length > 0
        ? null
        : singleName
          ? `The army has no ${singleName}.`
          : `The army has no unit to ${leads ? "lead" : "join"}.`,
  };
}

export function joinUnit(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
  unitKey: string,
  targetKey: string,
  half: Half | null = null,
): UnitTaken[] {
  const unit = army.find((each) => each.key === unitKey);
  const row = unit
    ? joinOffer(catalogues, list, unit, army)?.rows.find(
        (each) => each.unitKey === targetKey && each.half === half,
      )
    : undefined;
  if (!unit || !row || row.taken || !row.open) {
    return army;
  }
  return reconcileRides(
    catalogues,
    list,
    army.map((each) =>
      each.key === unitKey
        ? {
            ...each,
            attachedTo: {
              unitKey: targetKey,
              mode: row.mode,
              ...(half ? { half } : {}),
            },
          }
        : each,
    ),
  );
}

export const leaveUnit = (army: UnitTaken[], unitKey: string): UnitTaken[] =>
  army.map((unit) => (unit.key === unitKey ? detached(unit) : unit));

export function reconcileJoins(
  catalogues: Catalogues,
  list: SavedList,
  army: UnitTaken[],
): UnitTaken[] {
  const context = joinContext(list);
  const fits = (unit: UnitTaken) => {
    const tie = unit.attachedTo;
    const catalogue = catalogues.get(unit.listId);
    const target = tie && army.find((each) => each.key === tie.unitKey);
    return (
      !tie ||
      (catalogue !== undefined &&
        target !== undefined &&
        target.listId === unit.listId &&
        joinRows(catalogue, unit, context).some(
          (row) =>
            row.mode === tie.mode && rowReaches(catalogue, row, target.entryId),
        ))
    );
  };
  const fitted = army.every(fits)
    ? army
    : army.map((unit) => (fits(unit) ? unit : detached(unit)));
  // LB-269, LB-272
  const settled = (unit: UnitTaken): UnitTaken => {
    const tie = unit.attachedTo;
    const target = tie && fitted.find((each) => each.key === tie.unitKey);
    if (!tie || !target || tie.mode !== "leads") {
      return unit;
    }
    if (target.split) {
      return tie.half ? unit : { ...unit, attachedTo: { ...tie, half: "a" } };
    }
    if (tie.half === undefined) {
      return unit;
    }
    const first = fitted.some(
      (each) =>
        each.key !== unit.key &&
        each.attachedTo?.unitKey === target.key &&
        each.attachedTo.mode === "leads" &&
        each.attachedTo.half !== "b",
    );
    return tie.half === "b" && first
      ? detached(unit)
      : { ...unit, attachedTo: { unitKey: tie.unitKey, mode: tie.mode } };
  };
  const next = fitted.map(settled);
  return next.every((unit, index) => unit === fitted[index]) ? fitted : next;
}

export type JoinLines = {
  joins: {
    verb: "Leading" | "Attached to";
    target: UnitHolder;
    label: string | null;
    battlePack?: string;
  } | null;
  joined: {
    label: string | null;
    led: UnitHolder[];
    joined: UnitHolder[];
  } | null;
  packs?: { half: Half; label: string; led: UnitHolder[]; joined: [] }[];
};

const joinLabel = (
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  target: UnitTaken,
) => {
  const catalogue = catalogues.get(unit.listId);
  return (
    (catalogue &&
      joinRows(catalogue, unit, joinContext(list)).find(
        (row) =>
          row.mode === "leads" &&
          row.label !== null &&
          rowReaches(catalogue, row, target.entryId),
      )?.label) ??
    null
  );
};

// LB-262, LB-263
export function joinLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): JoinLines {
  const tie = unit.attachedTo;
  const target = tie && army.find((each) => each.key === tie.unitKey);
  const here = attachedTo(army, unit, unit.key);
  const leaders = here.filter((each) => each.attachedTo?.mode === "leads");
  // LB-269 · Later (2), LB-271
  if (unit.split) {
    const rest = here.filter((each) => each.attachedTo?.mode !== "leads");
    return {
      joins: null,
      joined:
        rest.length > 0
          ? { label: null, led: [], joined: holdersOf(catalogues, army, rest) }
          : null,
      packs: HALVES.flatMap((half) => {
        const led = leaders.filter((each) => leadsHalf(each) === half);
        return led.length > 0
          ? [
              {
                half,
                label: BATTLE_PACKS[half],
                led: holdersOf(catalogues, army, led),
                joined: [] as [],
              },
            ]
          : [];
      }),
    };
  }
  return {
    joins:
      tie && target
        ? {
            verb: tie.mode === "leads" ? "Leading" : "Attached to",
            target: {
              key: target.key,
              name: shownName(catalogues, army, target),
            },
            label:
              tie.mode === "leads"
                ? joinLabel(catalogues, list, unit, target)
                : null,
            ...(tie.mode === "leads" && target.split
              ? { battlePack: BATTLE_PACKS[leadsHalf(unit)].toLowerCase() }
              : {}),
          }
        : null,
    joined:
      here.length > 0
        ? {
            label:
              leaders
                .map((leader) => joinLabel(catalogues, list, leader, unit))
                .find((label) => label !== null) ?? null,
            led: holdersOf(catalogues, army, leaders),
            joined: holdersOf(
              catalogues,
              army,
              here.filter((each) => each.attachedTo?.mode !== "leads"),
            ),
          }
        : null,
  };
}
