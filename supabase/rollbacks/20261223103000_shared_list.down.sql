DROP FUNCTION IF EXISTS "public"."shared_list"("p_token" "text");

CREATE OR REPLACE TRIGGER "handle_updated_at" BEFORE UPDATE ON "public"."saved_lists" FOR EACH ROW EXECUTE FUNCTION "extensions"."moddatetime"('updated_at');

ALTER TABLE "public"."saved_lists" DROP CONSTRAINT IF EXISTS "saved_lists_share_token_ck";

COMMENT ON COLUMN "public"."saved_lists"."share_token" IS 'The token in the list''s share link. Null until the list is shared.';
