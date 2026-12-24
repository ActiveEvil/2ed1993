import { CardDeckPage } from "@/components/CardDeckPage";
import { vehicleCardPoints } from "@/components/CardFace";
import { pageTitle } from "@/lib/metadata";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { Metadata } from "next/types";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return {
    title: pageTitle("Vehicle Cards"),
    description:
      "The Vehicle cards of Warhammer 40,000 2nd Edition, with points value, restrictions and the weapon profile where a card has one.",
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
      .eq("slug", "vehicle-cards")
      .maybeSingle(),
    supabase
      .from("vehicle_cards")
      .select(
        "id, name, origin, points, restriction, discard_after_use, description, points_bases(name), vehicle_cards_availabilities(availabilities(name, position)), vehicle_cards_weapons(position, weapons(name, weapon_categories(name), profile_description, weapon_profiles(name, short_range, long_range, short_to_hit, long_to_hit, strength, damage, save_modifier, armour_penetration, weapon_special_rules(name, bearer))))",
      )
      .order("name")
      .order("position", { referencedTable: "vehicle_cards_weapons" })
      .order("position", {
        referencedTable: "vehicle_cards_weapons.weapons.weapon_profiles",
      }),
    supabase.from("availabilities").select("name").order("position"),
  ]);
  const hero = heroImage?.images ?? null;

  assertNoQueryErrors(
    "/wargear/vehicle-cards",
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
        points: vehicleCardPoints(card.points, card.points_bases?.name ?? null),
        restriction: card.restriction,
        discard_after_use: card.discard_after_use,
        description: card.description,
        availabilities: card.vehicle_cards_availabilities
          .map(({ availabilities }) => availabilities)
          .sort((a, b) => a.position - b.position),
        weapons: card.vehicle_cards_weapons.map(({ weapons }) => weapons),
      },
    }));

    return (
      <CardDeckPage
        deck="vehicle"
        title="Vehicle Cards"
        placeholder="e.g. searchlight, skimmers"
        hero={hero}
        faces={faces}
        availabilities={availabilityRows.map(({ name }) => name)}
      />
    );
  }

  throw new Error("/wargear/vehicle-cards: rendered with no data");
}
