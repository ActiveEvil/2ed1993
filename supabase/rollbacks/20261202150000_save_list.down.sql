DROP FUNCTION "public"."save_list"("jsonb");

COMMENT ON COLUMN "public"."saved_list_choices"."snapshot" IS 'The choice''s name at the last save, shown where the catalogue has moved on.';
