import { PANEL_GROUPS, QUANTITY_MODES } from "./constants";
import { armourName, entryOf, weaponName } from "./names";
import {
  type Catalogues,
  type Entry,
  type Kit,
  type Piece,
  type Profile,
  type Section,
} from "./types";
import {
  type Catalogue,
  setCounts,
  setsOf,
  priceRow,
  upgradeTarget,
  byId,
} from "@/lib/catalogue";
import { type CatalogueItem, itemName } from "@/lib/item-words";
import { type OptionGroup, optionOrder } from "@/lib/option-order";
import { TIMES, type EquipmentOption } from "@/lib/option-scope";
import { type CatalogueOption, equipmentOption } from "@/lib/option-words";
import {
  BASIS,
  grantsSomething,
  opensSection,
  vehicleUnitOf,
  sum,
} from "@/lib/pricing";
import { type ItemTaken, type OptionTaken, type UnitTaken } from "@/lib/taken";

export function profileName(catalogues: Catalogues, profileId: number): string {
  for (const catalogue of catalogues.values()) {
    for (const unit of catalogue.units) {
      const profile = unit.unit_profiles.find((row) => row.id === profileId);
      if (profile) {
        return profile.name;
      }
    }
  }
  return "";
}

export type OptionKind = "whole" | "models" | "levels";

export type Pairing = Catalogue["requirements"][number];

export type Held = {
  catalogue: Catalogue;
  entry: Entry;
  options: CatalogueOption[];
  vehicle: ReturnType<typeof vehicleUnitOf>;
  pairings: Pairing[];
};

export function heldOf(catalogues: Catalogues, unit: UnitTaken): Held | null {
  const catalogue = catalogues.get(unit.listId);
  const entry = entryOf(catalogues, unit);
  return catalogue && entry
    ? {
        catalogue,
        entry,
        options: catalogue.unitOptions.filter(
          (option) => option.unit_id === entry.unit_id,
        ),
        vehicle: vehicleUnitOf(catalogue, entry, unit),
        pairings: catalogue.requirements.filter(
          (row) => row.kind === "pairing" && row.target_entry_id === null,
        ),
      }
    : null;
}

const ownOption = (held: Held, id: number | null) =>
  held.options.filter((option) => option.id === id);

// LB-317
export const neededBy = (held: Held, option: CatalogueOption) =>
  held.options.includes(option)
    ? held.pairings.flatMap((row) =>
        row.mode === "requires" && row.unit_option_id === option.id
          ? ownOption(held, row.target_unit_option_id)
          : [],
      )
    : [];

// LB-317
export const lacksNeeded = (
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
) =>
  neededBy(held, option).some(
    (needed) => !unit.options.some((taken) => taken.unitOptionId === needed.id),
  );

// LB-317
export const sharersOf = (held: Held, option: CatalogueOption) =>
  held.options.includes(option)
    ? held.pairings.flatMap((row) =>
        row.mode === "excludes" && row.unit_option_id === option.id
          ? ownOption(held, row.target_unit_option_id)
          : [],
      )
    : [];

const alone = (row: Pairing) =>
  row.mode === "exclusive" &&
  row.target_unit_option_id === null &&
  row.target_wargear_item_id === null;

// LB-317
export const allowsNoOther = (held: Held, itemId: number) =>
  held.pairings.some((row) => alone(row) && row.wargear_item_id === itemId);

// LB-321
export const neededItem = (held: Held, itemId: number) =>
  held.pairings.find(
    (row) =>
      row.mode === "requires" &&
      row.wargear_item_id === itemId &&
      row.target_wargear_item_id !== null,
  )?.target_wargear_item_id ?? null;

// LB-317
export const isRidden = (held: Held, unit: UnitTaken) =>
  unit.mountFor !== undefined &&
  held.pairings.some(
    (row) =>
      alone(row) &&
      row.wargear_item_id === null &&
      row.unit_option_id === null &&
      row.entry_id === held.entry.id,
  );

export const alternatives = (a: CatalogueOption, b: CatalogueOption) =>
  a.alternative > 0 &&
  a.alternative === b.alternative &&
  a.option_group === b.option_group &&
  a.optional === b.optional;

