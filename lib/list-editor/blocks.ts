import {
  cardGrants,
  type CardLine,
  cardLines,
  cardName,
  grantProfile,
  takenCount,
} from "./cards";
import { BATTLE_PACKS, NO_PRICE, OPTION_LINE_KEYS } from "./constants";
import {
  datafaxHeld,
  datafaxName,
  type DatafaxRow,
  datafaxStep,
  datafaxText,
  groupCap,
  isFixed,
  keptAlongside,
  picksOf,
  replacedRow,
} from "./datafax";
import {
  carries,
  heldOf,
  kitOf,
  optionIn,
  profileRow,
  replacedBy,
} from "./held";
import {
  countedLines,
  type MountApartLine,
  mountLines,
  type MountOptionLine,
  RIDE_LINE_KEYS,
} from "./mounts";
import {
  SUPPORT_TYPE,
  hasBlock,
  profilesOf,
  standingOf,
  unitName,
} from "./names";
import { itemLines, takenLines } from "./options";
import { type JoinLines, joinLines, type RideLine } from "./rides";
import { type Holder, setControl, setLabel } from "./sets";
import {
  countedRows,
  isApart,
  isRiding,
  mountsIn,
  ridesOf,
  ridingHalf,
  squadMounts,
  squadOf,
} from "./squads";
import {
  type Catalogues,
  type DatafaxLine,
  type ItemLine,
  type Kit,
  type Piece,
  type StartingLine,
  type TakenLine,
} from "./types";
import {
  heavyBolter,
  type VehicleCardLine,
  vehicleCardLines,
  vehicleOf,
} from "./vehicle-cards";
import { setCounts, setsOf, byId } from "@/lib/catalogue";
import { DASH, TIMES } from "@/lib/option-scope";
import { type CatalogueOption, optionName } from "@/lib/option-words";
import { formatPoints } from "@/lib/points";
import {
  type PriceLine,
  type UnitPrice,
  VEHICLE_CARD,
  opensSection,
  sum,
} from "@/lib/pricing";
import { isCharacterEntry } from "@/lib/requirements";
import type { SavedList } from "@/lib/saved-list";
import { type OptionTaken, type UnitTaken } from "@/lib/taken";

