import { ANY_ARMY, MAGAZINES } from "./cards";
import { NO_PRICE } from "./constants";
import {
  datafaxHeld,
  datafaxName,
  type DatafaxRow,
  datafaxRows,
  datafaxStep,
  freeOf,
  isFixed,
  picksOf,
  settled,
} from "./datafax";
import { byPosition, type Held, heldOf } from "./held";
import { magazineOff } from "./names";
import { type Catalogues } from "./types";
import { type Catalogue } from "@/lib/catalogue";
import { TIMES } from "@/lib/option-scope";
import { formatPoints } from "@/lib/points";
import {
  type UnitPrice,
  VEHICLE_CARD,
  WEAPON,
  pricedPerLocation,
  pricedPerWeapon,
  vehicleCardRate,
  sum,
} from "@/lib/pricing";
import type { SavedList } from "@/lib/saved-list";
import { type UnitTaken, type VehicleCardTaken } from "@/lib/taken";

export function stepDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
  by: 1 | -1,
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const next = datafaxStep(rows, picks, unit, rowId, by);
  return next ? withFittings(catalogues, next) : unit;
}

export function dropDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
  rowId: number,
): UnitTaken {
  const { rows, picks } = datafaxHeld(catalogues, unit);
  const row = rows.find((each) => each.id === rowId);
  return !row || picksOf(picks, rowId) === 0 || row === freeOf(rows, row)
    ? unit
    : withFittings(catalogues, {
        ...unit,
        datafaxWeapons: settled(
          rows,
          picks.filter((pick) => pick.rowId !== rowId),
        ),
      });
}

const VEHICLE_CARDS = "Vehicle cards";

type VehicleCard = Catalogue["vehicleCards"][number];

export type OfferedVehicleCard = {
  cardId: number;
  name: string;
  source: string | null;
  price: string | null;
  taken: boolean;
  open: boolean;
  why: string | null;
  remark: string | null;
  locations: OfferedLocation[];
};

export type OfferedLocation = {
  id: number;
  name: string;
  price: string;
  fitted: boolean;
  open: boolean;
};

export type VehicleCardOffer = {
  label: string;
  decks: { id: number; name: string; cards: OfferedVehicleCard[] }[];
};

export type VehicleCardLine = {
  key: string;
  cardId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
};

export function vehicleOf(held: Held) {
  const unit = held.vehicle?.unit;
  return unit?.datafaxes ? { unit, datafax: unit.datafaxes } : null;
}

const webLocations = (held: Held) =>
  byPosition(vehicleOf(held)?.datafax.datafax_locations ?? []).filter(
    (row) => row.damage_chart_id !== null,
  );

const carriedCards = (held: Held): number[] =>
  byPosition(
    held.catalogue.units.find((row) => row.id === held.entry.unit_id)
      ?.unit_profiles ?? [],
  ).flatMap((profile) =>
    byPosition(profile.unit_profile_vehicle_cards).map(
      (row) => row.vehicle_card_id,
    ),
  );

function vehicleAdmitted(
  catalogue: Catalogue,
  card: VehicleCard,
  unit: { id: number; unit_type_id: number | null },
) {
  if (!card.narrower_than_deck) {
    return true;
  }
  const rows = catalogue.vehicleCardEligibility.filter(
    (row) =>
      row.vehicle_card_id === card.id &&
      (row.unit_id === unit.id ||
        (row.unit_type_id !== null && row.unit_type_id === unit.unit_type_id)),
  );
  return rows.length > 0 && rows.every((row) => !row.excluded);
}

function fittingCards(
  held: Held,
  unit: UnitTaken,
): { card: VehicleCard; deckId: number }[] {
  const { catalogue } = held;
  const vehicle = vehicleOf(held);
  if (!vehicle) {
    return [];
  }
  const own = vehicle.datafax.vehicle_card_availability_id;
  const carried = carriedCards(held);
  const bolter = heavyBolter(held, unit);
  return catalogue.vehicleCards.flatMap((card) => {
    const holds = (deckId: number | null) =>
      card.vehicle_cards_availabilities.some(
        (row) => row.availability_id === deckId,
      );
    const deckId = holds(own) ? own : holds(ANY_ARMY) ? ANY_ARMY : null;
    return deckId !== null &&
      vehicleCardRate(catalogue, unit, card) !== null &&
      vehicleAdmitted(catalogue, card, vehicle.unit) &&
      (!fitsBolter(card.id) || bolter !== null) &&
      (!pricedPerLocation(card) || webLocations(held).length > 0) &&
      !carried.includes(card.id)
      ? [{ card, deckId }]
      : [];
  });
}

const vehicleCardSource = (card: VehicleCard) =>
  MAGAZINES.some((name) => card.origin.startsWith(name)) ? card.origin : null;

