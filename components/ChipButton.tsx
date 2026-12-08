"use client";

import { useEffect, useRef } from "react";

export const MINUS = "\u2212";

export const CHIP_BUTTON_CLASS =
  "relative inline-flex shrink-0 justify-center items-center size-5 " +
  "border-2 border-foreground font-subtitle text-base leading-none " +
  "disabled:opacity-60 " +
  "after:absolute after:-inset-3.5 after:content-['']";

const HOLD_CLASS =
  "select-none touch-manipulation [-webkit-touch-callout:none]";
const HOLD_DELAY = 400;
const HOLD_EVERY = 80;

export const ChipButton: React.FC<{
  glyph: string;
  label: string;
  disabled?: boolean;
  hold?: boolean;
  describedBy?: string;
  onClick: () => void;
  onHold?: () => void;
}> = ({
  glyph,
  label,
  disabled,
  hold,
  describedBy,
  onClick,
  onHold,
}): React.JSX.Element => {
  const holds = hold !== undefined;
  const timer = useRef<number | null>(null);
  const repeated = useRef(false);
  const live = useRef({ again: false, act: onClick });

  useEffect(() => {
    live.current = {
      again: Boolean(hold) && !disabled,
      act: onHold ?? onClick,
    };
  });

  const stop = () => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => stop, []);

  const repeat = () => {
    timer.current = null;
    if (!live.current.again) return;
    repeated.current = true;
    live.current.act();
    timer.current = window.setTimeout(repeat, HOLD_EVERY);
  };

  return (
    <button
      type="button"
      aria-label={label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => {
        if (repeated.current) {
          repeated.current = false;
          return;
        }
        onClick();
      }}
      onPointerDown={(event) => {
        stop();
        repeated.current = false;
        if (holds && event.button === 0) {
          timer.current = window.setTimeout(repeat, HOLD_DELAY);
        }
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => {
        if (holds) event.preventDefault();
      }}
      onBlur={() => {
        repeated.current = false;
      }}
      onKeyDown={(event) => {
        repeated.current = false;
        if (event.key !== "Enter" || !event.repeat) return;
        event.preventDefault();
        if (live.current.again) live.current.act();
      }}
      className={
        holds ? `${CHIP_BUTTON_CLASS} ${HOLD_CLASS}` : CHIP_BUTTON_CLASS
      }
    >
      <span aria-hidden="true">{glyph}</span>
    </button>
  );
};
