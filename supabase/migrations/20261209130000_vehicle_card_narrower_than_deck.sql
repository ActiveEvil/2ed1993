-- Vehicle cards whose printed text is narrower than their deck (LB-231, LB-236)

ALTER TABLE "public"."vehicle_cards" ADD COLUMN IF NOT EXISTS "narrower_than_deck" boolean DEFAULT false NOT NULL;

COMMENT ON COLUMN "public"."vehicle_cards"."narrower_than_deck" IS 'True where the printed card admits fewer vehicles than its deck, such as "Space Marine vehicles only". Such a card is offered only to the vehicles its vehicle_card_eligibility rows admit, and to none while it has no rows. The cards of the Chaos gods are not marked: they reach a vehicle through Daemonic Possession (needs_vehicle_card_id).';

COMMENT ON TABLE "public"."vehicle_card_eligibility" IS 'Which vehicles may take a vehicle card marked narrower_than_deck, or may not. A marked card is open only to the vehicles its rows admit, and to none while it has no rows. An unmarked card takes no rows and is open to every vehicle whose deck it holds, or to every vehicle if it is an Any Army card. vehicle_cards.restriction is the printed text.';

WITH "v" ("id", "name") AS (
    VALUES
        (15, 'Moto-X'),
        (16, 'Skrabbla'),
        (17, '''Oooge Xhausts'),
        (18, 'Recon Pack'),
        (19, 'Command Comm-Link'),
        (20, 'Ammo Feed'),
        (22, 'Vectored Engines'),
        (24, 'Holo-Field'),
        (37, 'Spiked Hubs'),
        (38, 'Evil Ginevil Test Engine'),
        (39, 'Big Smokey'),
        (40, 'Daemonic Possession'),
        (42, 'Destroyer'),
        (44, 'Warp Amp'),
        (45, 'Combi-Bolter')
),
"u" AS (
    UPDATE "public"."vehicle_cards" AS "c" SET "narrower_than_deck" = true
    FROM "v"
    WHERE "c"."id" = "v"."id" AND "c"."name" = "v"."name"
    RETURNING "c"."id"
)
SELECT ('GUARD FAILED: narrower_than_deck ' || count(*))::integer FROM "u" HAVING count(*) <> 15;