const vehicleCardsOn = (unit: UnitTaken, cardId: number) =>
  (unit.vehicleCards ?? []).find((taken) => taken.cardId === cardId);

const needMet = (unit: UnitTaken, card: VehicleCard) =>
  card.needs_vehicle_card_id === null ||
  vehicleCardsOn(unit, card.needs_vehicle_card_id) !== undefined;

const fitsBolter = (cardId: number) =>
  cardId === VEHICLE_CARD.heavyFlamer || cardId === VEHICLE_CARD.ammoFeed;

const fittedOn = (unit: UnitTaken, cardId: number, rowId: number) => {
  const row = vehicleCardsOn(unit, cardId)?.rows?.find(
    (each) => each.rowId === rowId,
  );
  return row ? (row.weapons ?? 1) : 0;
};

type HeavyBolter = {
  row: DatafaxRow;
  linked: boolean;
  mounted: number;
  swapped: number;
  fed: number;
};

export function heavyBolter(held: Held, unit: UnitTaken): HeavyBolter | null {
  const rows = datafaxRows(held);
  const row = rows.find(
    (each) =>
      each.weapon_id === WEAPON.heavyBolter && each.built_in_of === null,
  );
  if (!row) {
    return null;
  }
  const linked = row.linked_group !== null;
  const times = isFixed(row)
    ? 1
    : picksOf(settled(rows, unit.datafaxWeapons), row.id);
  return {
    row,
    linked,
    mounted: times * (linked ? 1 : row.quantity),
    swapped: fittedOn(unit, VEHICLE_CARD.heavyFlamer, row.id),
    fed: fittedOn(unit, VEHICLE_CARD.ammoFeed, row.id),
  };
}

function swapRemark(catalogue: Catalogue, bolter: HeavyBolter, to: string) {
  const from = datafaxName(catalogue, bolter.row);
  if (bolter.linked) {
    return `The Twin-Linked ${from}s become one ${to} at no cost.`;
  }
  return bolter.row.quantity > 1
    ? `Each ${from} swapped becomes a ${to}.`
    : `The ${from} becomes a ${to}.`;
}

const roomFor = (bolter: HeavyBolter | null, cardId: number) =>
  !bolter
    ? 0
    : cardId === VEHICLE_CARD.heavyFlamer
      ? bolter.mounted
      : bolter.mounted - Math.min(bolter.swapped, bolter.mounted);

const fittedCard = (
  cardId: number,
  rowId: number,
  weapons: number,
): VehicleCardTaken => ({
  cardId,
  rows: [{ rowId, ...(weapons > 1 ? { weapons } : {}) }],
});

function withFittings(catalogues: Catalogues, unit: UnitTaken): UnitTaken {
  const cards = unit.vehicleCards ?? [];
  if (!cards.some((taken) => fitsBolter(taken.cardId))) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const bolter = held ? heavyBolter(held, unit) : null;
  const swapped = Math.min(
    bolter?.swapped ?? 0,
    roomFor(bolter, VEHICLE_CARD.heavyFlamer),
  );
  const fed = Math.min(bolter?.fed ?? 0, (bolter?.mounted ?? 0) - swapped);
  const next = cards.flatMap((taken): VehicleCardTaken[] => {
    if (!fitsBolter(taken.cardId)) {
      return [taken];
    }
    const weapons = taken.cardId === VEHICLE_CARD.heavyFlamer ? swapped : fed;
    if (!bolter || weapons <= 0) {
      return [];
    }
    const [only] = taken.rows ?? [];
    return [
      taken.rows?.length === 1 &&
      taken.count === undefined &&
      only.rowId === bolter.row.id &&
      (only.weapons ?? 1) === weapons
        ? taken
        : fittedCard(taken.cardId, bolter.row.id, weapons),
    ];
  });
  return next.length === cards.length &&
    next.every((each, index) => each === cards[index])
    ? unit
    : withVehicleCards(unit, next);
}

