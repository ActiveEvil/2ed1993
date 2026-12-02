import { type SavedList, SavedLists } from "./SavedLists";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { supabaseServer, signedIn } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Saved lists",
  robots: { index: false, follow: false },
};

async function readLists(ownerId: string): Promise<SavedList[] | null> {
  const client = await supabaseServer();

  const { data: rows, error } = await client
    .from("saved_lists")
    .select("id, army_list_id, name, points_limit, created_at, updated_at")
    .eq("owner_id", ownerId);

  if (error) return null;
  if (!rows.length) return [];

  const { data: armyLists, error: armyListsError } = await client
    .from("army_lists")
    .select("id, name")
    .in("id", [...new Set(rows.map((row) => row.army_list_id))]);

  if (armyListsError) return null;

  const armyListNames = new Map(
    armyLists.map((armyList) => [armyList.id, armyList.name]),
  );

  return rows
    .map((row) => ({
      id: row.id,
      name: row.name,
      armyList: armyListNames.get(row.army_list_id) ?? "",
      points: row.points_limit,
      saved: row.updated_at ?? row.created_at,
    }))
    .sort((a, b) => Date.parse(b.saved) - Date.parse(a.saved));
}

export default async function Page() {
  const claims = await signedIn();

  if (!claims) {
    redirect("/sign-in?next=/army-list-builder");
  }

  const lists = await readLists(claims.sub);

  const { data: heroImage, error: heroImageError } = await supabase
    .from("hero_images")
    .select("images(file_name, artist, title, width, height)")
    .eq("slug", "army-list-builder")
    .single();

  assertNoQueryErrors("/army-list-builder", heroImageError);

  const hero = heroImage?.images ?? null;

  return (
    <>
      <Breadcrumbs
        crumbs={[
          { href: "/", anchor: "2ed1993" },
          { anchor: "Army list builder" },
        ]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          eyebrow="Army list builder"
          title="Saved lists"
          image={
            hero && {
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }
          }
        />
        <SavedLists read={lists} />
      </Panel>
    </>
  );
}
