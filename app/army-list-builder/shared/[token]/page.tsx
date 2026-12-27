import { ListStatement } from "../../[id]/ListStatement";
import { NOTES, SECTION_CLASS, readSharedList } from "../../[id]/read-list";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { Note } from "@/components/Controls";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { notFound } from "next/navigation";
import { Metadata } from "next/types";

export const metadata: Metadata = {
  title: "Saved list",
  robots: { index: false, follow: false },
};

// LB-125, LB-295, LB-297
export default async function Page(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const read = await readSharedList(token);

  if (read.state === "missing") {
    notFound();
  }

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
          <ListStatement {...read.editor} listRating={read.strategyRating} />
        ) : (
          <div className={SECTION_CLASS}>
            <Note note={NOTES[read.state]} />
          </div>
        )}
      </Panel>
    </>
  );
}
