import { FIRST_BATTLE_PACK, SECOND_BATTLE_PACK } from "./constants";
import { SUPPORT_TYPE, entryOf, profilesOf, standingOf } from "./names";
import { settleSets } from "./sets";
import { type Catalogues, type CountField, type CountLine } from "./types";
import { byId } from "@/lib/catalogue";
import { DASH, TIMES } from "@/lib/option-scope";
import { BASIS, sum } from "@/lib/pricing";
import { mountOption } from "@/lib/requirements";
import type { SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export function countFields(
  catalogues: Catalogues,
  unit: UnitTaken,
): CountField[] {
  const entry = entryOf(catalogues, unit);
  const upgradedTo = new Set(
    (catalogues.get(unit.listId)?.unitOptions ?? [])
      .filter((option) => option.unit_id === entry?.unit_id)
      .map((option) => option.to_unit_profile_id),
  );
  const floor = ridingFloor(catalogues, unit);
  const others = (profileId: number) =>
    sum(Object.values(unit.models)) - (unit.models[profileId] ?? 0);
  return profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        profile.id in unit.models &&
        !upgradedTo.has(profile.id) &&
        (profile.models_max === null ||
          profile.models_max > profile.models_min),
    )
    .map((profile): CountField => {
      const min =
        profile.id === unit.grade
          ? Math.max(profile.models_min, 1)
          : profile.models_min;
      return {
        profileId: profile.id,
        label: profile.name,
        min:
          floor === null
            ? min
            : Math.min(min, Math.max(floor - others(profile.id), 0)),
        max: profile.models_max,
        value: unit.models[profile.id] ?? 0,
      };
    });
}

// LB-257
function ridingFloor(catalogues: Catalogues, unit: UnitTaken): number | null {
  const option = mountOption(catalogues, unit);
  if (
    !option ||
    !unit.options.some((taken) => taken.unitOptionId === option.id)
  ) {
    return null;
  }
  return (
    catalogues
      .get(unit.listId)
      ?.requirements.find(
        (row) =>
          row.kind === "unit_composition" &&
          row.mode === "min_models_when_mounted" &&
          row.entry_id === unit.entryId,
      )?.count ?? null
  );
}

export function atFloor(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const floor = ridingFloor(catalogues, unit);
  let spare = floor === null ? 0 : sum(Object.values(unit.models)) - floor;
  if (spare <= 0) {
    return unit;
  }
  let next = unit;
  for (const field of [...countFields(catalogues, unit)].reverse()) {
    const cut = Math.min(spare, field.value - field.min);
    if (cut > 0) {
      next = withCount(next, field, field.value - cut);
      spare -= cut;
    }
  }
  return settleSets(catalogues, next);
}

export function onFoot(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const short = countFields(catalogues, unit).filter(
    (field) => field.value < field.min,
  );
  return short.length === 0
    ? unit
    : settleSets(
        catalogues,
        short.reduce((held, field) => withCount(held, field, field.min), unit),
      );
}

// LB-270
export function battlePackLines(
  catalogues: Catalogues,
  unit: UnitTaken,
): string[] | null {
  if (!unit.split) {
    return null;
  }
  const profiles = profilesOf(catalogues, unit);
  let room = sum(profiles.map((profile) => unit.models[profile.id] ?? 0)) / 2;
  const first: string[] = [];
  const second: string[] = [];
  for (const profile of profiles) {
    const count = unit.models[profile.id] ?? 0;
    const into = Math.min(room, count);
    room -= into;
    if (into > 0) {
      first.push(`${profile.name} ${TIMES}${into}`);
    }
    if (count - into > 0) {
      second.push(`${profile.name} ${TIMES}${count - into}`);
    }
  }
  return [
    `${FIRST_BATTLE_PACK} ${DASH} ${first.join(", ")}`,
    `${SECOND_BATTLE_PACK} ${DASH} ${second.join(", ")}`,
  ];
}

// LB-316
function lootCrew(
  catalogues: Catalogues,
  list: SavedList | undefined,
  unit: UnitTaken,
): string | null {
  if (!list || standingOf(catalogues, list, unit) !== "loot") {
    return null;
  }
  const ofSupport = (listId: number, unitId: number | undefined) => {
    const row = byId(catalogues.get(listId), "units", unitId);
    return row?.unit_type_id === SUPPORT_TYPE ? row : undefined;
  };
  if (!ofSupport(unit.listId, entryOf(catalogues, unit)?.unit_id)) {
    return null;
  }
  const crew = (catalogues.get(list.armyListId)?.entries ?? [])
    .filter((entry) => entry.profile_reference_only)
    .flatMap((entry) => ofSupport(list.armyListId, entry.unit_id) ?? [])[0];
  return (
    [...(crew?.unit_profiles ?? [])].sort((a, b) => a.position - b.position)[0]
      ?.name ?? null
  );
}

export function modelsLine(
  catalogues: Catalogues,
  unit: UnitTaken,
  list?: SavedList,
): string | null {
  const entry = entryOf(catalogues, unit);
  if (entry?.points_basis_id === BASIS.seeDatafax) {
    return null;
  }
  const crew = lootCrew(catalogues, list, unit);
  const stepped = new Set(
    countFields(catalogues, unit).map((field) => field.profileId),
  );
  const line = profilesOf(catalogues, unit)
    .filter(
      (profile) =>
        !stepped.has(profile.id) && (unit.models[profile.id] ?? 0) > 0,
    )
    .map((profile) => `${crew ?? profile.name} ×${unit.models[profile.id]}`)
    .join(", ");
  return line === "" ? null : line;
}

const fieldKey = (field: CountField) => String(field.profileId);

export const countLines = (
  catalogues: Catalogues,
  unit: UnitTaken,
): CountLine[] =>
  countFields(catalogues, unit).map((field) => ({
    key: fieldKey(field),
    name: field.label,
    label: `${field.label} ×${field.value}`,
    fewer: field.value > field.min,
    more: field.max === null || field.value < field.max,
  }));

export function withCount(
  unit: UnitTaken,
  field: CountField,
  value: number,
): UnitTaken {
  const whole = Number.isFinite(value) ? Math.round(value) : field.min;
  const clamped = Math.min(
    Math.max(whole, field.min),
    field.max ?? Number.POSITIVE_INFINITY,
  );
  return { ...unit, models: { ...unit.models, [field.profileId]: clamped } };
}

export function stepCount(
  catalogues: Catalogues,
  unit: UnitTaken,
  key: string,
  by: 1 | -1,
): UnitTaken {
  const field = countFields(catalogues, unit).find(
    (candidate) => fieldKey(candidate) === key,
  );
  return field
    ? settleSets(catalogues, withCount(unit, field, field.value + by))
    : unit;
}
