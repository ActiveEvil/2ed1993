-- A strategy card's printed order within its origin

ALTER TABLE "public"."strategy_cards" ADD COLUMN IF NOT EXISTS "position" integer;

COMMENT ON COLUMN "public"."strategy_cards"."position" IS 'The card''s printed order within its origin. Null where the source prints no order.';
