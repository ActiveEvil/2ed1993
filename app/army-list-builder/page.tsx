import { SavedLists } from "./SavedLists";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { Metadata } from "next/types";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Saved lists",
  robots: { index: false, follow: false },
};

export default async function Page() {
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
        <SavedLists />
      </Panel>
    </>
  );
}
