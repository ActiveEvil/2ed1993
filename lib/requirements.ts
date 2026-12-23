import type { Catalogue } from "@/lib/catalogue";
import { type RowRef, type UnitTaken, upgradeTarget } from "@/lib/pricing";

type Requirement = Catalogue["requirements"][number];

export type RequirementBreach = {
  kind:
    | "attachment_missing"
    | "attachment_not_allowed"
    | "leads_twice"
    | "subordinate_without_leader"
    | "attachment_over_count"
    | "bodyguard_short"
    | "required_unit_missing"
    | "commander_missing"
    | "commander_not_allowed"
    | "mount_for_unknown"
    | "mount_without_rider"
    | "mount_other_list"
    | "mount_not_allowed"
    | "mount_option_missing"
    | "mount_count"
    | "mount_missing"
    | "mount_weapon_over"
    | "leader_on_foot"
    | "transport_for_unknown"
    | "transport_other_list"
    | "transport_not_allowed"
    | "transport_option_missing"
    | "transport_missing";
  listId: number;
  rows: RowRef[];
  unitKeys: string[];
  allowed?: number;
  taken?: number;
};

export type RequirementContext = {
  hostListId: number;
  variantId?: number | null;
  commanderUnitKey?: string | null;
  includeWhiteDwarf?: boolean;
};

type Attachment = {
  unit: UnitTaken;
  target: UnitTaken;
  mode: NonNullable<UnitTaken["attachedTo"]>["mode"];
  rows: Requirement[];
};

type Leader = { unitKey: string; count: number; rows: Requirement[] };

const KIND_ORDER: RequirementBreach["kind"][] = [
  "attachment_missing",
  "attachment_not_allowed",
  "leads_twice",
  "subordinate_without_leader",
  "attachment_over_count",
  "bodyguard_short",
  "required_unit_missing",
  "commander_missing",
  "commander_not_allowed",
  "mount_for_unknown",
  "mount_without_rider",
  "mount_other_list",
  "mount_not_allowed",
  "mount_option_missing",
  "mount_count",
  "mount_missing",
  "mount_weapon_over",
  "leader_on_foot",
  "transport_for_unknown",
  "transport_other_list",
  "transport_not_allowed",
  "transport_option_missing",
  "transport_missing",
];

const CHARACTER_TYPE = 1;

const VEHICLE_TYPE = 3;

const BIKE_MOTIVE_TYPE = 3;

const SPACE_MARINES_FACTION = 2;

const refs = (rows: Requirement[]): RowRef[] =>
  [...new Set(rows.map((row) => row.id))]
    .sort((a, b) => a - b)
    .map((id) => ({ table: "army_list_requirements", id }));

const distinct = (values: string[]) => [...new Set(values)];

const sum = (values: number[]) =>
  values.reduce((total, value) => total + value, 0);

const byVariant = (
  row: Requirement,
  host: boolean,
  variantId: number | null | undefined,
) =>
  row.variant_id === null ||
  (host
    ? (variantId === row.variant_id) === row.under_variant
    : !row.under_variant);

const attachmentRows = (
  catalogue: Catalogue,
  entryId: number,
  listId: number,
  context: RequirementContext,
) =>
  catalogue.requirements.filter(
    (row) =>
      row.kind === "attachment" &&
      row.entry_id === entryId &&
      byVariant(row, listId === context.hostListId, context.variantId),
  );

// XL-13
const applyingRows = (
  catalogue: Catalogue,
  unit: UnitTaken,
  context: RequirementContext,
) =>
  attachmentRows(catalogue, unit.entryId, unit.listId, context).filter(
    (row) =>
      row.subject_profile_id === null || row.subject_profile_id === unit.grade,
  );

const inSet = (catalogue: Catalogue, setId: number | null, entryId: number) =>
  setId !== null &&
  catalogue.allowanceSetEntries.some(
    (member) =>
      member.set_id === setId && member.army_list_entry_id === entryId,
  );

const reaches = (catalogue: Catalogue, row: Requirement, entryId: number) =>
  row.target_entry_id === entryId ||
  inSet(catalogue, row.target_set_id, entryId);

// LB-269: a leader with no battle pack chosen stands with the first
export const leadsHalf = (unit: UnitTaken | undefined): "a" | "b" =>
  unit?.attachedTo?.half ?? "a";