export function datafaxLines(
  catalogues: Catalogues,
  unit: UnitTaken,
  price: UnitPrice | undefined,
): { fixed: string | null; taken: DatafaxLine[] } {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return { fixed: null, taken: [] };
  }
  const { catalogue } = held;
  const { rows, picks, ridden } = datafaxHeld(catalogues, unit);
  const pickOf = (row: DatafaxRow) =>
    picks.find((pick) => pick.rowId === row.id);
  const withLoad = (text: string, row: DatafaxRow) => {
    const pick = pickOf(row);
    const load = row.datafax_weapon_ammunition.find(
      (each) => each.id === pick?.ammunitionId,
    );
    return load?.weapon_profiles
      ? `${text} (${load.weapon_profiles.name})`
      : text;
  };
  const inPlace = (row: DatafaxRow) =>
    picks.filter(
      (pick) =>
        pick.fitted !== "in_addition" &&
        rows.find((each) => each.id === pick.rowId)
          ?.replaces_datafax_weapon_id === row.id,
    ).length;
  const onFixedLine = (row: DatafaxRow) =>
    isFixed(row) || (!row.points && picksOf(picks, row.id) > 0);
  const bolter = heavyBolter(held, unit);
  const mounted = bolter?.mounted ?? 0;
  const swapOf = (row: DatafaxRow) =>
    bolter && row.id === bolter.row.id ? Math.min(bolter.swapped, mounted) : 0;
  const flamer =
    byId(catalogue, "vehicleCards", VEHICLE_CARD.heavyFlamer)?.name ?? "";
  const swapLines = (price?.lines ?? []).filter(
    (line) =>
      line.key === "vehicle_card" &&
      line.rows.some(
        (ref) =>
          ref.table === "vehicle_cards" && ref.id === VEHICLE_CARD.heavyFlamer,
      ),
  );
  const fixed = rows
    .filter((row) => row.built_in_of === null && onFixedLine(row))
    .flatMap((parent) => {
      const swap = swapOf(parent);
      const pair = swap > 0 && bolter?.linked;
      const left = parent.quantity - inPlace(parent) - (pair ? 0 : swap);
      return [
        ...(pair
          ? [flamer]
          : left > 0
            ? [withLoad(datafaxText(catalogue, parent, left), parent)]
            : []),
        ...rows
          .filter((row) => row.built_in_of === parent.id && onFixedLine(row))
          .map((row) => withLoad(datafaxText(catalogue, row), row)),
      ];
    });
  const counted = (text: string, count: number) =>
    count > 1 ? `${text} ${TIMES}${count}` : text;
  const priced = (lines: PriceLine[]) =>
    lines.length === 0
      ? NO_PRICE
      : formatPoints(sum(lines.map((line) => line.amount)));
  const swapSteps = (swap: number, stepped: boolean) => ({
    swapped: swap,
    stepped,
    more: swap < mounted,
    holdFewer: swap > 1,
    holdMore: swap < mounted,
  });
  const bought = (row: DatafaxRow) =>
    Boolean(row.points) && picksOf(picks, row.id) > 0;
  const taken = rows
    .filter(
      (row) =>
        bought(row) ||
        (swapOf(row) > 0 && !bolter?.linked && row.built_in_of === null),
    )
    .map((row): DatafaxLine => {
      const swap = swapOf(row);
      if (!bought(row)) {
        return {
          rowId: row.id,
          name: flamer,
          label: counted(flamer, swap),
          price: priced(swapLines),
          ...swapSteps(swap, mounted > 1),
        };
      }
      const picked = picksOf(picks, row.id);
      const name = datafaxName(catalogue, row);
      const replaced = replacedRow(rows, row);
      const place = !replaced
        ? ""
        : pickOf(row)?.fitted === "in_addition"
          ? `, ${keptAlongside(catalogue, replaced)}`
          : `, in place of ${datafaxName(catalogue, replaced)}`;
      const lines = (price?.lines ?? []).filter(
        (line) =>
          line.key === "datafax_weapon" &&
          line.rows.some(
            (ref) => ref.table === "datafax_weapons" && ref.id === row.id,
          ),
      );
      const kept = (mounted - swap) * (bolter?.linked ? row.quantity : 1);
      return {
        rowId: row.id,
        name: swap > 0 ? flamer : name,
        label: [
          ...(swap === 0
            ? [counted(withLoad(name, row), picked * row.quantity)]
            : [
                ...(kept > 0 ? [counted(withLoad(name, row), kept)] : []),
                counted(flamer, swap),
              ]),
          ...rows
            .filter((child) => child.built_in_of === row.id && isFixed(child))
            .map((child) =>
              counted(datafaxName(catalogue, child), picked * child.quantity),
            ),
        ]
          .join(", ")
          .concat(place),
        price: priced(swap > 0 ? [...lines, ...swapLines] : lines),
        ...(swap > 0
          ? swapSteps(swap, mounted > 1)
          : {
              swapped: 0,
              stepped: groupCap(row) > 1,
              more: datafaxStep(rows, picks, unit, row.id, 1, ridden) !== null,
              holdFewer: false,
              holdMore: false,
            }),
      };
    });
  return { fixed: fixed.length > 0 ? fixed.join(", ") : null, taken };
}

