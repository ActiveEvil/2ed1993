import { Breadcrumbs } from "./Breadcrumbs";
import { CardFace } from "./CardFace";
import type { CardDeck, CardFaceData } from "./CardFace";
import { SectionHeading } from "./Heading";
import { Highlighter } from "./Highlighter";
import { dimensionsOf } from "./ImageWithCredit";
import { JumpBar } from "./JumpBar";
import { Panel } from "./Panel";
import { RowFilter } from "./RowFilter";
import { TitleBand } from "./TitleBand";
import { facetHref } from "@/lib/anchors";

export const CardDeckPage: React.FC<{
  deck: CardDeck;
  title: string;
  placeholder: string;
  hero: {
    file_name: string;
    artist: string | null;
    title: string;
    width: number | null;
    height: number | null;
  } | null;
  faces: { id: number; data: CardFaceData }[];
  availabilities: string[];
}> = ({
  deck,
  title,
  placeholder,
  hero,
  faces,
  availabilities,
}): React.JSX.Element => {
  const groups = availabilities
    .map((name) => ({
      name,
      id: facetHref(name).slice(1),
      faces: faces.filter(({ data }) => data.availabilities[0]?.name === name),
    }))
    .filter((group) => group.faces.length > 0);

  return (
    <>
      <Highlighter />
      <Breadcrumbs
        crumbs={[
          { href: "/", anchor: "2ed1993" },
          { href: "/wargear", anchor: "Wargear" },
          { anchor: title },
        ]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          title={title}
          eyebrow={`Wargear \u00b7 ${faces.length} cards`}
          image={
            hero && {
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }
          }
        />
        <div className="flex flex-col lg:flex-row">
          <JumpBar
            rail
            label="Available to"
            items={groups.map(({ id, name }) => ({ id, label: name }))}
          >
            <RowFilter
              label="Filter"
              unit="cards"
              total={faces.length}
              placeholder={placeholder}
            />
          </JumpBar>
          <div className="flex flex-col gap-12 min-w-0 grow p-4 md:p-8">
            {groups.map((group) => (
              <section
                key={group.id}
                id={group.id}
                data-group
                className="flex flex-col gap-4"
              >
                <SectionHeading>{group.name}</SectionHeading>
                <div className="grid md:grid-cols-2 gap-4">
                  {group.faces.map(({ id, data }) => (
                    <CardFace key={id} deck={deck} card={data} as="h3" />
                  ))}
                </div>
              </section>
            ))}
            <p
              data-empty
              hidden
              className="p-6 border-4 border-black bg-2ed-light-green text-2ed-black text-lg"
            >
              Nothing matches that filter.
            </p>
          </div>
        </div>
      </Panel>
    </>
  );
};
