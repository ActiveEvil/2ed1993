import type { WordedItem } from "@/components/ItemWords";
import type { Catalogue } from "@/lib/catalogue";

export type CatalogueItem = Catalogue["items"][number];

const nameOf = (
  rows: { id: number; name: string }[],
  id: number | null,
): { name: string } | null => {
  const row = id === null ? undefined : rows.find((each) => each.id === id);

  return row ? { name: row.name } : null;
};

export const itemName = (catalogue: Catalogue, item: CatalogueItem): string =>
  nameOf(catalogue.armour, item.armour_id)?.name ??
  nameOf(catalogue.weapons, item.weapon_id)?.name ??
  nameOf(catalogue.specialRules, item.special_rule_id)?.name ??
  "";

export const wordedItem = (
  catalogue: Catalogue,
  item: CatalogueItem,
): WordedItem => {
  const rule = nameOf(catalogue.specialRules, item.special_rule_id);

  return {
    restriction: item.restriction,
    armour: nameOf(catalogue.armour, item.armour_id),
    weapons: nameOf(catalogue.weapons, item.weapon_id),
    units: null,
    special_rule: rule && { ...rule, anchor: null, rules: null },
    wargear_item_components: catalogue.itemComponents
      .filter((component) => component.wargear_item_id === item.id)
      .map((component) => {
        const card = nameOf(catalogue.wargearCards, component.wargear_card_id);

        return {
          id: component.id,
          quantity: component.quantity,
          weapons: nameOf(catalogue.weapons, component.weapon_id),
          armour: nameOf(catalogue.armour, component.armour_id),
          card: card && {
            ...card,
            origin: "",
            wargear_cards_availabilities: [],
          },
        };
      }),
  };
};
