-- Saved lists: indexes on the three columns every load, save and row policy looks rows up by

CREATE INDEX IF NOT EXISTS "saved_lists_owner_id_idx" ON "public"."saved_lists" USING "btree" ("owner_id");

CREATE INDEX IF NOT EXISTS "saved_list_units_list_id_idx" ON "public"."saved_list_units" USING "btree" ("list_id");

CREATE INDEX IF NOT EXISTS "saved_list_choices_unit_id_idx" ON "public"."saved_list_choices" USING "btree" ("unit_id");
