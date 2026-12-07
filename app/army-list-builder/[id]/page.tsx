import { ListEditor } from "./ListEditor";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Note } from "@/components/Controls";
import { dimensionsOf } from "@/components/ImageWithCredit";
import type { Image } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { type Catalogue, loadCatalogue } from "@/lib/catalogue";
import {
  checkAgainstCatalogue,
  fromSavedRows,
  loadSavedList,
} from "@/lib/saved-list";
import { signedIn, supabaseServer } from "@/lib/supabase-server";
import { clsx } from "clsx";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

type Read =
  | { state: "missing" | "failed" }
  | { state: "unreadable"; name: string }
  | {
      state: "ready";
      name: string;
      image: Image | null;
      editor: React.ComponentProps<typeof ListEditor>;
    };

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NOTES: Record<Exclude<Read["state"], "ready">, string> = {
  missing: "The list could not be found.",
  failed: "The list could not be read.",
  unreadable: "The army list could not be read.",
};

export const metadata: Metadata = {
  title: "Saved list",
  robots: { index: false, follow: false },
};

async function readList(id: string): Promise<Read> {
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
    .select("images(file_name, artist, title, width, height)")
    .eq("id", own.list.faction_id)
    .maybeSingle();
  const art = faction?.images[0];

  return {
    state: "ready",
    name,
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

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  if (!(await signedIn())) {
    redirect(`/sign-in?next=/army-list-builder/${encodeURIComponent(id)}`);
  }

  const read = await readList(id);
  const title = "name" in read ? read.name : "Saved list";

  return (
    <>
      <Breadcrumbs
        crumbs={[
          { href: "/", anchor: "2ed1993" },
          { href: "/army-list-builder", anchor: "Army list builder" },
          { anchor: title },
        ]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          eyebrow="Army list builder"
          title={title}
          image={read.state === "ready" ? read.image : null}
        />
        {read.state === "ready" ? (
          <ListEditor {...read.editor} />
        ) : (
          <div className={SECTION_CLASS}>
            <Note note={NOTES[read.state]} />
          </div>
        )}
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <Link
            href="/army-list-builder"
            className="inline-flex items-center min-h-11 underline underline-offset-4"
          >
            Saved lists
          </Link>
        </div>
      </Panel>
    </>
  );
}
