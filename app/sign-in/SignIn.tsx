"use client";

import { returnAddress } from "@/lib/return-address";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Step = "checking" | "email" | "code";
type Call = "send" | "resend" | "verify";

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const FIELD_GROUP_CLASS = "flex flex-col gap-2 w-full max-w-md";
const LABEL_CLASS = "font-subtitle text-sm uppercase tracking-widest";
const FIELD_CLASS =
  "w-full max-w-md min-h-11 px-2 py-1 bg-background text-foreground text-lg border-4 border-frame focus:outline-4 focus:outline-2ed-light-yellow";
const BUTTON_CLASS =
  "min-h-11 px-4 py-1 rounded-none border-4 border-black font-subtitle focus:outline-4 focus:outline-2ed-light-yellow disabled:opacity-60";
const PRIMARY_CLASS = clsx(BUTTON_CLASS, "bg-black text-2ed-white");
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

const CodeField: React.FC<{
  code: string;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (code: string) => void;
}> = ({ code, inputRef, onChange }): React.JSX.Element => {
  const [focused, setFocused] = useState(false);
  const active = Math.min(code.length, 5);

  return (
    <div className={FIELD_GROUP_CLASS}>
      <label htmlFor="code" className={LABEL_CLASS}>
        Code
      </label>
      <div className="relative w-fit">
        <div aria-hidden="true" className="flex gap-2">
          {Array.from({ length: 6 }, (_, index) => (
            <div
              key={index}
              className={clsx(
                "flex items-center justify-center size-11 border-4 border-frame bg-background text-foreground font-subtitle text-xl",
                focused &&
                  index === active &&
                  "outline-4 outline-2ed-light-yellow",
              )}
            >
              {code[index] ?? ""}
            </div>
          ))}
        </div>
        <input
          ref={inputRef}
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) =>
            onChange(event.target.value.replace(/\D/g, "").slice(0, 6))
          }
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className="absolute inset-0 w-full h-full opacity-0"
        />
      </div>
    </div>
  );
};

export const SignIn: React.FC = (): React.JSX.Element | null => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = returnAddress(searchParams.get("next"));
  const signedOut = searchParams.has("signed-out");

  const [step, setStep] = useState<Step>("checking");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState<Call | null>(null);
  const [sent, setSent] = useState(0);
  const busy = useRef(false);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    supabaseBrowser.auth.getSession().then(({ data }) => {
      if (!current) return;
      if (data.session) {
        router.replace(next);
      } else {
        setStep("email");
      }
    });
    return () => {
      current = false;
    };
  }, [router, next]);

  useEffect(() => {
    if (sent > 0) codeRef.current?.focus();
  }, [sent]);

  const sendCode = async (call: "send" | "resend") => {
    if (busy.current) return;
    busy.current = true;
    setPending(call);
    const { error } = await supabaseBrowser.auth.signInWithOtp({ email });
    busy.current = false;
    setPending(null);

    if (!error) {
      setNote(null);
      setCode("");
      setStep("code");
      setSent((count) => count + 1);
      return;
    }

    const tooSoon = error.code
      ? error.code === "over_email_send_rate_limit"
      : error.status === 429;
    setNote(
      tooSoon
        ? "Another code cannot be sent yet."
        : "The code could not be sent. Another can be sent now.",
    );
  };

  const verify = async (token: string) => {
    if (busy.current) return;
    busy.current = true;
    setPending("verify");
    const { error } = await supabaseBrowser.auth.verifyOtp({
      email,
      token,
      type: "email",
    });
    busy.current = false;
    setPending(null);

    if (!error) {
      router.replace(next);
      return;
    }

    if (error.code === "otp_expired") {
      setNote("That code did not match, or has expired.");
      setCode("");
      codeRef.current?.focus();
      return;
    }

    setNote("The code could not be checked.");
  };

  const enterCode = (value: string) => {
    setCode(value);
    if (value.length === 6 && value !== code) verify(value);
  };

  const changeAddress = () => {
    setNote(null);
    setStep("email");
  };

  if (step === "checking") return null;

  if (step === "email") {
    return (
      <form
        aria-busy={pending === "send"}
        className={SECTION_CLASS}
        onSubmit={(event) => {
          event.preventDefault();
          sendCode("send");
        }}
      >
        {signedOut && <p role="status">Signed out.</p>}
        <Note note={note} />
        <p>A one-time code will be sent to this address.</p>
        <div className={FIELD_GROUP_CLASS}>
          <label htmlFor="email" className={LABEL_CLASS}>
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={FIELD_CLASS}
          />
        </div>
        <button
          type="submit"
          disabled={pending === "send"}
          className={PRIMARY_CLASS}
        >
          {pending === "send" ? "Sending code" : "Send code"}
        </button>
      </form>
    );
  }

  return (
    <form
      aria-busy={pending !== null}
      className={SECTION_CLASS}
      onSubmit={(event) => {
        event.preventDefault();
        verify(code);
      }}
    >
      <p role="status">A code has been sent to {email}.</p>
      <Note note={note} />
      <CodeField code={code} inputRef={codeRef} onChange={enterCode} />
      <button
        type="submit"
        disabled={pending === "verify"}
        className={PRIMARY_CLASS}
      >
        {pending === "verify" ? "Checking code" : "Sign in"}
      </button>
      <div className="flex flex-wrap gap-x-6">
        <button
          type="button"
          disabled={pending === "resend"}
          onClick={() => sendCode("resend")}
          className={TEXT_BUTTON_CLASS}
        >
          {pending === "resend" ? "Sending code" : "Send another code"}
        </button>
        <button
          type="button"
          onClick={changeAddress}
          className={TEXT_BUTTON_CLASS}
        >
          Change address
        </button>
      </div>
    </form>
  );
};
