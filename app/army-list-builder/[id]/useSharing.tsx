import {
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
} from "@/components/Controls";
import { shareList, stopSharing } from "@/lib/share-link";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const COPIED_MS = 3000;

const never = () => () => undefined;
const useOrigin = () =>
  useSyncExternalStore(
    never,
    () => window.location.origin,
    () => "https://2ed1993.com",
  );

// LB-296
export const useSharing = (
  listId: string,
  shared: string | null,
): { control: React.ReactNode; panel: React.ReactNode } => {
  const router = useRouter();
  const origin = useOrigin();
  const fieldId = useId();
  const [token, setToken] = useState(shared);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const shareRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const stopRef = useRef<HTMLButtonElement>(null);
  const stepRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (confirming) stepRef.current?.focus();
  }, [confirming]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const run = async (
    call: () => Promise<string | null>,
    failure: string,
    next: React.RefObject<HTMLButtonElement | null>,
  ) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setNote(null);
    try {
      setToken(await call());
      setConfirming(false);
      setCopied(false);
      requestAnimationFrame(() => next.current?.focus());
      router.refresh();
    } catch {
      setNote(failure);
    }
    busy.current = false;
    setPending(false);
  };

  const share = () =>
    run(
      () => shareList(supabaseBrowser, listId),
      "The list could not be shared.",
      copyRef,
    );

  const stop = () =>
    run(
      async () => {
        await stopSharing(supabaseBrowser, listId);
        return null;
      },
      "Sharing could not be stopped.",
      shareRef,
    );

  const link = `${origin}/army-list-builder/shared/${token}`;

  const copy = async () => {
    setNote(null);
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setNote("The link could not be copied.");
    }
  };

  const keep = () => {
    setNote(null);
    setConfirming(false);
    requestAnimationFrame(() => stopRef.current?.focus());
  };

  const control = token === null && (
    <button
      ref={shareRef}
      type="button"
      disabled={pending}
      onClick={share}
      className={TEXT_BUTTON_CLASS}
    >
      {pending ? "Sharing list" : "Share"}
    </button>
  );

  const panel = (token !== null || note) && (
    <div
      aria-busy={pending}
      className="flex flex-col items-start gap-2 basis-full min-w-0"
    >
      {token !== null && (
        <>
          <label htmlFor={fieldId} className={FIELD_LABEL_CLASS}>
            Share link
          </label>
          <input
            id={fieldId}
            type="text"
            readOnly
            value={link}
            onFocus={(event) => event.target.select()}
            className={FIELD_CLASS}
          />
          {confirming ? (
            <div className="flex flex-col items-start gap-4 pt-2">
              <p ref={stepRef} tabIndex={-1} className="focus:outline-none">
                The link will stop working.
              </p>
              <Note note={note} />
              <div className="flex flex-wrap gap-4">
                <button
                  type="button"
                  disabled={pending}
                  onClick={stop}
                  className={PRIMARY_BUTTON_CLASS}
                >
                  {pending ? "Stopping sharing" : "Stop sharing"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={keep}
                  className={SECONDARY_BUTTON_CLASS}
                >
                  Keep sharing
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <button
                ref={copyRef}
                type="button"
                onClick={copy}
                className={clsx(PRIMARY_BUTTON_CLASS, "min-w-36")}
              >
                {copied ? "Link copied" : "Copy link"}
              </button>
              <button
                ref={stopRef}
                type="button"
                onClick={() => {
                  setNote(null);
                  setConfirming(true);
                }}
                className={TEXT_BUTTON_CLASS}
              >
                Stop sharing
              </button>
              <span role="status" className="sr-only">
                {copied ? "Link copied" : ""}
              </span>
            </div>
          )}
        </>
      )}
      {!confirming && <Note note={note} />}
    </div>
  );

  return { control, panel };
};
