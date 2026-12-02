ALTER TABLE "public"."army_list_entries" ADD COLUMN IF NOT EXISTS "profile_reference_only" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."army_list_entries"."profile_reference_only" IS 'True where the entry is a profile for reference and is never taken as a unit: Vehicle Crew, the profile of the crew members a vehicle''s datafax lists, whose points the vehicle covers (LB-132). The builder offers no entry that carries it; the list page prints the entry as before. False on every other entry.';

WITH "u" AS (
    UPDATE "public"."army_list_entries" "e" SET "profile_reference_only" = true
    FROM "public"."units" "n"
    WHERE "n"."id" = "e"."unit_id" AND "n"."name" = 'Vehicle Crew'
      AND "e"."id" IN (172, 173, 174, 175, 176, 177, 178, 179, 213, 229, 299, 380)
    RETURNING "e"."id"
)
SELECT ('GUARD FAILED: profile_reference_only ' || count(*))::integer FROM "u" HAVING count(*) <> 12;
