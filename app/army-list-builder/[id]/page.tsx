import { ListStatement } from "./ListStatement";
import { OwnerBar } from "./OwnerBar";
import { NOTES, SECTION_CLASS, readList } from "./read-list";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Note } from "@/components/Controls";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { signedIn } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Saved list",
  robots: { index: false, follow: false },
};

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
          <ListStatement
            {...read.editor}
            listRating={read.strategyRating}
            bar={(rating, warning) => (
              <OwnerBar
                listId={read.editor.list.id}
                shareToken={read.shareToken}
                rating={rating}
                warning={warning}
              />
            )}
          />
        ) : (
          <div className={SECTION_CLASS}>
            <Note note={NOTES[read.state]} />
          </div>
        )}
      </Panel>
    </>
  );
}
