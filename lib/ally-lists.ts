import type { Catalogue } from "@/lib/catalogue";
import { publishedLabel } from "@/lib/dates";

type AllyRow = Pick<
  Catalogue["allies"][number],
  "id" | "ally_faction_id" | "ally_army_list_id" | "mode" | "position"
>;

export type AllyListRow = {
  id: number;
  faction_id: number;
  parent_faction_id: number | null;
  entries: boolean;
};

export type OpenedList = { listId: number; allyId: number };

export type AllyLists = {
  named: OpenedList[];
  looted: OpenedList[];
  other: number[];
};

export type ChooserRow = AllyListRow & {
  name: string;
  faction: string;
  published_year: number | null;
  published_month: number | null;
};

export type OfferedList = {
  id: number;
  name: string;
  published: string | null;
  allyId: number | null;
};

export type OfferedFaction = { name: string; lists: OfferedList[] };

export type AllyChooser = { named: OfferedFaction[]; other: OfferedFaction[] };

const LOOTED = "looted";

const opens = (row: AllyRow, list: AllyListRow) =>
  row.ally_army_list_id === list.id ||
  (row.ally_faction_id !== null &&
    (row.ally_faction_id === list.faction_id ||
      row.ally_faction_id === list.parent_faction_id));

// LB-24, LB-18, LB-306, LB-311
export function allyLists(
  host: { id: number; faction_id: number },
  allies: AllyRow[],
  lists: AllyListRow[],
): AllyLists {
  const rows = [...allies].sort((a, b) => a.position - b.position);
  const offered = lists
    .filter((list) => list.id !== host.id && list.entries)
    .sort((a, b) => a.id - b.id);
  const through = (mode: string | null) =>
    offered.flatMap((list): OpenedList[] => {
      const row = rows.find((each) => each.mode === mode && opens(each, list));
      return row ? [{ listId: list.id, allyId: row.id }] : [];
    });
  const named = through(null);
  return {
    named,
    looted: through(LOOTED),
    other: offered
      .filter(
        (list) =>
          list.faction_id !== host.faction_id &&
          !named.some((opened) => opened.listId === list.id),
      )
      .map((list) => list.id),
  };
}

// LB-305 · Later
export const chooserOrder = (chooser: AllyChooser): number[] =>
  [...chooser.named, ...chooser.other].flatMap((faction) =>
    faction.lists.map((list) => list.id),
  );

const latestFirst = (a: number | null, b: number | null) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : b - a;

// LB-306
export function allyChooser(
  opened: AllyLists,
  lists: ChooserRow[],
): AllyChooser {
  const byFaction = (offered: { listId: number; allyId: number | null }[]) => {
    const rows = offered.flatMap((each) => {
      const row = lists.find((list) => list.id === each.listId);
      return row ? [{ ...row, allyId: each.allyId }] : [];
    });
    return [...new Set(rows.map((row) => row.faction_id))]
      .map((factionId) => rows.filter((row) => row.faction_id === factionId))
      .map((held) => ({
        name: held[0].faction,
        lists: held
          .sort(
            (a, b) =>
              latestFirst(a.published_year, b.published_year) ||
              latestFirst(a.published_month, b.published_month) ||
              a.name.localeCompare(b.name, "en-GB"),
          )
          .map((row) => ({
            id: row.id,
            name: row.name,
            published: publishedLabel(row.published_year, row.published_month),
            allyId: row.allyId,
          })),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "en-GB"));
  };
  return {
    named: byFaction(opened.named),
    other: byFaction(opened.other.map((listId) => ({ listId, allyId: null }))),
  };
}
