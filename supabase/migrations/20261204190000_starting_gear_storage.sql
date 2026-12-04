-- The default set (LB-181)

ALTER TABLE "public"."unit_profiles" ADD COLUMN IF NOT EXISTS "default_alternative" smallint DEFAULT 0 NOT NULL;

ALTER TABLE "public"."unit_profiles" DROP CONSTRAINT IF EXISTS "unit_profiles_default_alternative_ck";

ALTER TABLE ONLY "public"."unit_profiles"
    ADD CONSTRAINT "unit_profiles_default_alternative_ck" CHECK (("default_alternative" >= 0));

COMMENT ON COLUMN "public"."unit_profiles"."default_alternative" IS 'The alternative of the set of unit_profile_weapons a new model starts on in the list builder. 0 where the profile has no sets, or starts on the set printed first.';

WITH "u" AS (
    UPDATE "public"."unit_profiles" AS "p" SET "default_alternative" = 1
    WHERE "p"."id" IN (26, 27) AND "p"."unit_id" = 17 AND "p"."name" IN ('Sergeant', 'Space Marine')
        AND EXISTS (
            SELECT 1 FROM "public"."units" AS "n"
            WHERE "n"."id" = "p"."unit_id" AND "n"."name" = 'Assault Squad'
        )
        AND EXISTS (
            SELECT 1 FROM "public"."unit_profile_weapons" AS "w"
            WHERE "w"."unit_profile_id" = "p"."id" AND "w"."alternative" = 1
        )
    RETURNING "p"."id"
)
SELECT ('GUARD FAILED: default_alternative ' || count(*))::integer FROM "u" HAVING count(*) <> 2;

-- Saved choices: a count's set (LB-182) and a weapon put down (LB-183)

ALTER TABLE "public"."saved_list_choices" ADD COLUMN IF NOT EXISTS "alternative" smallint;

ALTER TABLE "public"."saved_list_choices" ADD COLUMN IF NOT EXISTS "unit_profile_weapon_id" integer;

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_kind_ck";

ALTER TABLE ONLY "public"."saved_list_choices"
    ADD CONSTRAINT "saved_list_choices_kind_ck" CHECK (("kind" = ANY (ARRAY['profile_count'::"text", 'unit_option'::"text", 'wargear_item'::"text", 'datafax_weapon'::"text", 'wargear_card'::"text", 'vehicle_card'::"text", 'vehicle_card_row'::"text", 'weapon_put_down'::"text"])));

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_alternative_ck";

ALTER TABLE ONLY "public"."saved_list_choices"
    ADD CONSTRAINT "saved_list_choices_alternative_ck" CHECK ((("alternative" IS NULL) OR (("kind" = 'profile_count'::"text") AND ("alternative" >= 0))));

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_unit_profile_weapon_id_ck";

ALTER TABLE ONLY "public"."saved_list_choices"
    ADD CONSTRAINT "saved_list_choices_unit_profile_weapon_id_ck" CHECK ((("unit_profile_weapon_id" IS NULL) OR ("kind" = 'weapon_put_down'::"text")));

ALTER TABLE "public"."saved_list_choices" DROP CONSTRAINT IF EXISTS "saved_list_choices_weapon_put_down_ck";

ALTER TABLE ONLY "public"."saved_list_choices"
    ADD CONSTRAINT "saved_list_choices_weapon_put_down_ck" CHECK ((("kind" <> 'weapon_put_down'::"text") OR (("num_nulls"("unit_profile_weapon_id", "via_unit_option_id") = 0) AND ("num_nonnulls"("parent_id", "unit_profile_id", "unit_option_id", "wargear_item_id", "datafax_weapon_id", "datafax_weapon_ammunition_id", "wargear_card_id", "vehicle_card_id", "models", "vehicles", "levels", "half", "holder", "holders", "fitted", "fitted_count", "weapons") = 0))));

CREATE INDEX IF NOT EXISTS "saved_list_choices_unit_profile_weapon_id_idx" ON "public"."saved_list_choices" USING "btree" ("unit_profile_weapon_id") WHERE ("unit_profile_weapon_id" IS NOT NULL);

COMMENT ON COLUMN "public"."saved_list_choices"."kind" IS 'What the choice is: profile_count, unit_option, wargear_item, datafax_weapon, wargear_card, vehicle_card, vehicle_card_row or weapon_put_down.';

COMMENT ON COLUMN "public"."saved_list_choices"."alternative" IS 'The alternative of the set of unit_profile_weapons the models counted carry, on a profile_count choice of a profile with sets. Null on a profile with no sets, where it is read as the profile''s default set, and on every other kind.';

COMMENT ON COLUMN "public"."saved_list_choices"."unit_profile_weapon_id" IS 'The unit_profile_weapons row put down, on a weapon_put_down choice. Null on every other kind.';

COMMENT ON COLUMN "public"."saved_list_choices"."via_unit_option_id" IS 'The unit_options row that opened the wargear section an item was taken from, on a wargear_item choice, or the row a weapon was put down under, on a weapon_put_down choice. Null on every other kind.';

-- The guard on unit_profile_weapons (LB-184)

ALTER TABLE "public"."catalogue_redirects" DROP CONSTRAINT IF EXISTS "catalogue_redirects_table_name_ck";

ALTER TABLE ONLY "public"."catalogue_redirects"
    ADD CONSTRAINT "catalogue_redirects_table_name_ck" CHECK (("table_name" = ANY (ARRAY['army_lists'::"text", 'army_list_entries'::"text", 'unit_profiles'::"text", 'unit_options'::"text", 'wargear_items'::"text", 'datafax_weapons'::"text", 'datafax_weapon_ammunition'::"text", 'wargear_cards'::"text", 'vehicle_cards'::"text", 'army_list_requirements'::"text", 'affiliations'::"text", 'army_list_allies'::"text", 'unit_profile_weapons'::"text"])));

CREATE OR REPLACE TRIGGER "refuse_unredirected_change" BEFORE DELETE OR UPDATE OF "id" ON "public"."unit_profile_weapons" FOR EACH ROW EXECUTE FUNCTION "public"."refuse_unredirected_change"('saved_list_choices', 'unit_profile_weapon_id');

-- save_list, naming the two columns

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
