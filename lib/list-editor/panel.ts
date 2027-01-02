import { datafaxLines } from "./blocks";
import { type CardLine, cardLines } from "./cards";
import {
  BATTLE_PACKS,
  noOtherItems,
  ONE_MODEL_BASES,
  PANEL_GROUPS,
  UPGRADE_BASES,
} from "./constants";
import { datafaxOffer } from "./datafax";
import {
  allowsNoOther,
  byPosition,
  canStepUp,
  type Character,
  charactersOf,
  heldOf,
  neededBy,
  offered,
  offeredByGroup,
  type Opening,
  openingsOf,
  optionIn,
  splitsPack,
  weaponText,
} from "./held";
import {
  heldAlone,
  inPlaceOf,
  inRuns,
  inSlot,
  isSlot,
  itemStep,
  keptBeside,
  keptWeapon,
  neededSlot,
  pairedItem,
  putDownVia,
  putsDown,
  slotOf,
  standIns,
  startingRows,
  startingStep,
} from "./items";
import { armourName, profilesOf } from "./names";
import { halvesOf, itemLines, takenLines } from "./options";
import { offeredSets } from "./sets";
import {
  type Catalogues,
  type ItemLine,
  type OfferedHalf,
  type OfferedOption,
  type OfferedSection,
  type OptionPanel,
  type StartingWeapon,
  type TakenLine,
} from "./types";
import { type VehicleCardLine, vehicleCardLines } from "./vehicle-cards";
import { priceRow, upgradeTarget, byId } from "@/lib/catalogue";
import { itemName, wordedItem } from "@/lib/item-words";
import { optionNeighbours } from "@/lib/option-order";
import { hasLead, sharesLead } from "@/lib/option-scope";
import {
  type CatalogueOption,
  equipmentOption,
  optionName,
} from "@/lib/option-words";
import { formatOptionCost, formatPoints } from "@/lib/points";
import { BASIS, VEHICLE_CARD } from "@/lib/pricing";
import type { SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export function optionPanel(
  catalogues: Catalogues,
  unit: UnitTaken,
): OptionPanel | null {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return null;
  }
  const { catalogue } = held;
  const byGroup = offeredByGroup(held, unit);
  const profiles = profilesOf(catalogues, unit);
  const openings = openingsOf(held, unit);
  const basisName = (id: number | null) =>
    byId(catalogue, "pointsBases", id) ?? null;
  const reachesOne = (option: CatalogueOption) =>
    option.models_max === 1 ||
    (option.unit_profile_id !== null &&
      profiles.find((profile) => profile.id === option.unit_profile_id)
        ?.models_max === 1) ||
    profiles.every((profile) => profile.models_max === 1);
  const barsOthers = (items: Opening["sections"][number]["items"]) => {
    const armour = armourName(catalogue, items[0]?.armour_id ?? null);
    return armour !== null &&
      items.every(
        (item) =>
          item.armour_id === items[0].armour_id && allowsNoOther(held, item.id),
      )
      ? noOtherItems(armour)
      : null;
  };
  const sectionsFor = (
    opening?: Opening,
    paired: number[] = [],
  ): OfferedSection[] =>
    opening
      ? opening.sections.map(({ section, items }) => ({
          id: section.id,
          name: section.category,
          reason: barsOthers(items),
          items: items
            .filter((item) => !paired.includes(item.id))
            .map((item) => {
              const slot = slotOf(opening, item.id);
              const neededAt = neededSlot(held, openings, opening, item.id);
              const needed = catalogue.items.find(
                (each) => each.id === neededAt?.itemId,
              );
              const points =
                needed && item.points !== null && needed.points !== null
                  ? item.points + needed.points
                  : needed
                    ? null
                    : item.points;
              const name = itemName(catalogue, item);
              return {
                slot,
                name: needed ? `${name}, ${itemName(catalogue, needed)}` : name,
                item: catalogue.itemEligibility.some(
                  (row) => row.wargear_item_id === item.id,
                )
                  ? { ...wordedItem(catalogue, item), restriction: null }
                  : wordedItem(catalogue, item),
                needed: needed ? itemName(catalogue, needed) : null,
                price: points === null ? null : formatPoints(points),
                taken: needed
                  ? unit.items.some((taken) => isSlot(taken, slot))
                  : heldAlone(held, openings, unit, slot) > 0,
                open: itemStep(held, openings, unit, slot, 1, false) !== null,
              };
            }),
        }))
      : [];
  const startingOf = (option: CatalogueOption): StartingWeapon[] => {
    const room = putDownVia(unit, option.id).length < standIns(unit, option.id);
    return startingRows(catalogue, option).map((row) => {
      const carried = !(unit.putDown ?? []).some(
        (each) => each.rowId === row.id,
      );
      const slot = pairedItem(openings, option, row.weapon_id);
      const points = slot && byId(catalogue, "items", slot.itemId)?.points;
      return {
        rowId: row.id,
        name: weaponText(catalogue, row),
        carried,
        open: !carried || room,
        paired: slot
          ? {
              price:
                !carried || points === null || points === undefined
                  ? null
                  : formatPoints(points),
              fewer:
                startingStep(held, openings, unit, option, row.id, -1) !== null,
              more:
                startingStep(held, openings, unit, option, row.id, 1) !== null,
            }
          : null,
      };
    });
  };
  const pairedOf = (option: CatalogueOption) =>
    putsDown(option)
      ? startingRows(catalogue, option).flatMap((row) => {
          const slot = pairedItem(openings, option, row.weapon_id);
          return slot ? [slot.itemId] : [];
        })
      : [];
  const characterRows = (character: Character): OfferedOption[] => {
    const own = [
      ...(byId(catalogue, "units", character.unitId)?.unit_profiles ?? []),
    ].sort((a, b) => a.position - b.position);
    return openings
      .filter((opening) => opening.character?.upgradeId === character.upgradeId)
      .map((opening) => {
        const option = equipmentOption(catalogue, opening.option);
        return {
          id: opening.option.id,
          key: `${character.upgradeId}-${opening.option.id}`,
          name: optionName(catalogue, opening.option),
          cost: null,
          taken: unit.items.some((taken) => inSlot(taken, opening)),
          open: false,
          choice: null,
          run: null,
          byName: false,
          option,
          reason: null,
          previous: null,
          members: [option],
          sections: sectionsFor(opening),
          starting: [],
          character: { profiles: own, unitId: character.unitId },
          inPlaceOf: inPlaceOf(catalogue, opening.option),
          keeps: null,
          splits: false,
          halves: null,
        };
      });
  };
  const characters = charactersOf(held, unit);
  const groups = PANEL_GROUPS.map(([key, label]) => ({
    key,
    label,
    options: byGroup[key].flatMap((option): OfferedOption[] => {
      const source = optionIn(held, option.id);
      if (!source) {
        return [];
      }
      const opening = openings.find(
        (each) => each.character === null && each.option.id === option.id,
      );
      const row = priceRow(catalogue, held.entry.id, option.id);
      const target = row ? null : upgradeTarget(catalogue, option.id);
      const { previous, members } = optionNeighbours(byGroup[key], option);
      const cost = (
        points: number | null,
        percent: number | null,
        basisId: number | null,
      ) =>
        percent === null &&
        points !== null &&
        ONE_MODEL_BASES.has(basisId) &&
        reachesOne(source)
          ? formatPoints(points)
          : formatOptionCost({
              points,
              points_percent: percent,
              points_bases: basisName(basisId),
            });
      const reason =
        neededBy(held, source).length > 0 ? source.restriction : null;
      const splits = splitsPack(held, source);
      const takenAs = unit.options.find(
        (each) => each.unitOptionId === option.id,
      );
      const halves: OfferedHalf[] | null =
        source.per_half && unit.split
          ? (["a", "b"] as const).map((half) => ({
              half,
              label: BATTLE_PACKS[half],
              cost:
                row &&
                row.points !== null &&
                row.points_percent === null &&
                row.points_basis_id === BASIS.perEntry
                  ? formatPoints(row.points / 2)
                  : null,
              taken: halvesOf(takenAs).includes(half),
            }))
          : null;
      const byName =
        members.length > 1 && members.every((member) => !member.optional);
      const choice =
        members.length > 1 &&
        hasLead(profiles, members[0]) &&
        members.every((member) => sharesLead(profiles, members[0], member))
          ? members[0] === option
            ? ("first" as const)
            : ("member" as const)
          : null;
      return [
        {
          id: option.id,
          key: String(option.id),
          name: optionName(catalogue, source),
          cost: opening
            ? null
            : row
              ? cost(row.points, row.points_percent, row.points_basis_id)
              : target && UPGRADE_BASES.has(target.points_basis_id)
                ? cost(target.points, null, target.points_basis_id)
                : null,
          taken: splits ? Boolean(unit.split) : takenAs !== undefined,
          open: splits ? true : opening ? false : canStepUp(held, unit, source),
          choice: byName
            ? members[0] === option
              ? ("first" as const)
              : ("member" as const)
            : choice,
          run: null,
          byName,
          option: {
            ...option,
            ...(keptWeapon(held, source) !== null &&
            keptBeside(held, unit, source) === null
              ? { note: null }
              : {}),
            ...(reason === null ? {} : { restriction: null }),
          },
          reason,
          previous,
          members,
          sections: sectionsFor(opening, pairedOf(source)),
          starting: opening && putsDown(source) ? startingOf(source) : [],
          character: null,
          inPlaceOf: opening ? inPlaceOf(catalogue, source) : null,
          keeps: keptBeside(held, unit, source),
          splits,
          halves,
        },
      ];
    }),
  }))
    .filter((group) => group.options.length > 0)
    .map((group) => ({
      ...group,
      options: inRuns(profiles, group.options).flatMap((row) => [
        row,
        ...characters
          .filter((character) => character.upgradeId === row.id)
          .flatMap(characterRows),
      ]),
    }));
  const sets = offeredSets(catalogues, unit);
  const datafax = datafaxOffer(catalogues, held, unit);
  const boughtBy = held.vehicle?.viaOptionId ?? null;
  const shown =
    (sets.length > 0 || (datafax.length > 0 && boughtBy === null)) &&
    !groups.some((group) => group.key === "wargear")
      ? [
          {
            key: PANEL_GROUPS[0][0],
            label: PANEL_GROUPS[0][1],
            options: [] as OfferedOption[],
          },
          ...groups,
        ]
      : groups;
  return shown.length === 0
    ? null
    : {
        unitId: held.entry.unit_id,
        profiles,
        sets,
        datafax,
        boughtBy,
        groups: shown,
      };
}

