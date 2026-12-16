WITH "v" ("id", "unit", "name") AS (
    VALUES
        (282, 'Blood Claw Pack', 'Bikes')
), "u" AS (
    UPDATE "public"."unit_options" "o" SET "name" = "v"."name"
    FROM "v", "public"."units" "n"
    WHERE "o"."id" = "v"."id" AND "n"."id" = "o"."unit_id" AND "n"."name" = "v"."unit"
      AND "o"."name" IS NULL AND "o"."option_group" = 'support' AND "o"."per_half"
    RETURNING "o"."id"
)
SELECT ('GUARD FAILED: unit_options Blood Claw Pack mount name ' || count(*))::integer FROM "u" HAVING count(*) <> 1;
