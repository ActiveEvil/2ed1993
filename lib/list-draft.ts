import { type Catalogue, setsOf } from "@/lib/catalogue";
import type { GoneRow } from "@/lib/saved-list";
import type { UnitTaken } from "@/lib/taken";

export type DraftStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem" | "key" | "length"
>;

export type ListDraft = {
  base: string;
  units: UnitTaken[];
  gone: string[];
  commander?: string | null;
  name?: string;
  pointsLimit?: number;
  includeWhiteDwarf?: boolean;
  includeCitadelJournal?: boolean;
  mode?: "strict" | "free";
};

const PREFIX = "2ed1993:list-draft:";
const VERSION = 1;

const keyOf = (listId: string) => `${PREFIX}${listId}`;

export const goneId = (row: GoneRow): string =>
  row.choiceId === undefined ? `unit:${row.unitId}` : `choice:${row.choiceId}`;

export const sameInstant = (a: string, b: string): boolean => {
  const [x, y] = [Date.parse(a), Date.parse(b)];
  return Number.isNaN(x) || Number.isNaN(y) ? a === b : x === y;
};

export const draftStorage = (): DraftStorage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const writeDraft = (
  storage: DraftStorage | null,
  listId: string,
  draft: ListDraft,
): void => {
  try {
    storage?.setItem(
      keyOf(listId),
      JSON.stringify({ version: VERSION, ...draft }),
    );
  } catch {}
};

export const removeDraft = (
  storage: DraftStorage | null,
  listId: string,
): void => {
  try {
    storage?.removeItem(keyOf(listId));
  } catch {}
};

