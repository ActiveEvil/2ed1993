import { type Faction, NewList } from "./NewList";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { publishedLabel } from "@/lib/dates";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { signedIn, supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "New list",
  robots: { index: false, follow: false },
};

async function readFactions(): Promise<Faction[] | null> {
  const client = await supabaseServer();

  const { data: rows, error } = await client
    .from("factions")
    .select(
      "name, images(file_name, artist, title, width, height), army_lists(id, name, published_year, published_month, strict_ready, unit_categories(army_list_entries(id)))",
    )
    .eq("army_lists.ally_only", false)
    .order("name")
    .order("published_year", {
      referencedTable: "army_lists",
      ascending: false,
      nullsFirst: false,
    })
    .order("published_month", {
      referencedTable: "army_lists",
      ascending: false,
      nullsFirst: false,
    })
    .order("name", { referencedTable: "army_lists" });

  if (error) return null;

  return rows
    .map((faction) => ({
      name: faction.name,
      image: faction.images[0]
        ? {
            src: `images/${faction.images[0].file_name}`,
            title: faction.images[0].title,
            artist: faction.images[0].artist,
            dimensions: dimensionsOf(faction.images[0]),
          }
        : null,
      lists: faction.army_lists
        .filter((list) =>
          list.unit_categories.some(
            ({ army_list_entries }) => army_list_entries.length,
          ),
        )
        .map((list) => ({
          id: list.id,
          name: list.name,
          published: publishedLabel(list.published_year, list.published_month),
          strictReady: list.strict_ready,
        })),
    }))
    .filter((faction) => faction.lists.length);
}

export default async function Page() {
  if (!(await signedIn())) {
    redirect("/sign-in?next=/army-list-builder/new");
  }

  const factions = await readFactions();

  const { data: heroImage, error: heroImageError } = await supabase
    .from("hero_images")
    .select("images(file_name, artist, title, width, height)")
    .eq("slug", "new-list")
    .single();

  assertNoQueryErrors("/army-list-builder/new", heroImageError);

  const hero = heroImage?.images ?? null;

  return (
    <>
      <Breadcrumbs
        crumbs={[
          { href: "/", anchor: "2ed1993" },
          { href: "/army-list-builder", anchor: "Army list builder" },
          { anchor: "New list" },
        ]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <NewList
          factions={factions}
          defaultImage={
            hero && {
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }
          }
        />
      </Panel>
    </>
  );
}
