import {
  allModels,
  alternatives,
  byPosition,
  capFrom,
  carries,
  type Character,
  charactersOf,
  clashes,
  type Held,
  heldOf,
  kitOf,
  modelsOpen,
  type Opening,
  openingsOf,
  optionIn,
  profileRow,
  readsQuantity,
  type Rule,
} from "./held";
import { armourName, weaponName } from "./names";
import {
  type Catalogues,
  type ItemSlot,
  type OfferedOption,
  type Section,
} from "./types";
import { type Catalogue, setCounts, upgradeTarget } from "@/lib/catalogue";
import {
  type SentenceProfile,
  leadsAnyOf,
  sharesLead,
} from "@/lib/option-scope";
import { type CatalogueOption } from "@/lib/option-words";
import { opensSection, sum } from "@/lib/pricing";
import {
  type ItemTaken,
  type UnitTaken,
  type WeaponPutDown,
} from "@/lib/taken";

const repeats = (opening: Opening, section: Section) =>
  opening.option.grant_mode === "take_any" &&
  !opening.option.whole_unit &&
  !section.distinct_items &&
  section.limit_scope === "model" &&
  (opening.character !== null || opening.models === 1) &&
  !opening.sections.some(
    (part) =>
      part.section.id === section.id &&
      part.items.every((item) => item.special_rule_id !== null),
  );

export function ruleOf(
  unit: UnitTaken,
  opening: Opening,
  section: Section,
): Rule {
  const { option, character } = opening;
  const scope = section.limit_scope;
  if (scope === "unit") {
    return { holder: "unit", mode: "uniform", each: 1, holders: 1, models: 1 };
  }
  if (scope === "team" || scope === "crew" || option.grant_mode === "crew") {
    const each = option.quantity ?? 1;
    return {
      holder: scope === "team" || scope === "crew" ? scope : "model",
      mode: "pooled",
      each,
      holders: 1,
      models: each,
    };
  }
  if (option.whole_unit) {
    return {
      holder: "model",
      mode: "uniform",
      each: 1,
      holders: character ? 1 : allModels(unit, option),
      models: 1,
    };
  }
  if (repeats(opening, section)) {
    return {
      holder: "model",
      mode: "stepped",
      each: section.limit_max ?? Number.POSITIVE_INFINITY,
      holders: 1,
      models: 1,
    };
  }
  const each = character ? 1 : capFrom(opening.models, option);
  return { holder: "model", mode: "stepped", each, holders: 1, models: each };
}

export const slotOf = (opening: Opening, itemId: number): ItemSlot => ({
  itemId,
  viaOptionId: opening.option.id,
  ...(opening.profileId === undefined ? {} : { profileId: opening.profileId }),
});

export const inSlot = (taken: ItemTaken, opening: Opening) =>
  taken.viaOptionId === opening.option.id &&
  taken.profileId === opening.profileId;

export const isSlot = (taken: ItemTaken, slot: ItemSlot) =>
  taken.itemId === slot.itemId &&
  taken.viaOptionId === slot.viaOptionId &&
  taken.profileId === slot.profileId;

const partOf = (opening: Opening, itemId: number) =>
  opening.sections.find((part) =>
    part.items.some((item) => item.id === itemId),
  );

const weightOf = (rule: Rule, taken: ItemTaken) =>
  rule.mode === "uniform" ? 1 : taken.holders;

function allowed(
  catalogue: Catalogue,
  unit: UnitTaken,
  opening: Opening,
  items: ItemTaken[],
): boolean {
  const rows = items.flatMap((taken) => {
    const part = inSlot(taken, opening)
      ? partOf(opening, taken.itemId)
      : undefined;
    return part
      ? [{ taken, part, rule: ruleOf(unit, opening, part.section) }]
      : [];
  });
  const total = (some: typeof rows) =>
    sum(some.map(({ taken, rule }) => weightOf(rule, taken)));
  const pooled = rows.filter(({ rule }) => rule.mode === "pooled");
  const counted = rows.filter(({ rule }) => rule.mode !== "pooled");
  if (rows.some(({ taken, rule }) => weightOf(rule, taken) > rule.each)) {
    return false;
  }
  if (pooled.length > 0 && total(pooled) > (opening.option.quantity ?? 1)) {
    return false;
  }
  for (const part of opening.sections) {
    const limit = part.section.limit_max;
    const some = counted.filter((row) => row.part === part);
    if (
      limit !== null &&
      some.length > 0 &&
      total(some) > some[0].rule.models * limit
    ) {
      return false;
    }
  }
  return (
    counted.length === 0 ||
    !readsQuantity(catalogue, opening.option) ||
    total(counted) <=
      Math.max(...counted.map(({ rule }) => rule.models)) *
        (opening.option.quantity ?? 0)
  );
}

