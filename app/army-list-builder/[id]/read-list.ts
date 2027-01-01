import type { ListEditor } from "./ListEditor";
import { dimensionsOf } from "@/components/ImageWithCredit";
import type { Image } from "@/components/ImageWithCredit";
import {
  type AllyChooser,
  type OpenedList,
  allyChooser,
  allyLists,
  chooserOrder,
} from "@/lib/ally-lists";
import { type Catalogue, loadCatalogue } from "@/lib/catalogue";
import { holdsLoot } from "@/lib/list-editor";
import {
  type LoadedList,
  checkAgainstCatalogue,
  fromSavedRows,
  loadAlliedLists,
  loadSavedList,
  loadSharedList,
} from "@/lib/saved-list";
import { isShareToken } from "@/lib/share-link";
import { supabase } from "@/lib/supabase";
import { supabaseServer } from "@/lib/supabase-server";
import { unstable_cache } from "next/cache";

export type Read =
  | { state: "missing" | "failed" }
  | { state: "unreadable"; name: string }
  | {
      state: "ready";
      name: string;
      image: Image | null;
      strategyRating: number | null;
      shareToken: string | null;
      editor: React.ComponentProps<typeof ListEditor>;
    };

export const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOTES: Record<Exclude<Read["state"], "ready">, string> = {
  missing: "The list could not be found.",
  failed: "The list could not be read.",
  unreadable: "The list could not be read.",
};

type Client = Awaited<ReturnType<typeof supabaseServer>>;

export const cachedCatalogue = (listId: number, redirects: number) =>
  unstable_cache(
    () => loadCatalogue(supabase, listId),
    ["catalogue", String(listId), String(redirects)],
    { revalidate: 3600 },
  )();

export const readList = async (id: string, toEdit = false): Promise<Read> =>
  UUID.test(id)
    ? read((client) => loadSavedList(client, id), toEdit)
    : { state: "missing" };

// LB-306, LB-309 · Later
async function readAllies(
  client: Client,
  own: Catalogue,
): Promise<{ allies: AllyChooser; looted: OpenedList[]; order: number[] }> {
  const { data, error } = await client
    .from("army_lists")
    .select(
      "id, name, published_year, published_month, faction_id, factions(id, name, parent_faction_id), unit_categories(army_list_entries(id))",
    );
  if (error) throw error;
  const lists = data.map((list) => ({
    id: list.id,
    name: list.name,
    published_year: list.published_year,
    published_month: list.published_month,
    faction_id: list.faction_id,
    parent_faction_id: list.factions.parent_faction_id,
    faction: list.factions.name,
    entries: list.unit_categories.some(
      ({ army_list_entries }) => army_list_entries.length,
    ),
  }));
  const opened = allyLists(own.list, own.allies, lists);
  const allies = allyChooser(opened, lists);
  return { allies, looted: opened.looted, order: chooserOrder(allies) };
}

export const readSharedList = async (token: string): Promise<Read> =>
  isShareToken(token)
    ? read((client) => loadSharedList(client, token))
    : { state: "missing" };

async function read(
  load: (client: Client) => Promise<LoadedList | null>,
  toEdit = false,
): Promise<Read> {
  const client = await supabaseServer();

  let saved: LoadedList | null;
  try {
    saved = await load(client);
  } catch {
    return { state: "failed" };
  }
  if (!saved) return { state: "missing" };

  const resolved = fromSavedRows(saved.rows, saved.redirects);
  const name = resolved.list.name;

  const catalogues = new Map<number, Catalogue>();
  let own: Catalogue | null;
  let allies: AllyChooser = { named: [], other: [] };
  let looted: OpenedList[] = [];
  let allyOrder: number[] = [];
  try {
    own = await cachedCatalogue(
      resolved.list.armyListId,
      saved.redirects.length,
    );
    if (!own) return { state: "unreadable", name };
    catalogues.set(resolved.list.armyListId, own);
    const hold = async (listIds: number[]) => {
      const wanted = listIds.filter((listId) => !catalogues.has(listId));
      const rows = await Promise.all(
        wanted.map((listId) => cachedCatalogue(listId, saved.redirects.length)),
      );
      rows.forEach((catalogue, index) => {
        if (catalogue) catalogues.set(wanted[index], catalogue);
      });
    };
    await hold(
      await loadAlliedLists(
        client,
        resolved.list.armyListId,
        resolved.rows.units,
      ),
    );
    // LB-309 · Later (2)
    const loot = holdsLoot(
      catalogues,
      resolved.list,
      resolved.rows.units.map((unit) => ({
        listId: unit.army_list_id,
        allyId: unit.ally_id,
      })),
    );
    // LB-305 · Later
    const allied = resolved.rows.units.some(
      (unit) => unit.army_list_id !== resolved.list.armyListId,
    );
    if (toEdit || loot || allied) {
      const opened = await readAllies(client, own);
      allyOrder = opened.order;
      if (toEdit || loot) looted = opened.looted;
      if (toEdit) allies = opened.allies;
    }
    if (loot) await hold(looted.map((opened) => opened.listId));
  } catch {
    return { state: "unreadable", name };
  }

  const checked = checkAgainstCatalogue(resolved.rows, catalogues);

  const { data: faction } = await client
    .from("factions")
    .select(
      "strategy_rating, parent:parent_faction_id(strategy_rating), images(file_name, artist, title, width, height)",
    )
    .eq("id", own.list.faction_id)
    .maybeSingle();
  const art = faction?.images[0];

  return {
    state: "ready",
    name,
    strategyRating:
      faction?.strategy_rating ?? faction?.parent?.strategy_rating ?? null,
    shareToken: saved.shareToken ?? null,
    image: art
      ? {
          src: `images/${art.file_name}`,
          title: art.title,
          artist: art.artist,
          dimensions: dimensionsOf(art),
        }
      : null,
    editor: {
      list: resolved.list,
      savedAt: saved.savedAt,
      units: checked.units,
      gone: [...resolved.gone, ...checked.gone],
      updated: [...new Set([...resolved.updated, ...checked.updated])],
      snapshots: resolved.rows.units.map((unit) => [unit.id, unit.snapshot]),
      catalogues: [...catalogues],
      allies,
      allyOrder,
      looted,
      redirects: saved.redirects.length,
    },
  };
}