export const clearDrafts = (storage: DraftStorage | null): void => {
  try {
    if (!storage) return;
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {}
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isGivenName = (value: unknown) =>
  typeof value === "string" &&
  value !== "" &&
  value.length <= 60 &&
  value === value.trim();

const isListName = (value: unknown) =>
  typeof value === "string" && value !== "" && value === value.trim();

const isTie = (value: unknown) =>
  isRecord(value) &&
  typeof value.unitKey === "string" &&
  (value.half === undefined || value.half === "a" || value.half === "b");

const isUnit = (value: unknown): value is UnitTaken =>
  isRecord(value) &&
  typeof value.key === "string" &&
  typeof value.listId === "number" &&
  typeof value.entryId === "number" &&
  (value.givenName === undefined || isGivenName(value.givenName)) &&
  (value.attachedTo === undefined || isTie(value.attachedTo)) &&
  isRecord(value.models) &&
  Object.values(value.models).every((count) => typeof count === "number") &&
  [value.options, value.items, value.datafaxWeapons].every(
    (list) => Array.isArray(list) && list.every(isRecord),
  ) &&
  [value.wargearCards, value.vehicleCards, value.sets, value.putDown].every(
    (list) =>
      list === undefined || (Array.isArray(list) && list.every(isRecord)),
  );

const isDraft = (value: unknown): value is ListDraft & { version: number } =>
  isRecord(value) &&
  value.version === VERSION &&
  typeof value.base === "string" &&
  Array.isArray(value.units) &&
  value.units.every(isUnit) &&
  Array.isArray(value.gone) &&
  value.gone.every((id) => typeof id === "string") &&
  (value.commander === undefined ||
    value.commander === null ||
    typeof value.commander === "string") &&
  (value.name === undefined || isListName(value.name)) &&
  (value.pointsLimit === undefined ||
    (Number.isSafeInteger(value.pointsLimit) &&
      (value.pointsLimit as number) >= 1)) &&
  [value.includeWhiteDwarf, value.includeCitadelJournal].every(
    (include) => include === undefined || typeof include === "boolean",
  ) &&
  (value.mode === undefined ||
    value.mode === "strict" ||
    value.mode === "free");

export const fitsCatalogue = (
  catalogues: ReadonlyMap<number, Catalogue>,
  units: UnitTaken[],
  kept: ReadonlySet<string> = new Set(),
): boolean =>
  units.every((unit) => {
    const catalogue = catalogues.get(unit.listId);
    const tied = (key: string | undefined) =>
      key === undefined ||
      kept.has(key) ||
      units.some((each) => each.key === key);
    if (
      !tied(unit.mountFor) ||
      !tied(unit.transportFor) ||
      !tied(unit.attachedTo?.unitKey) ||
      !catalogue ||
      !catalogue.entries.some((entry) => entry.id === unit.entryId)
    ) {
      return false;
    }
    const idsOf = (rows: { id: number }[]) =>
      new Set(rows.map((row) => row.id));
    const profileRows = new Map(
      catalogue.units.flatMap((candidate) =>
        candidate.unit_profiles.map((profile) => [profile.id, profile]),
      ),
    );
    const profiles = new Set(profileRows.keys());
    const options = idsOf(catalogue.unitOptions);
    const items = idsOf(catalogue.items);
    const weapons = new Map(
      catalogue.datafaxWeapons.map((row) => [row.id, row]),
    );
    const locations = new Set(
      catalogue.units.flatMap((candidate) =>
        (candidate.datafaxes?.datafax_locations ?? []).map((row) => row.id),
      ),
    );
    const wargearCards = idsOf(catalogue.wargearCards);
    const vehicleCards = idsOf(catalogue.vehicleCards);
    return (
      (unit.grade === undefined || profiles.has(unit.grade)) &&
      Object.keys(unit.models).every((id) => profiles.has(Number(id))) &&
      unit.options.every((option) => options.has(option.unitOptionId)) &&
      unit.items.every(
        (item) =>
          items.has(item.itemId) &&
          options.has(item.viaOptionId) &&
          (item.profileId === undefined || profiles.has(item.profileId)),
      ) &&
      unit.datafaxWeapons.every((pick) => {
        const row = weapons.get(pick.rowId);
        return (
          row !== undefined &&
          (pick.ammunitionId === undefined ||
            row.datafax_weapon_ammunition.some(
              (load) => load.id === pick.ammunitionId,
            ))
        );
      }) &&
      (unit.wargearCards ?? []).every(
        (card) => wargearCards.has(card.cardId) && profiles.has(card.profileId),
      ) &&
      (unit.sets ?? []).every((taken) => {
        const profile = profileRows.get(taken.profileId);
        return (
          profile !== undefined &&
          typeof taken.models === "number" &&
          (taken.alternative === profile.default_alternative ||
            setsOf(profile).includes(taken.alternative))
        );
      }) &&
      (unit.vehicleCards ?? []).every(
        (card) =>
          vehicleCards.has(card.cardId) &&
          (card.rows ?? []).every((row) => weapons.has(row.rowId)) &&
          (card.locations === undefined ||
            (Array.isArray(card.locations) &&
              card.locations.every(
                (id) => typeof id === "number" && locations.has(id),
              ))),
      ) &&
      (unit.putDown ?? []).every(
        (each) =>
          typeof each.rowId === "number" &&
          options.has(each.viaOptionId) &&
          [...profileRows.values()].some((profile) =>
            profile.unit_profile_weapons.some((row) => row.id === each.rowId),
          ),
      )
    );
  });

// LB-315
export const draftLists = (
  storage: DraftStorage | null,
  listId: string,
  more: (units: UnitTaken[]) => number[] = () => [],
): number[] => {
  try {
    const draft: unknown = JSON.parse(
      storage?.getItem(keyOf(listId)) ?? "null",
    );
    return isDraft(draft)
      ? [
          ...new Set([
            ...draft.units.map((unit) => unit.listId),
            ...more(draft.units),
          ]),
        ]
      : [];
  } catch {
    return [];
  }
};

export const readDraft = (
  storage: DraftStorage | null,
  listId: string,
  savedAt: string,
  catalogues: ReadonlyMap<number, Catalogue>,
  gone: GoneRow[],
): ListDraft | null => {
  let stored: string | null;
  try {
    stored = storage?.getItem(keyOf(listId)) ?? null;
  } catch {
    return null;
  }
  if (stored === null) return null;

  try {
    const draft: unknown = JSON.parse(stored);
    const held = new Set(gone.map(goneId));
    if (
      isDraft(draft) &&
      sameInstant(draft.base, savedAt) &&
      draft.gone.every((id) => held.has(id)) &&
      fitsCatalogue(
        catalogues,
        draft.units,
        new Set(
          gone
            .filter(
              (row) =>
                row.choiceId === undefined && draft.gone.includes(goneId(row)),
            )
            .map((row) => row.unitId),
        ),
      )
    ) {
      const commander = draft.commander ?? null;
      return {
        base: draft.base,
        units: draft.units,
        gone: draft.gone,
        commander: draft.units.some((unit) => unit.key === commander)
          ? commander
          : null,
        ...(draft.name === undefined ? {} : { name: draft.name }),
        ...(draft.pointsLimit === undefined
          ? {}
          : { pointsLimit: draft.pointsLimit }),
        ...(draft.includeWhiteDwarf === undefined
          ? {}
          : { includeWhiteDwarf: draft.includeWhiteDwarf }),
        ...(draft.includeCitadelJournal === undefined
          ? {}
          : { includeCitadelJournal: draft.includeCitadelJournal }),
        ...(draft.mode === undefined ? {} : { mode: draft.mode }),
      };
    }
  } catch {}
  removeDraft(storage, listId);
  return null;
};
