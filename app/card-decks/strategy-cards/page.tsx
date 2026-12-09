import { Breadcrumbs } from "@/components/Breadcrumbs";
import { StrategyCardRandomiser } from "@/components/CardRandomisers";
import { CHIP_CLASS } from "@/components/Chip";
import { SectionHeading } from "@/components/Heading";
import { Highlighter, HighlighterLink } from "@/components/Highlighter";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { deckCardAnchorId, generateAnchorId } from "@/lib/anchors";
import { pageTitle } from "@/lib/metadata";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import Link from "next/link";
import { Metadata } from "next/types";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return {
    title: pageTitle("Strategy Cards"),
    description:
      "The Strategy cards of Warhammer 40,000 2nd Edition, with the text and effect of each card, including Flank March, Booby Traps and Virus Outbreak.",
  };
}

const StrategyCard: React.FC<{
  card: {
    anchor: string;
    name: string;
    origin: string;
    description: string;
    restriction: string | null;
    restriction_link: string | null;
  };
  as?: "h3" | "h4";
}> = ({ card, as: Heading = "h3" }): React.JSX.Element => (
  <article
    id={card.anchor}
    className="flex flex-col items-center gap-2 p-4 border-4 border-frame bg-2ed-dark-red target:border-2ed-light-yellow shadow-xl"
  >
    <div className="flex flex-col gap-4 p-4 w-full h-full bg-card-face text-2ed-black">
      <Heading className="font-subtitle uppercase text-2xl text-2ed-dark-blue text-center">
        {card.name}
      </Heading>
      <div
        className="dynamic-content flex flex-col gap-2"
        dangerouslySetInnerHTML={{
          __html: card.description,
        }}
      />
      {card.restriction && (
        <p className="mt-auto font-subtitle font-bold uppercase text-xl text-2ed-dark-red text-center">
          {card.restriction_link ? (
            <Link
              className="underline underline-offset-4"
              href={card.restriction_link}
            >
              {card.restriction}
            </Link>
          ) : (
            card.restriction
          )}
        </p>
      )}
    </div>
    <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-4 w-full">
      <p className="font-block text-sm text-2ed-white">{card.origin}</p>
    </div>
  </article>
);

export default async function Page() {
  const [
    { data: heroImage, error: heroImageError },
    { data: strategy_cards, error: strategyCardsError },
  ] = await Promise.all([
    supabase
      .from("hero_images")
      .select("images(file_name, artist, title, width, height)")
      .eq("slug", "strategy-cards")
      .single(),
    supabase
      .from("strategy_cards")
      .select(
        "id, origin, name, description, restriction, restriction_link, position",
      )
      .order("name"),
  ]);
  const hero = heroImage?.images ?? null;

  assertNoQueryErrors(
    "/card-decks/strategy-cards",
    heroImageError,
    strategyCardsError,
  );

  if (hero && strategy_cards) {
    const cards = strategy_cards.map((card) => ({
      ...card,
      anchor: deckCardAnchorId(card.name, card.origin),
    }));
    const origins = [...new Set(cards.map(({ origin }) => origin))];
    const journal = origins
      .filter((origin) => origin.startsWith("Citadel Journal"))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
      .map((origin) => {
        const inOrigin = cards
          .filter((card) => card.origin === origin)
          .sort(
            (a, b) =>
              (a.position ?? Infinity) - (b.position ?? Infinity) ||
              a.name.localeCompare(b.name),
          );
        const restrictions = [
          ...new Set(inOrigin.map(({ restriction }) => restriction)),
        ].filter((restriction) => restriction !== null);

        return {
          origin,
          unrestricted: inOrigin.filter(({ restriction }) => !restriction),
          groups: restrictions.map((restriction) => {
            const heading = restriction.replace(/ only$/, "");

            return {
              heading,
              id: generateAnchorId(`${origin} ${heading}`),
              cards: inOrigin.filter(
                (card) => card.restriction === restriction,
              ),
            };
          }),
        };
      });
    const standard = cards.filter(
      ({ origin }) => !origin.startsWith("Citadel Journal"),
    );

    return (
      <>
        <Highlighter />
        <Breadcrumbs
          crumbs={[
            {
              href: "/",
              anchor: "2ed1993",
            },
            {
              href: "/card-decks",
              anchor: "Card Decks",
            },
            {
              anchor: "Strategy Cards",
            },
          ]}
        />
        <Panel as="main" className="flex flex-col w-full max-w-5xl">
          <TitleBand
            title="Strategy Cards"
            eyebrow={`Card Decks · ${cards.length} cards · ${origins.length} sources`}
            image={{
              src: `images/${hero.file_name}`,
              title: hero.title,
              artist: hero.artist,
              dimensions: dimensionsOf(hero),
            }}
          />
          <div className="flex flex-col gap-12 p-4 md:p-8">
            <section className="flex flex-col border-4 border-frame">
              <StrategyCardRandomiser
                baseHref="/card-decks/strategy-cards"
                cards={origins.map((origin) => ({
                  origin,
                  ids: cards
                    .filter((card) => card.origin === origin)
                    .map(({ name, anchor }) => ({ name, id: anchor })),
                }))}
              />
            </section>
            {standard.length > 0 && (
              <section id="Standard_Deck" className="flex flex-col gap-4">
                <SectionHeading>Standard Deck</SectionHeading>
                <div className="grid md:grid-cols-2 gap-4">
                  {standard.map((card) => (
                    <StrategyCard key={card.anchor} card={card} />
                  ))}
                </div>
              </section>
            )}
            {journal.map(({ origin, unrestricted, groups }) => (
              <section
                key={origin}
                id={generateAnchorId(origin)}
                className="flex flex-col gap-4"
              >
                <SectionHeading>{origin}</SectionHeading>
                {groups.length > 0 && (
                  <div className="flex flex-wrap gap-x-2 gap-y-4">
                    {groups.map((group) => (
                      <HighlighterLink
                        key={group.id}
                        href={`/card-decks/strategy-cards#${group.id}`}
                        className={CHIP_CLASS}
                      >
                        {group.heading}
                      </HighlighterLink>
                    ))}
                  </div>
                )}
                {unrestricted.length > 0 && (
                  <div className="grid md:grid-cols-2 gap-4">
                    {unrestricted.map((card) => (
                      <StrategyCard key={card.anchor} card={card} />
                    ))}
                  </div>
                )}
                {groups.length > 0 && (
                  <div className="flex flex-col gap-8">
                    {groups.map((group) => (
                      <section
                        key={group.id}
                        id={group.id}
                        className="flex flex-col gap-4"
                      >
                        <h3 className="font-subtitle text-2xl">
                          {group.heading}
                        </h3>
                        <div className="grid md:grid-cols-2 gap-4">
                          {group.cards.map((card) => (
                            <StrategyCard
                              key={card.anchor}
                              card={card}
                              as="h4"
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        </Panel>
      </>
    );
  }

  throw new Error("/card-decks/strategy-cards: rendered with no data");
}