// BF-41
const upgradeLeaders = (
  catalogue: Catalogue,
  unit: UnitTaken,
  context: RequirementContext,
): Leader[] => {
  const entry = catalogue.entries.find((row) => row.id === unit.entryId);
  return unit.options.flatMap((option) => {
    const unitOption = catalogue.unitOptions.find(
      (row) => row.id === option.unitOptionId,
    );
    const leader = upgradeTarget(catalogue, option.unitOptionId);
    if (!entry || !leader || unitOption?.unit_id !== entry.unit_id) {
      return [];
    }
    const rows = attachmentRows(
      catalogue,
      leader.id,
      unit.listId,
      context,
    ).filter(
      (row) =>
        row.mode === "leads" &&
        row.subject_profile_id === null &&
        reaches(catalogue, row, unit.entryId),
    );
    return rows.length > 0
      ? [{ unitKey: unit.key, count: option.models ?? 1, rows }]
      : [];
  });
};

const byEntry = (attachments: Attachment[]) => {
  const groups = new Map<number, Attachment[]>();
  for (const attachment of attachments) {
    const entryId = attachment.unit.entryId;
    groups.set(entryId, [...(groups.get(entryId) ?? []), attachment]);
  }
  return [...groups];
};

const checkTarget = (
  catalogue: Catalogue,
  target: UnitTaken,
  attached: Attachment[],
  context: RequirementContext,
): RequirementBreach[] => {
  const breaches: RequirementBreach[] = [];
  const listId = target.listId;
  const withMode = (mode: Attachment["mode"]) =>
    attached.filter((attachment) => attachment.mode === mode);

  // BF-32
  const leaders: Leader[] = [
    ...withMode("leads").map((attachment) => ({
      unitKey: attachment.unit.key,
      count: 1,
      rows: attachment.rows,
    })),
    ...upgradeLeaders(catalogue, target, context),
  ];
  const led = sum(leaders.map((leader) => leader.count));
  // LB-271
  const packs = target.split
    ? (["a", "b"] as const).map((half) =>
        leaders.filter(
          (leader) =>
            leader.unitKey === target.key ||
            leadsHalf(
              attached.find((each) => each.unit.key === leader.unitKey)?.unit,
            ) === half,
        ),
      )
    : [leaders];
  for (const pack of packs) {
    const taken = sum(pack.map((leader) => leader.count));
    if (taken > 1) {
      breaches.push({
        kind: "leads_twice",
        listId,
        rows: refs(pack.flatMap((leader) => leader.rows)),
        unitKeys: distinct([
          target.key,
          ...pack.map((leader) => leader.unitKey),
        ]),
        allowed: 1,
        taken,
      });
    }
  }

  // LB-68
  for (const attachment of withMode("must")) {
    const leads = applyingRows(catalogue, attachment.unit, context).filter(
      (row) => row.mode === "leads" && reaches(catalogue, row, target.entryId),
    );
    if (leads.length > 0 && led === 0) {
      breaches.push({
        kind: "subordinate_without_leader",
        listId,
        rows: refs([...attachment.rows, ...leads]),
        unitKeys: [attachment.unit.key, target.key],
      });
    }
  }

  // LB-69
  for (const [entryId, group] of byEntry(withMode("must"))) {
    const rows = attachmentRows(catalogue, entryId, listId, context).filter(
      (row) =>
        row.mode === "must" &&
        row.count !== null &&
        reaches(catalogue, row, target.entryId),
    );
    const allowed = Math.min(...rows.map((row) => Number(row.count)));
    if (rows.length > 0 && group.length > allowed) {
      breaches.push({
        kind: "attachment_over_count",
        listId,
        rows: refs(rows),
        unitKeys: [target.key, ...group.map((item) => item.unit.key)],
        allowed,
        taken: group.length,
      });
    }
  }

  // A25
  for (const [entryId, group] of byEntry(withMode("may"))) {
    const rows = attachmentRows(catalogue, entryId, listId, context).filter(
      (row) =>
        row.mode === "may" &&
        row.count !== null &&
        reaches(catalogue, row, target.entryId),
    );
    const allowed = Math.max(...rows.map((row) => Number(row.count)));
    if (rows.length > 0 && group.length < allowed) {
      breaches.push({
        kind: "bodyguard_short",
        listId,
        rows: refs(rows),
        unitKeys: [target.key, ...group.map((item) => item.unit.key)],
        allowed,
        taken: group.length,
      });
    }
  }

  return breaches;
};

