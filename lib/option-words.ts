import type { EquipmentOption } from "@/components/OptionSentence";
import type { Catalogue } from "@/lib/catalogue";

export type CatalogueOption = Catalogue["unitOptions"][number];

const nameOf = (
  rows: { id: number; name: string }[],
  id: number | null,
): { name: string } | null => {
  const row = id === null ? undefined : rows.find((each) => each.id === id);

  return row ? { name: row.name } : null;
};

const profileOf = (catalogue: Catalogue, id: number | null) => {
  if (id === null) {
    return null;
  }

  for (const unit of catalogue.units) {
    const profile = unit.unit_profiles.find((each) => each.id === id);

    if (profile) {
      return { name: profile.name, units: { id: unit.id, name: unit.name } };
    }
  }

  return null;
};

export const optionName = (
  catalogue: Catalogue,
  option: CatalogueOption,
): string =>
  option.name ??
  nameOf(catalogue.weapons, option.weapon_id)?.name ??
  nameOf(catalogue.armour, option.armour_id)?.name ??
  nameOf(catalogue.wargearCards, option.wargear_card_id)?.name ??
  profileOf(catalogue, option.to_unit_profile_id)?.name ??
  "";

export const equipmentOption = (
  catalogue: Catalogue,
  option: CatalogueOption,
): EquipmentOption => {
  const profile = profileOf(catalogue, option.unit_profile_id);
  const card = nameOf(catalogue.wargearCards, option.wargear_card_id);
  const vehicleCard = nameOf(catalogue.vehicleCards, option.vehicle_card_id);

  return {
    id: option.id,
    option_group: option.option_group,
    alternative: option.alternative,
    optional: option.optional,
    models_min: option.models_min,
    models_max: option.models_max,
    models_per: option.models_per,
    whole_unit: option.whole_unit,
    quantity: option.quantity,
    grant_mode: option.grant_mode,
    restriction: option.restriction,
    note: option.note,
    profile: profile && { name: profile.name },
    upgrade: profileOf(catalogue, option.to_unit_profile_id),
    replaces: nameOf(catalogue.weapons, option.replaces_weapon_id),
    grants: nameOf(catalogue.weapons, option.weapon_id),
    grants_armour: nameOf(catalogue.armour, option.armour_id),
    replaces_armour: nameOf(catalogue.armour, option.replaces_armour_id),
    card: card && { ...card, origin: "", wargear_cards_availabilities: [] },
    vehicle_card: vehicleCard && {
      ...vehicleCard,
      origin: "",
      vehicle_cards_availabilities: [],
    },
    unit_option_categories: [...option.unit_option_categories]
      .sort((a, b) => a.position - b.position)
      .flatMap(({ position, wargear_category_id }) => {
        const section = catalogue.sections.find(
          ({ id }) => id === wargear_category_id,
        );

        return section
          ? [
              {
                position,
                wargear_categories: {
                  category: section.category,
                  wargear_items: catalogue.items
                    .filter((item) => item.wargear_category_id === section.id)
                    .map(({ special_rule_id }) => ({ special_rule_id })),
                },
              },
            ]
          : [];
      }),
  };
};
