import { CardDeckPage } from "@/components/CardDeckPage";
import { wargearCardPoints } from "@/components/CardFace";
import { pageTitle } from "@/lib/metadata";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { Metadata } from "next/types";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return {
    title: pageTitle("Wargear Cards"),
    description:
      "The Wargear cards of Warhammer 40,000 2nd Edition, with points value, rarity, restrictions and the weapon or armour profile where a card has one.",
  };
}

export default async function Page() {
  const [
    { data: heroImage, error: heroImageError },
    { data: cards, error: cardsError },
    { data: availabilityRows, error: availabilityError },
  ] = await Promise.all([
    supabase
      .from("hero_images")
      .select("images(file_name, artist, title, width, height)")
      .eq("slug", "wargear-cards")
      .maybeSingle(),
    supabase
      .from("wargear_cards")
      .select(
        "id, name, origin, rarity, points, restriction, discard_after_use, description, wargear_cards_availabilities(availabilities(name, position)), wargear_cards_weapons(position, weapons(name, weapon_categories(name), profile_description, weapon_profiles(name, short_range, long_range, short_to_hit, long_to_hit, strength, damage, save_modifier, armour_penetration, weapon_special_rules(name, bearer)))), wargear_cards_armour(position, armour(name, profile_description, armour_profiles(save, condition), armour_special_rules(name)))",
      )
      .order("name")
      .order("position", { referencedTable: "wargear_cards_weapons" })
      .order("position", {
        referencedTable: "wargear_cards_weapons.weapons.weapon_profiles",
      })
      .order("position", { referencedTable: "wargear_cards_armour" }),
    supabase.from("availabilities").select("name").order("position"),
  ]);
  const hero = heroImage?.images ?? null;

  assertNoQueryErrors(
    "/wargear/wargear-cards",
    heroImageError,
    cardsError,
    availabilityError,
  );

  if (cards && availabilityRows) {
    const faces = cards.map((card) => ({
      id: card.id,
      data: {
        name: card.name,
        origin: card.origin,
        points: wargearCardPoints(card.points),
        rarity: card.rarity,
        restriction: card.restriction,
        discard_after_use: card.discard_after_use,
        description: card.description,
        availabilities: card.wargear_cards_availabilities
          .map(({ availabilities }) => availabilities)
          .sort((a, b) => a.position - b.position),
        weapons: card.wargear_cards_weapons.map(({ weapons }) => weapons),
        armour: card.wargear_cards_armour.map(({ armour }) => armour),
      },
    }));

    return (
      <CardDeckPage
        deck="wargear"
        title="Wargear Cards"
        placeholder="e.g. force sword, psycannon"
        hero={hero}
        faces={faces}
        availabilities={availabilityRows.map(({ name }) => name)}
      />
    );
  }

  throw new Error("/wargear/wargear-cards: rendered with no data");
}