const subjectUnits = (
  catalogue: Catalogue,
  row: Requirement,
  units: UnitTaken[],
) =>
  units.filter(
    (unit) =>
      unit.entryId === row.entry_id ||
      inSet(catalogue, row.set_id, unit.entryId) ||
      unit.options.some((option) => option.unitOptionId === row.unit_option_id),
  );

// A6
const carriesSquad = (
  catalogue: Catalogue,
  unit: UnitTaken,
  byKey: ReadonlyMap<string, UnitTaken>,
) => {
  const squad =
    unit.transportFor === undefined ? undefined : byKey.get(unit.transportFor);
  return (
    squad !== undefined &&
    catalogue.requirements.some(
      (row) =>
        row.kind === "transport" &&
        row.mode === "squads" &&
        row.entry_id === unit.entryId &&
        row.target_entry_id === squad.entryId,
    )
  );
};

// LB-66, LB-71
const checkRequiredUnits = (
  catalogue: Catalogue,
  units: UnitTaken[],
  byKey: ReadonlyMap<string, UnitTaken>,
  context: RequirementContext,
): RequirementBreach[] => {
  const hostUnits = units.filter((unit) => unit.listId === context.hostListId);
  return catalogue.requirements
    .filter(
      (row) =>
        row.kind === "requires_unit" && byVariant(row, true, context.variantId),
    )
    .sort((a, b) => a.id - b.id)
    .flatMap((row): RequirementBreach[] => {
      const subjects = subjectUnits(catalogue, row, hostUnits).filter(
        (unit) =>
          row.mode !== "unless_transporting" ||
          !carriesSquad(catalogue, unit, byKey),
      );
      const present = hostUnits.some((unit) =>
        reaches(catalogue, row, unit.entryId),
      );
      return subjects.length > 0 && !present
        ? [
            {
              kind: "required_unit_missing",
              listId: context.hostListId,
              rows: refs([row]),
              unitKeys: subjects.map((unit) => unit.key),
            },
          ]
        : [];
    });
};

const upgradeEntryIds = (catalogue: Catalogue, unit: UnitTaken) =>
  unit.options.flatMap((option) => {
    const entry = upgradeTarget(catalogue, option.unitOptionId);
    return entry ? [entry.id] : [];
  });

type Profile = Catalogue["units"][number]["unit_profiles"][number];

type Candidate = { unit: UnitTaken; leadership: number };

const leadershipOf = (profile: Profile) => {
  const value = Number(profile.ld);
  return Number.isFinite(value) ? value : 0;
};

// LB-288
const commandingModels = (
  catalogue: Catalogue,
  unit: UnitTaken,
  named: boolean,
): Profile[] => {
  const entry = catalogue.entries.find((row) => row.id === unit.entryId);
  const own = catalogue.units.find((row) => row.id === entry?.unit_id);
  const alternative =
    own?.unit_profiles.find((profile) => profile.id === unit.grade)
      ?.alternative ?? 0;
  const fielded =
    own && (named || own.unit_type_id === CHARACTER_TYPE)
      ? own.unit_profiles.filter(
          (profile) =>
            profile.models_min === 1 &&
            profile.models_max === 1 &&
            (profile.alternative === alternative || profile.alternative < 0),
        )
      : [];
  const upgraded = unit.options.flatMap((option) => {
    const target = upgradeTarget(catalogue, option.unitOptionId);
    const character = catalogue.units.find(
      (row) =>
        row.id === target?.unit_id && row.unit_type_id === CHARACTER_TYPE,
    );
    const profileId = catalogue.unitOptions.find(
      (row) => row.id === option.unitOptionId,
    )?.to_unit_profile_id;
    return (
      character?.unit_profiles.filter((profile) => profile.id === profileId) ??
      []
    );
  });
  return [...fielded, ...upgraded];
};

// LB-122 · Later
export function commanderRating(
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  commanderKey: string | null,
): number | null {
  const unit = units.find((each) => each.key === commanderKey);
  const catalogue = unit && catalogues.get(unit.listId);
  if (!unit || !catalogue) {
    return null;
  }
  return (
    commandingModels(catalogue, unit, true).find(
      (profile) => typeof profile.strategy_rating === "number",
    )?.strategy_rating ?? null
  );
}

const highest = (candidates: Candidate[]) => {
  const top = Math.max(...candidates.map((candidate) => candidate.leadership));
  return candidates.filter((candidate) => candidate.leadership === top);
};

