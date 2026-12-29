"use client";

import { PickerLines, ROW_CLASS } from "./EditorParts";
import { LABEL_CLASS } from "./ListParts";
import { ArmyListChoice } from "@/app/army-list-builder/ArmyListChoice";
import {
  FIELD_LABEL_CLASS,
  Note,
  TEXT_BUTTON_CLASS,
} from "@/components/Controls";
import type { AllyChooser } from "@/lib/ally-lists";
import type { Catalogue } from "@/lib/catalogue";
import { type ListSource, offeredBands } from "@/lib/list-editor";
import type { SavedList } from "@/lib/saved-list";
import type { UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import { Fragment, useEffect, useRef, useState } from "react";

const GROUP = "ally-list";

// LB-306 and its Later, LB-315
export const AlliesPicker: React.FC<{
  chooser: AllyChooser;
  host: string;
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
  army: UnitTaken[];
  onHold: (listId: number) => Promise<boolean>;
  onAdd: (entryId: number, grade: number | undefined, from: ListSource) => void;
}> = ({
  chooser,
  host,
  list,
  catalogues,
  army,
  onHold,
  onAdd,
}): React.JSX.Element => {
  const [picked, setPicked] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<number | null>(null);
  const back = useRef<number | null>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (picked !== null) {
      headRef.current?.focus();
      return;
    }
    const was = back.current;
    back.current = null;
    if (was !== null) document.getElementById(`${GROUP}-${was}`)?.focus();
  }, [picked]);

  const pick = async (listId: number) => {
    latest.current = listId;
    setPicked(listId);
    setFailed(false);
    if (catalogues.has(listId) || (await onHold(listId))) return;
    if (latest.current !== listId) return;
    latest.current = null;
    if (rowRef.current?.contains(document.activeElement)) {
      back.current = listId;
    }
    setPicked(null);
    setFailed(true);
  };

  const change = () => {
    back.current = picked;
    latest.current = null;
    setPicked(null);
  };

  const offered = [...chooser.named, ...chooser.other]
    .flatMap((faction) => faction.lists)
    .find((each) => each.id === picked);
  const from: ListSource | null =
    offered && catalogues.has(offered.id)
      ? { listId: offered.id, allyId: offered.allyId, loot: false }
      : null;
  const choice = (factions: AllyChooser["named"]) => (
    <ArmyListChoice
      factions={factions}
      name={GROUP}
      idPrefix={GROUP}
      picked={picked}
      onPick={pick}
      required={false}
      headAs="h4"
    />
  );

  if (!offered) {
    return (
      <>
        {chooser.named.length > 0 && (
          <fieldset className="w-full min-w-0">
            <legend className={clsx(FIELD_LABEL_CLASS, "mb-4")}>
              Allies of {host}
            </legend>
            {choice(chooser.named)}
          </fieldset>
        )}
        {chooser.other.length > 0 && (
          <fieldset className="w-full min-w-0 mt-6">
            <legend className={FIELD_LABEL_CLASS}>Other army lists</legend>
            <p className="text-sm mt-1 mb-4">
              {host} does not name these as allies.
            </p>
            {choice(chooser.other)}
          </fieldset>
        )}
        <Note note={failed ? "The army list could not be read." : null} />
      </>
    );
  }

  return (
    <>
      <div ref={rowRef} className="flex justify-between items-baseline gap-4">
        <h4
          ref={headRef}
          tabIndex={-1}
          className={clsx(FIELD_LABEL_CLASS, "focus:outline-none")}
        >
          {offered.name}
        </h4>
        <button
          type="button"
          onClick={change}
          className={clsx(TEXT_BUTTON_CLASS, "shrink-0")}
        >
          Change army list
        </button>
      </div>
      {from ? (
        offeredBands(catalogues, list, from, army).map((band) => (
          <Fragment key={band.bandId}>
            <h4 className={clsx(LABEL_CLASS, "pt-2")}>{band.name}</h4>
            <ul className="flex flex-col gap-1">
              <PickerLines
                lines={band.lines}
                reasonPrefix={`reason-allies-${from.listId}`}
                onAdd={(entryId, grade) => onAdd(entryId, grade, from)}
              />
            </ul>
          </Fragment>
        ))
      ) : (
        <p role="status" className={ROW_CLASS}>
          Reading army list
        </p>
      )}
    </>
  );
};
