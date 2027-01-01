import type { ListEditor } from "./ListEditor";
import {
  BAR_SIDE_CLASS,
  BandWarnings,
  BlockFrame,
  CommanderName,
  FixedLine,
  changedNote,
  goneNote,
  GoneChoiceLine,
  INDENTS,
  LABEL_CLASS,
  Labelled,
  ListHead,
  PLAIN_CLASS,
  PLAIN_LINE_CLASS,
  SECTION_CLASS,
  UnitHead,
  figure,
  isFixedLine,
} from "./ListParts";
import { NOTE_CLASS, WarningStrip } from "@/components/Controls";
import { SectionBar } from "@/components/SectionBar";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import type { OpenedList } from "@/lib/ally-lists";
import type { Catalogue } from "@/lib/catalogue";
import {
  type BandGroup,
  type BlockLine,
  type GoneChoice,
  bandGroups,
  battlePackLines,
  blockGroups,
  blockPrice,
  eyebrowLine,
  inPanelOrder,
  isGoneChoice,
  listChoicesToMake,
  modelsLine,
  orderForSaving,
  priceLabel,
  reconcileCommander,
  shownName,
  armyListName,
  summaryLine,
  toMakeLine,
  commanderLine,
} from "@/lib/list-editor";
import {
  type Warning,
  listWarnings,
  statedBands,
  warningsLine,
} from "@/lib/list-warnings";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, priceList } from "@/lib/pricing";
import { commanderRating } from "@/lib/requirements";
import { type SavedList, priceNotes } from "@/lib/saved-list";
import type { UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import Link from "next/link";
import { Fragment } from "react";

type Shown = {
  army: UnitTaken[];
  list: SavedList;
  looted: OpenedList[];
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  commander: string | null;
};

// LB-293
const statedLine = (each: BlockLine): React.JSX.Element => {
  if (isFixedLine(each)) {
    return <FixedLine each={each} className={PLAIN_CLASS} />;
  }
  return each.kind === "starting" ? (
    <p className={PLAIN_CLASS}>{each.line.label}</p>
  ) : (
    <div className={PLAIN_LINE_CLASS}>
      <span className="min-w-0">{each.line.label}</span>
      {figure(each.line.price)}
    </div>
  );
};

const StatedUnit: React.FC<
  Shown & {
    unit: UnitTaken;
    saved: number | undefined;
    updated: boolean;
    goneChoices: GoneChoice[];
  }
> = ({
  unit,
  army,
  list,
  looted,
  catalogues,
  prices,
  commander,
  saved,
  updated,
  goneChoices,
}): React.JSX.Element => {
  const eyebrow = eyebrowLine(catalogues, list, looted, army, unit);
  const price = blockPrice(prices, army, unit);
  const models = modelsLine(catalogues, unit, list);
  const packs = battlePackLines(catalogues, unit);
  const toMake = toMakeLine(catalogues, unit);
  const groups = blockGroups(
    catalogues,
    list,
    unit,
    price,
    army,
    prices,
    commander,
  );

  return (
    <>
      {eyebrow !== null && <p className={EYEBROW_CLASS}>{eyebrow}</p>}
      <UnitHead
        name={shownName(catalogues, army, unit)}
        was={saved === undefined ? undefined : formatPoints(saved)}
        price={priceLabel(price)}
      />
      {packs
        ? packs.map((line, index) => (
            <p
              key={line}
              className={clsx(
                PLAIN_CLASS,
                index === packs.length - 1 && "pb-1",
              )}
            >
              {line}
            </p>
          ))
        : models && <p className={clsx(PLAIN_CLASS, "pb-1")}>{models}</p>}
      {updated && (
        <p className={PLAIN_CLASS}>
          {changedNote(
            armyListName(catalogues, list, unit.listId),
            shownName(catalogues, army, unit),
          )}
        </p>
      )}
      {groups.length > 0 && (
        <dl className="flex flex-col gap-1">
          {groups.map((group) =>
            group.lines.map((each, index) => (
              <Labelled
                key={each.key}
                label={group.label}
                repeated={index > 0}
                close
              >
                {each.indent ? (
                  <div className={INDENTS[each.indent]}>{statedLine(each)}</div>
                ) : (
                  statedLine(each)
                )}
              </Labelled>
            )),
          )}
        </dl>
      )}
      {toMake && <p className={PLAIN_CLASS}>{toMake}</p>}
      {goneChoices.map((row) => (
        <GoneChoiceLine
          key={row.choiceId}
          name={row.snapshot.name}
          price={formatPoints(row.snapshot.price)}
          armyList={armyListName(catalogues, list, unit.listId)}
          className={PLAIN_CLASS}
        />
      ))}
    </>
  );
};

const StatedBand: React.FC<
  Shown & {
    group: BandGroup;
    warnings: Warning[];
    was: ReadonlyMap<string, number>;
    updated: ReadonlySet<string>;
    goneChoices: GoneChoice[];
  }
> = ({
  group,
  warnings,
  was,
  updated,
  goneChoices,
  ...shown
}): React.JSX.Element => (
  <section className="border-t-4 border-frame">
    <SectionBar as="h2" title={group.name} note={group.note} />
    <BandWarnings warnings={warnings} />
    {(group.key === "allies" ? group.lists : [group]).map((held, at) => (
      <Fragment key={"listId" in held ? held.listId : held.key}>
        {"listId" in held && (
          <ListHead name={held.name} note={held.note} first={at === 0} />
        )}
        {held.units.map((unit, index) => (
          <BlockFrame key={unit.key} unitKey={unit.key} first={index === 0}>
            <StatedUnit
              {...shown}
              unit={unit}
              saved={was.get(unit.key)}
              updated={updated.has(unit.key)}
              goneChoices={goneChoices.filter((row) => row.unitId === unit.key)}
            />
          </BlockFrame>
        ))}
        {held.gone.map((row, index) => (
          <BlockFrame
            key={row.unitId}
            unitKey={null}
            first={held.units.length + index === 0}
          >
            <UnitHead
              name={row.snapshot.name}
              price={formatPoints(row.snapshot.total)}
            />
            <p className={PLAIN_CLASS}>
              {goneNote(
                armyListName(
                  shown.catalogues,
                  shown.list,
                  row.row.army_list_id,
                ),
                row.snapshot.name,
              )}
            </p>
          </BlockFrame>
        ))}
      </Fragment>
    ))}
  </section>
);

// LB-122 and its Laters, LB-293
export const ListStatement: React.FC<
  React.ComponentProps<typeof ListEditor> & {
    listRating: number | null;
    bar?: (
      rating: React.ReactNode,
      warning: React.ReactNode,
    ) => React.ReactNode;
  }
> = (props): React.JSX.Element => {
  const { list, gone, bar } = props;
  const catalogues: ReadonlyMap<number, Catalogue> = new Map(props.catalogues);
  const units = props.units.map((unit) => inPanelOrder(catalogues, unit));
  const prices = priceList(catalogues, units);
  const groups = bandGroups(
    catalogues,
    list,
    units,
    gone,
    prices,
    false,
    props.allyOrder,
  );
  const army = orderForSaving(groups);
  const commander = reconcileCommander(
    catalogues,
    list,
    army,
    list.commanderUnitKey,
  );
  const warnings = listWarnings(
    catalogues,
    { ...list, commanderUnitKey: commander },
    army,
    gone,
    prices,
  );
  const priceOf = new Map(prices.units.map((price) => [price.unitKey, price]));
  const was = new Map(
    priceNotes(units, prices, new Map(props.snapshots)).map((priceNote) => [
      priceNote.unitKey,
      priceNote.was,
    ]),
  );
  const updated = new Set(props.updated);
  const goneChoices = gone.filter(isGoneChoice);
  const muted = list.warningsMuted;
  const barWarning = muted ? null : warningsLine(warnings);
  const rating =
    commanderRating(catalogues, army, commander) ?? props.listRating;
  const ratingLine = rating !== null && (
    <div className="flex items-baseline gap-3 text-lg">
      <Link
        href="/rules/how-to-play#Default_Strategy_Ratings"
        className={clsx(LABEL_CLASS, "underline underline-offset-4")}
      >
        Strategy Rating
      </Link>
      <span>{rating}</span>
    </div>
  );
  const commanding = commanderLine(catalogues, list, army, commander);
  const commanderPair = commanding && (
    <div className="flex items-baseline gap-3 min-w-0 text-lg">
      <span className={clsx(LABEL_CLASS, "shrink-0")}>Commander</span>
      <CommanderName holder={commanding.holder} />
    </div>
  );
  const command = (ratingLine || commanderPair) && (
    <div className="basis-full sm:basis-auto flex flex-col sm:flex-row sm:flex-wrap sm:items-baseline gap-x-6 gap-y-2 min-w-0">
      {ratingLine}
      {commanderPair}
    </div>
  );
  const warningLine = barWarning && (
    <div className="basis-full">
      <WarningStrip>
        <p>{barWarning}</p>
      </WarningStrip>
    </div>
  );

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 px-4 md:px-8 py-4 border-b-4 border-frame -mb-1">
        <div className="flex flex-col flex-1 basis-64 gap-1 min-w-0">
          <p className={EYEBROW_CLASS}>
            {catalogues.get(list.armyListId)?.list.name}
          </p>
          <p className="text-lg">
            {summaryLine(
              list,
              prices,
              gone,
              listChoicesToMake(catalogues, units),
              muted ? warnings.count : 0,
            )}
          </p>
        </div>
        {bar ? (
          bar(command, warningLine)
        ) : (
          <>
            <div className={BAR_SIDE_CLASS}>{command}</div>
            {warningLine}
          </>
        )}
      </div>
      {groups.every((group) => group.count === 0) && (
        <div className={SECTION_CLASS}>
          <p className={NOTE_CLASS}>The list has no units.</p>
        </div>
      )}
      {statedBands(groups, warnings, muted).map((group) => (
        <StatedBand
          key={group.key}
          group={group}
          warnings={
            muted
              ? []
              : group.key === "allies"
                ? warnings.allies
                : group.bandId === null
                  ? []
                  : (warnings.bands.get(group.bandId) ?? [])
          }
          army={army}
          list={list}
          looted={props.looted}
          catalogues={catalogues}
          prices={priceOf}
          was={was}
          updated={updated}
          goneChoices={goneChoices}
          commander={commander}
        />
      ))}
    </>
  );
};