function withHolders(
  items: ItemTaken[],
  slot: ItemSlot,
  holder: ItemTaken["holder"],
  holders: number,
): ItemTaken[] {
  if (holders < 1) {
    return items.filter((taken) => !isSlot(taken, slot));
  }
  return items.some((taken) => isSlot(taken, slot))
    ? items.map((taken) =>
        isSlot(taken, slot) ? { ...taken, holders } : taken,
      )
    : [
        ...items,
        {
          itemId: slot.itemId,
          holder,
          ...(slot.profileId === undefined
            ? {}
            : { profileId: slot.profileId }),
          holders,
          viaOptionId: slot.viaOptionId,
        },
      ];
}

export function clearBeside(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  openersOnly: boolean,
): UnitTaken {
  const beside = new Set(
    held.options
      .filter(
        (other) =>
          other.id !== option.id &&
          alternatives(option, other) &&
          (!openersOnly || opensSection(other)),
      )
      .map((other) => other.id),
  );
  return beside.size === 0
    ? unit
    : {
        ...unit,
        options: unit.options.filter(
          (taken) => !beside.has(taken.unitOptionId),
        ),
        items: unit.items.filter((taken) => !beside.has(taken.viaOptionId)),
      };
}

function droppedProfiles(held: Held, unit: UnitTaken): Set<number> {
  const upgrades = held.options.filter(
    (option) =>
      option.to_unit_profile_id !== null &&
      upgradeTarget(held.catalogue, option.id) !== null,
  );
  const taken = (option: CatalogueOption) =>
    unit.options.some((each) => each.unitOptionId === option.id);
  const kept = new Set(
    upgrades.filter(taken).map((option) => option.to_unit_profile_id),
  );
  return new Set(
    upgrades.flatMap((option) =>
      option.to_unit_profile_id === null ||
      taken(option) ||
      kept.has(option.to_unit_profile_id)
        ? []
        : [option.to_unit_profile_id],
    ),
  );
}

export function fullRows(held: Held, unit: UnitTaken): ItemTaken[] {
  return unit.items.filter((taken) => {
    const via = optionIn(held, taken.viaOptionId);
    return (
      via !== undefined &&
      !via.whole_unit &&
      (via.unit_profile_id === null ||
        taken.profileId === via.unit_profile_id) &&
      taken.holders > 1 &&
      taken.holders >= modelsOpen(held.catalogue, unit, via)
    );
  });
}

function movedItems(
  held: Held,
  unit: UnitTaken,
  openings: Opening[],
  full: ItemTaken[],
): ItemTaken[] {
  const characters = charactersOf(held, unit);
  const dropped = droppedProfiles(held, unit);
  const own = openings.filter(
    (opening) => opening.character === null && !opening.option.whole_unit,
  );
  const into = (candidates: Opening[], taken: ItemTaken) =>
    candidates.find((opening) => partOf(opening, taken.itemId));
  const items: ItemTaken[] = [];
  const put = (taken: ItemTaken, opening: Opening, holders: number) => {
    const slot = slotOf(opening, taken.itemId);
    const same = items.findIndex((each) => isSlot(each, slot));
    if (same === -1) {
      items.push(...withHolders([], slot, taken.holder, holders));
    } else {
      items[same] = { ...items[same], holders: items[same].holders + holders };
    }
  };
  const keep = (taken: ItemTaken) => {
    const same = items.findIndex((each) => isSlot(each, taken));
    if (same === -1) {
      items.push(taken);
    } else {
      items[same] = {
        ...items[same],
        holders: items[same].holders + taken.holders,
      };
    }
  };
  const intoCharacter = (character: Character, taken: ItemTaken) =>
    into(
      openings.filter(
        (opening) =>
          opening.character?.upgradeId === character.upgradeId &&
          opening.option.unit_id === character.unitId,
      ),
      taken,
    );
  for (const taken of unit.items) {
    const via = optionIn(held, taken.viaOptionId);
    const from = via?.unit_profile_id ?? null;
    const squadRow =
      via !== undefined &&
      !via.whole_unit &&
      (from === null || taken.profileId === from);
    const character =
      squadRow && from !== null && (unit.models[from] ?? 0) <= 1
        ? characters.find((each) => each.fromProfileId === from)
        : undefined;
    if (character) {
      const to = intoCharacter(character, taken);
      if (to) {
        put(taken, to, taken.holders);
      }
      continue;
    }
    const passed = full.some((each) => isSlot(taken, each))
      ? characters
          .filter((each) => from === null || each.fromProfileId === from)
          .map((each) => intoCharacter(each, taken))
          .find((opening) => opening !== undefined)
      : undefined;
    if (passed) {
      put(taken, passed, 1);
      keep({ ...taken, holders: taken.holders - 1 });
      continue;
    }
    if (taken.profileId !== undefined && dropped.has(taken.profileId)) {
      const old =
        held.options.find(
          (option) =>
            option.to_unit_profile_id === taken.profileId &&
            !unit.options.some((each) => each.unitOptionId === option.id),
        )?.unit_profile_id ?? null;
      const to =
        into(
          own.filter(
            (opening) => old !== null && opening.option.unit_profile_id === old,
          ),
          taken,
        ) ??
        into(
          own.filter((opening) => opening.option.unit_profile_id === null),
          taken,
        );
      const part = to && partOf(to, taken.itemId);
      if (to && part) {
        put(taken, to, repeats(to, part.section) ? taken.holders : 1);
      }
      continue;
    }
    keep(taken);
  }
  return items;
}