// LB-281
export const mayHold = (
  catalogue: Catalogue,
  entry: Entry | undefined,
  affiliationId: number | null,
) =>
  !affiliationId ||
  (entry !== undefined &&
    (entry.affiliation_id
      ? entry.affiliation_id === affiliationId
      : Boolean(entry.affiliation_label) &&
        catalogue.affiliations.some(
          (row) =>
            row.id === affiliationId && row.label === entry.affiliation_label,
        )));

export const heldAffiliation = (entry: Entry, unit: UnitTaken) =>
  entry.affiliation_id || unit.affiliationId || null;

export const ownAffiliations = (
  held: Held,
  unit: UnitTaken,
  beside?: CatalogueOption,
): number[] => [
  ...unit.options.flatMap((taken) => {
    const option = held.options.find((row) => row.id === taken.unitOptionId);
    return option?.affiliation_id && !(beside && alternatives(beside, option))
      ? [option.affiliation_id]
      : [];
  }),
  ...unit.items.flatMap((taken) => {
    const item = byId(held.catalogue, "items", taken.itemId);
    return item?.affiliation_id ? [item.affiliation_id] : [];
  }),
];

// LB-282
export function clashes(
  held: Held,
  unit: UnitTaken,
  affiliationId: number | null,
  beside?: CatalogueOption,
): boolean {
  const now = heldAffiliation(held.entry, unit);
  if (!affiliationId || now === null || now === affiliationId) {
    return false;
  }
  return !(
    beside !== undefined &&
    ownAffiliations(held, unit).length > 0 &&
    ownAffiliations(held, unit, beside).length === 0
  );
}

// LB-265
export const splitsPack = (held: Held, option: CatalogueOption) =>
  !option.per_half &&
  option.option_group === "special" &&
  option.whole_unit &&
  held.options.some((each) => each.per_half) &&
  priceRow(held.catalogue, held.entry.id, option.id) === undefined &&
  !grantsSomething(option);

export function isOffered(held: Held, option: CatalogueOption): boolean {
  if (opensSection(option) || option.option_group === "support") {
    return false;
  }
  const row = (member: CatalogueOption) =>
    priceRow(held.catalogue, held.entry.id, member.id);
  if (option.optional) {
    return (
      row(option) !== undefined ||
      grantsSomething(option) ||
      splitsPack(held, option)
    );
  }
  return (
    option.alternative > 0 &&
    held.options
      .filter((member) => alternatives(option, member))
      .every((member) => {
        const price = row(member);
        return (
          price !== undefined &&
          (price.points_percent !== null || Boolean(price.points))
        );
      })
  );
}

export type Character = {
  upgradeId: number;
  fromProfileId: number | null;
  profileId: number;
  unitId: number;
};

export type Opening = {
  option: CatalogueOption;
  profileId: number | undefined;
  character: Character | null;
  models: number;
  sections: { section: Section; items: CatalogueItem[] }[];
};

export type Rule = {
  holder: ItemTaken["holder"];
  mode: "stepped" | "uniform" | "pooled";
  each: number;
  holders: number;
  models: number;
};

const sectionsOf = (catalogue: Catalogue, option: CatalogueOption) =>
  [...option.unit_option_categories]
    .sort((a, b) => a.position - b.position)
    .flatMap(({ wargear_category_id }) =>
      catalogue.sections.filter(
        (section) => section.id === wargear_category_id,
      ),
    );

const sectionItems = (catalogue: Catalogue, section: Section) =>
  catalogue.items.filter((item) => item.wargear_category_id === section.id);

const ofAbilities = (catalogue: Catalogue, section: Section) => {
  const items = sectionItems(catalogue, section);
  return (
    items.length > 0 && items.every((item) => item.special_rule_id !== null)
  );
};

export const readsQuantity = (catalogue: Catalogue, option: CatalogueOption) =>
  option.quantity !== null &&
  (QUANTITY_MODES.has(option.grant_mode) ||
    (option.grant_mode === "take_any" &&
      sectionsOf(catalogue, option).every((section) =>
        ofAbilities(catalogue, section),
      )));