export function hasOptionPanel(
  catalogues: Catalogues,
  unit: UnitTaken,
): boolean {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return false;
  }
  const byGroup = offeredByGroup(held, unit);
  return (
    PANEL_GROUPS.some(([key]) =>
      byGroup[key].some((option) => optionIn(held, option.id) !== undefined),
    ) ||
    offeredSets(catalogues, unit).length > 0 ||
    ((held.vehicle?.viaOptionId ?? null) === null &&
      datafaxOffer(catalogues, held, unit).length > 0)
  );
}

export function inPanelOrder(catalogues: Catalogues, unit: UnitTaken) {
  const held = heldOf(catalogues, unit);
  const putDown = unit.putDown ?? [];
  if (!held || (unit.options.length < 2 && putDown.length < 2)) {
    return unit;
  }
  const order = offered(held, unit).map((option) => option.id);
  const rank = (optionId: number) => {
    const index = order.indexOf(optionId);
    return index === -1 ? order.length : index;
  };
  const rows = profilesOf(catalogues, unit).flatMap((profile) =>
    byPosition(profile.unit_profile_weapons).map((row) => row.id),
  );
  const sorted = {
    ...unit,
    options: [...unit.options].sort(
      (a, b) => rank(a.unitOptionId) - rank(b.unitOptionId),
    ),
  };
  return putDown.length < 2
    ? sorted
    : {
        ...sorted,
        putDown: [...putDown].sort(
          (a, b) =>
            rank(a.viaOptionId) - rank(b.viaOptionId) ||
            rows.indexOf(a.rowId) - rows.indexOf(b.rowId),
        ),
      };
}

