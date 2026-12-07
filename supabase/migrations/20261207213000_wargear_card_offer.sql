-- The decks a list draws its cards from (LB-214, LB-215, LB-216)

CREATE TABLE IF NOT EXISTS "public"."army_list_availabilities" (
    "army_list_id" integer NOT NULL,
    "availability_id" integer NOT NULL
);

ALTER TABLE "public"."army_list_availabilities" OWNER TO "postgres";

COMMENT ON TABLE "public"."army_list_availabilities" IS 'The decks of cards a list draws from, as its own book gives them. Any Army cards fit every list and take no row. A unit from an ally row draws on its own list''s decks.';

ALTER TABLE ONLY "public"."army_list_availabilities" DROP CONSTRAINT IF EXISTS "army_list_availabilities_pkey";

ALTER TABLE ONLY "public"."army_list_availabilities"
    ADD CONSTRAINT "army_list_availabilities_pkey" PRIMARY KEY ("army_list_id", "availability_id");

ALTER TABLE ONLY "public"."army_list_availabilities" DROP CONSTRAINT IF EXISTS "army_list_availabilities_army_list_id_fkey";

ALTER TABLE ONLY "public"."army_list_availabilities"
    ADD CONSTRAINT "army_list_availabilities_army_list_id_fkey" FOREIGN KEY ("army_list_id") REFERENCES "public"."army_lists"("id") ON DELETE CASCADE;

ALTER TABLE ONLY "public"."army_list_availabilities" DROP CONSTRAINT IF EXISTS "army_list_availabilities_availability_id_fkey";

ALTER TABLE ONLY "public"."army_list_availabilities"
    ADD CONSTRAINT "army_list_availabilities_availability_id_fkey" FOREIGN KEY ("availability_id") REFERENCES "public"."availabilities"("id") ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS "army_list_availabilities_availability_id_idx" ON "public"."army_list_availabilities" USING "btree" ("availability_id");

DROP POLICY IF EXISTS "Public army_list_availabilities are viewable by everyone." ON "public"."army_list_availabilities";

CREATE POLICY "Public army_list_availabilities are viewable by everyone." ON "public"."army_list_availabilities" FOR SELECT USING (true);

ALTER TABLE "public"."army_list_availabilities" ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE "public"."army_list_availabilities" TO "anon";
GRANT ALL ON TABLE "public"."army_list_availabilities" TO "authenticated";
GRANT ALL ON TABLE "public"."army_list_availabilities" TO "service_role";

WITH "v" ("army_list_id", "list_name", "availability_id", "availability_name") AS (
    VALUES
        (1, 'Codex: Imperial Guard', 2, 'Imperium'),
        (2, 'Codex Army Lists: Imperial Guard', 2, 'Imperium'),
        (3, 'Codex Army Lists: Imperial Agents', 2, 'Imperium'),
        (4, 'Citadel Journal: Rogue Traders', 2, 'Imperium'),
        (5, 'Codex Army Lists: Space Marines', 2, 'Imperium'),
        (6, 'Codex Army Lists: Eldar', 3, 'Eldar'),
        (7, 'Codex Army Lists: Squats', 2, 'Imperium'),
        (8, 'Codex Army Lists: Orks', 4, 'Orks'),
        (11, 'Codex Army Lists: Chaos', 5, 'Chaos'),
        (12, 'Codex: Space Wolves', 2, 'Imperium'),
        (13, 'Codex: Eldar', 3, 'Eldar'),
        (14, 'Codex: Orks', 4, 'Orks')
),
"m" AS (
    SELECT "v"."army_list_id", "v"."availability_id"
    FROM "v"
    JOIN "public"."army_lists" AS "l" ON "l"."id" = "v"."army_list_id" AND "l"."name" = "v"."list_name"
    JOIN "public"."availabilities" AS "a" ON "a"."id" = "v"."availability_id" AND "a"."name" = "v"."availability_name"
),
"i" AS (
    INSERT INTO "public"."army_list_availabilities" ("army_list_id", "availability_id")
    SELECT "army_list_id", "availability_id" FROM "m"
    ON CONFLICT DO NOTHING
    RETURNING 1
)
SELECT ('GUARD FAILED: army_list_availabilities ' || count(*))::integer FROM "m" HAVING count(*) <> 12;

-- Card eligibility (LB-211, LB-217)

CREATE TABLE IF NOT EXISTS "public"."wargear_card_eligibility" (
    "wargear_card_id" integer NOT NULL,
    "unit_id" integer,
    "unit_type_id" integer,
    "excluded" boolean DEFAULT false NOT NULL,
    "position" smallint DEFAULT 0 NOT NULL,
    CONSTRAINT "wargear_card_eligibility_subject_ck" CHECK ((((("unit_id" IS NOT NULL))::integer + (("unit_type_id" IS NOT NULL))::integer) = 1))
);

