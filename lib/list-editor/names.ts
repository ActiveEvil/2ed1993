import { BOUGHT, NO_PRICE } from "./constants";
import { type Catalogues, type GoneChoice, type GoneUnit } from "./types";
import { type Catalogue } from "@/lib/catalogue";
import { magazineInitials } from "@/lib/magazine";
import { formatPoints } from "@/lib/points";
import { type UnitPrice } from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export const entryOf = (catalogues: Catalogues, unit: UnitTaken) =>
  catalogues
    .get(unit.listId)
    ?.entries.find((entry) => entry.id === unit.entryId);

export const profilesOf = (catalogues: Catalogues, unit: UnitTaken) => {
  const entry = entryOf(catalogues, unit);
  const profiles =
    catalogues.get(unit.listId)?.units.find((row) => row.id === entry?.unit_id)
      ?.unit_profiles ?? [];
  return [...profiles].sort((a, b) => a.position - b.position);
};

export const unitName = (catalogues: Catalogues, unit: UnitTaken): string =>
  catalogues
    .get(unit.listId)
    ?.units.find((row) => row.id === entryOf(catalogues, unit)?.unit_id)
    ?.name ?? "";

const hasBlock = (unit: UnitTaken) =>
  unit.mountFor === undefined && unit.transportFor === undefined;

// LB-277
export function unitNumber(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): number | null {
  if (!hasBlock(unit)) {
    return null;
  }
  const name = unitName(catalogues, unit);
  const same = army.filter(
    (each) => hasBlock(each) && unitName(catalogues, each) === name,
  );
  const place = same.findIndex((each) => each.key === unit.key);
  return same.length > 1 && place >= 0 ? place + 1 : null;
}

export function defaultName(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string {
  const name = unitName(catalogues, unit);
  const number = unitNumber(catalogues, army, unit);
  return number === null ? name : `${name} ${number}`;
}

export const shownName = (
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string => unit.givenName ?? defaultName(catalogues, army, unit);

export const GIVEN_NAME_MAX = 60;

// LB-279
export function withGivenName(unit: UnitTaken, typed: string): UnitTaken {
  const givenName = typed.trim().slice(0, GIVEN_NAME_MAX).trimEnd();
  const rest = { ...unit };
  delete rest.givenName;
  return givenName === "" ? rest : { ...rest, givenName };
}

export function holderName(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string {
  const row = catalogues
    .get(unit.listId)
    ?.units.find((each) => each.id === entryOf(catalogues, unit)?.unit_id);
  const name = shownName(catalogues, army, unit);
  return row?.named_character ||
    unit.givenName !== undefined ||
    unitNumber(catalogues, army, unit) !== null
    ? name
    : `the ${name}`;
}

export const isGoneUnit = (row: GoneRow): row is GoneUnit =>
  row.choiceId === undefined;

export const isGoneChoice = (row: GoneRow): row is GoneChoice =>
  row.choiceId !== undefined;

export const priceLabel = (price: UnitPrice | undefined): string =>
  price?.complete ? formatPoints(price.total) : NO_PRICE;

export function magazineOff(
  list: SavedList,
  source: string | null,
): { initials: string; option: string } | null {
  if (source === null) {
    return null;
  }
  const initials = magazineInitials(source);
  const journal = initials === "CJ";
  if (journal ? list.includeCitadelJournal : list.includeWhiteDwarf) {
    return null;
  }
  return {
    initials,
    option: journal
      ? "Include Citadel Journal material"
      : "Include White Dwarf material",
  };
}

export const weaponName = (catalogue: Catalogue, id: number | null) =>
  id === null
    ? null
    : (catalogue.weapons.find((row) => row.id === id)?.name ?? null);

export const armourName = (catalogue: Catalogue, id: number | null) =>
  id === null
    ? null
    : (catalogue.armour.find((row) => row.id === id)?.name ?? null);

export const inEditor = (note: string) => note.replace(BOUGHT, "");
