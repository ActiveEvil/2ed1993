import { ListEditor } from "./ListEditor";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { Metadata } from "next/types";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Saved list",
  robots: { index: false, follow: false },
};

export default async function Page(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  const { data: heroImage, error: heroImageError } = await supabase
    .from("hero_images")
    .select("images(file_name, artist, title, width, height)")
    .eq("slug", "new-list")
    .single();

  assertNoQueryErrors("/army-list-builder/[id]", heroImageError);

  const hero = heroImage?.images ?? null;

  return (
    <ListEditor
      id={id}
      defaultImage={
        hero && {
          src: `images/${hero.file_name}`,
          title: hero.title,
          artist: hero.artist,
          dimensions: dimensionsOf(hero),
        }
      }
    />
  );
}