export function startingLines(
  catalogues: Catalogues,
  unit: UnitTaken,
): StartingLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const { catalogue } = held;
  const profiles = profilesOf(catalogues, unit);
  const countTaken = (option: CatalogueOption, taken: OptionTaken) =>
    takenCount(held, unit, option, taken);
  const grants = cardGrants(held);
  const granted = (holder: Holder) =>
    holder.lineId === holder.profileId
      ? grants
          .filter(
            (option) => grantProfile(profiles, option) === holder.profileId,
          )
          .map((option) => cardName(catalogue, option.wargear_card_id))
      : [];
  const upgrades = held.options.flatMap((option) => {
    const taken = unit.options.find((each) => each.unitOptionId === option.id);
    const to =
      option.to_unit_profile_id === null
        ? undefined
        : profileRow(catalogue, option.to_unit_profile_id);
    return taken && to
      ? [{ option, to, count: countTaken(option, taken) }]
      : [];
  });
  const holders: Holder[] = profiles.flatMap((profile) => {
    const pool = setCounts(profile, unit)
      .filter((each) => each.models > 0)
      .map((each) => ({ ...each }));
    if (pool.length === 0) {
      return [];
    }
    const split = pool.length > 1;
    const control = (alternative: number, kit: Kit) =>
      alternative === profile.default_alternative
        ? undefined
        : setControl(catalogues, unit, profile, alternative, setLabel(kit));
    const upgraded: Holder[] = [];
    for (const upgrade of upgrades.filter(
      (each) => each.option.unit_profile_id === profile.id,
    )) {
      const gear =
        upgrade.to.unit_profile_weapons.length +
          upgrade.to.unit_profile_armour.length +
          upgrade.to.unit_profile_wargear_cards.length >
        0;
      let need = upgrade.count;
      for (const each of pool) {
        const take = Math.min(need, each.models);
        if (take <= 0) {
          continue;
        }
        each.models -= take;
        need -= take;
        const own = kitOf(catalogue, profile, each.alternative);
        upgraded.push({
          lineId: upgrade.to.id,
          name: upgrade.to.name,
          kit: !gear
            ? own
            : setsOf(upgrade.to).includes(each.alternative)
              ? kitOf(catalogue, upgrade.to, each.alternative)
              : kitOf(catalogue, upgrade.to),
          models: take,
          profileId: profile.id,
          set: each.alternative,
          split,
          control: control(each.alternative, own),
        });
      }
    }
    return [
      ...pool
        .filter((each) => each.models > 0)
        .sort((a, b) =>
          a.alternative === profile.default_alternative
            ? -1
            : b.alternative === profile.default_alternative
              ? 1
              : a.alternative - b.alternative,
        )
        .map((each): Holder => {
          const kit = kitOf(catalogue, profile, each.alternative);
          return {
            lineId: profile.id,
            name: profile.name,
            kit,
            models: each.models,
            profileId: profile.id,
            set: each.alternative,
            split,
            control: control(each.alternative, kit),
          };
        }),
      ...upgraded,
    ];
  });

  const replaced = new Map<string, number>();
  const keyOf = (holder: Holder, piece: { kind: string; id: number }) =>
    `${holder.lineId}:${holder.set}:${piece.kind}:${piece.id}`;
  const carriers = (piece: { kind: string; id: number }) =>
    holders.filter((holder) => carries(holder.kit, [piece]));
  const give = (
    option: CatalogueOption,
    profileId: number | null,
    count: number,
  ) => {
    for (const piece of replacedBy(option)) {
      const carrying = carriers(piece);
      if (option.whole_unit) {
        for (const holder of carrying) {
          const key = keyOf(holder, piece);
          replaced.set(key, (replaced.get(key) ?? 0) + holder.models);
        }
        continue;
      }
      const reached =
        profileId !== null
          ? carrying.filter((holder) => holder.lineId === profileId)
          : new Set(carrying.map((holder) => holder.lineId)).size === 1
            ? carrying
            : [];
      let left = count;
      for (const holder of reached) {
        const key = keyOf(holder, piece);
        const used = replaced.get(key) ?? 0;
        const take = Math.min(Math.max(holder.models - used, 0), left);
        if (take > 0) {
          replaced.set(key, used + take);
          left -= take;
        }
      }
      const last = reached.at(-1);
      if (left > 0 && last) {
        const key = keyOf(last, piece);
        replaced.set(key, (replaced.get(key) ?? 0) + left);
      }
    }
  };
  for (const taken of unit.options) {
    const option = optionIn(held, taken.unitOptionId);
    if (option && !opensSection(option)) {
      give(option, option.unit_profile_id, countTaken(option, taken));
    }
  }
  for (const item of unit.items) {
    const option = byId(catalogue, "unitOptions", item.viaOptionId);
    if (option) {
      give(option, item.profileId ?? option.unit_profile_id, item.holders);
    }
  }
  for (const each of unit.putDown ?? []) {
    for (const profile of profiles) {
      const row = profile.unit_profile_weapons.find(
        (candidate) => candidate.id === each.rowId,
      );
      const holder =
        row &&
        holders.find(
          (candidate) =>
            candidate.lineId === profile.id &&
            candidate.set === row.alternative,
        );
      if (row && holder) {
        const key = keyOf(holder, { kind: "weapon", id: row.weapon_id });
        replaced.set(key, (replaced.get(key) ?? 0) + 1);
      }
    }
  }

  const carried = (holder: Holder, pieces: Piece[]) =>
    pieces
      .filter(
        (piece) => (replaced.get(keyOf(holder, piece)) ?? 0) < holder.models,
      )
      .map((piece) => piece.text);
  const named = profiles.length > 1 || holders.length > 1;
  const cardsNamed =
    profiles.length > 1 ||
    new Set(holders.map((holder) => holder.lineId)).size > 1;
  const led = (
    holder: Holder,
    words: string[],
    counted = false,
    lead = named,
  ) =>
    lead
      ? `${holder.name}${counted && holder.split ? ` ×${holder.models}` : ""} ${DASH} ${words.join(", ")}`
      : words.join(", ");
  const lines = (
    kind: string,
    words: (holder: Holder) => string[],
    counted: boolean,
  ): StartingLine[] => {
    const rows = holders
      .map((holder) => ({ holder, words: words(holder) }))
      .filter((row) => row.words.length > 0);
    const shared =
      rows.length > 0 &&
      rows.length === holders.length &&
      rows.every((row) => !counted || !row.holder.control) &&
      rows.every((row) => row.words.join(", ") === rows[0].words.join(", "));
    if (shared) {
      return [{ key: kind, label: rows[0].words.join(", ") }];
    }
    const seen = new Set<string>();
    return rows.flatMap((row, index) => {
      const label = led(row.holder, row.words, counted);
      if (!counted && seen.has(label)) {
        return [];
      }
      seen.add(label);
      return [
        {
          key: `${kind}-${index}`,
          label,
          ...(counted && row.holder.control ? { set: row.holder.control } : {}),
        },
      ];
    });
  };
  const carded = new Set<number>();
  return [
    ...lines("weapons", (holder) => carried(holder, holder.kit.weapons), true),
    ...lines("armour", (holder) => carried(holder, holder.kit.armour), false),
    ...holders.flatMap((holder, index) => {
      const cards = [...holder.kit.cards, ...granted(holder)];
      if (cards.length === 0 || carded.has(holder.lineId)) {
        return [];
      }
      carded.add(holder.lineId);
      return [
        {
          key: `cards-${index}`,
          label: led(holder, cards, false, cardsNamed),
        },
      ];
    }),
  ];
}