const contingent = (
  catalogue: Catalogue,
  units: UnitTaken[],
  context: RequirementContext,
  host: boolean,
): { candidates: Candidate[]; rows: Requirement[] } => {
  const candidate = (unit: UnitTaken, named: boolean): Candidate => ({
    unit,
    leadership: Math.max(
      0,
      ...commandingModels(catalogue, unit, named).map(leadershipOf),
    ),
  });
  const held = catalogue.requirements
    .filter(
      (row) =>
        row.kind === "commander" && byVariant(row, host, context.variantId),
    )
    .map((row) => ({
      row,
      rank: Number(row.count),
      holders: units.filter(
        (unit) =>
          unit.entryId === row.entry_id ||
          (row.entry_id !== null &&
            upgradeEntryIds(catalogue, unit).includes(row.entry_id)),
      ),
    }))
    .filter((item) => item.holders.length > 0);

  // LB-76 · Later
  const lifted =
    host &&
    context.includeWhiteDwarf === true &&
    (catalogue.list.faction_id === SPACE_MARINES_FACTION ||
      catalogue.list.factions?.parent_faction_id === SPACE_MARINES_FACTION);
  const binding = lifted
    ? held.filter((item) => item.row.mode === "must" && item.rank > 0)
    : held;

  // LB-286 · Later
  if (binding.length === 0) {
    return {
      candidates: highest(
        units
          .filter((unit) => commandingModels(catalogue, unit, false).length > 0)
          .map((unit) => candidate(unit, false)),
      ),
      rows: held.map((item) => item.row),
    };
  }

  // LB-19
  const opening: typeof binding = [];
  const ranks = [...new Set(binding.map((item) => item.rank))].sort(
    (a, b) => b - a,
  );
  for (const rank of ranks) {
    const atRank = binding.filter((item) => item.rank === rank);
    const must = atRank.filter((item) => item.row.mode === "must");
    opening.push(...(must.length > 0 ? must : atRank));
    if (must.length > 0) {
      break;
    }
  }
  return {
    candidates: units
      .filter((unit) => opening.some((item) => item.holders.includes(unit)))
      .map((unit) => candidate(unit, true)),
    rows: opening.map((item) => item.row),
  };
};

// LB-286
export function commandOffer(
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  context: RequirementContext,
): { nominees: UnitTaken[]; rows: Requirement[] } {
  const listIds = [
    context.hostListId,
    ...units.map((unit) => unit.listId),
  ].filter((id, index, all) => all.indexOf(id) === index);
  const parts = listIds.flatMap((listId) => {
    const catalogue = catalogues.get(listId);
    return catalogue
      ? [
          {
            listId,
            ...contingent(
              catalogue,
              units.filter((unit) => unit.listId === listId),
              context,
              listId === context.hostListId,
            ),
          },
        ]
      : [];
  });
  const leading = parts.filter((part) => part.candidates.length > 0);
  const pooled = leading.flatMap((part) => part.candidates);
  const kept = leading.length > 1 ? highest(pooled) : pooled;
  return {
    nominees: units.filter((unit) =>
      kept.some((candidate) => candidate.unit === unit),
    ),
    rows: parts.find((part) => part.listId === context.hostListId)?.rows ?? [],
  };
}

const checkCommander = (
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  context: RequirementContext,
): RequirementBreach[] => {
  const { nominees, rows } = commandOffer(catalogues, units, context);

  // BF-57
  if (nominees.length === 0) {
    return [];
  }
  const unitKeys = nominees.map((unit) => unit.key);
  const nominated = units.find((unit) => unit.key === context.commanderUnitKey);
  const breach = { listId: context.hostListId, rows: refs(rows) };
  if (!nominated) {
    return [{ kind: "commander_missing", ...breach, unitKeys }];
  }
  return nominees.includes(nominated)
    ? []
    : [
        {
          kind: "commander_not_allowed",
          ...breach,
          unitKeys: distinct([nominated.key, ...unitKeys]),
        },
      ];
};

const entryRef = (id: number): RowRef => ({ table: "army_list_entries", id });

const optionRef = (id: number): RowRef => ({ table: "unit_options", id });

const entryOf = (catalogues: ReadonlyMap<number, Catalogue>, unit: UnitTaken) =>
  catalogues.get(unit.listId)?.entries.find((row) => row.id === unit.entryId);

const isMount = (catalogues: ReadonlyMap<number, Catalogue>, unit: UnitTaken) =>
  Boolean(entryOf(catalogues, unit)?.mount_scope);

