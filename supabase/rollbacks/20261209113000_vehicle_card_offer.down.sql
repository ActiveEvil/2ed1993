ALTER TABLE "public"."vehicle_cards" DROP COLUMN IF EXISTS "needs_vehicle_card_id";

DROP TABLE IF EXISTS "public"."vehicle_card_eligibility";

ALTER TABLE "public"."datafaxes" DROP COLUMN IF EXISTS "vehicle_card_availability_id";