const BLOCK_LABELS = [
  "Weapons",
  "Armour",
  "Wargear",
  "Vehicle",
  "Special",
  "Support",
] as const;

export type BlockLabel = (typeof BLOCK_LABELS)[number];

const STARTING_LABELS: Record<string, BlockLabel> = {
  weapons: "Weapons",
  armour: "Armour",
  cards: "Wargear",
};

const GROUP_LABELS: Record<string, BlockLabel> = {
  wargear: "Wargear",
  special: "Special",
  support: "Support",
};

export type BlockLine = (
  | { kind: "starting"; key: string; line: StartingLine }
  | { kind: "plain"; key: string; label: string }
  | { kind: "option"; key: string; line: TakenLine }
  | { kind: "datafax"; key: string; line: DatafaxLine }
  | { kind: "item"; key: string; line: ItemLine }
  | { kind: "card"; key: string; line: CardLine }
  | { kind: "vehicleCard"; key: string; line: VehicleCardLine }
  | { kind: "ride"; key: string; line: RideLine }
  | { kind: "mountOption"; key: string; line: MountOptionLine }
  | { kind: "mountApart"; key: string; line: MountApartLine }
  | { kind: "joins"; key: string; line: NonNullable<JoinLines["joins"]> }
  | { kind: "joined"; key: string; line: NonNullable<JoinLines["joined"]> }
) & { of?: string; indent?: number };

