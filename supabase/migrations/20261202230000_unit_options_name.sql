ALTER TABLE "public"."unit_options" ADD COLUMN IF NOT EXISTS "name" "text";

COMMENT ON COLUMN "public"."unit_options"."name" IS 'A short name for the option where what it gives cannot name it: an option that gives no weapon, armour, wargear card or profile, or one that gives the same thing as another option of its unit (LB-135). The builder shows it as the taken option''s line and saves it in the choice''s snapshot. Null on every other option, which is named by what it gives.';

WITH "v" ("id", "unit", "name") AS (
    VALUES
        (5, 'Imperial Guard Squad', 'Chimera'),
        (244, 'Command HQ', 'Chimera'),
        (249, 'Command Squad', 'Chimera'),
        (256, 'Heavy Weapons Squad', 'Chimera'),
        (262, 'Storm Trooper Squad', 'Chimera'),
        (32, 'Terminator Squad', 'Teleport'),
        (116, 'Grey Knights Terminator Squad', 'Teleport'),
        (269, 'Chaos Space Marine Terminator Squad', 'Teleport'),
        (289, 'Wolf Guard Pack', 'Teleport'),
        (7, 'Inquisitor', 'Mastery Level'),
        (102, 'Ancestor Lord', 'Mastery Level'),
        (241, 'Command HQ', 'Battle Standard'),
        (242, 'Command HQ', 'Comm-link'),
        (248, 'Command Squad', 'Comm-link'),
        (160, 'Snotling Herd', 'Spore weapons'),
        (346, 'Dark Reaper Squad', 'Melta missiles'),
        (347, 'Dark Reaper Squad', 'Anti-Plant missiles'),
        (348, 'Dark Reaper Squad', 'Plasma missiles'),
        (294, 'Tarantula', 'Twin Lascannon'),
        (295, 'Tarantula', 'Multimelta'),
        (296, 'Tarantula', 'Twin Missile Launchers (Super Krak)'),
        (297, 'Tarantula', 'Twin Autocannon'),
        (298, 'Tarantula', 'Twin Heavy Bolters')
), "u" AS (
    UPDATE "public"."unit_options" "o" SET "name" = "v"."name"
    FROM "v", "public"."units" "n"
    WHERE "o"."id" = "v"."id" AND "n"."id" = "o"."unit_id" AND "n"."name" = "v"."unit"
      AND "o"."name" IS NULL
    RETURNING "o"."id"
)
SELECT ('GUARD FAILED: unit_options name ' || count(*))::integer FROM "u" HAVING count(*) <> 23;
