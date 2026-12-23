import type { ListEditor } from "./ListEditor";
import { dimensionsOf } from "@/components/ImageWithCredit";
import type { Image } from "@/components/ImageWithCredit";
import { type Catalogue, loadCatalogue } from "@/lib/catalogue";
import {
  checkAgainstCatalogue,
  fromSavedRows,
  loadSavedList,
} from "@/lib/saved-list";
import { supabaseServer } from "@/lib/supabase-server";

export type Read =
  | { state: "missing" | "failed" }
  | { state: "unreadable"; name: string }
  | {
      state: "ready";
      name: string;
      image: Image | null;
      strategyRating: number | null;
      editor: React.ComponentProps<typeof ListEditor>;
    };

export const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const NOTES: Record<Exclude<Read["state"], "ready">, string> = {
  missing: "The list could not be found.",
  failed: "The list could not be read.",
  unreadable: "The army list could not be read.",
};

export async function readList(id: string): Promise<Read> {
  if (!UUID.test(id)) return { state: "missing" };

  const client = await supabaseServer();

  let saved: Awaited<ReturnType<typeof loadSavedList>>;
  try {
    saved = await loadSavedList(client, id);
  } catch {
    return { state: "failed" };
  }
  if (!saved) return { state: "missing" };

  const read = fromSavedRows(saved.rows, saved.redirects);
  const name = read.list.name;

  const listIds = [
    ...new Set([
      read.list.armyListId,
      ...read.rows.units.map((unit) => unit.army_list_id),
    ]),
  ];
  const catalogues = new Map<number, Catalogue>();
  try {
    const rows = await Promise.all(
      listIds.map((listId) => loadCatalogue(client, listId)),
    );
    rows.forEach((catalogue, index) => {
      if (catalogue) catalogues.set(listIds[index], catalogue);
    });
  } catch {
    return { state: "unreadable", name };
  }
  const own = catalogues.get(read.list.armyListId);
  if (!own) return { state: "unreadable", name };

  const checked = checkAgainstCatalogue(read.rows, catalogues);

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
    image: art
      ? {
          src: `images/${art.file_name}`,
          title: art.title,
          artist: art.artist,
          dimensions: dimensionsOf(art),
        }
      : null,
    editor: {
      list: read.list,
      savedAt: saved.savedAt,
      units: checked.units,
      gone: [...read.gone, ...checked.gone],
      updated: [...new Set([...read.updated, ...checked.updated])],
      snapshots: read.rows.units.map((unit) => [unit.id, unit.snapshot]),
      catalogues: [...catalogues],
    },
  };
}
