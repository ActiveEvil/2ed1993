import { NO_PRICE } from "./constants";
import {
  byPosition,
  countOf,
  type Held,
  heldOf,
  kindOf,
  modelsOpen,
  optionIn,
  profileRow,
  upgradesOf,
} from "./held";
import { holderName, magazineOff } from "./names";
import {
  type Catalogues,
  type HeldCard,
  type Profile,
  type UnitHolder,
} from "./types";
import { type Catalogue, setCounts } from "@/lib/catalogue";
import { DASH } from "@/lib/option-scope";
import { type CatalogueOption } from "@/lib/option-words";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, cardPoints, sum } from "@/lib/pricing";
import type { SavedList } from "@/lib/saved-list";
import {
  type OptionTaken,
  type UnitTaken,
  type WargearCardTaken,
} from "@/lib/taken";

export const ANY_ARMY = 1;

const TERMINATOR_ARMOUR = 10;

export const MAGAZINES = ["White Dwarf", "Citadel Journal"];

const WARGEAR_CARDS = "Wargear cards";

type Card = Catalogue["wargearCards"][number];

type Deck = Catalogue["availabilities"][number];

export type OfferedCard = {
  cardId: number;
  name: string;
  source: string | null;
  price: string | null;
  taken: boolean;
  open: boolean;
  why: string | null;
  heldBy: UnitHolder[];
};

export type OfferedCardGroup = {
  profileId: number;
  label: string;
  limit: number;
  decks: { id: number; name: string; cards: OfferedCard[] }[];
};

export type CardLine = {
  key: string;
  profileId: number;
  cardId: number;
  name: string;
  label: string;
  price: string;
  stepped: boolean;
  more: boolean;
  holdFewer: boolean;
  holdMore: boolean;
  heldBy: UnitHolder[];
};

type CardHolder = {
  profile: Profile;
  unitId: number;
  own: boolean;
  models: number;
  limit: number;
  held: number[];
  room: number;
};

type CardGroup = { holder: CardHolder; cards: { card: Card; deck: Deck }[] };

export function takenCount(
  held: Held,
  unit: UnitTaken,
  option: CatalogueOption,
  taken: OptionTaken,
): number {
  const kind = kindOf(held, option);
  return kind === "whole"
    ? modelsOpen(held.catalogue, unit, option)
    : countOf(taken, kind);
}

export const cardName = (catalogue: Catalogue, id: number | null) =>
  catalogue.wargearCards.find((card) => card.id === id)?.name ?? "";

const isCardGrant = (option: CatalogueOption) =>
  !option.optional &&
  option.alternative === 0 &&
  (option.wargear_card_id ?? null) !== null;

export const cardGrants = (held: Held) =>
  byPosition(held.options.filter(isCardGrant));

export const grantProfile = (profiles: Profile[], option: CatalogueOption) =>
  option.unit_profile_id ??
  (
    profiles.find((profile) => (profile.wargear_cards_max ?? 0) > 0) ??
    profiles[0]
  )?.id ??
  null;

const cardSource = (card: Card) =>
  MAGAZINES.some((name) => card.origin.startsWith(name)) ? card.origin : null;

const takenCards = (unit: UnitTaken, profileId: number) =>
  (unit.wargearCards ?? []).filter((taken) => taken.profileId === profileId);

const cardsUsed = (unit: UnitTaken, profileId: number) =>
  sum(takenCards(unit, profileId).map((taken) => taken.holders ?? 1));

