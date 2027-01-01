import { BlockLink } from "./BlockLink";
import { WARNING_RULE_CLASS, WarningStrip } from "@/components/Controls";
import type { BlockLine, UnitHolder } from "@/lib/list-editor";
import type { Warning } from "@/lib/list-warnings";
import { clsx } from "clsx";
import { Fragment } from "react";

export const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
export const BLOCK_CLASS = "flex flex-col gap-1 px-4 md:px-8 py-4";
export const HEAD_CLASS = "flex flex-wrap items-baseline gap-x-3 text-lg";
export const UNIT_HEAD_CLASS = "flex items-baseline gap-x-3 pb-2 text-lg";
export const LEADER_CLASS =
  "grow shrink-0 basis-8 border-b-2 border-dotted border-leader-ink";
export const FIGURE_CLASS = "shrink-0 whitespace-nowrap";
// LB-293
export const PLAIN_CLASS = "text-lg";
export const PLAIN_LINE_CLASS = "flex items-baseline gap-x-3 text-lg";
export const LABEL_CLASS = "font-subtitle text-xs uppercase tracking-widest";
export const INDENTS = ["", "pl-6", "pl-12", "pl-18", "pl-24"];
export const goneNote = (armyList: string, name: string) =>
  `${armyList} no longer includes ${name}.`;
export const changedNote = (armyList: string, name: string) =>
  `${armyList} has changed ${name} since the list was saved.`;
export const BAR_SIDE_CLASS = "flex flex-wrap items-center gap-x-6 gap-y-2";

const joinAnd = (parts: React.ReactNode[]): React.ReactNode[] =>
  parts.flatMap((part, index) =>
    index === 0 ? [part] : [index === parts.length - 1 ? " and " : ", ", part],
  );

export const HolderLinks: React.FC<{ holders: UnitHolder[] }> = ({
  holders,
}): React.JSX.Element => (
  <>
    {joinAnd(
      holders.map((holder) => (
        <BlockLink key={holder.key} blockKey={holder.key}>
          {holder.name}
        </BlockLink>
      )),
    )}
  </>
);

export const BandWarnings: React.FC<{ warnings: Warning[] }> = ({
  warnings,
}): React.JSX.Element | null =>
  warnings.length > 0 ? (
    <div className="flex flex-col gap-2 px-4 md:px-8 pt-4">
      {warnings.map((warning) => (
        <WarningStrip key={warning.key}>
          <p>{warning.count}</p>
          {warning.rule && <p className={WARNING_RULE_CLASS}>{warning.rule}</p>}
          {warning.units.length > 0 && (
            <p>
              {warning.units.map((unit, index) => (
                <Fragment key={unit.key}>
                  {index > 0 && ", "}
                  <BlockLink blockKey={unit.blockKey}>{unit.name}</BlockLink>
                </Fragment>
              ))}
              .
            </p>
          )}
        </WarningStrip>
      ))}
    </div>
  ) : null;

// LB-287 · Later (2)
export const CommanderName: React.FC<{ holder: UnitHolder | null }> = ({
  holder,
}): React.JSX.Element =>
  holder ? (
    <span className="min-w-0">
      <BlockLink blockKey={holder.key}>{holder.name}</BlockLink>
    </span>
  ) : (
    <>None nominated</>
  );

export const JoinedLine: React.FC<{
  held: { led: UnitHolder[]; joined: UnitHolder[] };
  label: string | null;
}> = ({ held, label }): React.JSX.Element => (
  <>
    {held.led.length > 0 && (
      <>
        {label ? `${label}, led by ` : "Led by "}
        <HolderLinks holders={held.led} />.
      </>
    )}
    {held.led.length > 0 && held.joined.length > 0 && " "}
    {held.joined.length > 0 && (
      <>
        Joined by <HolderLinks holders={held.joined} />.
      </>
    )}
  </>
);

export const figure = (price: string | null) =>
  price === null ? (
    <span className="grow" />
  ) : (
    <>
      <span className={LEADER_CLASS} aria-hidden="true" />
      <span className={FIGURE_CLASS}>{price}</span>
    </>
  );

