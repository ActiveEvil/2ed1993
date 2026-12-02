"use client";

import {
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
} from "@/components/Controls";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type View = "checking" | "read" | "unreadable";

type SavedList = {
  id: string;
  name: string;
  armyList: string;
  points: number;
  saved: string;
};

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";

const pointsLabel = (points: number): string =>
  points === 1 ? "1 point" : `${points.toLocaleString("en-GB")} points`;

const savedLabel = (saved: string): string =>
  `Saved ${new Date(saved).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })}`;

export const SavedLists: React.FC = (): React.JSX.Element | null => {
  const router = useRouter();

  const [view, setView] = useState<View>("checking");
  const [lists, setLists] = useState<SavedList[]>([]);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const stepRef = useRef<HTMLParagraphElement>(null);
  const deleteRefs = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    let current = true;
    supabaseBrowser.auth.getSession().then(async ({ data }) => {
      if (!current) return;
      const session = data.session;
      if (!session) {
        router.replace("/sign-in?next=/army-list-builder");
        return;
      }

      const { data: rows, error } = await supabaseBrowser
        .from("saved_lists")
        .select("id, army_list_id, name, points_limit, created_at, updated_at")
        .eq("owner_id", session.user.id);
      if (!current) return;

      const { data: armyLists, error: armyListsError } =
        error || !rows.length
          ? { data: [], error }
          : await supabaseBrowser
              .from("army_lists")
              .select("id, name")
              .in("id", [...new Set(rows.map((row) => row.army_list_id))]);
      if (!current) return;

      if (error || armyListsError) {
        setView("unreadable");
        return;
      }

      const armyListNames = new Map(
        armyLists.map((armyList) => [armyList.id, armyList.name]),
      );

      setLists(
        rows
          .map((row) => ({
            id: row.id,
            name: row.name,
            armyList: armyListNames.get(row.army_list_id) ?? "",
            points: row.points_limit,
            saved: row.updated_at ?? row.created_at,
          }))
          .sort((a, b) => Date.parse(b.saved) - Date.parse(a.saved)),
      );
      setView("read");
    });
    return () => {
      current = false;
    };
  }, [router]);

  useEffect(() => {
    if (confirming) stepRef.current?.focus();
  }, [confirming]);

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

    setNote(null);
    setConfirming(null);
    setLists((previous) => previous.filter((list) => list.id !== id));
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

  if (view === "checking") return null;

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
      {view === "unreadable" && (
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <Note note="The saved lists could not be read." />
        </div>
      )}
      {view === "read" && !lists.length && (
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <p>No saved lists.</p>
        </div>
      )}
      {view === "read" && Boolean(lists.length) && (
        <ul className="flex flex-col border-t-4 border-frame divide-y-4 divide-frame">
          {lists.map((list) => (
            <li key={list.id} className="flex flex-col gap-6 px-4 md:px-8 py-4">
              <div className="flex flex-col md:flex-row items-start md:items-center gap-2 md:gap-8">
                <div className="flex flex-col gap-1 min-w-0 grow">
                  <h2 className="font-subtitle text-lg leading-tight">
                    <Link
                      className="hover:underline underline-offset-4"
                      href={`/army-list-builder/${list.id}`}
                    >
                      {list.name}
                    </Link>
                  </h2>
                  <p>{list.armyList}</p>
                </div>
                <div className="flex flex-col gap-1 shrink-0">
                  <p>{pointsLabel(list.points)}</p>
                  <p className={EYEBROW_CLASS}>{savedLabel(list.saved)}</p>
                </div>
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
                    disabled={pending}
                    onClick={() => confirmDelete(list.id)}
                    className={clsx(TEXT_BUTTON_CLASS, "shrink-0")}
                  >
                    Delete
                  </button>
                )}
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
        <Link
          href="/account"
          className="inline-flex items-center min-h-11 underline underline-offset-4"
        >
          Account
        </Link>
      </div>
    </>
  );
};