function itemOffered(
  catalogue: Catalogue,
  unit: UnitTaken,
  unitId: number,
  item: CatalogueItem,
): boolean {
  if (
    !mayHold(
      catalogue,
      byId(catalogue, "entries", unit.entryId),
      item.affiliation_id,
    ) ||
    itemName(catalogue, item) === ""
  ) {
    return false;
  }
  const typeId = byId(catalogue, "units", unitId)?.unit_type_id ?? null;
  const rows = catalogue.itemEligibility.filter(
    (row) => row.wargear_item_id === item.id,
  );
  const names = (row: (typeof rows)[number]) =>
    row.unit_id === unitId ||
    (row.unit_type_id !== null && row.unit_type_id === typeId);
  const only = rows.filter((row) => !row.excluded);
  return (
    (only.length === 0 || only.some(names)) &&
    !rows.some((row) => row.excluded && names(row))
  );
}

const opensNothing = (option: CatalogueOption) =>
  !opensSection(option) || option.option_group === "support" || option.per_half;

function openingOf(
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
  unitId: number,
  profileId: number | undefined,
  character: Character | null,
  excluded: ReadonlySet<number> = new Set(),
): Opening | null {
  if (opensNothing(option)) {
    return null;
  }
  const sections = sectionsOf(catalogue, option)
    .filter((section) => !excluded.has(section.id))
    .map((section) => ({
      section,
      items: sectionItems(catalogue, section)
        .filter((item) => itemOffered(catalogue, unit, unitId, item))
        .sort((a, b) => a.position - b.position),
    }))
    .filter((part) => part.items.length > 0);
  return sections.length === 0
    ? null
    : {
        option,
        profileId,
        character,
        models: modelsOpen(catalogue, unit, option),
        sections,
      };
}

export function ownOpening(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): Opening | null {
  if (opensNothing(option)) {
    return null;
  }
  const models = openerModels(held, unit, option);
  const opening =
    option.whole_unit || models > 0
      ? openingOf(
          held.catalogue,
          unit,
          option,
          held.entry.unit_id,
          option.unit_profile_id ?? undefined,
          null,
        )
      : null;
  return opening && { ...opening, models };
}

export function offeredByGroup(
  held: Held,
  unit: UnitTaken,
): Record<OptionGroup, EquipmentOption[]> {
  const offered = new Set(
    held.options
      .filter(
        (option) =>
          mayHold(held.catalogue, held.entry, option.affiliation_id) &&
          (isOffered(held, option) || ownOpening(held, unit, option) !== null),
      )
      .map((option) => option.id),
  );
  const ordered = optionOrder(
    held.options.map((option) => equipmentOption(held.catalogue, option)),
  );
  const kept = (group: OptionGroup) =>
    ordered[group].filter((option) => offered.has(option.id));
  return {
    wargear: kept("wargear"),
    special: kept("special"),
    support: kept("support"),
  };
}

function inGroups(
  options: CatalogueOption[],
  groups: Record<OptionGroup, EquipmentOption[]>,
): CatalogueOption[] {
  return PANEL_GROUPS.flatMap(([group]) => groups[group]).flatMap(({ id }) =>
    options.filter((option) => option.id === id),
  );
}

export const offered = (held: Held, unit: UnitTaken): CatalogueOption[] =>
  inGroups(held.options, offeredByGroup(held, unit));

const panelOrder = (catalogue: Catalogue, options: CatalogueOption[]) =>
  inGroups(
    options,
    optionOrder(options.map((option) => equipmentOption(catalogue, option))),
  );

function ownOpenings(
  catalogue: Catalogue,
  unit: UnitTaken,
  character: Character,
): Opening[] {
  return panelOrder(
    catalogue,
    catalogue.unitOptions.filter(
      (option) => option.unit_id === character.unitId,
    ),
  ).flatMap((option) => {
    const opening = openingOf(
      catalogue,
      unit,
      option,
      character.unitId,
      character.profileId,
      character,
    );
    return opening ? [opening] : [];
  });
}

export function upgradesOf(held: Held, unit: UnitTaken): Character[] {
  return panelOrder(held.catalogue, held.options).flatMap(
    (option): Character[] => {
      const target =
        option.to_unit_profile_id !== null &&
        unit.options.some((taken) => taken.unitOptionId === option.id)
          ? upgradeTarget(held.catalogue, option.id)
          : null;
      if (!target || option.to_unit_profile_id === null) {
        return [];
      }
      return [
        {
          upgradeId: option.id,
          fromProfileId: option.unit_profile_id,
          profileId: option.to_unit_profile_id,
          unitId: target.unit_id,
        },
      ];
    },
  );
}

