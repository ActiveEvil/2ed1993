import type { Catalogue } from "@/lib/catalogue";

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