export function vehicleCardOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): VehicleCardOffer | null {
  const held = heldOf(catalogues, unit);
  const fitting = held ? fittingCards(held, unit) : [];
  if (!held || fitting.length === 0) {
    return null;
  }
  const { catalogue } = held;
  const bolter = heavyBolter(held, unit);
  return {
    label: VEHICLE_CARDS,
    decks: [...catalogue.availabilities]
      .sort(
        (a, b) =>
          Number(b.id === ANY_ARMY) - Number(a.id === ANY_ARMY) ||
          a.position - b.position,
      )
      .map((deck) => ({
        id: deck.id,
        name: deck.name,
        cards: fitting
          .filter((each) => each.deckId === deck.id)
          .map(({ card }) => card)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((card): OfferedVehicleCard => {
            const source = vehicleCardSource(card);
            const off = magazineOff(list, source);
            const rate = vehicleCardRate(catalogue, unit, card);
            const taken = vehicleCardsOn(unit, card.id) !== undefined;
            const freePair =
              card.id === VEHICLE_CARD.heavyFlamer && bolter?.linked === true;
            return {
              cardId: card.id,
              name: card.name,
              source,
              price:
                rate === null || pricedPerLocation(card)
                  ? null
                  : "points" in rate
                    ? formatPoints(freePair ? 0 : rate.points)
                    : `+${rate.percent}%`,
              taken,
              open:
                !taken &&
                off === null &&
                needMet(unit, card) &&
                (!fitsBolter(card.id) || roomFor(bolter, card.id) > 0),
              why: off && `${off.option} is off.`,
              remark:
                card.id === VEHICLE_CARD.heavyFlamer && bolter
                  ? swapRemark(catalogue, bolter, card.name)
                  : null,
              locations: pricedPerLocation(card)
                ? webLocations(held).map((row) => {
                    const fitted =
                      vehicleCardsOn(unit, card.id)?.locations?.includes(
                        row.id,
                      ) ?? false;
                    return {
                      id: row.id,
                      name: row.name,
                      price: formatPoints(card.points),
                      fitted,
                      open: fitted || (off === null && needMet(unit, card)),
                    };
                  })
                : [],
            };
          }),
      }))
      .filter((deck) => deck.cards.length > 0),
  };
}

function withVehicleCards(
  unit: UnitTaken,
  cards: VehicleCardTaken[],
): UnitTaken {
  const next: UnitTaken = { ...unit, vehicleCards: cards };
  if (cards.length === 0) {
    delete next.vehicleCards;
  }
  return next;
}

export function stepVehicleCard(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  cardId: number,
  by: 1 | -1,
  holding = false,
): UnitTaken {
  const taken = vehicleCardsOn(unit, cardId);
  const held = heldOf(catalogues, unit);
  const bolter = held ? heavyBolter(held, unit) : null;
  const fitted = !taken
    ? 0
    : fitsBolter(cardId)
      ? fittedOn(unit, cardId, bolter?.row.id ?? 0)
      : (taken.count ?? 1);
  const counted = (count: number): VehicleCardTaken =>
    fitsBolter(cardId)
      ? fittedCard(cardId, bolter?.row.id ?? 0, count)
      : { cardId, ...(count > 1 ? { count } : {}) };
  const set = (count: number) =>
    withFittings(
      catalogues,
      withVehicleCards(
        unit,
        taken
          ? (unit.vehicleCards ?? []).map((each) =>
              each === taken ? counted(count) : each,
            )
          : [...(unit.vehicleCards ?? []), counted(count)],
      ),
    );
  if (by < 0) {
    if (!taken || (holding && fitted <= 1)) {
      return unit;
    }
    return fitted <= 1
      ? removeVehicleCard(catalogues, unit, cardId)
      : set(fitted - 1);
  }
  const card = held
    ? fittingCards(held, unit).find((each) => each.card.id === cardId)?.card
    : undefined;
  if (
    !card ||
    magazineOff(list, vehicleCardSource(card)) !== null ||
    !needMet(unit, card)
  ) {
    return unit;
  }
  if (!pricedPerWeapon(card)) {
    return taken || pricedPerLocation(card) ? unit : set(1);
  }
  return fitsBolter(cardId) && fitted >= roomFor(bolter, cardId)
    ? unit
    : set(fitted + 1);
}

export function fitLocation(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  cardId: number,
  locationId: number,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const card = held
    ? fittingCards(held, unit).find((each) => each.card.id === cardId)?.card
    : undefined;
  if (!held || !card || !pricedPerLocation(card)) {
    return unit;
  }
  const offered = webLocations(held).map((row) => row.id);
  if (!offered.includes(locationId)) {
    return unit;
  }
  const taken = vehicleCardsOn(unit, cardId);
  const fitted = taken?.locations ?? [];
  const adding = !fitted.includes(locationId);
  if (
    adding &&
    (magazineOff(list, vehicleCardSource(card)) !== null ||
      !needMet(unit, card))
  ) {
    return unit;
  }
  const locations = offered.filter((id) =>
    id === locationId ? adding : fitted.includes(id),
  );
  if (locations.length === 0) {
    return removeVehicleCard(catalogues, unit, cardId);
  }
  const cards = unit.vehicleCards ?? [];
  return withVehicleCards(
    unit,
    taken
      ? cards.map((each) => (each === taken ? { cardId, locations } : each))
      : [...cards, { cardId, locations }],
  );
}