ALTER TABLE "public"."wargear_card_eligibility" OWNER TO "postgres";

COMMENT ON TABLE "public"."wargear_card_eligibility" IS 'Which units or unit types may take a wargear card, or may not. A card with a restriction is open only to the units its rows admit, and with no rows to none; a card with no restriction has no rows and is open to every list its deck fits. wargear_cards.restriction is the printed text and verify.py checks the two agree.';

COMMENT ON COLUMN "public"."wargear_card_eligibility"."unit_type_id" IS 'A whole unit type, such as characters, in place of one unit.';

COMMENT ON COLUMN "public"."wargear_card_eligibility"."excluded" IS 'True where the row names a unit or type that may not take the card.';

ALTER TABLE ONLY "public"."wargear_card_eligibility" DROP CONSTRAINT IF EXISTS "wargear_card_eligibility_pkey";

ALTER TABLE ONLY "public"."wargear_card_eligibility"
    ADD CONSTRAINT "wargear_card_eligibility_pkey" PRIMARY KEY ("wargear_card_id", "position");

ALTER TABLE ONLY "public"."wargear_card_eligibility" DROP CONSTRAINT IF EXISTS "wargear_card_eligibility_wargear_card_id_fkey";

ALTER TABLE ONLY "public"."wargear_card_eligibility"
    ADD CONSTRAINT "wargear_card_eligibility_wargear_card_id_fkey" FOREIGN KEY ("wargear_card_id") REFERENCES "public"."wargear_cards"("id") ON DELETE RESTRICT;

ALTER TABLE ONLY "public"."wargear_card_eligibility" DROP CONSTRAINT IF EXISTS "wargear_card_eligibility_unit_id_fkey";

ALTER TABLE ONLY "public"."wargear_card_eligibility"
    ADD CONSTRAINT "wargear_card_eligibility_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE RESTRICT;

ALTER TABLE ONLY "public"."wargear_card_eligibility" DROP CONSTRAINT IF EXISTS "wargear_card_eligibility_unit_type_id_fkey";

ALTER TABLE ONLY "public"."wargear_card_eligibility"
    ADD CONSTRAINT "wargear_card_eligibility_unit_type_id_fkey" FOREIGN KEY ("unit_type_id") REFERENCES "public"."unit_types"("id") ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS "wargear_card_eligibility_unit_id_idx" ON "public"."wargear_card_eligibility" USING "btree" ("unit_id");

CREATE INDEX IF NOT EXISTS "wargear_card_eligibility_unit_type_id_idx" ON "public"."wargear_card_eligibility" USING "btree" ("unit_type_id");

DROP POLICY IF EXISTS "Public wargear_card_eligibility are viewable by everyone." ON "public"."wargear_card_eligibility";

CREATE POLICY "Public wargear_card_eligibility are viewable by everyone." ON "public"."wargear_card_eligibility" FOR SELECT USING (true);

ALTER TABLE "public"."wargear_card_eligibility" ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE "public"."wargear_card_eligibility" TO "anon";
GRANT ALL ON TABLE "public"."wargear_card_eligibility" TO "authenticated";
GRANT ALL ON TABLE "public"."wargear_card_eligibility" TO "service_role";

-- A starting card that counts towards the limit (LB-210)

ALTER TABLE "public"."unit_profile_wargear_cards" ADD COLUMN IF NOT EXISTS "counts_towards_limit" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."unit_profile_wargear_cards"."counts_towards_limit" IS 'True where the army list entry says the card the profile starts with counts towards its wargear_cards_max. Off unless the entry says so.';

WITH "u" AS (
    UPDATE "public"."unit_profile_wargear_cards" AS "w" SET "counts_towards_limit" = true
    WHERE "w"."unit_profile_id" = 373 AND "w"."wargear_card_id" = 143
        AND EXISTS (
            SELECT 1 FROM "public"."unit_profiles" AS "p"
            WHERE "p"."id" = "w"."unit_profile_id" AND "p"."unit_id" = 306
                AND "p"."name" = 'Centurius' AND "p"."wargear_cards_max" >= 1
        )
        AND EXISTS (
            SELECT 1 FROM "public"."wargear_cards" AS "c"
            WHERE "c"."id" = "w"."wargear_card_id" AND "c"."name" = 'Animus Malorum'
        )
    RETURNING "w"."unit_profile_id"
)
SELECT ('GUARD FAILED: counts_towards_limit ' || count(*))::integer FROM "u" HAVING count(*) <> 1;