function cardHolders(held: Held, unit: UnitTaken): CardHolder[] {
  const { catalogue } = held;
  const profiles = byPosition(
    catalogue.units.find((row) => row.id === held.entry.unit_id)
      ?.unit_profiles ?? [],
  );
  const grants = cardGrants(held);
  const moved = (
    profileId: number,
    side: "unit_profile_id" | "to_unit_profile_id",
  ) =>
    sum(
      held.options
        .filter(
          (option) =>
            option[side] === profileId &&
            option.to_unit_profile_id !== null &&
            (side === "unit_profile_id" ||
              profiles.some((each) => each.id === option.to_unit_profile_id)),
        )
        .map((option) => {
          const taken = unit.options.find(
            (each) => each.unitOptionId === option.id,
          );
          return taken ? takenCount(held, unit, option, taken) : 0;
        }),
    );
  const modelsOf = (profile: Profile) =>
    Math.max(
      (unit.models[profile.id] ?? 0) +
        moved(profile.id, "to_unit_profile_id") -
        moved(profile.id, "unit_profile_id"),
      0,
    );
  const holder = (
    profile: Profile,
    unitId: number,
    own: boolean,
    models: number,
  ): CardHolder => {
    const granted = own
      ? grants
          .filter((option) => grantProfile(profiles, option) === profile.id)
          .map((option) => option.wargear_card_id ?? 0)
      : [];
    const starting = profile.unit_profile_wargear_cards;
    const limit = profile.wargear_cards_max ?? 0;
    const fixed =
      granted.length +
      starting.filter((row) => row.counts_towards_limit).length;
    return {
      profile,
      unitId,
      own,
      models,
      limit,
      held: [...granted, ...starting.map((row) => row.wargear_card_id)],
      room: Math.max(limit - fixed, 0) * models,
    };
  };
  return [
    ...profiles.map((profile) =>
      holder(profile, held.entry.unit_id, true, modelsOf(profile)),
    ),
    ...upgradesOf(held, unit).flatMap((character) => {
      const profile = profileRow(catalogue, character.profileId);
      const option = optionIn(held, character.upgradeId);
      const taken = unit.options.find(
        (each) => each.unitOptionId === character.upgradeId,
      );
      return profile && option && taken
        ? [
            holder(
              profile,
              character.unitId,
              false,
              takenCount(held, unit, option, taken),
            ),
          ]
        : [];
    }),
  ];
}

type CardCounts = Map<number, { count: number; holders: UnitHolder[] }>;

export const cardAllowance = (card: Card): number =>
  card.rarity === "Unique"
    ? 1
    : card.rarity === "Rare"
      ? sum(card.wargear_card_printings.map((printing) => printing.copies))
      : Infinity;

export function cardsHeld(
  catalogues: Catalogues,
  army: UnitTaken[],
): CardCounts {
  const counts: CardCounts = new Map();
  for (const unit of army) {
    const held = heldOf(catalogues, unit);
    if (!held) {
      continue;
    }
    const holder = { key: unit.key, name: holderName(catalogues, army, unit) };
    const add = (cardId: number, by: number) => {
      const card = held.catalogue.wargearCards.find(
        (each) => each.id === cardId,
      );
      if (!card || by < 1 || card.rarity === "Uncommon") {
        return;
      }
      const at = counts.get(cardId) ?? { count: 0, holders: [] };
      counts.set(cardId, {
        count: at.count + by,
        holders: at.holders.some((each) => each.key === unit.key)
          ? at.holders
          : [...at.holders, holder],
      });
    };
    for (const taken of unit.wargearCards ?? []) {
      add(taken.cardId, taken.holders ?? 1);
    }
    for (const option of cardGrants(held)) {
      add(option.wargear_card_id ?? 0, 1);
    }
    for (const each of cardHolders(held, unit)) {
      for (const row of each.profile.unit_profile_wargear_cards) {
        add(row.wargear_card_id, each.models);
      }
    }
  }
  return counts;
}

const withUnit = (army: UnitTaken[], unit: UnitTaken): UnitTaken[] =>
  army.some((each) => each.key === unit.key)
    ? army.map((each) => (each.key === unit.key ? unit : each))
    : [...army, unit];

const atCount = (counts: CardCounts, card: Card, adding: number) =>
  (counts.get(card.id)?.count ?? 0) + adding > cardAllowance(card);

export function heldCards(
  catalogues: Catalogues,
  unit: UnitTaken,
  army: UnitTaken[],
): HeldCard[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const grants = cardGrants(held);
  if (grants.length === 0) {
    return [];
  }
  const counts = cardsHeld(catalogues, army);
  const name = holderName(catalogues, army, unit);
  const subject = name.charAt(0).toUpperCase() + name.slice(1);
  return grants.flatMap((option) => {
    const card = held.catalogue.wargearCards.find(
      (each) => each.id === option.wargear_card_id,
    );
    return card && atCount(counts, card, 1)
      ? [
          {
            cardId: card.id,
            card: card.name,
            unit: subject,
            holders: counts.get(card.id)?.holders ?? [],
          },
        ]
      : [];
  });
}