export type PanelPairs = {
  options: Map<number, TakenLine>;
  items: Map<string, ItemLine>;
  cards: Map<string, CardLine>;
  vehicleCards: Map<number, VehicleCardLine>;
};

export function panelPairs(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[] = [unit],
): PanelPairs {
  const aboveOne = <Line extends { holdFewer: boolean }>(lines: Line[]) =>
    lines.filter((line) => line.holdFewer);
  return {
    options: new Map(
      aboveOne(takenLines(catalogues, unit, undefined)).map((line) => [
        line.optionId,
        line,
      ]),
    ),
    items: new Map(
      aboveOne(itemLines(catalogues, unit)).map((line) => [line.key, line]),
    ),
    cards: new Map(
      aboveOne(cardLines(catalogues, unit, undefined, army)).map((line) => [
        line.key,
        line,
      ]),
    ),
    vehicleCards: new Map(
      aboveOne([
        ...datafaxLines(catalogues, unit, undefined)
          .taken.filter((line) => line.swapped > 0)
          .map((line): VehicleCardLine => ({
            key: `vehicle-card-${VEHICLE_CARD.heavyFlamer}`,
            cardId: VEHICLE_CARD.heavyFlamer,
            name: line.name,
            label: line.label,
            price: line.price,
            stepped: line.stepped,
            more: line.more,
            holdFewer: line.holdFewer,
            holdMore: line.holdMore,
          })),
        ...vehicleCardLines(catalogues, list, unit, undefined).taken,
      ]).map((line) => [line.cardId, line]),
    ),
  };
}