export type BlockGroup = { label: BlockLabel; lines: BlockLine[] };

export function blockPrice(
  prices: ReadonlyMap<string, UnitPrice>,
  army: UnitTaken[],
  unit: UnitTaken,
): UnitPrice | undefined {
  const own = prices.get(unit.key);
  const rides = ridesOf(army, unit.key).flatMap(
    (ride) => prices.get(ride.key) ?? [],
  );
  return own && rides.length > 0
    ? {
        ...own,
        total: own.total + sum(rides.map((price) => price.total)),
        complete: own.complete && rides.every((price) => price.complete),
      }
    : own;
}

function rideLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): [BlockLabel, BlockLine][] {
  const squad = !isCharacterEntry(catalogues, unit);
  return ridesOf(army, unit.key).flatMap((ride): [BlockLabel, BlockLine][] => {
    if (squad && ride.mountFor !== undefined) {
      return [];
    }
    const held = heldOf(catalogues, ride);
    const label: BlockLabel = held && vehicleOf(held) ? "Vehicle" : "Special";
    const price = prices.get(ride.key);
    const own = (price?.lines ?? []).filter((line) =>
      RIDE_LINE_KEYS.has(line.key),
    );
    const name = unitName(catalogues, ride);
    return [
      [
        label,
        {
          kind: "ride",
          key: `ride-${ride.key}`,
          line: {
            rideKey: ride.key,
            name,
            label: name,
            price:
              own.length === 0
                ? NO_PRICE
                : formatPoints(sum(own.map((line) => line.amount))),
            stepped: false,
            more: false,
            holdFewer: false,
            holdMore: false,
          },
        },
      ],
      ...blockGroups(catalogues, list, ride, price, [ride]).flatMap((group) =>
        group.lines.map((line): [BlockLabel, BlockLine] => [
          label,
          { ...line, key: `ride-${ride.key}-${line.key}`, of: ride.key },
        ]),
      ),
    ];
  });
}

function mountBlockLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[],
  prices: ReadonlyMap<string, UnitPrice>,
): [BlockLabel, BlockLine][] {
  const squad = squadOf(catalogues, list, unit);
  if (!squad || !isRiding(squad, unit)) {
    return [];
  }
  const own = (price?.lines ?? []).filter(
    (line) =>
      OPTION_LINE_KEYS.has(line.key) &&
      line.rows.some(
        (row) => row.table === "unit_options" && row.id === squad.option.id,
      ),
  );
  const mounts = squadMounts(army, unit);
  const counted = mounts.filter((mount) => !isApart(mount));
  const apart = mounts.filter(isApart);
  const all = sum(mounts.map(mountsIn));
  const share = all === 0 ? 0 : sum(own.map((line) => line.amount)) / all;
  const ridden = (held: UnitTaken[]) =>
    sum(
      held.flatMap((mount) =>
        (prices.get(mount.key)?.lines ?? [])
          .filter((line) => RIDE_LINE_KEYS.has(line.key))
          .map((line) => line.amount),
      ),
    );
  const amount = share * sum(counted.map(mountsIn)) + ridden(counted);
  const lines = mountLines(catalogues, squad, unit, army, prices);
  const half = ridingHalf(squad, unit);
  const first = mounts[0] && heldOf(catalogues, mounts[0]);
  const label: BlockLabel = first && vehicleOf(first) ? "Vehicle" : "Special";
  return [
    [
      label,
      {
        kind: "mountOption",
        key: `mount-option-${squad.option.id}`,
        line: {
          name: optionName(squad.held.catalogue, squad.option),
          label: `${
            lines.length > 0
              ? lines.map((line) => line.label).join(", ")
              : mounts[0]
                ? unitName(catalogues, mounts[0])
                : ""
          }${half ? `, ${BATTLE_PACKS[half].toLowerCase()}` : ""}`,
          price: amount === 0 ? null : formatPoints(amount),
        },
      },
    ],
    ...lines.flatMap((line): [BlockLabel, BlockLine][] => {
      const mount = counted.find((each) => each.entryId === line.entryId);
      if (mount && countedRows(catalogues, mount).rows.length > 0) {
        const own = countedLines(catalogues, mount, prices.get(mount.key));
        return [
          ...(own.fixed === null
            ? []
            : [
                [
                  label,
                  {
                    kind: "plain",
                    key: `${line.key}-datafax-fixed`,
                    label: own.fixed,
                  },
                ] satisfies [BlockLabel, BlockLine],
              ]),
          ...own.taken.map((taken): [BlockLabel, BlockLine] => [
            label,
            {
              kind: "datafax",
              key: `${line.key}-datafax-${taken.rowId}`,
              line: taken,
              of: mount.key,
            },
          ]),
        ];
      }
      return (
        mount ? blockGroups(catalogues, list, mount, undefined, [mount]) : []
      ).flatMap((group) =>
        group.lines.flatMap((each): [BlockLabel, BlockLine][] =>
          each.kind === "plain" || each.kind === "datafax"
            ? [
                [
                  label,
                  {
                    kind: "plain",
                    key: `${line.key}-${each.key}`,
                    label: each.kind === "plain" ? each.label : each.line.label,
                  },
                ],
              ]
            : [],
        ),
      );
    }),
    ...apart.flatMap((mount): [BlockLabel, BlockLine][] => {
      const price = share + ridden([mount]);
      return [
        [
          label,
          {
            kind: "mountApart",
            key: `mount-apart-${mount.key}`,
            line: {
              name: unitName(catalogues, mount),
              label: unitName(catalogues, mount),
              price: price === 0 ? null : formatPoints(price),
            },
          },
        ],
        ...blockGroups(catalogues, list, mount, prices.get(mount.key), [
          mount,
        ]).flatMap((group) =>
          group.lines.map((each): [BlockLabel, BlockLine] => [
            label,
            {
              ...each,
              key: `mount-apart-${mount.key}-${each.key}`,
              of: mount.key,
              indent: 1,
            },
          ]),
        ),
      ];
    }),
  ];
}

