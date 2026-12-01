"use client";

import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type View = "checking" | "signed-in" | "deleted";
type Call = "sign-out" | "delete";

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const BUTTON_CLASS =
  "min-h-11 px-4 py-1 rounded-none border-4 border-black font-subtitle focus:outline-4 focus:outline-2ed-light-yellow disabled:opacity-60";
const PRIMARY_CLASS = clsx(BUTTON_CLASS, "bg-black text-2ed-white");
const SECONDARY_CLASS = clsx(BUTTON_CLASS, "bg-2ed-white text-black");
const TEXT_BUTTON_CLASS =
  "min-h-11 underline underline-offset-4 focus:outline-4 focus:outline-2ed-light-yellow disabled:opacity-60";
const NOTE_CLASS =
  "w-full max-w-md p-6 border-4 border-frame bg-2ed-light-green text-2ed-black text-lg";

const Note: React.FC<{ note: string | null }> = ({
  note,
}): React.JSX.Element | null =>
  note ? (
    <p role="status" className={NOTE_CLASS}>
      {note}
    </p>
  ) : null;

const confirmation = (email: string, count: number | null): string => {
  if (count === null) {
    return `The account for ${email} will be deleted. This cannot be undone.`;
  }
  if (count === 0) {
    return `The account for ${email} will be deleted. It has no saved lists. This cannot be undone.`;
  }
  if (count === 1) {
    return `The account for ${email} will be deleted, with its 1 saved list. This cannot be undone.`;
  }
  return `The account for ${email} will be deleted, with its ${count} saved lists. This cannot be undone.`;
};

export const Account: React.FC = (): React.JSX.Element | null => {
  const router = useRouter();

  const [view, setView] = useState<View>("checking");
  const [email, setEmail] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState<Call | null>(null);
  const busy = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const linkRef = useRef<HTMLButtonElement>(null);
  const deletedRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let current = true;
    supabaseBrowser.auth.getSession().then(async ({ data }) => {
      if (!current) return;
      const session = data.session;
      if (!session) {
        router.replace("/sign-in?next=/account");
        return;
      }
      setEmail(session.user.email ?? "");
      setView("signed-in");

      const result = await supabaseBrowser
        .from("saved_lists")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", session.user.id);
      if (!current) return;
      setCount(result.error ? null : result.count);
    });
    return () => {
      current = false;
    };
  }, [router]);

  useEffect(() => {
    if (confirming) headingRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    if (view === "deleted") deletedRef.current?.focus();
  }, [view]);

  const signOut = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending("sign-out");
    await supabaseBrowser.auth.signOut({ scope: "local" });
    router.replace("/sign-in?signed-out");
  };

  const deleteAccount = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending("delete");
    const { error } = await supabaseBrowser.rpc("delete_own_account");

    if (error) {
      busy.current = false;
      setPending(null);
      setNote(
        "The account could not be deleted because of an error. Deletion can be tried again later.",
      );
      return;
    }

    await supabaseBrowser.auth.signOut({ scope: "local" });
    busy.current = false;
    setPending(null);
    setView("deleted");
  };

  const keepAccount = () => {
    setNote(null);
    setConfirming(false);
    requestAnimationFrame(() => linkRef.current?.focus());
  };

  if (view === "checking") return null;

  if (view === "deleted") {
    return (
      <div className={SECTION_CLASS}>
        <p
          ref={deletedRef}
          role="status"
          tabIndex={-1}
          className="focus:outline-none"
        >
          The account and any saved lists have been deleted.
        </p>
        <p>
          <Link href="/" className="underline underline-offset-4">
            Home page
          </Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <div aria-busy={pending === "sign-out"} className={SECTION_CLASS}>
        <p role="status">Signed in as {email}.</p>
        <button
          type="button"
          disabled={pending === "sign-out"}
          onClick={signOut}
          className={PRIMARY_CLASS}
        >
          {pending === "sign-out" ? "Signing out" : "Sign out"}
        </button>
      </div>
      <div
        aria-busy={pending === "delete"}
        className={clsx(SECTION_CLASS, "border-t-4 border-frame")}
      >
        {confirming ? (
          <>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="font-title text-2xl md:text-3xl uppercase focus:outline-none"
            >
              Delete account
            </h2>
            <p>{confirmation(email, count)}</p>
            <Note note={note} />
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                disabled={pending === "delete"}
                onClick={deleteAccount}
                className={PRIMARY_CLASS}
              >
                {pending === "delete" ? "Deleting account" : "Delete account"}
              </button>
              <button
                type="button"
                disabled={pending === "delete"}
                onClick={keepAccount}
                className={SECONDARY_CLASS}
              >
                Keep account
              </button>
            </div>
          </>
        ) : (
          <button
            ref={linkRef}
            type="button"
            onClick={() => setConfirming(true)}
            className={TEXT_BUTTON_CLASS}
          >
            Delete account
          </button>
        )}
      </div>
    </>
  );
};