export function reconcileItems(
  catalogues: Catalogues,
  unit: UnitTaken,
  full: ItemTaken[] = [],
): UnitTaken {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return unit;
  }
  const openings = openingsOf(held, unit);
  const kept: ItemTaken[] = [];
  for (const taken of movedItems(held, unit, openings, full)) {
    const opening = openings.find((each) => inSlot(taken, each));
    const part = opening && partOf(opening, taken.itemId);
    if (!opening || !part) {
      kept.push(taken);
      continue;
    }
    const rule = ruleOf(unit, opening, part.section);
    let holders = rule.mode === "uniform" ? rule.holders : taken.holders;
    while (
      holders >= 1 &&
      !allowed(held.catalogue, unit, opening, [...kept, { ...taken, holders }])
    ) {
      holders = rule.mode === "uniform" ? 0 : holders - 1;
    }
    if (holders >= 1) {
      kept.push({ ...taken, holders });
    }
  }
  const own = new Set(
    held.options.filter(opensSection).map((option) => option.id),
  );
  const via = [
    ...new Set(
      kept.map((taken) => taken.viaOptionId).filter((id) => own.has(id)),
    ),
  ];
  return trimPutDown({
    ...unit,
    options: [
      ...unit.options.filter(
        (taken) =>
          !own.has(taken.unitOptionId) || via.includes(taken.unitOptionId),
      ),
      ...via
        .filter(
          (id) => !unit.options.some((taken) => taken.unitOptionId === id),
        )
        .map((id) => ({ unitOptionId: id })),
    ],
    items: kept,
  });
}

function locate(openings: Opening[], unit: UnitTaken, slot: ItemSlot) {
  for (const opening of openings) {
    const part =
      opening.option.id === slot.viaOptionId &&
      opening.profileId === slot.profileId
        ? partOf(opening, slot.itemId)
        : undefined;
    if (part) {
      return { opening, rule: ruleOf(unit, opening, part.section) };
    }
  }
  return null;
}

