import type { Catalogue } from "@/lib/catalogue";
import {
  SURCHARGE_ROUNDED_HALF_UP_LISTS,
  cardPoints,
  upgradeTarget,
  type ListPrice,
  type RowRef,
  type UnitPrice,
  type UnitTaken,
} from "@/lib/pricing";

export type TotalsBreach = {
  kind: "points_limit" | "band_max" | "band_min" | "no_ally_row";
  listId: number;
  governs: RowRef | null;
  allowed: number;
  taken: number;
  unitKeys: string[];
};

export type TotalsResult = {
  breaches: TotalsBreach[];
  unchecked: {
    kind: TotalsBreach["kind"];
    governs: RowRef | null;
    unitKeys: string[];
  }[];
};

export type TotalsContext = {
  hostListId: number;
  pointsLimit: number;
  variantId?: number | null;
  removed?: { total: number; bands: ReadonlyMap<number, number> };
};

// LB-110
const VETERAN_SERGEANT_ENTRIES: ReadonlySet<number> = new Set([9, 27]);

function veteranShares(
  catalogue: Catalogue,
  unit: UnitTaken,
  unitPrice: UnitPrice,
): Map<number, number> {
  const shares = new Map<number, number>();
  const add = (band: number, amount: number) =>
    shares.set(band, (shares.get(band) ?? 0) + amount);
  const upgrades = unit.options.flatMap((taken) => {
    const option = catalogue.unitOptions.find(
      (row) => row.id === taken.unitOptionId,
    );
    const target = option && upgradeTarget(catalogue, option.id);
    if (!option || !target || !VETERAN_SERGEANT_ENTRIES.has(target.id)) {
      return [];
    }
    const line = unitPrice.lines.find(
      (candidate) =>
        candidate.key === "upgrade" &&
        candidate.rows.some(
          (row) => row.table === "unit_options" && row.id === option.id,
        ) &&
        candidate.rows.some(
          (row) => row.table === "army_list_entries" && row.id === target.id,
        ),
    );
    return line ? [{ option, target, line }] : [];
  });
  const profiles = (upgrade: (typeof upgrades)[number]) => [
    upgrade.option.unit_profile_id,
    upgrade.option.to_unit_profile_id,
  ];
  for (const upgrade of upgrades) {
    add(upgrade.target.unit_category_id, upgrade.line.amount);
  }
  for (const taken of unit.items) {
    const item = catalogue.items.find((row) => row.id === taken.itemId);
    const via = catalogue.unitOptions.find(
      (row) => row.id === taken.viaOptionId,
    );
    const upgrade = upgrades.find(
      (candidate) =>
        via?.unit_id === candidate.target.unit_id ||
        (via?.unit_profile_id != null &&
          via.unit_profile_id === candidate.option.unit_profile_id) ||
        (taken.profileId !== undefined &&
          profiles(candidate).includes(taken.profileId)),
    );
    if (upgrade && item?.points != null) {
      add(upgrade.target.unit_category_id, item.points * taken.holders);
    }
  }
  for (const taken of unit.wargearCards ?? []) {
    const upgrade = upgrades.find((candidate) =>
      profiles(candidate).includes(taken.profileId),
    );
    const points = cardPoints(catalogue, taken.cardId);
    if (upgrade && typeof points === "number") {
      add(upgrade.target.unit_category_id, points * (taken.holders ?? 1));
    }
  }
  return shares;
}

const variantOf = (catalogue: Catalogue, variantId?: number | null) =>
  catalogue.requirements.find(
    (row) => row.kind === "army_variant" && row.id === variantId,
  )?.id ?? null;

export type BandLimit = { kind: "min" | "max"; points: number };

// LB-290 · Later (7)
export function bandLimit(
  catalogue: Catalogue,
  bandId: number,
  pointsLimit: number,
  variantId: number | null = null,
): BandLimit | null {
  const band = catalogue.bands.find((row) => row.id === bandId);
  if (!band || variantOf(catalogue, variantId) !== null) {
    return null;
  }
  const percent = band.max_percent ?? band.min_percent ?? null;
  return percent === null
    ? null
    : {
        kind: percent === band.max_percent ? "max" : "min",
        points: (pointsLimit * percent) / 100,
      };
}