const entryType = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => {
  const entry = entryOf(catalogues, unit);
  return catalogues
    .get(unit.listId)
    ?.units.find((row) => row.id === entry?.unit_id)?.unit_type_id;
};

export const isCharacterEntry = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => entryType(catalogues, unit) === CHARACTER_TYPE;

const isVehicleEntry = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => entryType(catalogues, unit) === VEHICLE_TYPE;

const isBike = (catalogue: Catalogue, entryId: number | null) => {
  const entry = catalogue.entries.find((row) => row.id === entryId);
  return catalogue.units.some(
    (row) =>
      row.id === entry?.unit_id &&
      row.datafaxes?.motive_type_id === BIKE_MOTIVE_TYPE,
  );
};

const mountCount = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => {
  const entry = entryOf(catalogues, unit);
  const hasDatafax = catalogues
    .get(unit.listId)
    ?.units.some((row) => row.id === entry?.unit_id && row.datafaxes !== null);
  return hasDatafax ? (unit.vehicles ?? 1) : sum(Object.values(unit.models));
};

export const mountOption = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  if (
    !catalogue ||
    !entry ||
    catalogue.requirements.some(
      (row) => row.kind === "transport" && reaches(catalogue, row, entry.id),
    )
  ) {
    return undefined;
  }
  return catalogue.unitOptions.find(
    (row) =>
      row.unit_id === entry.unit_id &&
      row.whole_unit &&
      row.option_group === "support",
  );
};

const mountNotAllowed = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
  rider: UnitTaken,
  looted: boolean,
  host: Catalogue | undefined,
): RowRef[] | undefined => {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  if (!catalogue || !entry?.mount_scope) {
    return [entryRef(unit.entryId)];
  }
  // LB-107
  if (isVehicleEntry(catalogues, rider)) {
    return [entryRef(unit.entryId)];
  }
  if (looted) {
    if (!host || !isBike(catalogue, entry.id)) {
      return undefined;
    }
    const bikeRows = host.requirements.filter(
      (row) => row.kind === "mount" && isBike(host, row.entry_id),
    );
    return bikeRows.some((row) => reaches(host, row, rider.entryId))
      ? undefined
      : refs(bikeRows);
  }
  const character = isCharacterEntry(catalogues, rider);
  const side = character ? "characters" : "squads";
  if (entry.mount_scope === (character ? "squads" : "characters")) {
    return [entryRef(unit.entryId)];
  }
  const sideRows = catalogue.requirements.filter(
    (row) =>
      row.kind === "mount" && row.entry_id === entry.id && row.mode === side,
  );
  if (
    sideRows.length > 0 &&
    !sideRows.some((row) => reaches(catalogue, row, rider.entryId))
  ) {
    return refs(sideRows);
  }
  if (character) {
    const bandRows = catalogue.requirements.filter(
      (row) =>
        row.kind === "band_reassignment" &&
        row.mode === "rider" &&
        (row.entry_id === entry.id ||
          (row.unit_category_id !== null &&
            row.unit_category_id === entry.unit_category_id)),
    );
    const band = entryOf(catalogues, rider)?.unit_category_id;
    if (!bandRows.some((row) => row.target_category_id === band)) {
      return bandRows.length > 0 ? refs(bandRows) : [entryRef(unit.entryId)];
    }
  }
  return undefined;
};

