import {
  CHOICE_CLASS,
  CHOICE_LABEL_CLASS,
  FIELD_LABEL_CLASS,
} from "@/components/Controls";
import type { SavedList } from "@/lib/saved-list";
import { clsx } from "clsx";

type Mode = SavedList["mode"];

export type PickedMode = { mode: Mode | null; byPage: boolean };

// LB-319
export const modeForArmyList = (
  held: PickedMode,
  strictReady: boolean,
): PickedMode => {
  if (strictReady) {
    return held.byPage ? { mode: null, byPage: false } : held;
  }
  return held.mode === "free" ? held : { mode: "free", byPage: true };
};

const LINE_CLASS = "-mt-1 pb-2 pl-8 text-sm";

// LB-319, LB-320
export const ModeChoice: React.FC<{
  mode: Mode | null;
  strictOffered: boolean;
  armyList: string | null;
  onPick: (mode: Mode) => void;
}> = ({ mode, strictOffered, armyList, onPick }): React.JSX.Element => (
  <fieldset className="flex flex-col w-full min-w-0">
    <legend className={clsx(FIELD_LABEL_CLASS, "mb-2")}>Mode</legend>
    <div className="flex items-center gap-2">
      <input
        type="radio"
        name="mode"
        id="mode-strict"
        value="strict"
        required
        disabled={!strictOffered}
        checked={mode === "strict"}
        onChange={() => onPick("strict")}
        aria-describedby="mode-strict-line"
        className={CHOICE_CLASS}
      />
      <label
        htmlFor="mode-strict"
        className={clsx(CHOICE_LABEL_CLASS, !strictOffered && "opacity-60")}
      >
        Strict
      </label>
    </div>
    <p id="mode-strict-line" className={LINE_CLASS}>
      {strictOffered
        ? "Only what the army list allows can be taken."
        : `${armyList} is not yet ready for strict lists.`}
    </p>
    <div className="flex items-center gap-2">
      <input
        type="radio"
        name="mode"
        id="mode-free"
        value="free"
        required
        checked={mode === "free"}
        onChange={() => onPick("free")}
        aria-describedby="mode-free-line"
        className={CHOICE_CLASS}
      />
      <label htmlFor="mode-free" className={CHOICE_LABEL_CLASS}>
        Free
      </label>
    </div>
    <p id="mode-free-line" className={LINE_CLASS}>
      Anything can be taken. What the army list does not allow is shown as a
      warning.
    </p>
  </fieldset>
);
