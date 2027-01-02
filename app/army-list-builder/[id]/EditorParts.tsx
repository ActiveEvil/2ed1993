"use client";

import {
  FIGURE_CLASS,
  HolderLinks,
  INDENTS,
  LEADER_CLASS,
  PLAIN_LINE_CLASS,
} from "./ListParts";
import { ChipButton, MINUS } from "@/components/ChipButton";
import { TEXT_BUTTON_CLASS } from "@/components/Controls";
import { MagazineMark } from "@/components/Heading";
import { type ListSource, type OfferedLine } from "@/lib/list-editor";
import { TIMES } from "@/lib/option-scope";
import { type UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import { Fragment, useState } from "react";

export const LINE_CLASS = "flex items-baseline gap-x-3 min-h-11 py-2 text-lg";
export const ROW_CLASS = "py-2 text-lg";
const REASON_CLASS = "-mt-1 pb-2 text-sm";
export const KEPT = "carried as well as the";
export const whyOff = (line: OfferedLine) => line.disabled?.why;

export const Reason: React.FC<
  { id: string; dimmed?: boolean } & React.PropsWithChildren
> = ({ id, dimmed = false, children }): React.JSX.Element => (
  <p id={id} className={clsx(REASON_CLASS, dimmed && "opacity-60")}>
    {children}
  </p>
);

export const describedBy = (ids: (string | false)[]) =>
  ids.filter(Boolean).join(" ") || undefined;

export const allowance = (limit: number) =>
  `up to ${limit} wargear card${limit === 1 ? "" : "s"}`;

export const PickerLine: React.FC<{
  name: string;
  source?: string | null;
  allowance?: string | null;
  price?: string;
  indented?: boolean;
  disabled?: boolean;
  why?: string;
  held?: OfferedLine["held"];
  reasonId?: string;
  reasons?: string;
  onAdd?: () => void;
}> = ({
  name,
  source,
  allowance,
  price,
  indented,
  disabled,
  why,
  held,
  reasonId,
  reasons,
  onAdd,
}): React.JSX.Element => (
  <li className="flex flex-col gap-1">
    <div className={clsx(LINE_CLASS, indented && "pl-6")}>
      <span
        className={clsx(
          "min-w-0 font-subtitle leading-tight",
          indented && "text-base",
          disabled && "opacity-60",
        )}
      >
        {name}
        <MagazineMark source={source} />
      </span>
      {allowance && (
        <span className={clsx("shrink-0", disabled && "opacity-60")}>
          {allowance}
        </span>
      )}
      {price !== undefined && (
        <>
          <span className={LEADER_CLASS} aria-hidden="true" />
          <span className={clsx(FIGURE_CLASS, disabled && "opacity-60")}>
            {price}
          </span>
        </>
      )}
      {onAdd && (
        <ChipButton
          glyph="+"
          label={`Add ${name}`}
          disabled={disabled}
          describedBy={reasons}
          onClick={onAdd}
        />
      )}
    </div>
    {why && <Reason id={`${reasonId}-why`}>{why}</Reason>}
    {held?.map((each) => (
      <Reason key={each.cardId} id={`${reasonId}-${each.cardId}`}>
        {each.unit} must take {each.card}, which is held by{" "}
        <HolderLinks holders={each.holders} />.
      </Reason>
    ))}
  </li>
);

export const lineReasons = (reasonId: string, line: OfferedLine) =>
  describedBy([
    Boolean(line.disabled) && `${reasonId}-why`,
    ...(line.held ?? []).map((each) => `${reasonId}-${each.cardId}`),
  ]);

export const PickerLines: React.FC<{
  lines: OfferedLine[];
  reasonPrefix: string;
  onAdd: (entryId: number, grade?: number, from?: ListSource) => void;
}> = ({ lines, reasonPrefix, onAdd }): React.JSX.Element => (
  <>
    {lines.flatMap((line) => {
      const reasonId = `${reasonPrefix}-${line.entryId}`;
      return line.grades
        ? [
            <PickerLine
              key={line.entryId}
              name={line.name}
              source={line.source}
              allowance={line.allowance}
              disabled={Boolean(line.disabled || line.held)}
              why={whyOff(line)}
              held={line.held}
              reasonId={reasonId}
            />,
            ...line.grades.map((grade) => (
              <PickerLine
                key={`${line.entryId}-${grade.profileId}`}
                name={grade.name}
                price={grade.price}
                indented
                reasons={lineReasons(reasonId, line)}
                disabled={Boolean(line.disabled || line.held)}
                onAdd={() => onAdd(line.entryId, grade.profileId, line.from)}
              />
            )),
          ]
        : [
            <PickerLine
              key={line.entryId}
              name={line.name}
              source={line.source}
              allowance={line.allowance}
              price={line.price}
              disabled={Boolean(line.disabled || line.held)}
              why={whyOff(line)}
              held={line.held}
              reasonId={reasonId}
              reasons={lineReasons(reasonId, line)}
              onAdd={() => onAdd(line.entryId, undefined, line.from)}
            />,
          ];
    })}
  </>
);

export const CardRow: React.FC<
  {
    card: {
      name: string;
      source: string | null;
      price: string | null;
      taken: boolean;
      open: boolean;
      why: string | null;
      remark?: string | null;
    };
    indent?: string;
    reasonId: string;
    reasons?: (string | false)[];
    pair?: React.ReactNode;
    bare?: boolean;
    onClick: () => void;
  } & React.PropsWithChildren
> = ({
  card,
  indent,
  reasonId,
  reasons = [],
  pair,
  bare = false,
  onClick,
  children,
}): React.JSX.Element => {
  const off = !card.taken && !card.open;
  return (
    <li className={clsx("flex flex-col gap-1", indent)}>
      <div className={bare ? PLAIN_LINE_CLASS : LINE_CLASS}>
        <div className={clsx("min-w-0", off && "opacity-60")}>
          {card.name}
          <MagazineMark source={card.source} />
        </div>
        {card.price === null ? (
          <span className="grow" />
        ) : (
          <>
            <span className={LEADER_CLASS} aria-hidden="true" />
            <span className={clsx(FIGURE_CLASS, off && "opacity-60")}>
              {card.price}
            </span>
          </>
        )}
        {bare
          ? null
          : (pair ?? (
              <ChipButton
                glyph={card.taken ? TIMES : "+"}
                label={`${card.taken ? "Remove" : "Add"} ${card.name}`}
                disabled={off}
                describedBy={describedBy([
                  Boolean(card.why) && `${reasonId}-why`,
                  Boolean(card.remark) && `${reasonId}-remark`,
                  ...reasons,
                ])}
                onClick={onClick}
              />
            ))}
      </div>
      {card.why && <Reason id={`${reasonId}-why`}>{card.why}</Reason>}
      {card.remark && (
        <Reason id={`${reasonId}-remark`} dimmed={off}>
          {card.remark}
        </Reason>
      )}
      {children}
    </li>
  );
};

export type Change = (
  key: string,
  next: (unit: UnitTaken) => UnitTaken,
) => void;
export type ChangeArmy = (next: (army: UnitTaken[]) => UnitTaken[]) => void;

type Step = (by: 1 | -1, holding?: boolean) => void;

export const StepPair: React.FC<{
  line: { name: string; more: boolean; holdFewer: boolean; holdMore: boolean };
  moreReason?: string;
  onStep: Step;
}> = ({ line, moreReason, onStep }): React.JSX.Element => (
  <span className="flex shrink-0 items-baseline gap-x-6">
    <ChipButton
      glyph={MINUS}
      label={`One fewer ${line.name}`}
      hold={line.holdFewer}
      onClick={() => onStep(-1)}
      onHold={() => onStep(-1, true)}
    />
    <ChipButton
      glyph="+"
      label={`One more ${line.name}`}
      disabled={!line.more}
      hold={line.holdMore}
      describedBy={moreReason}
      onClick={() => onStep(1)}
      onHold={() => onStep(1, true)}
    />
  </span>
);

export const TakenRow: React.FC<{
  line: {
    name: string;
    label: string;
    price: string;
    stepped: boolean;
    more: boolean;
    holdFewer: boolean;
    holdMore: boolean;
  };
  moreReason?: string;
  onStep: Step;
  onRemove: () => void;
}> = ({ line, moreReason, onStep, onRemove }): React.JSX.Element => (
  <div className={LINE_CLASS}>
    <span className="min-w-0">{line.label}</span>
    <span className={LEADER_CLASS} aria-hidden="true" />
    <span className={FIGURE_CLASS}>{line.price}</span>
    {line.stepped ? (
      <StepPair line={line} moreReason={moreReason} onStep={onStep} />
    ) : (
      <ChipButton
        glyph={TIMES}
        label={`Remove ${line.name}`}
        onClick={onRemove}
      />
    )}
  </div>
);

export function SectionRows<T>({
  name,
  items,
  level,
  reason,
  row,
}: {
  name: string;
  items: T[];
  level: number;
  reason?: React.ReactNode;
  row: (item: T, level: number) => React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);

  return (
    <>
      <li className={clsx("flex", INDENTS[level])}>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={clsx(TEXT_BUTTON_CLASS, "text-lg text-left")}
        >
          {name}
        </button>
      </li>
      {open && reason && <li className={INDENTS[level]}>{reason}</li>}
      {open && items.map((item) => row(item, level + 1))}
    </>
  );
}
