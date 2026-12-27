import {
  heldOf,
  kitOf,
  modelsOpen,
  optionIn,
  profileRow,
  replacedBy,
} from "./held";
import { reconcileItems } from "./items";
import { profilesOf } from "./names";
import { reconcileOptions } from "./options";
import {
  type Catalogues,
  type Kit,
  type OfferedSets,
  type Profile,
  type SetControl,
} from "./types";
import { type SetCount, setCounts, setsOf } from "@/lib/catalogue";
import { type SetTaken, type UnitTaken } from "@/lib/taken";

export type Holder = {
  lineId: number;
  name: string;
  kit: Kit;
  models: number;
  profileId: number;
  set: number;
  split: boolean;
  control?: SetControl;
};

function withSets(unit: UnitTaken, sets: SetTaken[]): UnitTaken {
  const next: UnitTaken = { ...unit, sets };
  if (sets.length === 0) {
    delete next.sets;
  }
  return next;
}

function reconcileSets(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  if (!unit.sets) {
    return unit;
  }
  const kept = profilesOf(catalogues, unit).flatMap((profile) => {
    const [, ...chosen] = setCounts(profile, unit);
    return chosen.map((count) => ({ profileId: profile.id, ...count }));
  });
  const order = (taken: SetTaken) =>
    (unit.sets ?? []).findIndex(
      (each) =>
        each.profileId === taken.profileId &&
        each.alternative === taken.alternative,
    );
  return withSets(
    unit,
    kept.sort((a, b) => order(a) - order(b)),
  );
}

function setStep(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
): { profile: Profile; counts: SetCount[]; single: boolean } | null {
  const profile = profilesOf(catalogues, unit).find(
    (row) => row.id === profileId,
  );
  if (
    !profile ||
    alternative === profile.default_alternative ||
    !setsOf(profile).includes(alternative) ||
    (unit.models[profileId] ?? 0) < 1
  ) {
    return null;
  }
  return {
    profile,
    counts: setCounts(profile, unit),
    single: profile.models_max === 1,
  };
}

function withoutStranded(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return unit;
  }
  const items = unit.items.filter((taken) => {
    const option = optionIn(held, taken.viaOptionId);
    const profile =
      option &&
      !option.whole_unit &&
      option.unit_profile_id !== null &&
      taken.profileId === option.unit_profile_id &&
      replacedBy(option).length > 0
        ? profileRow(held.catalogue, option.unit_profile_id)
        : undefined;
    return (
      !option ||
      !profile ||
      setsOf(profile).length === 0 ||
      modelsOpen(held.catalogue, unit, option) > 0
    );
  });
  return items.length === unit.items.length ? unit : { ...unit, items };
}

export const settleSets = (catalogues: Catalogues, unit: UnitTaken) =>
  reconcileItems(
    catalogues,
    withoutStranded(
      catalogues,
      reconcileOptions(catalogues, reconcileSets(catalogues, unit)),
    ),
  );

function nextSets(
  unit: UnitTaken,
  profileId: number,
  change: (taken: SetTaken[]) => SetTaken[],
): SetTaken[] {
  const own = (unit.sets ?? []).filter((each) => each.profileId === profileId);
  const others = (unit.sets ?? []).filter(
    (each) => each.profileId !== profileId,
  );
  return [...others, ...change(own)].filter((each) => each.models > 0);
}