// LB-78 to LB-88, LB-100 to LB-106
const checkMount = (
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  byKey: ReadonlyMap<string, UnitTaken>,
  context: RequirementContext,
): RequirementBreach[] => {
  const host = catalogues.get(context.hostListId);
  const squadOption = (unit: UnitTaken) => {
    const option = mountOption(catalogues, unit);
    return {
      option,
      pick: unit.options.find((taken) => taken.unitOptionId === option?.id),
    };
  };
  const linked = units.filter(
    (unit) => unit.mountFor !== undefined || isMount(catalogues, unit),
  );
  const optional = units.filter((unit) => {
    const { option, pick } = squadOption(unit);
    return !isCharacterEntry(catalogues, unit) && option?.optional && pick;
  });
  if (linked.length === 0 && optional.length === 0) {
    return [];
  }

  const breaches: RequirementBreach[] = [];
  const refused = new Set<string>();
  for (const unit of linked) {
    const entry = entryOf(catalogues, unit);
    const rider =
      unit.mountFor === undefined ? undefined : byKey.get(unit.mountFor);
    if (unit.mountFor !== undefined && !rider) {
      breaches.push({
        kind: "mount_for_unknown",
        listId: unit.listId,
        rows: [],
        unitKeys: [unit.key],
      });
      continue;
    }
    if (!rider) {
      if (entry?.requires_rider) {
        breaches.push({
          kind: "mount_without_rider",
          listId: unit.listId,
          rows: [entryRef(unit.entryId)],
          unitKeys: [unit.key],
        });
      }
      continue;
    }
    const looted =
      host?.allies.some(
        (ally) => ally.id === unit.allyId && ally.mode === "looted",
      ) ?? false;
    if (
      rider.listId !== unit.listId &&
      !(looted && rider.listId === context.hostListId)
    ) {
      breaches.push({
        kind: "mount_other_list",
        listId: unit.listId,
        rows: [],
        unitKeys: [unit.key, rider.key],
      });
      refused.add(unit.key);
      continue;
    }
    const rows = mountNotAllowed(catalogues, unit, rider, looted, host);
    if (rows) {
      breaches.push({
        kind: "mount_not_allowed",
        listId: unit.listId,
        rows,
        unitKeys: [unit.key, rider.key],
      });
      refused.add(unit.key);
    }
  }

  // LB-108
  for (const rider of units) {
    const catalogue = catalogues.get(rider.listId);
    const mounts = units.filter(
      (unit) => unit.mountFor === rider.key && !refused.has(unit.key),
    );
    if (!catalogue) {
      continue;
    }
    const count = sum(mounts.map((mount) => mountCount(catalogues, mount)));
    const breach = {
      listId: rider.listId,
      unitKeys: [rider.key, ...mounts.map((mount) => mount.key)],
    };
    if (isCharacterEntry(catalogues, rider)) {
      if (count > 1) {
        breaches.push({
          kind: "mount_count",
          ...breach,
          rows: [],
          allowed: 1,
          taken: count,
        });
      }
      continue;
    }
    const { option, pick } = squadOption(rider);
    const optionRows = option ? [optionRef(option.id)] : [];
    if (mounts.length > 0 && !pick) {
      breaches.push({
        kind: "mount_option_missing",
        ...breach,
        rows: optionRows,
      });
    }
    if (mounts.length > 0) {
      const halved =
        option?.per_half &&
        rider.split &&
        (pick?.half === "a" || pick?.half === "b");
      const models = sum(Object.values(rider.models)) / (halved ? 2 : 1);
      if (count !== models) {
        breaches.push({
          kind: "mount_count",
          ...breach,
          rows: optionRows,
          allowed: models,
          taken: count,
        });
      }
    }
    if (mounts.length === 0 && option?.optional && pick) {
      breaches.push({ kind: "mount_missing", ...breach, rows: optionRows });
    }
    for (const row of catalogue.requirements.filter(
      (item) =>
        item.kind === "mount" &&
        item.mode === "squads" &&
        item.target_datafax_weapon_id !== null &&
        item.count !== null &&
        item.target_entry_id === rider.entryId,
    )) {
      const carriers = mounts.filter((mount) => mount.entryId === row.entry_id);
      const allowed = Math.floor(
        sum(carriers.map((mount) => mountCount(catalogues, mount))) /
          Number(row.count),
      );
      const picked = sum(
        carriers.flatMap((mount) =>
          mount.datafaxWeapons
            .filter((item) => item.rowId === row.target_datafax_weapon_id)
            .map((item) => item.vehicles ?? mountCount(catalogues, mount)),
        ),
      );
      if (picked > allowed) {
        breaches.push({
          kind: "mount_weapon_over",
          ...breach,
          rows: refs([row]),
          allowed,
          taken: picked,
        });
      }
    }
  }
  return breaches;
};

// LB-274
const checkLeaderMounts = (
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  byKey: ReadonlyMap<string, UnitTaken>,
): RequirementBreach[] =>
  units.flatMap((unit): RequirementBreach[] => {
    const tie = unit.attachedTo;
    const target = tie?.mode === "leads" ? byKey.get(tie.unitKey) : undefined;
    const catalogue = catalogues.get(unit.listId);
    if (!target || !catalogue || target.listId !== unit.listId) {
      return [];
    }
    const rows = catalogue.requirements.filter(
      (row) =>
        row.kind === "unit_composition" &&
        row.mode === "mounted_with" &&
        row.entry_id === unit.entryId &&
        reaches(catalogue, row, target.entryId),
    );
    const option = mountOption(catalogues, target);
    const pick = target.options.find(
      (taken) => taken.unitOptionId === option?.id,
    );
    if (rows.length === 0 || !option || !pick) {
      return [];
    }
    const halved =
      option.per_half &&
      target.split &&
      (pick.half === "a" || pick.half === "b");
    if (
      (halved && pick.half !== leadsHalf(unit)) ||
      units.some((each) => each.mountFor === unit.key)
    ) {
      return [];
    }
    return [
      {
        kind: "leader_on_foot",
        listId: unit.listId,
        rows: refs(rows),
        unitKeys: [unit.key, target.key],
      },
    ];
  });