function hasMastery(held: Held, unit: UnitTaken, holder: CardHolder) {
  return (
    (holder.profile.mastery_level ?? 0) > 0 ||
    (holder.own &&
      unit.options.some((taken) => {
        const option = optionIn(held, taken.unitOptionId);
        return (
          option !== undefined &&
          kindOf(held, option) === "levels" &&
          (taken.levels ?? 1) >= 1
        );
      }))
  );
}

function wearsTerminatorArmour(
  held: Held,
  unit: UnitTaken,
  holder: CardHolder,
): boolean {
  const { catalogue } = held;
  const { profile } = holder;
  const sets = holder.own
    ? setCounts(profile, unit)
        .filter((count) => count.models > 0)
        .map((count) => count.alternative)
    : [profile.default_alternative];
  const reaches = (profileId: number | null) =>
    profileId === null ? holder.own : profileId === profile.id;
  return (
    profile.unit_profile_armour.some(
      (row) =>
        row.armour_id === TERMINATOR_ARMOUR &&
        (row.alternative === 0 || sets.includes(row.alternative)),
    ) ||
    unit.options.some((taken) => {
      const option = optionIn(held, taken.unitOptionId);
      return (
        option?.armour_id === TERMINATOR_ARMOUR &&
        reaches(option.unit_profile_id)
      );
    }) ||
    unit.items.some((taken) => {
      const gives =
        catalogue.items.find((item) => item.id === taken.itemId)?.armour_id ===
          TERMINATOR_ARMOUR ||
        catalogue.itemComponents.some(
          (part) =>
            part.wargear_item_id === taken.itemId &&
            part.armour_id === TERMINATOR_ARMOUR,
        );
      return (
        gives &&
        reaches(
          taken.profileId ??
            optionIn(held, taken.viaOptionId)?.unit_profile_id ??
            null,
        )
      );
    })
  );
}

function cardAdmits(catalogue: Catalogue, card: Card, unitId: number) {
  const typeId =
    catalogue.units.find((row) => row.id === unitId)?.unit_type_id ?? null;
  const rows = catalogue.cardEligibility.filter(
    (row) => row.wargear_card_id === card.id,
  );
  const names = (row: (typeof rows)[number]) =>
    row.unit_id === unitId ||
    (row.unit_type_id !== null && row.unit_type_id === typeId);
  return (
    !rows.some((row) => row.excluded && names(row)) &&
    (card.restriction === null ||
      rows.some((row) => !row.excluded && names(row)))
  );
}

function heldElsewhere(catalogue: Catalogue, unitId: number): Set<number> {
  return new Set([
    ...catalogue.unitOptions
      .filter((option) => option.unit_id !== unitId && isCardGrant(option))
      .map((option) => option.wargear_card_id ?? 0),
    ...catalogue.units
      .filter((row) => row.id !== unitId)
      .flatMap((row) => row.unit_profiles)
      .flatMap((profile) =>
        profile.unit_profile_wargear_cards.map((row) => row.wargear_card_id),
      ),
  ]);
}

const decksOf = (catalogue: Catalogue): Deck[] =>
  catalogue.availabilities
    .filter(
      (deck) => deck.id === ANY_ARMY || catalogue.listDecks.includes(deck.id),
    )
    .sort(
      (a, b) =>
        Number(b.id === ANY_ARMY) - Number(a.id === ANY_ARMY) ||
        a.position - b.position,
    );

