import { number, plural } from "@/lib/allowance";
import {
  deckCardAnchorId,
  generateAnchorId,
  ruleHref,
  wargearCardHref,
} from "@/lib/anchors";
import type { WargearCardRef } from "@/lib/option-scope";
import Link from "next/link";
import { Fragment } from "react";

export type WordedItem = {
  restriction: string | null;
  armour: { name: string } | null;
  weapons: { name: string } | null;
  units: Parameters<typeof datafaxHref>[0] | null;
  special_rule: {
    name: string;
    anchor: string | null;
    rules: { name: string; rule_categories: { slug: string } } | null;
  } | null;
  wargear_item_components: {
    id: number;
    quantity: number;
    weapons: { name: string } | null;
    armour: { name: string } | null;
    card: WargearCardRef | null;
  }[];
};

type ItemRule = NonNullable<WordedItem["special_rule"]>;
type ItemComponent = WordedItem["wargear_item_components"][number];

export const datafaxHref = (unit: {
  name: string;
  factions: { slug: string; parent: { slug: string } | null } | null;
  unit_types: { name: string };
  datafaxes: { origin: string } | null;
}): string | null => {
  const page =
    unit.unit_types.name === "Fortification"
      ? "fortifications"
      : (unit.factions?.parent?.slug ?? unit.factions?.slug);

  return unit.datafaxes && page
    ? `/datafaxes/${page}#${deckCardAnchorId(unit.name, unit.datafaxes.origin)}`
    : null;
};

export const ruleAnchor = (rule: ItemRule): string =>
  rule.anchor ?? generateAnchorId(rule.name);

const ruleTarget = (rule: ItemRule): { name: string; href: string } => ({
  name: rule.name,
  href: rule.rules ? ruleHref(rule.rules, rule.anchor) : `#${ruleAnchor(rule)}`,
});

const componentTarget = (
  component: ItemComponent,
): { name: string; href: string } | null =>
  component.weapons
    ? {
        name: component.weapons.name,
        href: `/wargear/weapons#${generateAnchorId(component.weapons.name)}`,
      }
    : component.armour
      ? {
          name: component.armour.name,
          href: `/wargear/armour#${generateAnchorId(component.armour.name)}`,
        }
      : component.card
        ? {
            name: component.card.name,
            href: wargearCardHref(component.card),
          }
        : null;

export const itemParts = (item: WordedItem) =>
  item.wargear_item_components.flatMap((component) => {
    const target = componentTarget(component);

    if (!target) {
      return [];
    }

    const many = component.quantity > 1;

    return [
      {
        id: component.id,
        href: target.href,
        count: many ? `${number(component.quantity)} ` : "",
        name: many ? plural(target.name) : target.name,
      },
    ];
  });

export const itemTarget = (item: WordedItem) =>
  item.armour
    ? {
        name: item.armour.name,
        href: `/wargear/armour#${generateAnchorId(item.armour.name)}`,
      }
    : item.weapons
      ? {
          name: item.weapons.name,
          href: `/wargear/weapons#${generateAnchorId(item.weapons.name)}`,
        }
      : item.units
        ? {
            name: item.units.name,
            href: datafaxHref(item.units),
          }
        : item.special_rule
          ? ruleTarget(item.special_rule)
          : null;

export const ItemWords: React.FC<{
  item: WordedItem;
  links?: boolean;
  after?: string;
  stacked?: boolean;
}> = ({ item, links = true, after, stacked = false }) => {
  const target = itemTarget(item);

  if (!target) {
    return null;
  }

  const parts = itemParts(item);

  return (
    <>
      {after ? (
        <span>
          <span className="whitespace-nowrap">{target.name}</span>
          {after}
        </span>
      ) : target.href === null || !links ? (
        <span className="whitespace-nowrap">{target.name}</span>
      ) : (
        <Link
          href={target.href}
          className="whitespace-nowrap underline underline-offset-4"
        >
          {target.name}
        </Link>
      )}
      {(parts.length > 0 || item.restriction) && (
        <span className={stacked ? "block text-sm" : "text-sm"}>
          (
          {parts.map((part, index) => (
            <Fragment key={part.id}>
              {index === 0
                ? "with "
                : index === parts.length - 1
                  ? " and "
                  : ", "}
              {part.count}
              {links ? (
                <Link href={part.href} className="underline underline-offset-4">
                  {part.name}
                </Link>
              ) : (
                part.name
              )}
            </Fragment>
          ))}
          {parts.length > 0 && item.restriction && "; "}
          {item.restriction})
        </span>
      )}
    </>
  );
};