export function bandShares(
  catalogue: Catalogue,
  units: UnitTaken[],
  price: ListPrice,
  variantId: number | null = null,
): Map<string, Map<number | undefined, number>> {
  const hostListId = catalogue.list.id;
  const prices = new Map(
    price.units.map((unitPrice) => [unitPrice.unitKey, unitPrice]),
  );
  const entries = new Map(catalogue.entries.map((entry) => [entry.id, entry]));
  const unitTypes = new Map(
    catalogue.units.map((catalogueUnit) => [
      catalogueUnit.id,
      catalogueUnit.unit_type_id,
    ]),
  );
  const byKey = new Map(units.map((unit) => [unit.key, unit]));
  const reassignments = catalogue.requirements.filter(
    (row) =>
      row.kind === "band_reassignment" &&
      (row.mode === "rider" || row.mode === "carried") &&
      (row.variant_id === null ||
        (row.variant_id === variantId) === row.under_variant),
  );

  // b.11, LB-60, LB-63, LB-64: a unit of another list counts in the host's Support band only, or in none.
  const support = catalogue.bands.find(
    (band) => band.category === "Support",
  )?.id;

  // A14, A15, LB-65, LB-91: a mount's or a transport's points join its character's band.
  const bandOf = (unit: UnitTaken) => {
    if (unit.listId !== hostListId) {
      return support;
    }
    const own = entries.get(unit.entryId)?.unit_category_id;
    const linkedKey = unit.mountFor ?? unit.transportFor;
    const mode = unit.mountFor !== undefined ? "rider" : "carried";
    const rider = linkedKey === undefined ? undefined : byKey.get(linkedKey);
    const riderEntry =
      rider?.listId === hostListId ? entries.get(rider.entryId) : undefined;
    if (!riderEntry || unitTypes.get(riderEntry.unit_id) !== 1) {
      return own;
    }
    const target = riderEntry.unit_category_id;
    return reassignments.some(
      (row) =>
        row.mode === mode &&
        row.target_category_id === target &&
        (row.entry_id === unit.entryId || row.unit_category_id === own),
    )
      ? target
      : own;
  };

  // LB-110, LB-111: a unit's points go to the bands in shares.
  const shares = new Map<string, Map<number | undefined, number>>();
  for (const unit of units) {
    const unitPrice = prices.get(unit.key);
    const total = unitPrice?.total ?? 0;
    const own = bandOf(unit);
    const parts = new Map<number | undefined, number>();
    let moved = 0;
    const move = (band: number | undefined, amount: number) => {
      parts.set(band, (parts.get(band) ?? 0) + amount);
      moved += amount;
    };
    if (unitPrice && unit.listId === hostListId) {
      for (const [band, amount] of veteranShares(catalogue, unit, unitPrice)) {
        move(band, amount);
      }
      const leaders = units.filter(
        (candidate) =>
          candidate.attachedTo?.unitKey === unit.key &&
          candidate.attachedTo.mode === "leads",
      );
      const rounded = SURCHARGE_ROUNDED_HALF_UP_LISTS.has(catalogue.list.id);
      for (const line of unitPrice.lines) {
        if (line.key !== "surcharge") {
          continue;
        }
        for (const leader of leaders) {
          const band = bandOf(leader);
          if (band !== own) {
            const raw = line.quantity * (prices.get(leader.key)?.total ?? 0);
            move(band, rounded ? Math.round(raw) : raw);
          }
        }
      }
    }
    parts.set(own, (parts.get(own) ?? 0) + total - moved);
    shares.set(unit.key, parts);
  }
  return shares;
}

export function checkTotals(
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  price: ListPrice,
  context: TotalsContext,
): TotalsResult {
  const result: TotalsResult = { breaches: [], unchecked: [] };
  const prices = new Map(
    price.units.map((unitPrice) => [unitPrice.unitKey, unitPrice]),
  );
  const incomplete = (feeding: UnitTaken[]) =>
    feeding
      .filter((unit) => prices.get(unit.key)?.complete !== true)
      .map((unit) => unit.key);

  const decide = (
    kind: TotalsBreach["kind"],
    governs: RowRef | null,
    feeding: UnitTaken[],
    taken: number,
    percent: number,
    breached: boolean,
    decided: boolean,
  ) => {
    const unitKeys = feeding.map((unit) => unit.key);
    if (!decided) {
      result.unchecked.push({ kind, governs, unitKeys: incomplete(feeding) });
      return;
    }
    if (breached) {
      result.breaches.push({
        kind,
        listId: context.hostListId,
        governs,
        allowed: (context.pointsLimit * percent) / 100,
        taken,
        unitKeys,
      });
    }
  };

  const total = price.total + (context.removed?.total ?? 0);
  decide(
    "points_limit",
    null,
    units,
    total,
    100,
    total > context.pointsLimit,
    total > context.pointsLimit ||
      (price.complete && incomplete(units).length === 0),
  );

  // LB-18, LB-60
  const finish = () => {
    for (const unit of units) {
      if (unit.listId !== context.hostListId && unit.allyId == null) {
        result.breaches.push({
          kind: "no_ally_row",
          listId: context.hostListId,
          governs: { table: "army_lists", id: unit.listId },
          allowed: 0,
          taken: 1,
          unitKeys: [unit.key],
        });
      }
    }
    return result;
  };

  const catalogue = catalogues.get(context.hostListId);
  if (!catalogue) {
    return finish();
  }

  const variantId = variantOf(catalogue, context.variantId);
  if (variantId !== null) {
    return finish();
  }

  const shares = bandShares(catalogue, units, price, variantId);
  const sum = (feeding: UnitTaken[], band: number) =>
    feeding.reduce(
      (total, unit) => total + (shares.get(unit.key)?.get(band) ?? 0),
      0,
    );

  const bands = [...catalogue.bands].sort((a, b) => a.position - b.position);

  for (const band of bands) {
    if (band.max_percent === null && band.min_percent === null) {
      continue;
    }
    const governs: RowRef = { table: "unit_categories", id: band.id };
    const feeding = units.filter((unit) => shares.get(unit.key)?.has(band.id));
    const taken =
      sum(feeding, band.id) + (context.removed?.bands.get(band.id) ?? 0);
    const decided = incomplete(feeding).length === 0;
    if (band.max_percent !== null) {
      decide(
        "band_max",
        governs,
        feeding,
        taken,
        band.max_percent,
        taken * 100 > context.pointsLimit * band.max_percent,
        decided || taken * 100 > context.pointsLimit * band.max_percent,
      );
    }
    if (band.min_percent !== null) {
      decide(
        "band_min",
        governs,
        feeding,
        taken,
        band.min_percent,
        taken * 100 < context.pointsLimit * band.min_percent,
        decided,
      );
    }
  }

  return finish();
}