export function itemStep(
  held: Held,
  openings: Opening[],
  unit: UnitTaken,
  slot: ItemSlot,
  by: 1 | -1,
  holding: boolean,
): UnitTaken | null {
  const found = locate(openings, unit, slot);
  if (!found) {
    return null;
  }
  const { opening, rule } = found;
  const taken = unit.items.find((each) => isSlot(each, slot));
  const count = taken?.holders ?? 0;
  if (by < 0) {
    return taken && !(holding && count <= 1)
      ? {
          ...unit,
          items: withHolders(
            unit.items,
            slot,
            rule.holder,
            rule.mode === "uniform" ? 0 : count - 1,
          ),
        }
      : null;
  }
  const next = rule.mode === "uniform" ? rule.holders : count + 1;
  if (
    (taken && rule.mode === "uniform") ||
    next < 1 ||
    clashes(
      held,
      unit,
      held.catalogue.items.find((item) => item.id === slot.itemId)
        ?.affiliation_id ?? null,
    )
  ) {
    return null;
  }
  const start =
    taken || opening.character
      ? unit
      : clearBeside(held, unit, opening.option, false);
  const items = withHolders(start.items, slot, rule.holder, next);
  if (allowed(held.catalogue, unit, opening, items)) {
    return { ...start, items };
  }
  if (holding || rule.mode === "pooled") {
    return null;
  }
  for (const donor of [...start.items].reverse()) {
    const part = inSlot(donor, opening)
      ? partOf(opening, donor.itemId)
      : undefined;
    if (!part || isSlot(donor, slot)) {
      continue;
    }
    const donorRule = ruleOf(unit, opening, part.section);
    const moved = withHolders(
      items,
      donor,
      donor.holder,
      donorRule.mode === "uniform" ? 0 : donor.holders - 1,
    );
    if (allowed(held.catalogue, unit, opening, moved)) {
      return { ...start, items: moved };
    }
  }
  return null;
}

export function stepItem(
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const next =
    held && itemStep(held, openingsOf(held, unit), unit, slot, by, holding);
  return next ? reconcileItems(catalogues, next) : unit;
}

export const takeItem = (
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
): UnitTaken =>
  unit.items.some((taken) => isSlot(taken, slot))
    ? unit
    : stepItem(catalogues, unit, slot, 1);

export const removeItem = (
  catalogues: Catalogues,
  unit: UnitTaken,
  slot: ItemSlot,
): UnitTaken =>
  reconcileItems(catalogues, {
    ...unit,
    items: unit.items.filter((taken) => !isSlot(taken, slot)),
  });

export const putsDown = (option: CatalogueOption) =>
  option.grant_mode === "add_or_replace" &&
  opensSection(option) &&
  !option.whole_unit &&
  option.unit_profile_id !== null;

export function startingRows(catalogue: Catalogue, option: CatalogueOption) {
  const profile =
    option.unit_profile_id === null
      ? undefined
      : profileRow(catalogue, option.unit_profile_id);
  const categoryOf = (id: number | null) =>
    catalogue.weapons.find((row) => row.id === id)?.category_id ?? null;
  const sections = new Set(
    option.unit_option_categories.map((row) => row.wargear_category_id),
  );
  const offered = new Set(
    catalogue.items
      .filter((item) => sections.has(item.wargear_category_id))
      .map((item) => categoryOf(item.weapon_id))
      .filter((category) => category !== null),
  );
  return profile
    ? byPosition(
        profile.unit_profile_weapons.filter((row) => {
          const category = categoryOf(row.weapon_id);
          return (
            row.alternative === profile.default_alternative &&
            category !== null &&
            offered.has(category)
          );
        }),
      )
    : [];
}

export const standIns = (unit: UnitTaken, optionId: number) =>
  sum(
    unit.items
      .filter((taken) => taken.viaOptionId === optionId)
      .map((taken) => taken.holders),
  );

export const putDownVia = (unit: UnitTaken, optionId: number) =>
  (unit.putDown ?? []).filter((each) => each.viaOptionId === optionId);

function withPutDown(unit: UnitTaken, putDown: WeaponPutDown[]): UnitTaken {
  const next: UnitTaken = { ...unit, putDown };
  if (putDown.length === 0) {
    delete next.putDown;
  }
  return next;
}

function trimPutDown(unit: UnitTaken): UnitTaken {
  const putDown = unit.putDown ?? [];
  const kept: WeaponPutDown[] = [];
  for (const each of putDown) {
    if (
      kept.filter((other) => other.viaOptionId === each.viaOptionId).length <
      standIns(unit, each.viaOptionId)
    ) {
      kept.push(each);
    }
  }
  return kept.length === putDown.length ? unit : withPutDown(unit, kept);
}

const putDown = (
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  rowId: number,
): UnitTaken | null =>
  putsDown(option) &&
  startingRows(held.catalogue, option).some((row) => row.id === rowId) &&
  !(unit.putDown ?? []).some((each) => each.rowId === rowId) &&
  putDownVia(unit, option.id).length < standIns(unit, option.id)
    ? withPutDown(unit, [
        ...(unit.putDown ?? []),
        { rowId, viaOptionId: option.id },
      ])
    : null;