export const charactersOf = (held: Held, unit: UnitTaken): Character[] =>
  upgradesOf(held, unit).filter(
    (character) => ownOpenings(held.catalogue, unit, character).length > 0,
  );

function openerModels(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const fewer = option.whole_unit
    ? 0
    : charactersOf(held, unit).filter(
        (character) =>
          option.unit_profile_id === null ||
          option.unit_profile_id === character.fromProfileId,
      ).length;
  return Math.max(modelsOpen(held.catalogue, unit, option) - fewer, 0);
}

function characterOpenings(
  held: Held,
  unit: UnitTaken,
  character: Character,
): Opening[] {
  const { catalogue } = held;
  const own = ownOpenings(catalogue, unit, character);
  const opened = new Set(
    own.flatMap((opening) =>
      sectionsOf(catalogue, opening.option).map((section) => section.id),
    ),
  );
  const shared = panelOrder(catalogue, held.options).flatMap((option) => {
    const opening =
      option.unit_profile_id === null &&
      !option.whole_unit &&
      sectionsOf(catalogue, option).every(
        (section) => section.limit_scope === "model",
      )
        ? openingOf(
            catalogue,
            unit,
            option,
            character.unitId,
            character.profileId,
            character,
            opened,
          )
        : null;
    return opening ? [opening] : [];
  });
  return [...own, ...shared];
}

export function openingsOf(held: Held, unit: UnitTaken): Opening[] {
  return [
    ...offered(held, unit).flatMap((option) => {
      const opening = ownOpening(held, unit, option);
      return opening ? [opening] : [];
    }),
    ...charactersOf(held, unit).flatMap((character) =>
      characterOpenings(held, unit, character),
    ),
  ];
}

export function kindOf(held: Held, option: CatalogueOption): OptionKind {
  const row = priceRow(held.catalogue, held.entry.id, option.id);
  if (row?.points_basis_id === BASIS.perMasteryLevel) {
    return "levels";
  }
  return option.whole_unit || (row?.points_percent ?? null) !== null
    ? "whole"
    : "models";
}

export const allModels = (unit: UnitTaken, option: CatalogueOption) =>
  option.unit_profile_id !== null
    ? (unit.models[option.unit_profile_id] ?? 0)
    : Math.max(sum(Object.values(unit.models)), 1);

export function modelsOpen(
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const models = allModels(unit, option);
  const pieces = replacedBy(option);
  const profile =
    option.unit_profile_id === null || option.whole_unit || pieces.length === 0
      ? undefined
      : profileRow(catalogue, option.unit_profile_id);
  if (!profile || setsOf(profile).length === 0) {
    return models;
  }
  return sum(
    setCounts(profile, unit)
      .filter((count) =>
        carries(kitOf(catalogue, profile, count.alternative), pieces),
      )
      .map((count) => count.models),
  );
}

const modelsCap = (
  catalogue: Catalogue,
  unit: UnitTaken,
  option: CatalogueOption,
) => capFrom(modelsOpen(catalogue, unit, option), option);

export function capFrom(open: number, option: CatalogueOption): number {
  if (option.models_max === null) {
    return open;
  }
  return Math.min(
    open,
    option.models_per === null
      ? option.models_max
      : option.models_max * Math.max(Math.floor(open / option.models_per), 1),
  );
}

export const countOf = (taken: OptionTaken, kind: OptionKind) =>
  kind === "models"
    ? (taken.models ?? 1)
    : kind === "levels"
      ? (taken.levels ?? 1)
      : 1;

export const counted = (
  taken: OptionTaken,
  kind: OptionKind,
  count: number,
): OptionTaken =>
  kind === "models"
    ? { ...taken, models: count }
    : kind === "levels"
      ? { ...taken, levels: count }
      : taken;

export const optionIn = (held: Held | null, optionId: number) =>
  held?.options.find((option) => option.id === optionId);

export function capOf(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const kind = kindOf(held, option);
  return kind === "levels"
    ? (held.entry.mastery_level_max ?? Number.POSITIVE_INFINITY)
    : kind === "models"
      ? modelsCap(held.catalogue, unit, option)
      : 1;
}

