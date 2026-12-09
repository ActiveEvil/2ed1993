COMMENT ON TABLE "public"."vehicle_card_eligibility" IS 'Which vehicles may take a vehicle card where its printed restriction is narrower than its deck, such as "Space Marine vehicles only", or may not. A card with rows is open only to the vehicles they admit. A card with none is open to every vehicle whose deck it holds, or to every vehicle if it is an Any Army card. vehicle_cards.restriction is the printed text.';

ALTER TABLE "public"."vehicle_cards" DROP COLUMN IF EXISTS "narrower_than_deck";