// LB-262 · Later
const joinBlockLines = (
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[],
): [BlockLabel, BlockLine][] => {
  const { joins, joined, packs } = joinLines(catalogues, list, unit, army);
  return [
    ...(packs ?? []).map(
      (pack) =>
        [
          "Special",
          { kind: "joined", key: `joined-${pack.half}`, line: pack },
        ] satisfies [BlockLabel, BlockLine],
    ),
    ...(joins
      ? [
          ["Special", { kind: "joins", key: "joins", line: joins }] satisfies [
            BlockLabel,
            BlockLine,
          ],
        ]
      : []),
    ...(joined
      ? [
          [
            "Special",
            { kind: "joined", key: "joined", line: joined },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
  ];
};

// LB-311 · Later, LB-311 · Later (2)
function lootLine(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): [BlockLabel, BlockLine][] {
  const held = heldOf(catalogues, unit);
  if (
    !held ||
    !hasBlock(unit) ||
    standingOf(catalogues, list, unit) !== "loot"
  ) {
    return [];
  }
  const own = byId(held.catalogue, "units", held.entry.unit_id);
  const fitted =
    own?.unit_type_id === SUPPORT_TYPE ||
    held.catalogue.datafaxWeapons.some(
      (row) => row.datafax_id === own?.datafaxes?.id && row.targeter,
    );
  return [
    [
      "Special",
      {
        kind: "plain",
        key: "loot",
        label: fitted
          ? "Crewed by Orks. Carries no Targeter."
          : "Crewed by Orks.",
      },
    ],
  ];
}

export function blockGroups(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[] = [unit],
  prices: ReadonlyMap<string, UnitPrice> = new Map(),
  commander: string | null = null,
): BlockGroup[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const groupOf = (optionId: number): BlockLabel =>
    GROUP_LABELS[
      byId(held.catalogue, "unitOptions", optionId)?.option_group ?? ""
    ] ?? "Wargear";
  const datafax = datafaxLines(catalogues, unit, price);
  const vehicleCards = vehicleCardLines(catalogues, list, unit, price);
  const bought = held.vehicle?.viaOptionId ?? null;
  const options = takenLines(catalogues, unit, price);
  const placed: [BlockLabel, BlockLine][] = [
    ...startingLines(catalogues, unit).map((line): [BlockLabel, BlockLine] => [
      STARTING_LABELS[line.key.split("-")[0]] ?? "Wargear",
      { kind: "starting", key: `starting-${line.key}`, line },
    ]),
    ...options
      .filter((line) => line.optionId === bought)
      .map((line): [BlockLabel, BlockLine] => [
        "Vehicle",
        { kind: "option", key: `option-${line.optionId}`, line },
      ]),
    ...(datafax.fixed
      ? [
          [
            bought === null ? "Weapons" : "Vehicle",
            { kind: "plain", key: "datafax-fixed", label: datafax.fixed },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
    ...(vehicleCards.carried
      ? [
          [
            "Vehicle",
            {
              kind: "plain",
              key: "vehicle-cards-carried",
              label: vehicleCards.carried,
            },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
    ...options
      .filter((line) => line.optionId !== bought)
      .map((line): [BlockLabel, BlockLine] => [
        groupOf(line.optionId),
        { kind: "option", key: `option-${line.optionId}`, line },
      ]),
    ...datafax.taken.map((line): [BlockLabel, BlockLine] => [
      bought === null ? "Wargear" : "Vehicle",
      { kind: "datafax", key: `datafax-${line.rowId}`, line },
    ]),
    ...itemLines(catalogues, unit).map((line): [BlockLabel, BlockLine] => [
      groupOf(line.slot.viaOptionId),
      { kind: "item", key: `item-${line.key}`, line },
    ]),
    ...cardLines(catalogues, unit, price, army).map(
      (line): [BlockLabel, BlockLine] => [
        "Wargear",
        { kind: "card", key: `card-${line.key}`, line },
      ],
    ),
    ...vehicleCards.taken.map((line): [BlockLabel, BlockLine] => [
      "Vehicle",
      { kind: "vehicleCard", key: line.key, line },
    ]),
    ...rideLines(catalogues, list, unit, army, prices),
    ...mountBlockLines(catalogues, list, unit, price, army, prices),
    ...joinBlockLines(catalogues, list, unit, army),
    ...lootLine(catalogues, list, unit),
    ...(commander === unit.key
      ? [
          [
            "Special",
            { kind: "plain", key: "commander", label: "Commands the army." },
          ] satisfies [BlockLabel, BlockLine],
        ]
      : []),
  ];
  return BLOCK_LABELS.map((label) => ({
    label,
    lines: placed.filter(([at]) => at === label).map(([, line]) => line),
  })).filter((group) => group.lines.length > 0);
}