export function mostOf(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): number {
  const kind = kindOf(held, option);
  const cap = capOf(held, unit, option);
  if (kind === "levels" || kind === "whole") {
    return cap;
  }
  const room = modelsOpen(held.catalogue, unit, option);
  const others = sum(
    unit.options.map((taken) => {
      const other = held.options.find(
        (candidate) => candidate.id === taken.unitOptionId,
      );
      if (!other || other.id === option.id || !alternatives(option, other)) {
        return 0;
      }
      const otherKind = kindOf(held, other);
      return otherKind === "whole" ? room : countOf(taken, otherKind);
    }),
  );
  return Math.max(Math.min(cap, room - others), 0);
}

export function donorOf(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
): OptionTaken | undefined {
  return [...unit.options].reverse().find((taken) => {
    const other = optionIn(held, taken.unitOptionId);
    return (
      other !== undefined &&
      other.id !== option.id &&
      alternatives(option, other) &&
      kindOf(held, other) !== "whole"
    );
  });
}

export function canStepUp(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
) {
  if (
    clashes(held, unit, option.affiliation_id, option) ||
    lacksNeeded(held, unit, option)
  ) {
    return false;
  }
  const kind = kindOf(held, option);
  const taken = unit.options.find((each) => each.unitOptionId === option.id);
  if (kind === "whole") {
    return !taken;
  }
  const count = taken ? countOf(taken, kind) : 0;
  return (
    count < mostOf(held, unit, option) ||
    (count < capOf(held, unit, option) &&
      donorOf(held, unit, option) !== undefined)
  );
}

export function optionMost(
  catalogues: Catalogues,
  unit: UnitTaken,
  optionId: number,
): number {
  const held = heldOf(catalogues, unit);
  const option = optionIn(held, optionId);
  return held && option ? mostOf(held, unit, option) : 0;
}

export const byPosition = <T extends { position: number }>(rows: T[]) =>
  [...rows].sort((a, b) => a.position - b.position);

export const weaponText = (
  catalogue: Catalogue,
  row: Profile["unit_profile_weapons"][number],
) => {
  const name = weaponName(catalogue, row.weapon_id) ?? "";
  return row.quantity > 1 ? `${row.quantity} ${TIMES} ${name}` : name;
};

export const profileRow = (catalogue: Catalogue, id: number) =>
  catalogue.units
    .flatMap((row) => row.unit_profiles)
    .find((row) => row.id === id);

export function kitOf(
  catalogue: Catalogue,
  profile: Profile,
  set = profile.default_alternative,
): Kit {
  const armour = (row: Profile["unit_profile_armour"][number]): Piece => {
    const name = armourName(catalogue, row.armour_id) ?? "";
    return {
      kind: "armour",
      id: row.armour_id,
      text: row.save_override ? `${name} (${row.save_override})` : name,
    };
  };
  return {
    weapons: [
      ...byPosition(
        profile.unit_profile_weapons.filter((row) => row.alternative === set),
      ).map((row): Piece => ({
        kind: "weapon",
        id: row.weapon_id,
        text: weaponText(catalogue, row),
      })),
      ...byPosition(
        profile.unit_profile_armour.filter(
          (row) => row.alternative !== 0 && row.alternative === set,
        ),
      ).map(armour),
    ],
    armour: byPosition(
      profile.unit_profile_armour.filter((row) => row.alternative === 0),
    ).map(armour),
    cards: byPosition(profile.unit_profile_wargear_cards).map(
      (row) => byId(catalogue, "wargearCards", row.wargear_card_id)?.name ?? "",
    ),
  };
}

export const replacedBy = (option: CatalogueOption) => [
  ...(option.replaces_weapon_id === null
    ? []
    : [{ kind: "weapon" as const, id: option.replaces_weapon_id }]),
  ...option.unit_option_replaced_weapons.map((row) => ({
    kind: "weapon" as const,
    id: row.weapon_id,
  })),
  ...(option.replaces_armour_id === null
    ? []
    : [{ kind: "armour" as const, id: option.replaces_armour_id }]),
];

export const carries = (kit: Kit, pieces: { kind: string; id: number }[]) =>
  pieces.some((piece) =>
    [...kit.weapons, ...kit.armour].some(
      (each) => each.kind === piece.kind && each.id === piece.id,
    ),
  );
