CREATE OR REPLACE FUNCTION "public"."save_list"("p_list" "jsonb") RETURNS timestamp with time zone
    LANGUAGE "plpgsql" SECURITY INVOKER
    SET "search_path" TO ''
    AS $$
DECLARE
    "v_id" "uuid" := ("p_list"->>'id')::"uuid";
    "v_units" "jsonb" := COALESCE("p_list"->'units', '[]'::"jsonb");
    "v_choices" "jsonb" := COALESCE("p_list"->'choices', '[]'::"jsonb");
    "v_saved" timestamp with time zone;
BEGIN
    UPDATE "public"."saved_lists" SET
        "army_list_id" = ("p_list"->>'army_list_id')::integer,
        "name" = "p_list"->>'name',
        "points_limit" = ("p_list"->>'points_limit')::integer,
        "mode" = "p_list"->>'mode',
        "warnings_muted" = ("p_list"->>'warnings_muted')::boolean,
        "include_white_dwarf" = ("p_list"->>'include_white_dwarf')::boolean,
        "include_citadel_journal" = ("p_list"->>'include_citadel_journal')::boolean,
        "variant_id" = ("p_list"->>'variant_id')::integer,
        "evaluated_at" = ("p_list"->>'evaluated_at')::timestamp with time zone,
        "evaluated_total" = ("p_list"->>'evaluated_total')::numeric,
        "breach_count" = ("p_list"->>'breach_count')::integer
    WHERE "id" = "v_id";

    IF NOT FOUND THEN
        RAISE EXCEPTION 'save_list: no saved list % for this user', "v_id"
            USING ERRCODE = 'no_data_found';
    END IF;

    DELETE FROM "public"."saved_list_units" WHERE "list_id" = "v_id";

    INSERT INTO "public"."saved_list_units" (
        "id", "list_id", "army_list_id", "army_list_entry_id", "grade_profile_id",
        "vehicles", "split", "attached_to", "attach_mode", "affiliation_id",
        "ally_id", "squadron", "position", "snapshot", "mount_for", "transport_for"
    )
    SELECT
        "u"."id", "v_id", "u"."army_list_id", "u"."army_list_entry_id", "u"."grade_profile_id",
        "u"."vehicles", COALESCE("u"."split", false), "u"."attached_to", "u"."attach_mode", "u"."affiliation_id",
        "u"."ally_id", "u"."squadron", "u"."position", "u"."snapshot", "u"."mount_for", "u"."transport_for"
    FROM jsonb_populate_recordset(NULL::"public"."saved_list_units", "v_units") AS "u";

    IF EXISTS (
        SELECT 1
        FROM jsonb_populate_recordset(NULL::"public"."saved_list_choices", "v_choices") AS "c"
        WHERE NOT EXISTS (
            SELECT 1 FROM "public"."saved_list_units" AS "u"
            WHERE "u"."id" = "c"."unit_id" AND "u"."list_id" = "v_id"
        )
    ) THEN
        RAISE EXCEPTION 'save_list: a choice names a unit outside list %', "v_id"
            USING ERRCODE = 'foreign_key_violation';
    END IF;

    INSERT INTO "public"."saved_list_choices" (
        "id", "unit_id", "parent_id", "kind", "unit_profile_id", "unit_option_id",
        "via_unit_option_id", "wargear_item_id", "datafax_weapon_id",
        "datafax_weapon_ammunition_id", "wargear_card_id", "vehicle_card_id",
        "models", "vehicles", "levels", "half", "holder", "holders", "fitted",
        "fitted_count", "weapons", "snapshot", "alternative", "unit_profile_weapon_id"
    )
    SELECT
        "c"."id", "c"."unit_id", "c"."parent_id", "c"."kind", "c"."unit_profile_id", "c"."unit_option_id",
        "c"."via_unit_option_id", "c"."wargear_item_id", "c"."datafax_weapon_id",
        "c"."datafax_weapon_ammunition_id", "c"."wargear_card_id", "c"."vehicle_card_id",
        "c"."models", "c"."vehicles", "c"."levels", "c"."half", "c"."holder", "c"."holders", "c"."fitted",
        "c"."fitted_count", "c"."weapons", "c"."snapshot", "c"."alternative", "c"."unit_profile_weapon_id"
    FROM jsonb_populate_recordset(NULL::"public"."saved_list_choices", "v_choices") AS "c"
    ORDER BY ("c"."parent_id" IS NOT NULL);

    UPDATE "public"."saved_lists"
    SET "commander_unit_id" = ("p_list"->>'commander_unit_id')::"uuid"
    WHERE "id" = "v_id"
    RETURNING "updated_at" INTO "v_saved";

    RETURN "v_saved";
END;
$$;

DROP TRIGGER IF EXISTS "refuse_unredirected_change" ON "public"."datafax_locations";

DELETE FROM "public"."catalogue_redirects" WHERE "table_name" = 'datafax_locations';

ALTER TABLE "public"."catalogue_redirects" DROP CONSTRAINT IF EXISTS "catalogue_redirects_table_name_ck";

ALTER TABLE ONLY "public"."catalogue_redirects"
    ADD CONSTRAINT "catalogue_redirects_table_name_ck" CHECK (("table_name" = ANY (ARRAY['army_lists'::"text", 'army_list_entries'::"text", 'unit_profiles'::"text", 'unit_options'::"text", 'wargear_items'::"text", 'datafax_weapons'::"text", 'datafax_weapon_ammunition'::"text", 'wargear_cards'::"text", 'vehicle_cards'::"text", 'army_list_requirements'::"text", 'affiliations'::"text", 'army_list_allies'::"text", 'unit_profile_weapons'::"text"])));

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'saved_list_choices' AND column_name = 'datafax_location_id'
    ) THEN
        DELETE FROM "public"."saved_list_choices" AS "p"
        WHERE "p"."kind" = 'vehicle_card' AND EXISTS (
            SELECT 1 FROM "public"."saved_list_choices" AS "c"
            WHERE "c"."parent_id" = "p"."id" AND "c"."datafax_location_id" IS NOT NULL
        );
    END IF;
END;
$$;

DROP INDEX IF EXISTS "public"."saved_list_choices_datafax_location_id_idx";

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_vehicle_card_row_ck";

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_datafax_location_id_ck";

ALTER TABLE "public"."saved_list_choices" DROP COLUMN IF EXISTS "datafax_location_id";

ALTER TABLE ONLY "public"."saved_list_choices"
    ADD CONSTRAINT "saved_list_choices_vehicle_card_row_ck" CHECK ((("kind" <> 'vehicle_card_row'::"text") OR (("num_nulls"("parent_id", "datafax_weapon_id") = 0) AND ("num_nonnulls"("unit_profile_id", "unit_option_id", "via_unit_option_id", "wargear_item_id", "datafax_weapon_ammunition_id", "wargear_card_id", "vehicle_card_id", "models", "vehicles", "levels", "half", "holder", "holders", "fitted", "fitted_count") = 0))));

COMMENT ON COLUMN "public"."saved_list_choices"."fitted_count" IS 'How many weapons are fitted, or locations covered, by a vehicle card. Null where not counted.';
