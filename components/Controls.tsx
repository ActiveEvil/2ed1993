import { clsx } from "clsx";

export const BUTTON_CLASS =
  "min-h-11 px-4 py-1 rounded-none border-4 border-black font-subtitle disabled:opacity-60";
export const PRIMARY_BUTTON_CLASS = clsx(
  BUTTON_CLASS,
  "bg-black text-2ed-white",
);
export const SECONDARY_BUTTON_CLASS = clsx(
  BUTTON_CLASS,
  "bg-2ed-white text-black",
);
export const TEXT_BUTTON_CLASS =
  "min-h-11 underline underline-offset-4 disabled:opacity-60";
export const FIELD_CLASS =
  "w-full max-w-md min-h-11 px-2 py-1 bg-background text-foreground text-lg border-4 border-frame focus:outline-4 focus:outline-2ed-light-yellow";
export const FIELD_LABEL_CLASS =
  "font-subtitle text-sm uppercase tracking-widest";
export const CHOICE_CLASS =
  "shrink-0 size-6 rounded-none accent-2ed-light-yellow dark:scheme-only-dark";
export const CHOICE_LABEL_CLASS = "flex flex-1 items-center min-h-11 text-lg";
export const NOTE_CLASS =
  "w-full max-w-md p-6 border-4 border-frame bg-2ed-light-green text-2ed-black text-lg";

export const WARNING_CLASS =
  "px-3 py-1 border-4 border-frame bg-2ed-dark-yellow text-2ed-black text-lg";

export const WARNING_RULE_CLASS = "pt-0.5 pb-1 text-sm";

export const WarningStrip: React.FC<
  { live?: boolean } & React.PropsWithChildren
> = ({ live = false, children }): React.JSX.Element => (
  <div role={live ? "status" : undefined} className={WARNING_CLASS}>
    {children}
  </div>
);

export const Note: React.FC<{ note: string | null }> = ({
  note,
}): React.JSX.Element | null =>
  note ? (
    <p role="status" className={NOTE_CLASS}>
      {note}
    </p>
  ) : null;
