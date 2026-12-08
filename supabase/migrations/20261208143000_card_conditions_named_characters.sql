-- Cards offered only with a psychic level or in Terminator armour (LB-225)

ALTER TABLE "public"."wargear_cards" ADD COLUMN IF NOT EXISTS "needs_mastery" boolean DEFAULT false NOT NULL;

ALTER TABLE "public"."wargear_cards" ADD COLUMN IF NOT EXISTS "needs_terminator_armour" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."wargear_cards"."needs_mastery" IS 'True where only a model with a psychic level may carry the card, whether its profile gives the level or the model buys it.';

COMMENT ON COLUMN "public"."wargear_cards"."needs_terminator_armour" IS 'True where only a model in Terminator armour may carry the card.';

WITH "v" ("id", "name") AS (
    VALUES
        (14, 'Psychic Hood'),
        (19, 'Force Axe'),
        (20, 'Force Rod'),
        (21, 'Force Sword'),
        (56, 'Nemesis Force Weapon')
),
"u" AS (
    UPDATE "public"."wargear_cards" AS "c" SET "needs_mastery" = true
    FROM "v"
    WHERE "c"."id" = "v"."id" AND "c"."name" = "v"."name"
    RETURNING "c"."id"
)
SELECT ('GUARD FAILED: needs_mastery ' || count(*))::integer FROM "u" HAVING count(*) <> 5;

WITH "v" ("id", "name") AS (
    VALUES
        (27, 'Plasma Blaster'),
        (28, 'Auto-Launchers'),
        (136, 'Photon Beam Searchlight')
),
"u" AS (
    UPDATE "public"."wargear_cards" AS "c" SET "needs_terminator_armour" = true
    FROM "v"
    WHERE "c"."id" = "v"."id" AND "c"."name" = "v"."name"
    RETURNING "c"."id"
)
SELECT ('GUARD FAILED: needs_terminator_armour ' || count(*))::integer FROM "u" HAVING count(*) <> 3;

-- Named characters (LB-227)

ALTER TABLE "public"."units" ADD COLUMN IF NOT EXISTS "named_character" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."units"."named_character" IS 'True where the unit is a named character, such as Logan Grimnar, and not a kind of model, such as a Wolf Lord. Set when a list adds the character.';

WITH "v" ("id", "name") AS (
    VALUES
        (186, 'Lord Commander Solar Macharius'),
        (187, 'Commissar Yarrick'),
        (188, 'Nork Deddog'),
        (189, 'Captain Al''Rahem'),
        (190, 'Captain Chenkov'),
        (191, 'Colonel Shaefer'),
        (192, 'Stumper Muckstart'),
        (193, 'Captain Mogul Kamir'),
        (200, 'Bjorn the Fell-Handed'),
        (214, 'Ulrik the Slayer'),
        (215, 'Ragnar Blackmane'),
        (216, 'Njal Stormcaller'),
        (217, 'Logan Grimnar'),
        (218, 'Durfast of Mordrak'),
        (219, 'Wolf Guard Ranulf'),
        (220, 'Kyrl Grimblood'),
        (251, 'Asurmen'),
        (252, 'Maugan Ra'),
        (253, 'Karandras'),
        (254, 'Fuegan'),
        (255, 'Baharroth'),
        (256, 'Jain Zar'),
        (257, 'Eldrad Ulthran'),
        (292, 'Nazdreg Ug Urdgrub'),
        (293, 'Kaptin Badrukk'),
        (294, 'Mad Doc Grotsnik'),
        (295, 'Ghazghkull Mag Uruk Thraka'),
        (296, 'Makari'),
        (297, 'Zodgrod Wortsnagga'),
        (298, 'Wazdakka Gutzmek'),
        (306, 'Veteran Sergeant Centurius and Bodyguard'),
        (311, 'Notsnick the Mekboy')
),
"u" AS (
    UPDATE "public"."units" AS "t" SET "named_character" = true
    FROM "v"
    WHERE "t"."id" = "v"."id" AND "t"."name" = "v"."name"
    RETURNING "t"."id"
)
SELECT ('GUARD FAILED: named_character ' || count(*))::integer FROM "u" HAVING count(*) <> 32;