function cardGroups(held: Held, list: SavedList, unit: UnitTaken): CardGroup[] {
  const { catalogue } = held;
  const decks = decksOf(catalogue);
  return cardHolders(held, unit)
    .filter((holder) => holder.models > 0 && holder.room > 0)
    .map((holder) => {
      const strict =
        list.mode === "strict"
          ? heldElsewhere(catalogue, holder.unitId)
          : new Set<number>();
      const mastery = hasMastery(held, unit, holder);
      const armour = wearsTerminatorArmour(held, unit, holder);
      const cards = catalogue.wargearCards.flatMap((card) => {
        const deck = decks.find((each) =>
          card.wargear_cards_availabilities.some(
            (row) => row.availability_id === each.id,
          ),
        );
        return deck &&
          cardAdmits(catalogue, card, holder.unitId) &&
          (!card.needs_mastery || mastery) &&
          (!card.needs_terminator_armour || armour) &&
          !holder.held.includes(card.id) &&
          !(card.rarity === "Unique" && strict.has(card.id))
          ? [{ card, deck }]
          : [];
      });
      return { holder, cards };
    });
}

export function cardOffer(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  army: UnitTaken[] = [unit],
): OfferedCardGroup[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const { catalogue } = held;
  const counts = cardsHeld(catalogues, withUnit(army, unit));
  const named =
    cardHolders(held, unit).filter(
      (holder) => holder.limit > 0 && holder.models > 0,
    ).length > 1;
  return cardGroups(held, list, unit).map(({ holder, cards }) => {
    const { profile } = holder;
    const taken = takenCards(unit, profile.id);
    const full = cardsUsed(unit, profile.id) >= holder.room;
    return {
      profileId: profile.id,
      label: named ? `${profile.name} ${DASH} ${WARGEAR_CARDS}` : WARGEAR_CARDS,
      limit: holder.limit,
      decks: decksOf(catalogue)
        .map((deck) => ({
          id: deck.id,
          name: deck.name,
          cards: cards
            .filter((each) => each.deck.id === deck.id)
            .map(({ card }) => card)
            .sort((a, b) => a.name.localeCompare(b.name))
            .map((card): OfferedCard => {
              const source = cardSource(card);
              const off = magazineOff(list, source);
              const points = cardPoints(catalogue, card.id);
              const isTaken = taken.some((each) => each.cardId === card.id);
              const counted =
                !isTaken && !full && off === null && atCount(counts, card, 1);
              return {
                cardId: card.id,
                name: card.name,
                source,
                price: typeof points === "number" ? formatPoints(points) : null,
                taken: isTaken,
                open: !isTaken && !full && off === null && !counted,
                why: off && `${off.option} is off.`,
                heldBy: counted
                  ? (counts.get(card.id)?.holders ?? []).filter(
                      (holder) => holder.key !== unit.key,
                    )
                  : [],
              };
            }),
        }))
        .filter((deck) => deck.cards.length > 0),
    };
  });
}

function withCardHolders(
  unit: UnitTaken,
  profileId: number,
  cardId: number,
  holders: number,
): UnitTaken {
  const same = (taken: WargearCardTaken) =>
    taken.cardId === cardId && taken.profileId === profileId;
  const row = { cardId, profileId, ...(holders > 1 ? { holders } : {}) };
  const held = unit.wargearCards ?? [];
  return withCards(
    unit,
    holders < 1
      ? held.filter((taken) => !same(taken))
      : held.some(same)
        ? held.map((taken) => (same(taken) ? row : taken))
        : [...held, row],
  );
}

function withCards(unit: UnitTaken, cards: WargearCardTaken[]): UnitTaken {
  const next: UnitTaken = { ...unit, wargearCards: cards };
  if (cards.length === 0) {
    delete next.wargearCards;
  }
  return next;
}

export function stepCard(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
  profileId: number,
  cardId: number,
  by: 1 | -1,
  holding = false,
  army: UnitTaken[] = [unit],
): UnitTaken {
  const taken = takenCards(unit, profileId).find(
    (each) => each.cardId === cardId,
  );
  const count = taken ? (taken.holders ?? 1) : 0;
  if (by < 0) {
    return taken && !(holding && count <= 1)
      ? withCardHolders(unit, profileId, cardId, count - 1)
      : unit;
  }
  const held = heldOf(catalogues, unit);
  const group =
    held &&
    cardGroups(held, list, unit).find(
      (each) => each.holder.profile.id === profileId,
    );
  const offered = group?.cards.find((each) => each.card.id === cardId);
  return group &&
    offered &&
    count < group.holder.models &&
    cardsUsed(unit, profileId) < group.holder.room &&
    magazineOff(list, cardSource(offered.card)) === null &&
    !atCount(cardsHeld(catalogues, withUnit(army, unit)), offered.card, 1)
    ? withCardHolders(unit, profileId, cardId, count + 1)
    : unit;
}