export function putDownWeapon(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  rowId: number,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  return (held && option && putDown(held, unit, option, rowId)) || unit;
}

export const takeBackWeapon = (unit: UnitTaken, rowId: number): UnitTaken =>
  (unit.putDown ?? []).some((each) => each.rowId === rowId)
    ? withPutDown(
        unit,
        (unit.putDown ?? []).filter((each) => each.rowId !== rowId),
      )
    : unit;

export function pairedItem(
  openings: Opening[],
  option: CatalogueOption,
  weaponId: number,
): ItemSlot | null {
  const opening = openings.find(
    (each) => each.character === null && each.option.id === option.id,
  );
  const item = opening?.sections
    .flatMap((part) => part.items)
    .find((each) => each.weapon_id === weaponId && each.armour_id === null);
  return opening && item ? slotOf(opening, item.id) : null;
}

export function startingStep(
  held: Held,
  openings: Opening[],
  unit: UnitTaken,
  option: CatalogueOption,
  rowId: number,
  by: 1 | -1,
): { next: UnitTaken; settles: boolean } | null {
  const row = putsDown(option)
    ? startingRows(held.catalogue, option).find((each) => each.id === rowId)
    : undefined;
  const slot = row && pairedItem(openings, option, row.weapon_id);
  if (!slot) {
    return null;
  }
  const down = (unit.putDown ?? []).some((each) => each.rowId === rowId);
  const taken = unit.items.some((each) => isSlot(each, slot));
  if (by > 0 ? !down : taken) {
    const next = itemStep(held, openings, unit, slot, by, false);
    return next && { next, settles: true };
  }
  const next =
    by > 0
      ? takeBackWeapon(unit, rowId)
      : down
        ? null
        : putDown(held, unit, option, rowId);
  return next && { next, settles: false };
}

export function stepStarting(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
  rowId: number,
  by: 1 | -1,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  const step =
    held &&
    option &&
    startingStep(held, openingsOf(held, unit), unit, option, rowId, by);
  if (!step) {
    return unit;
  }
  return step.settles ? reconcileItems(catalogues, step.next) : step.next;
}

export function inRuns(
  profiles: SentenceProfile[],
  rows: OfferedOption[],
): OfferedOption[] {
  const fits = (row: OfferedOption) =>
    row.choice === null &&
    row.sections.length === 0 &&
    leadsAnyOf(profiles, row.option);
  const joined = (a?: OfferedOption, b?: OfferedOption) =>
    a !== undefined &&
    b !== undefined &&
    fits(a) &&
    fits(b) &&
    sharesLead(profiles, a.option, b.option);
  return rows.map((row, index) => ({
    ...row,
    run: joined(rows[index - 1], row)
      ? "member"
      : joined(row, rows[index + 1])
        ? "first"
        : null,
  }));
}

export function inPlaceOf(
  catalogue: Catalogue,
  option: CatalogueOption,
): string | null {
  const names = [
    weaponName(catalogue, option.replaces_weapon_id),
    armourName(catalogue, option.replaces_armour_id),
  ].filter((name): name is string => name !== null);
  return names.length === 0 ? null : names.join(", ");
}

export const withPlace = (label: string, place: string | null) =>
  place === null ? label : `${label}, in place of ${place}`;

export function keptWeapon(held: Held, option: CatalogueOption): number | null {
  if (
    option.grant_mode !== "add" ||
    option.weapon_id === null ||
    option.replaces_weapon_id !== null ||
    option.unit_profile_id === null ||
    opensSection(option)
  ) {
    return null;
  }
  const neighbour = held.options.find(
    (other) =>
      other.id !== option.id &&
      alternatives(option, other) &&
      other.unit_profile_id === option.unit_profile_id &&
      other.replaces_weapon_id !== null,
  );
  return neighbour?.replaces_weapon_id ?? null;
}

export function keptBeside(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): string | null {
  const weapon = keptWeapon(held, option);
  const profile =
    weapon === null || option.unit_profile_id === null
      ? undefined
      : profileRow(held.catalogue, option.unit_profile_id);
  if (weapon === null || !profile) {
    return null;
  }
  const carried = setCounts(profile, unit).some(
    (count) =>
      count.models > 0 &&
      carries(kitOf(held.catalogue, profile, count.alternative), [
        { kind: "weapon", id: weapon },
      ]),
  );
  return carried ? weaponName(held.catalogue, weapon) : null;
}
