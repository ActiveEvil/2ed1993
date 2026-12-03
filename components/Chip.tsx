import { clsx } from "clsx";

export const CHIP_CLASS =
  "relative inline-block px-2 border-2 border-foreground font-subtitle " +
  "text-xs whitespace-nowrap " +
  "[tbody:target_&]:border-black [.highlight-target:target_&]:border-black " +
  "after:absolute after:inset-x-0 after:-inset-y-2 after:content-['']";

export const MINUS = "\u2212";

export const CHIP_BUTTON_CLASS =
  "relative inline-flex shrink-0 justify-center items-center size-5 " +
  "border-2 border-foreground font-subtitle text-xs leading-none " +
  "disabled:opacity-60 " +
  "after:absolute after:-inset-3.5 after:content-['']";

export const Chip: React.FC<
  { href: string; className?: string } & React.PropsWithChildren
> = ({ href, className, children }): React.JSX.Element => (
  <a href={href} className={clsx(CHIP_CLASS, className)}>
    {children}
  </a>
);

export const ChipButton: React.FC<{
  glyph: string;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}> = ({ glyph, label, disabled, onClick }): React.JSX.Element => (
  <button
    type="button"
    aria-label={label}
    disabled={disabled}
    onClick={onClick}
    className={CHIP_BUTTON_CLASS}
  >
    <span aria-hidden="true">{glyph}</span>
  </button>
);