export function removeVehicleCard(
  catalogues: Catalogues,
  unit: UnitTaken,
  cardId: number,
): UnitTaken {
  const cards = catalogues.get(unit.listId)?.vehicleCards ?? [];
  const needs = (taken: VehicleCardTaken) =>
    cards.find((card) => card.id === taken.cardId)?.needs_vehicle_card_id ===
    cardId;
  return withVehicleCards(
    unit,
    (unit.vehicleCards ?? []).filter(
      (taken) => taken.cardId !== cardId && !needs(taken),
    ),
  );
}

export function reconcileDatafax(
  catalogues: Catalogues,
  unit: UnitTaken,
): UnitTaken {
  if (unit.datafaxWeapons.length === 0) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const rows = held ? datafaxRows(held) : [];
  const kept = unit.datafaxWeapons.filter((pick) =>
    rows.some((row) => row.id === pick.rowId),
  );
  return kept.length === unit.datafaxWeapons.length
    ? unit
    : { ...unit, datafaxWeapons: kept };
}

export function reconcileVehicleCards(
  catalogues: Catalogues,
  unit: UnitTaken,
): UnitTaken {
  const taken = unit.vehicleCards ?? [];
  if (taken.length === 0) {
    return unit;
  }
  const held = heldOf(catalogues, unit);
  const fitting = held ? fittingCards(held, unit) : [];
  let kept = taken.filter(
    (each, index) =>
      fitting.some(({ card }) => card.id === each.cardId) &&
      taken.findIndex((other) => other.cardId === each.cardId) === index,
  );
  const offered = held ? webLocations(held).map((row) => row.id) : [];
  kept = kept.flatMap((each): VehicleCardTaken[] => {
    const card = fitting.find(({ card }) => card.id === each.cardId)?.card;
    if (!card || !pricedPerLocation(card)) {
      return [each];
    }
    const locations = offered.filter((id) => each.locations?.includes(id));
    if (locations.length === 0) {
      return [];
    }
    const settledAlready =
      each.count === undefined &&
      each.rows === undefined &&
      each.locations?.length === locations.length &&
      each.locations.every((id, index) => id === locations[index]);
    return [settledAlready ? each : { cardId: each.cardId, locations }];
  });
  for (;;) {
    const met = kept.filter((each) => {
      const need = fitting.find(({ card }) => card.id === each.cardId)?.card
        .needs_vehicle_card_id;
      return need === null || kept.some((other) => other.cardId === need);
    });
    if (met.length === kept.length) {
      break;
    }
    kept = met;
  }
  return withFittings(
    catalogues,
    kept.length === taken.length &&
      kept.every((each, index) => each === taken[index])
      ? unit
      : withVehicleCards(unit, kept),
  );
}

export function vehicleCardLines(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  price: UnitPrice | undefined,
): { carried: string | null; taken: VehicleCardLine[] } {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return { carried: null, taken: [] };
  }
  const cards = held.catalogue.vehicleCards;
  const nameOf = (cardId: number) =>
    cards.find((card) => card.id === cardId)?.name ?? "";
  const bolter = heavyBolter(held, unit);
  const feeds = roomFor(bolter, VEHICLE_CARD.ammoFeed);
  return {
    carried: carriedCards(held).map(nameOf).join(", ") || null,
    taken: (unit.vehicleCards ?? [])
      .filter((taken) => taken.cardId !== VEHICLE_CARD.heavyFlamer)
      .map((taken): VehicleCardLine => {
        const card = cards.find((each) => each.id === taken.cardId);
        const name = card?.name ?? "";
        const fed = taken.cardId === VEHICLE_CARD.ammoFeed;
        const counted = card !== undefined && pricedPerWeapon(card);
        const fitted = !counted
          ? 1
          : fed
            ? Math.max(bolter?.fed ?? 1, 1)
            : (taken.count ?? 1);
        const more = counted && (!fed || fitted < feeds);
        const fittedTo =
          card !== undefined && pricedPerLocation(card)
            ? webLocations(held)
                .filter((row) => taken.locations?.includes(row.id))
                .map((row) => row.name)
            : [];
        const lines = (price?.lines ?? []).filter(
          (line) =>
            (line.key === "vehicle_card" ||
              line.key === "vehicle_card_percent") &&
            line.rows.some(
              (row) => row.table === "vehicle_cards" && row.id === taken.cardId,
            ),
        );
        return {
          key: `vehicle-card-${taken.cardId}`,
          cardId: taken.cardId,
          name,
          label:
            fittedTo.length > 0
              ? `${name} (${fittedTo.join(", ")})`
              : fitted > 1
                ? `${name} ${TIMES}${fitted}`
                : name,
          price:
            lines.length === 0
              ? NO_PRICE
              : formatPoints(sum(lines.map((line) => line.amount))),
          stepped: counted && (!fed || feeds > 1),
          more,
          holdFewer: fitted > 1,
          holdMore: more,
        };
      }),
  };
}