export const transportOption = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
) => {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  if (
    !catalogue ||
    !entry ||
    !catalogue.requirements.some(
      (row) => row.kind === "transport" && reaches(catalogue, row, entry.id),
    )
  ) {
    return undefined;
  }
  return catalogue.unitOptions.find(
    (row) =>
      row.unit_id === entry.unit_id &&
      row.whole_unit &&
      row.option_group === "support",
  );
};

const transportNotAllowed = (
  catalogues: ReadonlyMap<number, Catalogue>,
  unit: UnitTaken,
  carried: UnitTaken,
): RowRef[] | undefined => {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  if (!catalogue || !entry?.transport_scope) {
    return [entryRef(unit.entryId)];
  }
  // LB-107
  if (isVehicleEntry(catalogues, carried)) {
    return [entryRef(unit.entryId)];
  }
  const character = isCharacterEntry(catalogues, carried);
  if (entry.transport_scope === (character ? "squads" : "characters")) {
    return [entryRef(unit.entryId)];
  }
  if (character) {
    const carriedRows = catalogue.requirements.filter(
      (row) =>
        row.kind === "band_reassignment" &&
        row.mode === "carried" &&
        (row.entry_id === entry.id ||
          (row.unit_category_id !== null &&
            row.unit_category_id === entry.unit_category_id)),
    );
    const band = entryOf(catalogues, carried)?.unit_category_id;
    return carriedRows.some((row) => row.target_category_id === band)
      ? undefined
      : carriedRows.length > 0
        ? refs(carriedRows)
        : [entryRef(unit.entryId)];
  }
  const squadRows = catalogue.requirements.filter(
    (row) =>
      row.kind === "transport" &&
      row.entry_id === entry.id &&
      row.mode === "squads",
  );
  return squadRows.some((row) => reaches(catalogue, row, carried.entryId))
    ? undefined
    : squadRows.length > 0
      ? refs(squadRows)
      : [entryRef(unit.entryId)];
};

// LB-78 to LB-80, LB-84, LB-86 to LB-88, LB-91, LB-100 to LB-105
const checkTransport = (
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  byKey: ReadonlyMap<string, UnitTaken>,
  context: RequirementContext,
): RequirementBreach[] => {
  const host = catalogues.get(context.hostListId);
  const taken = (unit: UnitTaken) => {
    const option = transportOption(catalogues, unit);
    return {
      option,
      pick: unit.options.some((item) => item.unitOptionId === option?.id),
    };
  };
  const linked = units.filter((unit) => unit.transportFor !== undefined);
  const optional = units.filter((unit) => {
    const { option, pick } = taken(unit);
    return !isCharacterEntry(catalogues, unit) && option?.optional && pick;
  });
  if (linked.length === 0 && optional.length === 0) {
    return [];
  }

  const breaches: RequirementBreach[] = [];
  const refused = new Set<string>();
  for (const unit of linked) {
    const carried =
      unit.transportFor === undefined
        ? undefined
        : byKey.get(unit.transportFor);
    if (!carried) {
      breaches.push({
        kind: "transport_for_unknown",
        listId: unit.listId,
        rows: [],
        unitKeys: [unit.key],
      });
      continue;
    }
    const unitKeys = [unit.key, carried.key];
    const ally = host?.allies.find(
      (item) => item.id === unit.allyId && item.mode === "looted",
    );
    if (ally) {
      breaches.push({
        kind: "transport_not_allowed",
        listId: unit.listId,
        rows: [{ table: "army_list_allies", id: ally.id }],
        unitKeys,
      });
      refused.add(unit.key);
      continue;
    }
    if (carried.listId !== unit.listId) {
      breaches.push({
        kind: "transport_other_list",
        listId: unit.listId,
        rows: [],
        unitKeys,
      });
      refused.add(unit.key);
      continue;
    }
    const rows = transportNotAllowed(catalogues, unit, carried);
    if (rows) {
      breaches.push({
        kind: "transport_not_allowed",
        listId: unit.listId,
        rows,
        unitKeys,
      });
      refused.add(unit.key);
    }
  }

  // LB-108
  for (const squad of units) {
    if (isCharacterEntry(catalogues, squad)) {
      continue;
    }
    const transports = units.filter(
      (unit) => unit.transportFor === squad.key && !refused.has(unit.key),
    );
    const { option, pick } = taken(squad);
    const optionRows = option ? [optionRef(option.id)] : [];
    const breach = {
      listId: squad.listId,
      unitKeys: [squad.key, ...transports.map((unit) => unit.key)],
    };
    if (transports.length > 0 && !pick) {
      breaches.push({
        kind: "transport_option_missing",
        ...breach,
        rows: optionRows,
      });
    }
    if (transports.length === 0 && option?.optional && pick) {
      breaches.push({ kind: "transport_missing", ...breach, rows: optionRows });
    }
  }
  return breaches;
};