export const Labelled: React.FC<{
  label: string;
  repeated: boolean;
  close: boolean;
  children: React.ReactNode;
}> = ({ label, repeated, close, children }): React.JSX.Element => (
  <div className="flex flex-col md:flex-row md:items-baseline md:gap-x-3">
    <dt
      className={clsx(
        LABEL_CLASS,
        "md:shrink-0 md:w-24",
        !repeated && (close ? "pt-1 md:pt-0" : "pt-2 md:pt-0"),
      )}
    >
      <span className={clsx(repeated && "sr-only")}>{label}</span>
    </dt>
    <dd className="min-w-0 grow">{children}</dd>
  </div>
);

export const UnitHead: React.FC<{
  name: string;
  was?: string;
  price: string;
}> = ({ name, was, price }): React.JSX.Element => (
  <div className={UNIT_HEAD_CLASS}>
    <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">{name}</h3>
    <span className={LEADER_CLASS} aria-hidden="true" />
    {was !== undefined && <span className={FIGURE_CLASS}>was {was}</span>}
    <span className={FIGURE_CLASS}>{price}</span>
  </div>
);

// LB-305
export const ListHead: React.FC<{
  name: string;
  note: string | null;
  first: boolean;
}> = ({ name, note, first }): React.JSX.Element => (
  <h3
    className={clsx(
      "font-subtitle text-sm uppercase tracking-widest flex flex-col sm:flex-row sm:justify-between sm:gap-4 px-4 md:px-8 pt-4",
      !first && "border-t-4 border-frame",
    )}
  >
    <span>{name}</span>
    {note && <span className="sm:whitespace-nowrap">{note}</span>}
  </h3>
);

export const BlockFrame: React.FC<
  {
    unitKey: string | null;
    first: boolean;
    unframed?: boolean;
  } & React.PropsWithChildren
> = ({ unitKey, first, unframed, children }): React.JSX.Element => (
  <article
    id={unitKey === null ? undefined : `unit-${unitKey}`}
    tabIndex={unitKey === null ? undefined : -1}
    className={clsx(
      BLOCK_CLASS,
      !first && "border-t-4 border-frame",
      unitKey !== null && "outline-none",
      unitKey !== null &&
        !unframed &&
        "target:outline-solid target:outline-4 target:-outline-offset-4 target:outline-2ed-light-yellow",
    )}
  >
    {children}
  </article>
);

type FixedLine = Extract<BlockLine, { kind: "plain" | "joins" | "joined" }>;

export const isFixedLine = (each: BlockLine): each is FixedLine =>
  each.kind === "plain" || each.kind === "joins" || each.kind === "joined";

export const FixedLine: React.FC<{
  each: FixedLine;
  className: string;
}> = ({ each, className }): React.JSX.Element => {
  if (each.kind === "plain") {
    return <p className={className}>{each.label}</p>;
  }
  if (each.kind === "joins") {
    return (
      <p className={className}>
        {each.line.verb}{" "}
        {each.line.battlePack && `the ${each.line.battlePack} of `}
        <HolderLinks holders={[each.line.target]} />
        {each.line.label && ` as the ${each.line.label}`}.
      </p>
    );
  }
  return (
    <p className={className}>
      <JoinedLine held={each.line} label={each.line.label} />
    </p>
  );
};

export const GoneChoiceLine: React.FC<
  {
    name: string;
    price: string;
    armyList: string;
    className: string;
  } & React.PropsWithChildren
> = ({ name, price, armyList, className, children }): React.JSX.Element => (
  <div className="flex flex-col gap-1">
    <div className={clsx(HEAD_CLASS, "py-2")}>
      <span className="min-w-0">{name}</span>
      <span className={LEADER_CLASS} aria-hidden="true" />
      <span className={FIGURE_CLASS}>{price}</span>
      {children}
    </div>
    <p className={className}>{goneNote(armyList, name)}</p>
  </div>
);
