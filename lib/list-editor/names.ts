import { BOUGHT, NO_PRICE } from "./constants";
import { type Catalogues, type GoneChoice, type GoneUnit } from "./types";
import { type Catalogue, byId } from "@/lib/catalogue";
import { magazineInitials } from "@/lib/magazine";
import { formatPoints } from "@/lib/points";
import { type UnitPrice } from "@/lib/pricing";
import type { GoneRow, SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";

export const entryOf = (catalogues: Catalogues, unit: UnitTaken) =>
  byId(catalogues.get(unit.listId), "entries", unit.entryId);

export const profilesOf = (catalogues: Catalogues, unit: UnitTaken) => {
  const entry = entryOf(catalogues, unit);
  const profiles =
    byId(catalogues.get(unit.listId), "units", entry?.unit_id)?.unit_profiles ??
    [];
  return [...profiles].sort((a, b) => a.position - b.position);
};

export const unitName = (catalogues: Catalogues, unit: UnitTaken): string =>
  byId(catalogues.get(unit.listId), "units", entryOf(catalogues, unit)?.unit_id)
    ?.name ?? "";

export const hasBlock = (unit: UnitTaken) =>
  unit.mountFor === undefined && unit.transportFor === undefined;

// LB-319, LB-320
export const isStrict = (catalogues: Catalogues, list: SavedList): boolean =>
  list.mode === "strict" &&
  catalogues.get(list.armyListId)?.list.strict_ready === true;

// LB-319
export const offersMute = (
  saved: SavedList["mode"],
  held: SavedList["mode"],
): boolean => saved === "free" && held === "free";

export const SUPPORT_BAND = "Support";

export const SUPPORT_TYPE = 7;

export type Standing = "host" | "loot" | "ally";

// LB-304, LB-309
export function standingOf(
  catalogues: Catalogues,
  list: SavedList,
  from: { listId: number; allyId?: number | null },
): Standing {
  if (from.listId === list.armyListId) {
    return "host";
  }
  const host = catalogues.get(list.armyListId);
  return from.allyId != null &&
    host?.allies.some(
      (row) => row.id === from.allyId && row.mode === "looted",
    ) &&
    host.bands.some((band) => band.category === SUPPORT_BAND)
    ? "loot"
    : "ally";
}

// LB-309 · Later (2)
export const holdsLoot = (
  catalogues: Catalogues,
  list: SavedList,
  units: { listId: number; allyId?: number | null }[],
): boolean =>
  units.some((unit) => standingOf(catalogues, list, unit) === "loot");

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

export const armyListName = (
  catalogues: Catalogues,
  list: SavedList,
  listId: number,
): string =>
  (catalogues.get(listId) ?? catalogues.get(list.armyListId))?.list.name ??
  "The army list";

export const GIVEN_NAME_MAX = 60;

// LB-279
export function withGivenName(unit: UnitTaken, typed: string): UnitTaken {
  const givenName = typed.trim().slice(0, GIVEN_NAME_MAX).trimEnd();
  const rest = { ...unit };
  delete rest.givenName;
  return givenName === "" ? rest : { ...rest, givenName };
}

// LB-302
export type ListDetails = Pick<
  SavedList,
  | "name"
  | "pointsLimit"
  | "includeWhiteDwarf"
  | "includeCitadelJournal"
  | "mode"
>;

export type TypedDetails = {
  name?: string;
  pointsLimit?: string;
  includeWhiteDwarf?: boolean;
  includeCitadelJournal?: boolean;
  mode?: string;
};

export const listDetails = (list: ListDetails): ListDetails => ({
  name: list.name,
  pointsLimit: list.pointsLimit,
  includeWhiteDwarf: list.includeWhiteDwarf,
  includeCitadelJournal: list.includeCitadelJournal,
  mode: list.mode,
});

export function withListDetails(
  held: ListDetails,
  typed: TypedDetails,
): ListDetails {
  const name = typed.name?.trim() ?? "";
  const limit = typed.pointsLimit?.trim() ?? "";
  const points = Number(limit);
  const next: ListDetails = {
    name: name === "" ? held.name : name,
    pointsLimit:
      limit !== "" && Number.isSafeInteger(points) && points >= 1
        ? points
        : held.pointsLimit,
    includeWhiteDwarf: typed.includeWhiteDwarf ?? held.includeWhiteDwarf,
    includeCitadelJournal:
      typed.includeCitadelJournal ?? held.includeCitadelJournal,
    mode:
      typed.mode === "strict" || typed.mode === "free" ? typed.mode : held.mode,
  };
  return next.name === held.name &&
    next.pointsLimit === held.pointsLimit &&
    next.includeWhiteDwarf === held.includeWhiteDwarf &&
    next.includeCitadelJournal === held.includeCitadelJournal &&
    next.mode === held.mode
    ? held
    : next;
}

export function holderName(
  catalogues: Catalogues,
  army: UnitTaken[],
  unit: UnitTaken,
): string {
  const row = byId(
    catalogues.get(unit.listId),
    "units",
    entryOf(catalogues, unit)?.unit_id,
  );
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
): { initials: string; why: string } | null {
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
    why: journal
      ? "This list does not include Citadel Journal material."
      : "This list does not include White Dwarf material.",
  };
}

export const weaponName = (catalogue: Catalogue, id: number | null) =>
  id === null ? null : (byId(catalogue, "weapons", id)?.name ?? null);

export const armourName = (catalogue: Catalogue, id: number | null) =>
  id === null ? null : (byId(catalogue, "armour", id)?.name ?? null);

export const inEditor = (note: string) => note.replace(BOUGHT, "");
