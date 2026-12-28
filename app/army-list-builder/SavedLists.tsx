"use client";

import {
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
} from "@/components/Controls";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import { draftStorage, removeDraft } from "@/lib/list-draft";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type SavedList = {
  id: string;
  name: string;
  armyList: string;
  points: number;
  saved: string;
};

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const LINK_CLASS =
  "inline-flex items-center min-h-11 underline underline-offset-4";

const pointsLabel = (points: number): string =>
  points === 1 ? "1 point" : `${points.toLocaleString("en-GB")} points`;

const savedLabel = (saved: string): string =>
  `Saved ${new Date(saved).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/London",
  })}`;

export const SavedLists: React.FC<{ read: SavedList[] | null }> = ({
  read,
}): React.JSX.Element => {
  const router = useRouter();

  const [lists, setLists] = useState<SavedList[]>(read ?? []);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const stepRef = useRef<HTMLParagraphElement>(null);
  const deleteRefs = useRef(new Map<string, HTMLButtonElement>());
  const nameRefs = useRef(new Map<string, HTMLHeadingElement>());
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const [landing, setLanding] = useState<{ id: string | null } | null>(null);

  useEffect(() => {
    if (confirming) stepRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    if (!landing) return;
    const target =
      landing.id === null ? emptyRef.current : nameRefs.current.get(landing.id);
    target?.focus();
  }, [landing]);

  const deleteList = async (id: string) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const { error } = await supabaseBrowser
      .from("saved_lists")
      .delete()
      .eq("id", id);
    busy.current = false;
    setPending(false);

    if (error) {
      setNote("The list could not be deleted.");
      return;
    }

    removeDraft(draftStorage(), id);
    setNote(null);
    setConfirming(null);
    const at = lists.findIndex((list) => list.id === id);
    const left = lists.filter((list) => list.id !== id);
    setLists(left);
    setLanding({ id: (left[at] ?? left[at - 1])?.id ?? null });
    router.refresh();
  };

  const confirmDelete = (id: string) => {
    setNote(null);
    setConfirming(id);
  };

  const keepList = (id: string) => {
    setNote(null);
    setConfirming(null);
    requestAnimationFrame(() => deleteRefs.current.get(id)?.focus());
  };

  return (
    <>
      <div className={SECTION_CLASS}>
        <Link
          href="/army-list-builder/new"
          className={clsx(PRIMARY_BUTTON_CLASS, "inline-flex items-center")}
        >
          New list
        </Link>
      </div>
      {!read && (
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <Note note="The saved lists could not be read." />
        </div>
      )}
      {read && !lists.length && (
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <p ref={emptyRef} tabIndex={-1} className="focus:outline-none">
            There are no saved lists.
          </p>
        </div>
      )}
      {read && Boolean(lists.length) && (
        <ul className="flex flex-col border-t-4 border-frame divide-y-4 divide-frame">
          {lists.map((list) => (
            <li key={list.id} className="flex flex-col gap-6 px-4 md:px-8 py-4">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-8">
                <div className="flex flex-col gap-1 min-w-0 grow">
                  <h2
                    ref={(element) => {
                      if (element) {
                        nameRefs.current.set(list.id, element);
                      } else {
                        nameRefs.current.delete(list.id);
                      }
                    }}
                    tabIndex={-1}
                    className="font-subtitle text-lg leading-tight focus:outline-none"
                  >
                    {list.name}
                  </h2>
                  <p>{list.armyList}</p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <p>{pointsLabel(list.points)}</p>
                  <p className={EYEBROW_CLASS}>{savedLabel(list.saved)}</p>
                </div>
                <div className="flex shrink-0 gap-x-6">
                  <Link
                    href={`/army-list-builder/${list.id}`}
                    aria-label={`View ${list.name}`}
                    className={LINK_CLASS}
                  >
                    View
                  </Link>
                  <Link
                    href={`/army-list-builder/${list.id}/edit`}
                    aria-label={`Edit ${list.name}`}
                    className={LINK_CLASS}
                  >
                    Edit
                  </Link>
                  {confirming !== list.id && (
                    <button
                      ref={(element) => {
                        if (element) {
                          deleteRefs.current.set(list.id, element);
                        } else {
                          deleteRefs.current.delete(list.id);
                        }
                      }}
                      type="button"
                      aria-label={`Delete ${list.name}`}
                      disabled={pending}
                      onClick={() => confirmDelete(list.id)}
                      className={TEXT_BUTTON_CLASS}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
              {confirming === list.id && (
                <div
                  aria-busy={pending}
                  className="flex flex-col items-start gap-6"
                >
                  <p ref={stepRef} tabIndex={-1} className="focus:outline-none">
                    {list.name} will be deleted. This cannot be undone.
                  </p>
                  <Note note={note} />
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => deleteList(list.id)}
                      className={PRIMARY_BUTTON_CLASS}
                    >
                      {pending ? "Deleting list" : "Delete list"}
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => keepList(list.id)}
                      className={SECONDARY_BUTTON_CLASS}
                    >
                      Keep list
                    </button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
        <Link href="/account" className={LINK_CLASS}>
          Account
        </Link>
      </div>
    </>
  );
};
