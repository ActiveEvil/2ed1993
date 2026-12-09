-- The deck a vehicle's cards come from (LB-231, LB-232)

ALTER TABLE "public"."datafaxes" ADD COLUMN IF NOT EXISTS "vehicle_card_availability_id" integer;

COMMENT ON COLUMN "public"."datafaxes"."vehicle_card_availability_id" IS 'The deck the vehicle''s cards come from, by the vehicle''s origin and not the army fielding it. Any Army cards fit every vehicle and take no value. Null where the vehicle''s side has no deck, as with the Squat bikes.';

ALTER TABLE ONLY "public"."datafaxes" DROP CONSTRAINT IF EXISTS "datafaxes_vehicle_card_availability_id_fkey";

ALTER TABLE ONLY "public"."datafaxes"
    ADD CONSTRAINT "datafaxes_vehicle_card_availability_id_fkey" FOREIGN KEY ("vehicle_card_availability_id") REFERENCES "public"."availabilities"("id") ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS "datafaxes_vehicle_card_availability_id_idx" ON "public"."datafaxes" USING "btree" ("vehicle_card_availability_id");

WITH "v" ("id", "unit_name", "availability_name") AS (
    VALUES
        (1, 'Rhino', 'Imperium'),
        (2, 'Predator', 'Imperium'),
        (3, 'Bike', 'Imperium'),
        (4, 'Attack Bike', 'Imperium'),
        (5, 'Dreadnought', 'Imperium'),
        (6, 'Land Raider', 'Imperium'),
        (7, 'Land Speeder', 'Imperium'),
        (8, 'Leman Russ Battle Tank', 'Imperium'),
        (9, 'Sentinel', 'Imperium'),
        (10, 'Land Speeder', 'Imperium'),
        (12, 'Rhino', 'Chaos'),
        (13, 'Predator', 'Chaos'),
        (14, 'Land Raider', 'Chaos'),
        (15, 'Chaos Dreadnought', 'Chaos'),
        (16, 'Dreadnought', 'Eldar'),
        (17, 'Jetbike', 'Eldar'),
        (18, 'War Walker', 'Eldar'),
        (21, 'Battlewagon', 'Orks'),
        (22, 'Dreadnought', 'Orks'),
        (23, 'Nobz Bike', 'Orks'),
        (24, 'Scorcher', 'Orks'),
        (25, 'Warbuggy', 'Orks'),
        (26, 'Warbike', 'Orks'),
        (27, 'Wartrak', 'Orks'),
        (28, 'Hellhound', 'Imperium'),
        (29, 'Leman Russ Demolisher', 'Imperium'),
        (30, 'Basilisk', 'Imperium'),
        (31, 'Griffon', 'Imperium'),
        (32, 'Chimera', 'Imperium'),
        (33, 'Bjorn the Fell-Handed', 'Imperium'),
        (34, 'Vyper', 'Eldar')
),
"u" AS (
    UPDATE "public"."datafaxes" AS "d" SET "vehicle_card_availability_id" = "a"."id"
    FROM "v"
    JOIN "public"."availabilities" AS "a" ON "a"."name" = "v"."availability_name"
    WHERE "d"."id" = "v"."id"
        AND EXISTS (
            SELECT 1 FROM "public"."units" AS "t"
            WHERE "t"."id" = "d"."unit_id" AND "t"."name" = "v"."unit_name"
        )
    RETURNING "d"."id"
)
SELECT ('GUARD FAILED: vehicle_card_availability_id ' || count(*))::integer FROM "u" HAVING count(*) <> 31;

-- Vehicle card eligibility (LB-231)

CREATE TABLE IF NOT EXISTS "public"."vehicle_card_eligibility" (
    "vehicle_card_id" integer NOT NULL,
    "unit_id" integer,
    "unit_type_id" integer,
    "excluded" boolean DEFAULT false NOT NULL,
    "position" smallint DEFAULT 0 NOT NULL,
    CONSTRAINT "vehicle_card_eligibility_subject_ck" CHECK ((((("unit_id" IS NOT NULL))::integer + (("unit_type_id" IS NOT NULL))::integer) = 1))
);

ALTER TABLE "public"."vehicle_card_eligibility" OWNER TO "postgres";

COMMENT ON TABLE "public"."vehicle_card_eligibility" IS 'Which vehicles may take a vehicle card where its printed restriction is narrower than its deck, such as "Space Marine vehicles only", or may not. A card with rows is open only to the vehicles they admit. A card with none is open to every vehicle whose deck it holds, or to every vehicle if it is an Any Army card. vehicle_cards.restriction is the printed text.';

COMMENT ON COLUMN "public"."vehicle_card_eligibility"."unit_type_id" IS 'A whole unit type in place of one unit.';

COMMENT ON COLUMN "public"."vehicle_card_eligibility"."excluded" IS 'True where the row names a unit or type that may not take the card.';

