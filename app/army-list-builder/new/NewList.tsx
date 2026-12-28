"use client";

import { ListFields } from "../ListFields";
import {
  CHOICE_CLASS,
  FIELD_LABEL_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
} from "@/components/Controls";
import type { Image } from "@/components/ImageWithCredit";
import { EYEBROW_CLASS, TitleBand } from "@/components/TitleBand";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

export type Faction = {
  name: string;
  image: Image | null;
  lists: { id: number; name: string; published: string | null }[];
};

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";

export const NewList: React.FC<{
  factions: Faction[] | null;
  defaultImage: Image | null;
}> = ({ factions, defaultImage }): React.JSX.Element => {
  const router = useRouter();

  const [name, setName] = useState("");
  const [points, setPoints] = useState("");
  const [whiteDwarf, setWhiteDwarf] = useState(true);
  const [citadelJournal, setCitadelJournal] = useState(false);
  const [armyList, setArmyList] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const create = async () => {
    if (busy.current || armyList === null) return;
    const trimmed = name.trim();
    if (trimmed === "") {
      flushSync(() => setName(""));
      nameRef.current?.reportValidity();
      return;
    }
    busy.current = true;
    setPending(true);
    const { data, error } = await supabaseBrowser
      .from("saved_lists")
      .insert({
        army_list_id: armyList,
        name: trimmed,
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

    router.replace(`/army-list-builder/${data.id}/edit`);
    router.refresh();
  };

  const image =
    factions?.find((faction) =>
      faction.lists.some((list) => list.id === armyList),
    )?.image ?? defaultImage;

  return (
    <>
      <TitleBand eyebrow="Army list builder" title="New list" image={image} />
      <form
        aria-busy={pending}
        className={SECTION_CLASS}
        onSubmit={(event) => {
          event.preventDefault();
          create();
        }}
      >
        <ListFields
          name={name}
          points={points}
          whiteDwarf={whiteDwarf}
          citadelJournal={citadelJournal}
          nameRef={nameRef}
          onName={setName}
          onPoints={setPoints}
          onWhiteDwarf={setWhiteDwarf}
          onCitadelJournal={setCitadelJournal}
        />
        <fieldset className="w-full min-w-0">
          <legend className={clsx(FIELD_LABEL_CLASS, "mb-4")}>Army list</legend>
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
    </>
  );
};
