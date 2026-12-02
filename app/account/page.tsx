import { Account } from "./Account";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { signedIn, supabaseServer } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const claims = await signedIn();

  if (!claims) {
    redirect("/sign-in?next=/account");
  }

  const client = await supabaseServer();
  const { count, error: countError } = await client
    .from("saved_lists")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", claims.sub);

  const { data: heroImage, error: heroImageError } = await supabase
    .from("hero_images")
    .select("images(file_name, artist, title, width, height)")
    .eq("slug", "account")
    .single();

  assertNoQueryErrors("/account", heroImageError);

  const hero = heroImage?.images ?? null;

  return (
    <>
      <Breadcrumbs
        crumbs={[{ href: "/", anchor: "2ed1993" }, { anchor: "Account" }]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          eyebrow="Account"
          title="Account"
          image={
            hero && {
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }
          }
        />
        <Account email={claims.email} count={countError ? null : count} />
      </Panel>
    </>
  );
}