ALTER TABLE ONLY "public"."vehicle_card_eligibility" DROP CONSTRAINT IF EXISTS "vehicle_card_eligibility_pkey";

ALTER TABLE ONLY "public"."vehicle_card_eligibility"
    ADD CONSTRAINT "vehicle_card_eligibility_pkey" PRIMARY KEY ("vehicle_card_id", "position");

ALTER TABLE ONLY "public"."vehicle_card_eligibility" DROP CONSTRAINT IF EXISTS "vehicle_card_eligibility_vehicle_card_id_fkey";

ALTER TABLE ONLY "public"."vehicle_card_eligibility"
    ADD CONSTRAINT "vehicle_card_eligibility_vehicle_card_id_fkey" FOREIGN KEY ("vehicle_card_id") REFERENCES "public"."vehicle_cards"("id") ON DELETE RESTRICT;

ALTER TABLE ONLY "public"."vehicle_card_eligibility" DROP CONSTRAINT IF EXISTS "vehicle_card_eligibility_unit_id_fkey";

ALTER TABLE ONLY "public"."vehicle_card_eligibility"
    ADD CONSTRAINT "vehicle_card_eligibility_unit_id_fkey" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE RESTRICT;

ALTER TABLE ONLY "public"."vehicle_card_eligibility" DROP CONSTRAINT IF EXISTS "vehicle_card_eligibility_unit_type_id_fkey";

ALTER TABLE ONLY "public"."vehicle_card_eligibility"
    ADD CONSTRAINT "vehicle_card_eligibility_unit_type_id_fkey" FOREIGN KEY ("unit_type_id") REFERENCES "public"."unit_types"("id") ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS "vehicle_card_eligibility_unit_id_idx" ON "public"."vehicle_card_eligibility" USING "btree" ("unit_id");

CREATE INDEX IF NOT EXISTS "vehicle_card_eligibility_unit_type_id_idx" ON "public"."vehicle_card_eligibility" USING "btree" ("unit_type_id");

DROP POLICY IF EXISTS "Public vehicle_card_eligibility are viewable by everyone." ON "public"."vehicle_card_eligibility";

CREATE POLICY "Public vehicle_card_eligibility are viewable by everyone." ON "public"."vehicle_card_eligibility" FOR SELECT USING (true);

ALTER TABLE "public"."vehicle_card_eligibility" ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE "public"."vehicle_card_eligibility" TO "anon";
GRANT ALL ON TABLE "public"."vehicle_card_eligibility" TO "authenticated";
GRANT ALL ON TABLE "public"."vehicle_card_eligibility" TO "service_role";

-- A card that needs another already on the vehicle (rule 118)

ALTER TABLE "public"."vehicle_cards" ADD COLUMN IF NOT EXISTS "needs_vehicle_card_id" integer;

COMMENT ON COLUMN "public"."vehicle_cards"."needs_vehicle_card_id" IS 'A card the vehicle must already carry before it may take this one, such as Daemonic Possession for the cards of the Chaos gods.';

ALTER TABLE ONLY "public"."vehicle_cards" DROP CONSTRAINT IF EXISTS "vehicle_cards_needs_vehicle_card_id_not_self_ck";

ALTER TABLE ONLY "public"."vehicle_cards"
    ADD CONSTRAINT "vehicle_cards_needs_vehicle_card_id_not_self_ck" CHECK ((("needs_vehicle_card_id" IS NULL) OR ("needs_vehicle_card_id" <> "id")));

ALTER TABLE ONLY "public"."vehicle_cards" DROP CONSTRAINT IF EXISTS "vehicle_cards_needs_vehicle_card_id_fkey";

ALTER TABLE ONLY "public"."vehicle_cards"
    ADD CONSTRAINT "vehicle_cards_needs_vehicle_card_id_fkey" FOREIGN KEY ("needs_vehicle_card_id") REFERENCES "public"."vehicle_cards"("id") ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS "vehicle_cards_needs_vehicle_card_id_idx" ON "public"."vehicle_cards" USING "btree" ("needs_vehicle_card_id");

WITH "v" ("id", "name") AS (
    VALUES
        (41, 'Nurgle Infestation'),
        (42, 'Destroyer'),
        (43, 'Coruscating Warp Flame'),
        (44, 'Warp Amp')
),
"u" AS (
    UPDATE "public"."vehicle_cards" AS "c" SET "needs_vehicle_card_id" = 40
    FROM "v"
    WHERE "c"."id" = "v"."id" AND "c"."name" = "v"."name"
        AND EXISTS (
            SELECT 1 FROM "public"."vehicle_cards" AS "p"
            WHERE "p"."id" = 40 AND "p"."name" = 'Daemonic Possession'
        )
    RETURNING "c"."id"
)
SELECT ('GUARD FAILED: needs_vehicle_card_id ' || count(*))::integer FROM "u" HAVING count(*) <> 4;
