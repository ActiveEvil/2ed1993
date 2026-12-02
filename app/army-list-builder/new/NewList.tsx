"use client";

import {
  CHOICE_CLASS,
  CHOICE_LABEL_CLASS,
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
} from "@/components/Controls";
import { dimensionsOf } from "@/components/ImageWithCredit";
import type { Image } from "@/components/ImageWithCredit";
import { EYEBROW_CLASS, TitleBand } from "@/components/TitleBand";
import { publishedLabel } from "@/lib/dates";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Faction = {
  name: string;
  image: Image | null;
  lists: { id: number; name: string; published: string | null }[];
};

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const FIELD_GROUP_CLASS = "flex flex-col gap-2 w-full max-w-md";

export const NewList: React.FC<{ defaultImage: Image | null }> = ({
  defaultImage,
}): React.JSX.Element | null => {
  const router = useRouter();

  const [checking, setChecking] = useState(true);
  const [factions, setFactions] = useState<Faction[] | null>(null);
  const [name, setName] = useState("");
  const [points, setPoints] = useState("");
  const [whiteDwarf, setWhiteDwarf] = useState(true);
  const [citadelJournal, setCitadelJournal] = useState(false);
  const [armyList, setArmyList] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    let current = true;
    supabaseBrowser.auth.getSession().then(async ({ data }) => {
      if (!current) return;
      if (!data.session) {
        router.replace("/sign-in?next=/army-list-builder/new");
        return;
      }

      const { data: rows, error } = await supabaseBrowser
        .from("factions")
        .select(
          "name, images(file_name, artist, title, width, height), army_lists(id, name, published_year, published_month, unit_categories(army_list_entries(id)))",
        )
        .eq("army_lists.ally_only", false)
        .order("name")
        .order("published_year", {
          referencedTable: "army_lists",
          ascending: false,
          nullsFirst: false,
        })
        .order("published_month", {
          referencedTable: "army_lists",
          ascending: false,
          nullsFirst: false,
        })
        .order("name", { referencedTable: "army_lists" });
      if (!current) return;

      if (!error) {
        setFactions(
          rows
            .map((faction) => ({
              name: faction.name,
              image: faction.images[0]
                ? {
                    src: `images/${faction.images[0].file_name}`,
                    title: faction.images[0].title,
                    artist: faction.images[0].artist,
                    dimensions: dimensionsOf(faction.images[0]),
                  }
                : null,
              lists: faction.army_lists
                .filter((list) =>
                  list.unit_categories.some(
                    ({ army_list_entries }) => army_list_entries.length,
                  ),
                )
                .map((list) => ({
                  id: list.id,
                  name: list.name,
                  published: publishedLabel(
                    list.published_year,
                    list.published_month,
                  ),
                })),
            }))
            .filter((faction) => faction.lists.length),
        );
      }
      setChecking(false);
    });
    return () => {
      current = false;
    };
  }, [router]);

  const create = async () => {
    if (busy.current || armyList === null) return;
    busy.current = true;
    setPending(true);
    const { data, error } = await supabaseBrowser
      .from("saved_lists")
      .insert({
        army_list_id: armyList,
        name,
        points_limit: Number(points),
        mode: "free",
        include_white_dwarf: whiteDwarf,
        include_citadel_journal: citadelJournal,
      })
      .select("id")
      .single();

    if (error) {
      busy.current = false;
      setPending(false);
      setNote("The list could not be created.");
      return;
    }

    router.replace(`/army-list-builder/${data.id}`);
  };

  const image =
    factions?.find((faction) =>
      faction.lists.some((list) => list.id === armyList),
    )?.image ?? defaultImage;

  return (
    <>
      <TitleBand eyebrow="Army list builder" title="New list" image={image} />
      {!checking && (
        <form
          aria-busy={pending}
          className={SECTION_CLASS}
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
        >
          <div className={FIELD_GROUP_CLASS}>
            <label htmlFor="name" className={FIELD_LABEL_CLASS}>
              Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div className={FIELD_GROUP_CLASS}>
            <label htmlFor="points" className={FIELD_LABEL_CLASS}>
              Points limit
            </label>
            <input
              id="points"
              name="points"
              type="number"
              inputMode="numeric"
              required
              min={1}
              step={1}
              value={points}
              onChange={(event) => setPoints(event.target.value)}
              className={FIELD_CLASS}
            />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="white-dwarf"
                checked={whiteDwarf}
                onChange={() => setWhiteDwarf(!whiteDwarf)}
                className={CHOICE_CLASS}
              />
              <label htmlFor="white-dwarf" className={CHOICE_LABEL_CLASS}>
                Include White Dwarf material
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="citadel-journal"
                checked={citadelJournal}
                onChange={() => setCitadelJournal(!citadelJournal)}
                className={CHOICE_CLASS}
              />
              <label htmlFor="citadel-journal" className={CHOICE_LABEL_CLASS}>
                Include Citadel Journal material
              </label>
            </div>
          </div>
          <fieldset className="w-full min-w-0">
            <legend className={clsx(FIELD_LABEL_CLASS, "mb-4")}>
              Army list
            </legend>
            {factions ? (
              <div className="grid md:grid-cols-3 gap-x-8 gap-y-6">
                {factions.map((faction) => (
                  <div key={faction.name} className="flex flex-col gap-2">
                    <h2 className="font-title text-xl uppercase tracking-wide">
                      {faction.name}
                    </h2>
                    {faction.lists.map((list) => (
                      <div key={list.id} className="flex items-start gap-2">
                        <input
                          type="radio"
                          name="army-list"
                          id={`list-${list.id}`}
                          value={list.id}
                          required
                          checked={armyList === list.id}
                          onChange={() => setArmyList(list.id)}
                          className={clsx(CHOICE_CLASS, "mt-2.5")}
                        />
                        <label
                          htmlFor={`list-${list.id}`}
                          className="flex flex-col justify-center gap-1 min-h-11"
                        >
                          <span className="font-subtitle text-lg leading-tight">
                            {list.name}
                          </span>
                          {list.published && (
                            <span className={EYEBROW_CLASS}>
                              {list.published}
                            </span>
                          )}
                        </label>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <Note note="The army lists could not be read." />
            )}
          </fieldset>
          <Note note={note} />
          <button
            type="submit"
            disabled={pending || !factions}
            className={PRIMARY_BUTTON_CLASS}
          >
            {pending ? "Creating list" : "Create list"}
          </button>
        </form>
      )}
    </>
  );
};
