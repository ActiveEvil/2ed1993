import { SignIn } from "./SignIn";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { returnAddress } from "@/lib/return-address";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { signedIn } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default async function Page(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const searchParams = await props.searchParams;
  const requested = searchParams.next;
  const next = returnAddress(
    (Array.isArray(requested) ? requested[0] : requested) ?? null,
  );

  if (await signedIn()) {
    redirect(next);
  }

  const { data: heroImage, error: heroImageError } = await supabase
    .from("hero_images")
    .select("images(file_name, artist, title, width, height)")
    .eq("slug", "sign-in")
    .single();

  assertNoQueryErrors("/sign-in", heroImageError);

  const hero = heroImage?.images ?? null;

  return (
    <>
      <Breadcrumbs
        crumbs={[{ href: "/", anchor: "2ed1993" }, { anchor: "Sign in" }]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          eyebrow="Account"
          title="Sign in"
          image={
            hero && {
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }
          }
        />
        <SignIn next={next} signedOut={"signed-out" in searchParams} />
      </Panel>
    </>
  );
}
