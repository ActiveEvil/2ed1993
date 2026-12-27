import type { GrantMode } from "@/lib/catalogue";
import type { OptionGroup } from "@/lib/option-order";

export const DASH = "–";
export const TIMES = "×";

export type WargearCardRef = {
  name: string;
  origin: string;
  wargear_cards_availabilities: {
    availabilities: { name: string; position: number } | null;
  }[];
};

export type VehicleCardRef = {
  name: string;
  origin: string;
  vehicle_cards_availabilities: {
    availabilities: { name: string; position: number } | null;
  }[];
};

export type EquipmentOption = {
  id: number;
  option_group: OptionGroup;
  alternative: number;
  optional: boolean;
  models_min: number | null;
  models_max: number | null;
  models_per: number | null;
  whole_unit: boolean;
  quantity: number | null;
  grant_mode: GrantMode | null;
  restriction: string | null;
  note: string | null;
  profile: { name: string } | null;
  upgrade: { name: string; units: { id: number; name: string } } | null;
  replaces: { name: string } | null;
  grants: { name: string } | null;
  grants_armour: { name: string } | null;
  replaces_armour: { name: string } | null;
  card: WargearCardRef | null;
  vehicle_card: VehicleCardRef | null;
  unit_option_categories: {
    position: number;
    wargear_categories: {
      category: string;
      wargear_items: { special_rule_id: number | null }[];
    };
  }[];
};

export type SentenceProfile = {
  name: string;
  models_min: number;
  models_max: number | null;
};

export const grantsRules = (option: EquipmentOption): boolean =>
  option.unit_option_categories.length > 0 &&
  option.unit_option_categories.every(
    ({ wargear_categories: { wargear_items } }) =>
      wargear_items.length > 0 &&
      wargear_items.every(({ special_rule_id }) => special_rule_id !== null),
  );

export const scopeOf = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): string | null => {
  const isSingleModelUnit = profiles.every(
    (profile) => profile.models_max === 1,
  );
  const grantee = option.profile
    ? profiles.find(({ name }) => name === option.profile?.name)
    : undefined;

  if (!isSingleModelUnit && option.whole_unit && grantsRules(option)) {
    return "The unit";
  }

  const starting = profiles.filter(({ models_min }) => models_min > 0);
  const wholeStarting =
    !option.profile ||
    (starting.length === 1 && starting[0].name === option.profile.name);

  return isSingleModelUnit
    ? null
    : option.models_max === null
      ? option.whole_unit
        ? option.optional && wholeStarting
          ? "The whole unit"
          : option.profile
            ? "all models"
            : "All models"
        : option.profile
          ? grantee && grantee.models_max !== 1
            ? "any model"
            : null
          : "Any model"
      : option.models_per !== null
        ? `up to ${option.models_max} in ${option.models_per}`
        : option.models_min === option.models_max
          ? `${option.models_max} model${option.models_max === 1 ? "" : "s"}`
          : option.models_min === null
            ? `up to ${option.models_max} model${option.models_max === 1 ? "" : "s"}`
            : `${option.models_min}${DASH}${option.models_max} models`;
};

export const leadProfileOf = (scope: string | null, option: EquipmentOption) =>
  scope === "The whole unit" ? null : option.profile;

export const hasLead = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): boolean => {
  const scope = scopeOf(profiles, option);
  return Boolean(leadProfileOf(scope, option) || scope);
};

export const sharesLead = (
  profiles: SentenceProfile[],
  a: EquipmentOption,
  b: EquipmentOption,
): boolean =>
  a.profile?.name === b.profile?.name &&
  scopeOf(profiles, a) === scopeOf(profiles, b);

const ANY_OF_SCOPES: ReadonlySet<string | null> = new Set([
  "The whole unit",
  "Any model",
  "any model",
]);

export const leadsAnyOf = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): boolean => ANY_OF_SCOPES.has(scopeOf(profiles, option));
