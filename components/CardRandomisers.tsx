"use client";

import { replaceLocation } from "./RouterHistory";
import { SectionBar } from "./SectionBar";
import { generateAnchorId } from "@/lib/anchors";
import { useState } from "react";

export const StrategyCardRandomiser: React.FC<{
  baseHref: string;
  cards: {
    origin: string;
    ids: { name: string; id: string }[];
  }[];
}> = ({ baseHref, cards }): React.JSX.Element => {
  const [origins, setOrigins] = useState(
    new Set(
      cards
        .map(({ origin }) => origin)
        .filter((origin) => !origin.startsWith("Citadel Journal")),
    ),
  );
  const [excludeVirusOutbreak, setExcludeVirusOutbreak] = useState(true);
  const [fightingTyranids, setFightingTyranids] = useState(false);

  let ids = cards
    .filter((card) => origins.has(card.origin))
    .flatMap(({ ids }) => ids);

  if (excludeVirusOutbreak) {
    ids = ids.filter(({ name }) => name !== "Virus Outbreak");
  }

  if (fightingTyranids) {
    ids = ids.filter(
      ({ name }) =>
        !["Virus Outbreak", "Malfunction", "Traitor"].includes(name),
    );
  }

  return (
    <div className="contents print:hidden">
      <SectionBar title="Draw a card" note={`${ids.length} in play`} />
      <div className="flex flex-col items-start gap-4 pt-4 px-4 md:px-8 text-2ed-white bg-2ed-dark-blue">
        <p className="text-xl">
          Select which card decks you wish to include and randomly draw one
          card:
        </p>
        <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center gap-4">
          {cards.map((group) => {
            const originId = `deck-${generateAnchorId(group.origin)}`;
            return (
              <div key={originId} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={originId}
                  checked={origins.has(group.origin)}
                  onChange={() => {
                    setOrigins((previous) => {
                      const next = new Set(previous);

                      if (next.has(group.origin)) {
                        next.delete(group.origin);
                      } else {
                        next.add(group.origin);
                      }

                      return next;
                    });
                  }}
                  className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
                />
                <label
                  htmlFor={originId}
                  className="flex flex-1 items-center min-h-11 text-lg"
                >
                  {group.origin}
                </label>
              </div>
            );
          })}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="Exclude_Virus_Outbreak"
              checked={excludeVirusOutbreak}
              onChange={() => {
                setExcludeVirusOutbreak(!excludeVirusOutbreak);
              }}
              className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
            />
            <label
              htmlFor="Exclude_Virus_Outbreak"
              className="flex flex-1 items-center min-h-11 text-lg"
            >
              Exclude Virus Outbreak
            </label>
          </div>
        </div>
        <p className="text-xl">Faction specific options:</p>
        <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="Fighting_Tyranids"
              checked={fightingTyranids}
              onChange={() => {
                setFightingTyranids(!fightingTyranids);
              }}
              className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
            />
            <label
              htmlFor="Fighting_Tyranids"
              className="flex flex-1 items-center min-h-11 text-lg"
            >
              Fighting Tyranids?
            </label>
          </div>
        </div>
      </div>
      <div className="sticky top-(--jump-offset) z-10 bg-background">
        <div className="flex flex-col items-start gap-4 p-4 md:px-8 w-full h-full bg-2ed-dark-blue">
          <button
            type="button"
            className="min-h-11 px-4 py-1 rounded-none bg-2ed-white border-4 border-black text-black font-subtitle"
            onClick={() => {
              if (ids.length) {
                const href =
                  baseHref +
                  "#" +
                  ids[Math.floor(Math.random() * ids.length)].id;

                replaceLocation(href);
              }
            }}
          >
            Draw one card at random!
          </button>
        </div>
      </div>
    </div>
  );
};