export const removeCard = (
  unit: UnitTaken,
  profileId: number,
  cardId: number,
): UnitTaken => withCardHolders(unit, profileId, cardId, 0);

export function reconcileCards(
  catalogues: Catalogues,
  list: SavedList,
  unit: UnitTaken,
): UnitTaken {
  const held = heldOf(catalogues, unit);
  const taken = unit.wargearCards ?? [];
  if (!held || taken.length === 0) {
    return unit;
  }
  const groups = cardGroups(held, list, unit);
  const left = new Map(
    groups.map((group) => [group.holder.profile.id, group.holder.room]),
  );
  const kept: WargearCardTaken[] = [];
  for (const each of taken) {
    const group = groups.find(
      (candidate) => candidate.holder.profile.id === each.profileId,
    );
    if (
      !group ||
      !group.cards.some((offered) => offered.card.id === each.cardId) ||
      kept.some(
        (other) =>
          other.cardId === each.cardId && other.profileId === each.profileId,
      )
    ) {
      continue;
    }
    const holders = Math.min(
      each.holders ?? 1,
      group.holder.models,
      left.get(each.profileId) ?? 0,
    );
    if (holders >= 1) {
      left.set(each.profileId, (left.get(each.profileId) ?? 0) - holders);
      kept.push({
        cardId: each.cardId,
        profileId: each.profileId,
        ...(holders > 1 ? { holders } : {}),
      });
    }
  }
  const same =
    kept.length === taken.length &&
    kept.every(
      (each, index) =>
        each.cardId === taken[index].cardId &&
        each.profileId === taken[index].profileId &&
        (each.holders ?? 1) === (taken[index].holders ?? 1),
    );
  return same ? unit : withCards(unit, kept);
}

export const cardKey = (profileId: number, cardId: number): string =>
  `card-${profileId}-${cardId}`;

export function cardLines(
  catalogues: Catalogues,
  unit: UnitTaken,
  price: UnitPrice | undefined,
  army: UnitTaken[] = [unit],
): CardLine[] {
  const held = heldOf(catalogues, unit);
  if (!held) {
    return [];
  }
  const holders = cardHolders(held, unit);
  const counts = cardsHeld(catalogues, withUnit(army, unit));
  return (unit.wargearCards ?? []).map((taken): CardLine => {
    const name = cardName(held.catalogue, taken.cardId);
    const holder = holders.find((each) => each.profile.id === taken.profileId);
    const count = taken.holders ?? 1;
    const card = held.catalogue.wargearCards.find(
      (each) => each.id === taken.cardId,
    );
    const stepped = (holder?.models ?? 0) > 1;
    const room =
      stepped &&
      holder !== undefined &&
      count < holder.models &&
      cardsUsed(unit, taken.profileId) < holder.room;
    const counted = card !== undefined && atCount(counts, card, 1);
    const more = room && !counted;
    const lines = (price?.lines ?? []).filter(
      (line) =>
        line.key === "wargear_card" &&
        line.rows.some(
          (row) => row.table === "wargear_cards" && row.id === taken.cardId,
        ) &&
        line.rows.some(
          (row) => row.table === "unit_profiles" && row.id === taken.profileId,
        ),
    );
    return {
      key: cardKey(taken.profileId, taken.cardId),
      profileId: taken.profileId,
      cardId: taken.cardId,
      name,
      label: count > 1 ? `${name} ×${count}` : name,
      price:
        lines.length === 0
          ? NO_PRICE
          : formatPoints(sum(lines.map((line) => line.amount))),
      stepped,
      more,
      holdFewer: stepped && count > 1,
      holdMore: more,
      heldBy:
        room && counted
          ? (counts.get(taken.cardId)?.holders ?? []).filter(
              (each) => each.key !== unit.key,
            )
          : [],
    };
  });
}
