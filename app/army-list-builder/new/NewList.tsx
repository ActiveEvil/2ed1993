"use client";

import { ArmyListChoice } from "../ArmyListChoice";
import { ListFields } from "../ListFields";
import { ModeChoice, type PickedMode, modeForArmyList } from "../ModeChoice";
import {
  FIELD_LABEL_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
} from "@/components/Controls";
import type { Image } from "@/components/ImageWithCredit";
import { TitleBand } from "@/components/TitleBand";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

export type Faction = {
  name: string;
  image: Image | null;
  lists: {
    id: number;
    name: string;
    published: string | null;
    strictReady: boolean;
  }[];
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
  const [picked, setPicked] = useState<PickedMode>({
    mode: null,
    byPage: false,
  });
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);

  const listOf = (id: number | null) =>
    factions
      ?.flatMap((faction) => faction.lists)
      .find((list) => list.id === id);
  const own = listOf(armyList);

  // LB-319
  const pickArmyList = (id: number) => {
    setArmyList(id);
    setPicked((held) =>
      modeForArmyList(held, listOf(id)?.strictReady === true),
    );
  };

  const create = async () => {
    if (busy.current || !own || picked.mode === null) return;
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
        army_list_id: own.id,
        name: trimmed,
        points_limit: Number(points),
        mode: own.strictReady ? picked.mode : "free",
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
            <ArmyListChoice
              factions={factions}
              name="army-list"
              idPrefix="list"
              picked={armyList}
              onPick={pickArmyList}
              required
              headAs="h2"
            />
          ) : (
            <Note note="The army lists could not be read." />
          )}
        </fieldset>
        <ModeChoice
          mode={picked.mode}
          strictOffered={!own || own.strictReady}
          armyList={own?.name ?? null}
          onPick={(mode) => setPicked({ mode, byPage: false })}
        />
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
