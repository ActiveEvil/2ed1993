WITH "v" ("id", "unit", "name") AS (
    VALUES
        (345, 'Guardian Squad', 'Jetbikes'),
        (353, 'Eldar Scouts', 'Jetbikes'),
        (361, 'Eldar Pirates', 'Jetbikes'),
        (391, 'Harlequin Squad', 'Jetbikes'),
        (472, 'Evil Sunz Boyz Mob', 'Warbikes'),
        (479, 'Snakebite Boyz Mob', 'Warboars or Cyboars'),
        (515, 'Tactical Squad', 'Bikes'),
        (516, 'Assault Squad', 'Bikes'),
        (517, 'Devastator Squad', 'Bikes'),
        (518, 'Scout Squad', 'Bikes'),
        (542, 'Guardian Squad', 'Jetbikes'),
        (543, 'Guardian Close Combat Squad', 'Jetbikes'),
        (544, 'Guardian Battle Squad', 'Jetbikes'),
        (545, 'Tactical Squad', 'Bikes'),
        (546, 'Support Squad', 'Bikes'),
        (547, 'Assault Squad', 'Bikes'),
        (548, 'Penal Legion Squad', 'Bikes'),
        (549, 'Snakebite Mob', 'Warboars'),
        (550, 'Brood Brother Squad', 'Bikes'),
        (558, 'Nobz Mob', 'Warboars or Cyboars')
), "u" AS (
    UPDATE "public"."unit_options" "o" SET "name" = "v"."name"
    FROM "v", "public"."units" "n"
    WHERE "o"."id" = "v"."id" AND "n"."id" = "o"."unit_id" AND "n"."name" = "v"."unit"
      AND "o"."name" IS NULL AND "o"."option_group" = 'support'
    RETURNING "o"."id"
)
SELECT ('GUARD FAILED: unit_options mount names ' || count(*))::integer FROM "u" HAVING count(*) <> 20;