export const rideAllowed = (
  catalogues: ReadonlyMap<number, Catalogue>,
  ride: UnitTaken,
  rider: UnitTaken,
  kind: "mount" | "transport",
): boolean =>
  (kind === "mount"
    ? mountNotAllowed(catalogues, ride, rider, false, undefined)
    : transportNotAllowed(catalogues, ride, rider)) === undefined;

export const joinRows = applyingRows;

export const rowReaches = reaches;

export const leaderCount = (
  catalogue: Catalogue,
  target: UnitTaken,
  units: UnitTaken[],
  context: RequirementContext,
  half?: "a" | "b",
): number =>
  units.filter(
    (unit) =>
      unit.attachedTo?.unitKey === target.key &&
      unit.attachedTo.mode === "leads" &&
      (half === undefined || leadsHalf(unit) === half),
  ).length +
  sum(upgradeLeaders(catalogue, target, context).map((leader) => leader.count));

const compareBreaches = (a: RequirementBreach, b: RequirementBreach) =>
  a.listId - b.listId ||
  KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
  (a.unitKeys[0] < b.unitKeys[0]
    ? -1
    : a.unitKeys[0] > b.unitKeys[0]
      ? 1
      : 0) ||
  (a.rows[0]?.id ?? 0) - (b.rows[0]?.id ?? 0);

export function checkRequirements(
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  context: RequirementContext,
): RequirementBreach[] {
  const byKey = new Map(units.map((unit) => [unit.key, unit]));
  const breaches: RequirementBreach[] = [];
  const attachments: Attachment[] = [];

  // LB-66, LB-67
  for (const unit of units) {
    const catalogue = catalogues.get(unit.listId);
    if (!catalogue) {
      continue;
    }
    const rows = applyingRows(catalogue, unit, context);
    const target = unit.attachedTo && byKey.get(unit.attachedTo.unitKey);
    if (!unit.attachedTo || !target) {
      const required = rows.filter(
        (row) => row.mode === "must" || row.mode === "leads",
      );
      if (required.length > 0) {
        breaches.push({
          kind: "attachment_missing",
          listId: unit.listId,
          rows: refs(required),
          unitKeys: [unit.key],
        });
      }
      continue;
    }
    const mode = unit.attachedTo.mode;
    const matched =
      target.listId === unit.listId
        ? rows.filter(
            (row) =>
              row.mode === mode && reaches(catalogue, row, target.entryId),
          )
        : [];
    if (matched.length === 0) {
      breaches.push({
        kind: "attachment_not_allowed",
        listId: unit.listId,
        rows: refs(rows),
        unitKeys: [unit.key, target.key],
      });
      continue;
    }
    attachments.push({ unit, target, mode, rows: matched });
  }

  for (const target of units) {
    const catalogue = catalogues.get(target.listId);
    if (!catalogue) {
      continue;
    }
    breaches.push(
      ...checkTarget(
        catalogue,
        target,
        attachments.filter((attachment) => attachment.target === target),
        context,
      ),
    );
  }

  const host = catalogues.get(context.hostListId);
  if (host) {
    breaches.push(...checkRequiredUnits(host, units, byKey, context));
  }
  breaches.push(...checkCommander(catalogues, units, context));
  breaches.push(...checkMount(catalogues, units, byKey, context));
  breaches.push(...checkLeaderMounts(catalogues, units, byKey));
  breaches.push(...checkTransport(catalogues, units, byKey, context));

  return breaches.sort(compareBreaches);
}