export const MissionCardRandomiser: React.FC<{
  baseHref: string;
  cards: {
    origin: string;
    ids: { name: string; id: string }[];
  }[];
}> = ({ baseHref, cards }): React.JSX.Element => {
  const originCodexTyranids = "Codex: Tyranids";
  const [origins, setOrigins] = useState(
    new Set(
      cards
        .map(({ origin }) => origin)
        .filter(
          (origin) =>
            origin !== originCodexTyranids &&
            !origin.startsWith("Citadel Journal"),
        ),
    ),
  );
  const [fightingAsTyranids, setFightingAsTyranids] = useState(false);
  const [fightingAsOrks, setFightingAsOrks] = useState(false);

  const allIds = cards
    .filter((card) => origins.has(card.origin))
    .flatMap(({ ids }) => ids);

  let ids = allIds.filter(
    ({ name }) => !["Terrorise", "Tyranid Attack", "Trap"].includes(name),
  );

  if (fightingAsTyranids) {
    ids = allIds.filter(({ name }) =>
      [
        "Bunker Assault",
        "Engage and Destroy",
        "Dawn Raid",
        "Terrorise",
        "Tyranid Attack",
        "Trap",
      ].includes(name),
    );
  }

  if (fightingAsOrks) {
    ids = ids.filter(
      ({ name }) => !["The Assassins", "Witch Hunt"].includes(name),
    );
  }

  return (
    <div className="contents print:hidden">
      <SectionBar title="Draw a card" note={`${ids.length} in play`} />
      <div className="flex flex-col items-start gap-4 pt-4 px-4 md:px-8 text-2ed-white bg-2ed-dark-blue">
        <p className="text-xl">
          Select which card decks you wish to include and randomly draw one
          card:
        </p>
        <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center gap-4">
          {cards.map((group) => {
            const originId = `deck-${generateAnchorId(group.origin)}`;
            return (
              <div key={originId} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={originId}
                  checked={origins.has(group.origin)}
                  onChange={() => {
                    setOrigins((previous) => {
                      const next = new Set(previous);

                      if (next.has(group.origin)) {
                        next.delete(group.origin);
                      } else {
                        next.add(group.origin);
                      }

                      return next;
                    });
                  }}
                  className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
                />
                <label
                  htmlFor={originId}
                  className="flex flex-1 items-center min-h-11 text-lg"
                >
                  {group.origin}
                </label>
              </div>
            );
          })}
        </div>
        <p className="text-xl">Faction specific options:</p>
        <div className="flex flex-col md:flex-row flex-wrap items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="Fighting_As_Tyranids"
              checked={fightingAsTyranids}
              onChange={(e) => {
                const checked = e.target.checked;

                setFightingAsTyranids(checked);
                setOrigins((previous) => {
                  const next = new Set(previous);

                  if (checked) {
                    next.add(originCodexTyranids);
                  } else {
                    next.delete(originCodexTyranids);
                  }

                  return next;
                });
              }}
              className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
            />
            <label
              htmlFor="Fighting_As_Tyranids"
              className="flex flex-1 items-center min-h-11 text-lg"
            >
              Fighting as Tyranids?
            </label>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="Fighting_As_Orks"
              checked={fightingAsOrks}
              onChange={() => {
                setFightingAsOrks(!fightingAsOrks);
              }}
              className="rounded-none size-6 accent-2ed-light-yellow dark:scheme-only-dark"
            />
            <label
              htmlFor="Fighting_As_Orks"
              className="flex flex-1 items-center min-h-11 text-lg"
            >
              Fighting as Orks?
            </label>
          </div>
        </div>
      </div>
      <div className="sticky top-(--jump-offset) z-10 bg-background">
        <div className="flex flex-col items-start gap-4 p-4 md:px-8 w-full h-full bg-2ed-dark-blue">
          <button
            type="button"
            className="min-h-11 px-4 py-1 rounded-none bg-2ed-white border-4 border-black text-black font-subtitle"
            onClick={() => {
              if (ids.length) {
                const href =
                  baseHref +
                  "#" +
                  ids[Math.floor(Math.random() * ids.length)].id;

                replaceLocation(href);
              }
            }}
          >
            Draw one card at random!
          </button>
        </div>
      </div>
    </div>
  );
};
