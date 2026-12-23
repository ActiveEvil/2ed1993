-- The share link (LB-125, LB-295)

ALTER TABLE "public"."saved_lists" DROP CONSTRAINT IF EXISTS "saved_lists_share_token_ck";

ALTER TABLE ONLY "public"."saved_lists"
    ADD CONSTRAINT "saved_lists_share_token_ck" CHECK ((("share_token" IS NULL) OR ("share_token" ~ '^[A-Za-z0-9_-]{22}$'::"text")));

COMMENT ON COLUMN "public"."saved_lists"."share_token" IS 'The token in the list''s share link: 16 random bytes in base64url, 22 characters. Null until the list is shared, and set to null when sharing stops.';

-- Sharing is not a save: a change of token leaves updated_at alone

CREATE OR REPLACE TRIGGER "handle_updated_at" BEFORE UPDATE ON "public"."saved_lists" FOR EACH ROW WHEN (("old"."share_token" IS NOT DISTINCT FROM "new"."share_token")) EXECUTE FUNCTION "extensions"."moddatetime"('updated_at');

-- The shared list, read by its token

CREATE OR REPLACE FUNCTION "public"."shared_list"("p_token" "text") RETURNS "jsonb"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
SELECT "jsonb_build_object"(
    'list', "jsonb_build_object"(
        'army_list_id', "l"."army_list_id",
        'name', "l"."name",
        'points_limit', "l"."points_limit",
        'mode', "l"."mode",
        'warnings_muted', "l"."warnings_muted",
        'include_white_dwarf', "l"."include_white_dwarf",
        'include_citadel_journal', "l"."include_citadel_journal",
        'variant_id', "l"."variant_id",
        'commander_unit_id', "l"."commander_unit_id"
    ),
    'saved_at', COALESCE("l"."updated_at", "l"."created_at"),
    'units', COALESCE((
        SELECT "jsonb_agg"("to_jsonb"("u") ORDER BY "u"."position")
        FROM (
            SELECT
                "id", "army_list_id", "army_list_entry_id", "grade_profile_id",
                "vehicles", "split", "attached_to", "attach_mode", "attach_half",
                "given_name", "affiliation_id", "ally_id", "squadron", "position",
                "snapshot", "mount_for", "transport_for"
            FROM "public"."saved_list_units"
            WHERE "list_id" = "l"."id"
        ) AS "u"
    ), '[]'::"pg_catalog"."jsonb"),
    'choices', COALESCE((
        SELECT "jsonb_agg"("to_jsonb"("c"))
        FROM (
            SELECT
                "sc"."id", "sc"."unit_id", "sc"."parent_id", "sc"."kind",
                "sc"."unit_profile_id", "sc"."unit_option_id", "sc"."via_unit_option_id",
                "sc"."wargear_item_id", "sc"."datafax_weapon_id",
                "sc"."datafax_weapon_ammunition_id", "sc"."datafax_location_id",
                "sc"."wargear_card_id", "sc"."vehicle_card_id", "sc"."models",
                "sc"."vehicles", "sc"."levels", "sc"."half", "sc"."holder",
                "sc"."holders", "sc"."fitted", "sc"."fitted_count", "sc"."weapons",
                "sc"."alternative", "sc"."unit_profile_weapon_id", "sc"."snapshot"
            FROM "public"."saved_list_choices" AS "sc"
            JOIN "public"."saved_list_units" AS "su" ON "su"."id" = "sc"."unit_id"
            WHERE "su"."list_id" = "l"."id"
        ) AS "c"
    ), '[]'::"pg_catalog"."jsonb")
)
FROM "public"."saved_lists" AS "l"
WHERE "l"."share_token" = "p_token";
$$;

ALTER FUNCTION "public"."shared_list"("p_token" "text") OWNER TO "postgres";

COMMENT ON FUNCTION "public"."shared_list"("p_token" "text") IS 'The one saved list whose share_token is p_token, with its units and choices (LB-125). Null where no list holds the token. Runs with its owner''s rights so that a visitor who is not signed in may read it; gives neither the list''s id nor its owner.';

REVOKE EXECUTE ON FUNCTION "public"."shared_list"("p_token" "text") FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."shared_list"("p_token" "text") TO "anon";

GRANT EXECUTE ON FUNCTION "public"."shared_list"("p_token" "text") TO "authenticated";
