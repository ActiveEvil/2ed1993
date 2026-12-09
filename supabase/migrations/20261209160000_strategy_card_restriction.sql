-- A strategy card's printed restriction, and the page it links to

ALTER TABLE "public"."strategy_cards" ADD COLUMN IF NOT EXISTS "restriction" text;

COMMENT ON COLUMN "public"."strategy_cards"."restriction" IS 'The printed restriction, such as "Chaos only", shown in capitals at the foot of the card face. Null where the card has none.';

ALTER TABLE "public"."strategy_cards" ADD COLUMN IF NOT EXISTS "restriction_link" text;

COMMENT ON COLUMN "public"."strategy_cards"."restriction_link" IS 'A site-relative URL the restriction line links to. Null where the line is plain text.';

ALTER TABLE ONLY "public"."strategy_cards" DROP CONSTRAINT IF EXISTS "strategy_cards_restriction_link_ck";

ALTER TABLE ONLY "public"."strategy_cards"
    ADD CONSTRAINT "strategy_cards_restriction_link_ck" CHECK ((("restriction_link" IS NULL) OR (("restriction" IS NOT NULL) AND ("restriction_link" LIKE '/%'))));
