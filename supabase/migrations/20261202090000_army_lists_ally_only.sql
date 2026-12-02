ALTER TABLE "public"."army_lists" ADD COLUMN IF NOT EXISTS "ally_only" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."army_lists"."ally_only" IS 'True where the list is only ever taken as an ally and never as the army: Codex Army Lists: Imperial Agents, which prints no commander, strategy rating or band percentages (BF-42). The builder''s army-list picker leaves these lists out (LB-121). False on every other list.';

WITH "u" AS (
    UPDATE "public"."army_lists" SET "ally_only" = true
    WHERE "id" = 3 AND "name" = 'Codex Army Lists: Imperial Agents'
    RETURNING "id"
)
SELECT ('GUARD FAILED: ally_only ' || count(*))::integer FROM "u" HAVING count(*) <> 1;