function setMore(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
  holding: boolean,
) {
  const found = setStep(catalogues, unit, profileId, alternative);
  if (!found) {
    return null;
  }
  const { counts, single } = found;
  const [standing, ...chosen] = counts;
  const count =
    chosen.find((each) => each.alternative === alternative)?.models ?? 0;
  if (single) {
    return count > 0
      ? null
      : nextSets(unit, profileId, () => [
          { profileId, alternative, models: 1 },
        ]);
  }
  const bump = (taken: SetTaken[]) =>
    taken.some((each) => each.alternative === alternative)
      ? taken.map((each) =>
          each.alternative === alternative
            ? { ...each, models: count + 1 }
            : each,
        )
      : [
          ...taken.filter((each) =>
            chosen.some((other) => other.alternative === each.alternative),
          ),
          { profileId, alternative, models: 1 },
        ];
  if (standing.models > 0) {
    return nextSets(unit, profileId, bump);
  }
  if (holding) {
    return null;
  }
  const donor = [...(unit.sets ?? [])]
    .reverse()
    .find(
      (each) =>
        each.profileId === profileId &&
        each.alternative !== alternative &&
        chosen.some(
          (other) => other.alternative === each.alternative && other.models > 0,
        ),
    );
  if (!donor) {
    return null;
  }
  return nextSets(unit, profileId, (taken) =>
    bump(taken).map((each) =>
      each.alternative === donor.alternative
        ? { ...each, models: each.models - 1 }
        : each,
    ),
  );
}

export function stepSet(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  if (by > 0) {
    const sets = setMore(catalogues, unit, profileId, alternative, holding);
    return sets ? settleSets(catalogues, withSets(unit, sets)) : unit;
  }
  const found = setStep(catalogues, unit, profileId, alternative);
  const count =
    found?.counts.find((each) => each.alternative === alternative)?.models ?? 0;
  if (!found || count < 1 || (holding && count <= 1)) {
    return unit;
  }
  return settleSets(
    catalogues,
    withSets(
      unit,
      nextSets(unit, profileId, (taken) =>
        taken.map((each) =>
          each.alternative === alternative
            ? { ...each, models: count - 1 }
            : each,
        ),
      ),
    ),
  );
}

export function removeSet(
  catalogues: Catalogues,
  unit: UnitTaken,
  profileId: number,
  alternative: number,
): UnitTaken {
  if (!setStep(catalogues, unit, profileId, alternative)) {
    return unit;
  }
  return settleSets(
    catalogues,
    withSets(
      unit,
      nextSets(unit, profileId, (taken) =>
        taken.filter((each) => each.alternative !== alternative),
      ),
    ),
  );
}

export function setControl(
  catalogues: Catalogues,
  unit: UnitTaken,
  profile: Profile,
  alternative: number,
  label: string,
): SetControl | undefined {
  const found = setStep(catalogues, unit, profile.id, alternative);
  if (!found) {
    return undefined;
  }
  const count =
    found.counts.find((each) => each.alternative === alternative)?.models ?? 0;
  return {
    profileId: profile.id,
    alternative,
    name: `${profile.name} with ${label}`,
    single: found.single,
    more: setMore(catalogues, unit, profile.id, alternative, false) !== null,
    holdFewer: count > 1,
    holdMore: setMore(catalogues, unit, profile.id, alternative, true) !== null,
  };
}

export const setLabel = (kit: Kit) =>
  kit.weapons.map((piece) => piece.text).join(", ");

export function offeredSets(
  catalogues: Catalogues,
  unit: UnitTaken,
): OfferedSets[] {
  const catalogue = catalogues.get(unit.listId);
  if (!catalogue) {
    return [];
  }
  return profilesOf(catalogues, unit).flatMap((profile) => {
    const sets = setsOf(profile).filter(
      (set) => set !== profile.default_alternative,
    );
    if (sets.length === 0 || (unit.models[profile.id] ?? 0) < 1) {
      return [];
    }
    const counts = setCounts(profile, unit);
    return [
      {
        profileId: profile.id,
        name: profile.name,
        sets: sets.map((alternative) => {
          const taken = counts.some(
            (each, index) =>
              index > 0 && each.alternative === alternative && each.models > 0,
          );
          return {
            alternative,
            label: setLabel(kitOf(catalogue, profile, alternative)),
            taken,
            open:
              !taken &&
              setMore(catalogues, unit, profile.id, alternative, false) !==
                null,
          };
        }),
      },
    ];
  });
}
