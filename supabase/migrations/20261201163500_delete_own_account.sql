CREATE OR REPLACE FUNCTION "public"."delete_own_account"() RETURNS "void"
    LANGUAGE "sql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
DELETE FROM "auth"."users" WHERE "id" = "auth"."uid"();
$$;

ALTER FUNCTION "public"."delete_own_account"() OWNER TO "postgres";

COMMENT ON FUNCTION "public"."delete_own_account"() IS 'Deletes the calling user, and by cascade their saved lists, units and choices (LB-54). Takes no argument and acts only on auth.uid(); for a caller who is not signed in it deletes nothing.';

REVOKE EXECUTE ON FUNCTION "public"."delete_own_account"() FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION "public"."delete_own_account"() FROM "anon";

GRANT EXECUTE ON FUNCTION "public"."delete_own_account"() TO "authenticated";
