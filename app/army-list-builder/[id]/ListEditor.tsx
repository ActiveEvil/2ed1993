"use client";

import { useSharing } from "./useSharing";
import { ChipButton, MINUS } from "@/components/ChipButton";
import {
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  NOTE_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
  WARNING_RULE_CLASS,
  WarningStrip,
} from "@/components/Controls";
import { MagazineMark } from "@/components/Heading";
import { ItemWords } from "@/components/ItemWords";
import { OptionSentence } from "@/components/OptionSentence";
import { replaceLocation } from "@/components/RouterHistory";
import { SectionBar } from "@/components/SectionBar";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import type { Catalogue } from "@/lib/catalogue";
import {
  draftStorage,
  goneId,
  readDraft,
  removeDraft,
  writeDraft,
} from "@/lib/list-draft";
import {
  type BandGroup,
  type BlockLine,
  type CountLine,
  type CountedRow,
  type GoneChoice,
  type MountGroup,
  MUST_TAKE_ONE_OF,
  type OfferedCard,
  type OfferedCardGroup,
  type OfferedDatafaxRow,
  type OfferedItem,
  type OfferedLine,
  type OfferedVehicleCard,
  type StartingWeapon,
  type UnitHolder,
  bandGroups,
  blockGroups,
  commanderOffer,
  cardKey,
  cardOffer,
  choiceName,
  fitLocation,
  countLines,
  dropDatafax,
  dropOption,
  fitDatafax,
  hasOptionPanel,
  inPanelOrder,
  isGoneChoice,
  itemKey,
  listChoicesToMake,
  listTotal,
  loadDatafax,
  modelsLine,
  battlePackLines,
  splitSquad,
  stepHalf,
  stepMountHalf,
  optionPanel,
  panelPairs,
  removeSet,
  orderForSaving,
  priceLabel,
  putDownWeapon,
  reconcileCards,
  reconcileCommander,
  blockPrice,
  dropMounts,
  dropRide,
  mountOffer,
  reconcileMounts,
  reconcileAffiliations,
  reconcileRides,
  rideOffer,
  ridesOf,
  setMountApart,
  stepMount,
  takeMounts,
  takeRide,
  joinOffer,
  joinUnit,
  leaveUnit,
  reconcileJoins,
  withoutUnit,
  reconcileDatafax,
  reconcileVehicleCards,
  removeCard,
  removeItem,
  removeVehicleCard,
  stepCard,
  stepSet,
  stepStarting,
  stepCount,
  stepCountedWeapon,
  stepDatafax,
  stepItem,
  stepOption,
  stepVehicleCard,
  summaryLine,
  unnominated,
  takeItem,
  takeBackWeapon,
  takeOption,
  toMakeLine,
  defaultName,
  GIVEN_NAME_MAX,
  shownName,
  somethingToSave,
  withGivenName,
  unitToAdd,
  vehicleCardLines,
  vehicleCardOffer,
} from "@/lib/list-editor";
import {
  type Warning,
  listWarnings,
  statedBands,
  warningsLine,
} from "@/lib/list-warnings";
import { DASH, TIMES } from "@/lib/option-scope";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, VEHICLE_CARD, priceList } from "@/lib/pricing";
import { commanderRating } from "@/lib/requirements";
import {
  type GoneRow,
  type SavedList,
  SavedSinceError,
  priceNotes,
  saveList,
  toSaveDocument,
} from "@/lib/saved-list";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { type UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const BLOCK_CLASS = "flex flex-col gap-1 px-4 md:px-8 py-4";
const HEAD_CLASS = "flex flex-wrap items-baseline gap-x-3 text-lg";
const UNIT_HEAD_CLASS = "flex items-baseline gap-x-3 pb-2 text-lg";
const FOOT_CLASS = "flex items-baseline gap-x-3";
const PANEL_CLASS =
  "flex flex-col gap-2 -mx-4 md:-mx-8 mt-1 -mb-4 px-4 md:px-8 pt-3 pb-4 bg-stripe";
const LEADER_CLASS =
  "grow shrink-0 basis-8 border-b-2 border-dotted border-leader-ink";
const FIGURE_CLASS = "shrink-0 whitespace-nowrap";
const LINE_CLASS = "flex items-baseline gap-x-3 min-h-11 py-2 text-lg";
const ROW_CLASS = "py-2 text-lg";
// LB-293
const PLAIN_CLASS = "text-lg";
const PLAIN_LINE_CLASS = "flex items-baseline gap-x-3 text-lg";
const REASON_CLASS = "-mt-1 pb-2 text-sm";
const LABEL_CLASS = "font-subtitle text-xs uppercase tracking-widest";
const INDENTS = ["", "pl-6", "pl-12", "pl-18", "pl-24"];
const GONE_NOTE = "No longer in the army list.";
const KEPT = "carried as well as the";
const NAME_PAUSE = 200;

const whyOff = (line: OfferedLine) =>
  line.disabled && `${line.disabled.option} is off.`;

const joinAnd = (parts: React.ReactNode[]): React.ReactNode[] =>
  parts.flatMap((part, index) =>
    index === 0 ? [part] : [index === parts.length - 1 ? " and " : ", ", part],
  );

const BlockLink: React.FC<{ blockKey: string } & React.PropsWithChildren> = ({
  blockKey,
  children,
}): React.JSX.Element => {
  const hash = `#unit-${blockKey}`;
  return (
    <a
      href={`${usePathname()}${hash}`}
      className="underline underline-offset-4"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
        replaceLocation(hash);
        const block = document.getElementById(hash.slice(1));
        block?.scrollIntoView();
        block?.focus({ preventScroll: true });
      }}
    >
      {children}
    </a>
  );
};

const HolderLinks: React.FC<{ holders: UnitHolder[] }> = ({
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

const BandWarnings: React.FC<{ warnings: Warning[] }> = ({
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

const JoinedLine: React.FC<{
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

const Reason: React.FC<
  { id: string; dimmed?: boolean } & React.PropsWithChildren
> = ({ id, dimmed = false, children }): React.JSX.Element => (
  <p id={id} className={clsx(REASON_CLASS, dimmed && "opacity-60")}>
    {children}
  </p>
);

const describedBy = (ids: (string | false)[]) =>
  ids.filter(Boolean).join(" ") || undefined;

const allowance = (limit: number) =>
  `up to ${limit} wargear card${limit === 1 ? "" : "s"}`;

const PickerLine: React.FC<{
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

const lineReasons = (reasonId: string, line: OfferedLine) =>
  describedBy([
    Boolean(line.disabled) && `${reasonId}-why`,
    ...(line.held ?? []).map((each) => `${reasonId}-${each.cardId}`),
  ]);

const CardRow: React.FC<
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

type Change = (key: string, next: (unit: UnitTaken) => UnitTaken) => void;
type ChangeArmy = (next: (army: UnitTaken[]) => UnitTaken[]) => void;

type Step = (by: 1 | -1, holding?: boolean) => void;

const StepPair: React.FC<{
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

const TakenRow: React.FC<{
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

const figure = (price: string | null) =>
  price === null ? (
    <span className="grow" />
  ) : (
    <>
      <span className={LEADER_CLASS} aria-hidden="true" />
      <span className={FIGURE_CLASS}>{price}</span>
    </>
  );

const Labelled: React.FC<{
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

function SectionRows<T>({
  name,
  items,
  level,
  row,
}: {
  name: string;
  items: T[];
  level: number;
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
      {open && items.map((item) => row(item, level + 1))}
    </>
  );
}

const UnitBlock: React.FC<{
  unit: UnitTaken;
  army: UnitTaken[];
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
  price: UnitPrice | undefined;
  prices: ReadonlyMap<string, UnitPrice>;
  saved: number | undefined;
  updated: boolean;
  goneChoices: GoneChoice[];
  onChange: Change;
  onArmy: ChangeArmy;
  commander: string | null;
  onCommander: (key: string | null) => void;
  onRemoveUnit: (key: string) => void;
  onRemoveGone: (row: GoneRow) => void;
  stated?: boolean;
}> = ({
  unit,
  army,
  list,
  catalogues,
  price,
  prices,
  saved,
  updated,
  goneChoices,
  onChange,
  onArmy,
  commander,
  onCommander,
  onRemoveUnit,
  onRemoveGone,
  stated = false,
}): React.JSX.Element => {
  const [open, setOpen] = useState(false);
  const moved = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const optionsRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (open ? headingRef.current : optionsRef.current)?.focus();
  }, [open]);

  const toggle = (next: boolean) => {
    moved.current = true;
    setOpen(next);
  };

  const [naming, setNaming] = useState<string | null>(null);
  const renamed = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const renameRef = useRef<HTMLButtonElement>(null);

  const named = naming === null;

  useEffect(() => {
    if (!renamed.current) return;
    renamed.current = false;
    (named ? renameRef.current : nameRef.current)?.focus();
  }, [named]);

  const pausing = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(pausing.current), []);

  const commitName = (typed: string) => {
    clearTimeout(pausing.current);
    if (withGivenName(unit, typed).givenName === unit.givenName) return;
    onChange(unit.key, (held) => withGivenName(held, typed));
  };

  const rename = (next: string | null) => {
    if (next === null && naming !== null) commitName(naming);
    renamed.current = true;
    setNaming(next);
  };

  const plain = stated ? PLAIN_CLASS : ROW_CLASS;
  const name = shownName(catalogues, army, unit);
  const counts = countLines(catalogues, unit);
  const models = modelsLine(catalogues, unit);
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
  const offering = {
    panel: () => optionPanel(catalogues, unit),
    cards: () => cardOffer(catalogues, list, unit, army),
    vehicle: () => vehicleCardOffer(catalogues, list, unit),
    rides: () => rideOffer(catalogues, list, unit, army),
    mounts: () => mountOffer(catalogues, list, unit, army, prices),
    joins: () => joinOffer(catalogues, list, unit, army),
    command: () => commanderOffer(catalogues, list, unit, army, commander),
  };
  const shown = !stated && open;
  const panel = shown ? offering.panel() : null;
  const offer = shown ? offering.cards() : [];
  const vehicleOffer = shown ? offering.vehicle() : null;
  const rides = shown ? offering.rides() : null;
  const mounts = shown ? offering.mounts() : null;
  const joins = shown ? offering.joins() : null;
  const command = shown ? offering.command() : null;
  const offers = shown
    ? Boolean(
        panel ||
        offer.length > 0 ||
        vehicleOffer ||
        rides ||
        mounts ||
        joins ||
        command,
      )
    : !stated &&
      Boolean(
        hasOptionPanel(catalogues, unit) ||
        offering.cards().length > 0 ||
        offering.vehicle() ||
        offering.rides() ||
        offering.mounts() ||
        offering.joins() ||
        offering.command(),
      );
  const panelGroups = [
    ...(panel?.groups ?? []),
    ...((rides || mounts || joins || command) &&
    !panel?.groups.some((group) => group.key === "special")
      ? [{ key: "special" as const, label: "Special", options: [] }]
      : []),
  ];
  const pairs = shown ? panelPairs(catalogues, list, unit, army) : null;

  const cardRow = (group: OfferedCardGroup, card: OfferedCard, at: number) => {
    const reasonId = `reason-${unit.key}-${group.profileId}-${card.cardId}`;
    const pair = pairs?.cards.get(cardKey(group.profileId, card.cardId));
    return (
      <CardRow
        key={`card-${group.profileId}-${card.cardId}`}
        card={card}
        indent={INDENTS[at]}
        reasonId={reasonId}
        reasons={[card.heldBy.length > 0 && `${reasonId}-held`]}
        pair={
          pair && (
            <StepPair
              line={pair}
              moreReason={
                pair.heldBy.length > 0
                  ? `reason-${unit.key}-${pair.key}`
                  : undefined
              }
              onStep={(by, holding) =>
                onChange(unit.key, (held) =>
                  stepCard(
                    catalogues,
                    list,
                    held,
                    group.profileId,
                    card.cardId,
                    by,
                    holding,
                    army,
                  ),
                )
              }
            />
          )
        }
        onClick={() =>
          onChange(unit.key, (held) =>
            card.taken
              ? removeCard(held, group.profileId, card.cardId)
              : stepCard(
                  catalogues,
                  list,
                  held,
                  group.profileId,
                  card.cardId,
                  1,
                  false,
                  army,
                ),
          )
        }
      >
        {card.heldBy.length > 0 && (
          <Reason id={`${reasonId}-held`}>
            {card.name} is held by <HolderLinks holders={card.heldBy} />.
          </Reason>
        )}
      </CardRow>
    );
  };

  const vehicleRows = (
    of: UnitTaken,
    held = {
      panel: optionPanel(catalogues, of),
      offer: vehicleCardOffer(catalogues, list, of),
      pairs: panelPairs(catalogues, list, of, army),
    },
  ) => {
    const { panel: ofPanel, offer: ofOffer, pairs: ofPairs } = held;
    const vehicleCardRow = (card: OfferedVehicleCard, at: number) => {
      const pair = ofPairs.vehicleCards.get(card.cardId);
      const reasonId = `reason-${of.key}-vehicle-${card.cardId}`;
      return [
        <CardRow
          key={`vehicle-card-${card.cardId}`}
          card={card}
          indent={INDENTS[at]}
          reasonId={reasonId}
          bare={card.locations.length > 0 && !card.taken}
          pair={
            pair && (
              <StepPair
                line={pair}
                onStep={(by, holding) =>
                  onChange(of.key, (held) =>
                    stepVehicleCard(
                      catalogues,
                      list,
                      held,
                      card.cardId,
                      by,
                      holding,
                    ),
                  )
                }
              />
            )
          }
          onClick={() =>
            onChange(of.key, (held) =>
              card.taken
                ? removeVehicleCard(catalogues, held, card.cardId)
                : stepVehicleCard(catalogues, list, held, card.cardId, 1),
            )
          }
        />,
        ...card.locations.map((location) => (
          <li
            key={`vehicle-card-${card.cardId}-location-${location.id}`}
            className={clsx(LINE_CLASS, INDENTS[at + 1])}
          >
            <div className={clsx("min-w-0", !location.open && "opacity-60")}>
              {location.name}
            </div>
            <span className={LEADER_CLASS} aria-hidden="true" />
            <span
              className={clsx(FIGURE_CLASS, !location.open && "opacity-60")}
            >
              {location.price}
            </span>
            <ChipButton
              glyph={location.fitted ? TIMES : "+"}
              label={`${location.fitted ? "Remove" : "Add"} ${card.name}, ${location.name}`}
              disabled={!location.open}
              describedBy={describedBy([
                Boolean(card.why) && !location.open && `${reasonId}-why`,
              ])}
              onClick={() =>
                onChange(of.key, (held) =>
                  fitLocation(catalogues, list, held, card.cardId, location.id),
                )
              }
            />
          </li>
        )),
      ];
    };

    const datafaxParts = (at: number) =>
      (ofPanel?.datafax ?? []).flatMap((part) => [
        ...(part.head === null
          ? []
          : [
              <li
                key={`${part.key}-head`}
                className={clsx(PLAIN_CLASS, INDENTS[at])}
              >
                {part.head}
              </li>,
            ]),
        ...part.rows.flatMap((row) =>
          datafaxRow(row, part.head === null ? at : at + 1),
        ),
      ]);

    const vehicleDecks = (at: number) =>
      (ofOffer?.decks ?? []).map((deck) => (
        <SectionRows
          key={`vehicle-cards-deck-${deck.id}`}
          name={deck.name}
          items={deck.cards}
          level={at}
          row={vehicleCardRow}
        />
      ));

    const broughtRows = (at: number) => [
      ...datafaxParts(at),
      ...(ofOffer
        ? [
            <li
              key="vehicle-cards-head"
              className={clsx(PLAIN_CLASS, INDENTS[at])}
            >
              {ofOffer.label}
            </li>,
            ...vehicleDecks(at + 1),
          ]
        : []),
    ];

    const datafaxRow = (row: OfferedDatafaxRow, at: number) => [
      <li
        key={`datafax-${row.rowId}`}
        className={clsx(LINE_CLASS, INDENTS[at])}
      >
        <div className="min-w-0">{row.name}</div>
        {row.price === null ? (
          <span className="grow" />
        ) : (
          <>
            <span className={LEADER_CLASS} aria-hidden="true" />
            <span className={FIGURE_CLASS}>{row.price}</span>
          </>
        )}
        {row.fixed ? null : row.stepped ? (
          <span className="flex shrink-0 items-baseline gap-x-6">
            <ChipButton
              glyph={MINUS}
              label={`One fewer ${row.name}`}
              disabled={!row.removable}
              onClick={() =>
                onChange(of.key, (held) =>
                  stepDatafax(catalogues, held, row.rowId, -1),
                )
              }
            />
            <ChipButton
              glyph="+"
              label={`One more ${row.name}`}
              disabled={!row.open}
              onClick={() =>
                onChange(of.key, (held) =>
                  stepDatafax(catalogues, held, row.rowId, 1),
                )
              }
            />
          </span>
        ) : (
          <ChipButton
            glyph={row.count > 0 ? TIMES : "+"}
            label={`${row.count > 0 ? "Remove" : "Add"} ${row.name}`}
            disabled={row.count > 0 ? !row.removable : !row.open}
            onClick={() =>
              onChange(of.key, (held) =>
                row.count > 0
                  ? dropDatafax(catalogues, held, row.rowId)
                  : stepDatafax(catalogues, held, row.rowId, 1),
              )
            }
          />
        )}
      </li>,
      ...(row.addition
        ? [
            <li
              key={`datafax-${row.rowId}-addition`}
              className={clsx(LINE_CLASS, INDENTS[at + 1])}
            >
              <div className="min-w-0">{row.addition.label}</div>
              {row.addition.price === null ? (
                <span className="grow" />
              ) : (
                <>
                  <span className={LEADER_CLASS} aria-hidden="true" />
                  <span className={FIGURE_CLASS}>{row.addition.price}</span>
                </>
              )}
              <ChipButton
                glyph={row.addition.taken ? TIMES : "+"}
                label={`${row.addition.taken ? "Remove" : "Add"} ${row.name}, ${row.addition.words}`}
                onClick={() =>
                  onChange(of.key, (held) =>
                    fitDatafax(
                      catalogues,
                      held,
                      row.rowId,
                      row.addition?.taken ? "in_place" : "in_addition",
                    ),
                  )
                }
              />
            </li>,
          ]
        : []),
      ...row.loads.map((load) => (
        <li
          key={`datafax-${row.rowId}-load-${load.id}`}
          className={clsx(LINE_CLASS, INDENTS[at + 1])}
        >
          <div className="min-w-0">{load.name}</div>
          {load.price === null ? (
            <span className="grow" />
          ) : (
            <>
              <span className={LEADER_CLASS} aria-hidden="true" />
              <span className={FIGURE_CLASS}>{load.price}</span>
            </>
          )}
          <ChipButton
            glyph={load.taken ? TIMES : "+"}
            label={`${load.taken ? "Remove" : "Add"} ${row.name} (${load.name})`}
            disabled={load.taken}
            onClick={() =>
              onChange(of.key, (held) =>
                loadDatafax(catalogues, held, row.rowId, load.id),
              )
            }
          />
        </li>
      )),
    ];

    return { datafaxParts, vehicleDecks, broughtRows };
  };
  const own = pairs && vehicleRows(unit, { panel, offer: vehicleOffer, pairs });

  const rideRows = () => {
    const at = rides?.head ? 1 : 0;
    const foot = rides?.onFoot ?? null;
    const footId = `reason-${unit.key}-ride-foot`;
    const lastMount =
      rides?.rides.findLastIndex((ride) => ride.kind === "mount") ?? -1;
    return [
      ...(rides?.head
        ? [
            <li key="rides-head" className={PLAIN_CLASS}>
              {rides.head}
            </li>,
          ]
        : []),
      ...(rides?.rides ?? []).map((ride, index) => {
        const taken = army.find((each) => each.key === ride.rideKey);
        const reasonId = `reason-${unit.key}-ride-${ride.entryId}`;
        const off = !taken && !ride.open;
        return (
          <Fragment key={`ride-${ride.entryId}`}>
            <li className={INDENTS[at]}>
              <div className={LINE_CLASS}>
                <div className={clsx("min-w-0", off && "opacity-60")}>
                  {ride.name}
                  <MagazineMark source={ride.source} />
                </div>
                <span className={LEADER_CLASS} aria-hidden="true" />
                <span className={clsx(FIGURE_CLASS, off && "opacity-60")}>
                  {ride.price}
                </span>
                <ChipButton
                  glyph={taken ? TIMES : "+"}
                  label={`${taken ? "Remove" : "Add"} ${ride.name}`}
                  disabled={off}
                  describedBy={describedBy([
                    Boolean(ride.disabled) && `${reasonId}-why`,
                    Boolean(ride.remark) && `${reasonId}-remark`,
                    Boolean(foot) && off && ride.kind === "mount" && footId,
                  ])}
                  onClick={() =>
                    onArmy((held) =>
                      taken
                        ? dropRide(catalogues, held, taken.key)
                        : takeRide(
                            catalogues,
                            list,
                            held,
                            unit.key,
                            ride.entryId,
                            crypto.randomUUID(),
                          ),
                    )
                  }
                />
              </div>
              {ride.disabled && (
                <Reason id={`${reasonId}-why`}>
                  {ride.disabled.option} is off.
                </Reason>
              )}
              {ride.remark && (
                <Reason id={`${reasonId}-remark`} dimmed={off}>
                  {ride.remark}
                </Reason>
              )}
              {foot && index === lastMount && (
                <Reason id={footId} dimmed>
                  {foot.never ? (
                    <>
                      No mount while leading{" "}
                      <HolderLinks holders={[foot.holder]} />.
                    </>
                  ) : (
                    <>
                      On foot with{" "}
                      {foot.battlePack ? (
                        `the ${foot.battlePack}`
                      ) : (
                        <HolderLinks holders={[foot.holder]} />
                      )}
                      .
                    </>
                  )}
                </Reason>
              )}
            </li>
            {taken && vehicleRows(taken).broughtRows(at + 1)}
          </Fragment>
        );
      }),
    ];
  };

  const joinRows = () =>
    joins
      ? [
          ...(joins.none || joins.head
            ? [
                <li key="joins-head" className={PLAIN_CLASS}>
                  {joins.none ?? joins.head}
                </li>,
              ]
            : []),
          ...joins.rows.flatMap((row) => {
            const part = row.half ? `-${row.half}` : "";
            const reasonId = `reason-${unit.key}-join-${row.unitKey}${part}`;
            const off = !row.open;
            const why = off && row.heldBy;
            const pack = row.half === "a" && (
              <li key={`join-${row.unitKey}`} className={INDENTS[1]}>
                <div className={PLAIN_LINE_CLASS}>
                  <HolderLinks
                    holders={[{ key: row.unitKey, name: row.name }]}
                  />
                </div>
              </li>
            );
            return [
              pack,
              <li
                key={`join-${row.unitKey}${part}`}
                className={
                  row.battlePack
                    ? INDENTS[2]
                    : joins.head
                      ? INDENTS[1]
                      : undefined
                }
              >
                <div className={LINE_CLASS}>
                  <div className={clsx("min-w-0", off && "opacity-60")}>
                    {row.battlePack ? (
                      row.battlePack
                    ) : joins.head ? (
                      <HolderLinks
                        holders={[{ key: row.unitKey, name: row.name }]}
                      />
                    ) : (
                      <>
                        {row.mode === "leads" ? "Leads" : "Joins"}{" "}
                        <HolderLinks holders={[row.holder]} />
                      </>
                    )}
                  </div>
                  <span className="grow" />
                  <ChipButton
                    glyph={row.taken ? TIMES : "+"}
                    label={`${row.taken ? "Leave" : row.mode === "leads" ? "Lead" : "Join"} ${row.name}${row.battlePack ? `, ${row.battlePack.toLowerCase()}` : ""}`}
                    disabled={off}
                    describedBy={describedBy([Boolean(why) && reasonId])}
                    onClick={() =>
                      onArmy((held) =>
                        row.taken
                          ? leaveUnit(held, unit.key)
                          : joinUnit(
                              catalogues,
                              list,
                              held,
                              unit.key,
                              row.unitKey,
                              row.half,
                            ),
                      )
                    }
                  />
                </div>
                {why && (
                  <Reason id={reasonId} dimmed>
                    <JoinedLine held={why} label={null} />
                  </Reason>
                )}
              </li>,
            ];
          }),
        ]
      : [];

  const mountGroupRows = (group: MountGroup, at: number) => {
    const mount = army.find((each) => each.key === group.mountKey);
    if (!mount) {
      return null;
    }
    if (group.apart) {
      return (
        <Fragment key={group.key}>
          {vehicleCardLines(
            catalogues,
            list,
            mount,
            prices.get(mount.key),
          ).taken.map((line) => (
            <li key={line.key} className={INDENTS[at]}>
              <TakenRow
                line={line}
                onStep={(by, holding) =>
                  onChange(mount.key, (held) =>
                    stepVehicleCard(
                      catalogues,
                      list,
                      held,
                      line.cardId,
                      by,
                      holding,
                    ),
                  )
                }
                onRemove={() =>
                  onChange(mount.key, (held) =>
                    removeVehicleCard(catalogues, held, line.cardId),
                  )
                }
              />
            </li>
          ))}
          {vehicleRows(mount).broughtRows(at)}
        </Fragment>
      );
    }
    return (
      <Fragment key={group.key}>
        <li className={clsx(PLAIN_CLASS, INDENTS[at])}>{group.offer?.label}</li>
        {(group.offer?.decks ?? []).map((deck) => (
          <SectionRows
            key={`${group.key}-deck-${deck.id}`}
            name={deck.name}
            items={deck.cards}
            level={at + 1}
            row={(card, level) => (
              <CardRow
                key={`${group.key}-card-${card.cardId}`}
                card={card}
                indent={INDENTS[level]}
                reasonId={`reason-${unit.key}-${group.key}-${card.cardId}`}
                onClick={() =>
                  onArmy((held) =>
                    setMountApart(
                      catalogues,
                      list,
                      held,
                      unit.key,
                      group.mountKey,
                      card.cardId,
                      () => crypto.randomUUID(),
                    ),
                  )
                }
              />
            )}
          />
        ))}
      </Fragment>
    );
  };

  const countedPair = (
    name: string,
    count: number,
    more: boolean,
    rowId: number,
    load: number | null,
  ) => (
    <span className="flex shrink-0 items-baseline gap-x-6">
      {([-1, 1] as const).map((by) => (
        <ChipButton
          key={by}
          glyph={by < 0 ? MINUS : "+"}
          label={`One ${by < 0 ? "fewer" : "more"} ${name}`}
          disabled={by < 0 ? count === 0 : !more}
          hold
          onClick={() =>
            onArmy((held) =>
              stepCountedWeapon(catalogues, held, unit.key, rowId, load, by),
            )
          }
        />
      ))}
    </span>
  );

  const countedRow = (row: CountedRow, at: number) => [
    <li
      key={`counted-${row.rowId}`}
      className={clsx(
        row.free || row.loads.length > 0 ? PLAIN_LINE_CLASS : LINE_CLASS,
        INDENTS[at],
      )}
    >
      <div className="min-w-0">{row.name}</div>
      {figure(row.price)}
      {row.free || row.loads.length > 0
        ? null
        : countedPair(row.name, row.count, row.more, row.rowId, null)}
    </li>,
    ...row.loads.map((load) => (
      <li
        key={`counted-${row.rowId}-load-${load.id}`}
        className={clsx(LINE_CLASS, INDENTS[at + 1])}
      >
        <div className="min-w-0">{load.name}</div>
        {figure(load.price)}
        {countedPair(
          `${row.name} (${load.name})`,
          load.count,
          load.more,
          row.rowId,
          load.id,
        )}
      </li>
    )),
  ];

  const mountHalves = (halves: NonNullable<typeof mounts>["halves"]) =>
    mounts && halves
      ? [
          <li key="mount-option" className={PLAIN_CLASS}>
            {mounts.name}
          </li>,
          ...halves.map((half) => (
            <li
              key={`mount-option-${half.half}`}
              className={clsx(LINE_CLASS, INDENTS[1])}
            >
              <div className="min-w-0">{half.label}</div>
              {figure(half.cost)}
              <ChipButton
                glyph={half.taken ? TIMES : "+"}
                label={`${half.taken ? "Remove" : "Add"} ${mounts.name}, ${half.label.toLowerCase()}`}
                onClick={() =>
                  onArmy((held) =>
                    stepMountHalf(
                      catalogues,
                      list,
                      held,
                      unit.key,
                      half.half,
                      !half.taken,
                      () => crypto.randomUUID(),
                    ),
                  )
                }
              />
            </li>
          )),
        ]
      : null;

  const mountRows = () =>
    mounts
      ? [
          ...(mountHalves(mounts.halves) ?? [
            <li key="mount-option" className={LINE_CLASS}>
              <div className="min-w-0">
                <OptionSentence
                  option={mounts.option}
                  previous={null}
                  members={[mounts.option]}
                  profiles={mounts.profiles}
                  unitId={mounts.unitId}
                  links={false}
                  stop={false}
                />
              </div>
              {figure(mounts.cost)}
              <ChipButton
                glyph={mounts.taken ? TIMES : "+"}
                label={`${mounts.taken ? "Remove" : "Add"} ${mounts.name}`}
                disabled={!mounts.open}
                onClick={() =>
                  onArmy((held) =>
                    mounts.taken
                      ? dropMounts(catalogues, list, held, unit.key)
                      : takeMounts(catalogues, list, held, unit.key, () =>
                          crypto.randomUUID(),
                        ),
                  )
                }
              />
            </li>,
          ]),
          ...mounts.mounts.map((line) => (
            <li
              key={line.key}
              className={clsx(
                line.stepped ? LINE_CLASS : PLAIN_LINE_CLASS,
                INDENTS[1],
              )}
            >
              <div className="min-w-0">{line.label}</div>
              {figure(line.price)}
              {line.stepped && (
                <span className="flex shrink-0 items-baseline gap-x-6">
                  {([-1, 1] as const).map((by) => (
                    <ChipButton
                      key={by}
                      glyph={by < 0 ? MINUS : "+"}
                      label={`One ${by < 0 ? "fewer" : "more"} ${line.name}`}
                      disabled={by < 0 ? !line.fewer : !line.more}
                      hold
                      onClick={() =>
                        onArmy((held) =>
                          stepMount(
                            catalogues,
                            list,
                            held,
                            unit.key,
                            line.entryId,
                            by,
                            () => crypto.randomUUID(),
                          ),
                        )
                      }
                    />
                  ))}
                </span>
              )}
            </li>
          )),
          ...mounts.weapons.flatMap((group) => [
            ...(group.head === null
              ? []
              : [
                  <li
                    key={`${group.key}-head`}
                    className={clsx(PLAIN_CLASS, INDENTS[1])}
                  >
                    {group.head}
                  </li>,
                ]),
            ...group.rows.flatMap((row) =>
              countedRow(row, group.head === null ? 1 : 2),
            ),
          ]),
          ...mounts.groups.map((group) => (
            <SectionRows
              key={group.key}
              name={group.name}
              items={[group]}
              level={1}
              row={mountGroupRows}
            />
          )),
        ]
      : [];

  const countLine = (line: CountLine) => (
    <div key={line.key} className={LINE_CLASS}>
      <span className="min-w-0">{line.label}</span>
      <span className="grow" />
      <span className="flex shrink-0 items-baseline gap-x-6">
        <ChipButton
          glyph={MINUS}
          label={`One fewer ${line.name}`}
          disabled={!line.fewer}
          hold
          onClick={() =>
            onChange(unit.key, (held) =>
              stepCount(catalogues, held, line.key, -1),
            )
          }
        />
        <ChipButton
          glyph="+"
          label={`One more ${line.name}`}
          disabled={!line.more}
          hold
          onClick={() =>
            onChange(unit.key, (held) =>
              stepCount(catalogues, held, line.key, 1),
            )
          }
        />
      </span>
    </div>
  );

  // LB-287
  const commanderRow = () =>
    command && (
      <li key="commander">
        <div className={LINE_CLASS}>
          <div className="min-w-0">Commander</div>
          <span className="grow" />
          <ChipButton
            glyph={command.taken ? TIMES : "+"}
            label={
              command.taken
                ? `Stand ${command.name} down as Commander`
                : `Nominate ${command.name} as Commander`
            }
            onClick={() => onCommander(command.taken ? null : unit.key)}
          />
        </div>
      </li>
    );

  const blockLine = (each: BlockLine) => {
    const target = each.of ?? unit.key;
    if (each.kind === "plain") {
      return <p className={plain}>{each.label}</p>;
    }
    if (each.kind === "joins") {
      return (
        <p className={plain}>
          {each.line.verb}{" "}
          {each.line.battlePack && `the ${each.line.battlePack} of `}
          <HolderLinks holders={[each.line.target]} />
          {each.line.label && ` as the ${each.line.label}`}.
        </p>
      );
    }
    if (each.kind === "joined") {
      return (
        <p className={plain}>
          <JoinedLine held={each.line} label={each.line.label} />
        </p>
      );
    }
    // LB-293
    if (stated) {
      return each.kind === "starting" ? (
        <p className={PLAIN_CLASS}>{each.line.label}</p>
      ) : (
        <div className={PLAIN_LINE_CLASS}>
          <span className="min-w-0">{each.line.label}</span>
          {figure(each.line.price)}
        </div>
      );
    }
    if (each.kind === "starting") {
      const { line } = each;
      const set = line.set;
      if (!set) {
        return <p className={plain}>{line.label}</p>;
      }
      return (
        <div className={LINE_CLASS}>
          <span className="min-w-0">{line.label}</span>
          <span className="grow" />
          {set.single ? (
            <ChipButton
              glyph={TIMES}
              label={`Remove ${set.name}`}
              onClick={() =>
                onChange(target, (held) =>
                  removeSet(catalogues, held, set.profileId, set.alternative),
                )
              }
            />
          ) : (
            <span className="flex shrink-0 items-baseline gap-x-6">
              <ChipButton
                glyph={MINUS}
                label={`One fewer ${set.name}`}
                hold={set.holdFewer}
                onClick={() =>
                  onChange(target, (held) =>
                    stepSet(
                      catalogues,
                      held,
                      set.profileId,
                      set.alternative,
                      -1,
                    ),
                  )
                }
                onHold={() =>
                  onChange(target, (held) =>
                    stepSet(
                      catalogues,
                      held,
                      set.profileId,
                      set.alternative,
                      -1,
                      true,
                    ),
                  )
                }
              />
              <ChipButton
                glyph="+"
                label={`One more ${set.name}`}
                disabled={!set.more}
                hold={set.holdMore}
                onClick={() =>
                  onChange(target, (held) =>
                    stepSet(
                      catalogues,
                      held,
                      set.profileId,
                      set.alternative,
                      1,
                    ),
                  )
                }
                onHold={() =>
                  onChange(target, (held) =>
                    stepSet(
                      catalogues,
                      held,
                      set.profileId,
                      set.alternative,
                      1,
                      true,
                    ),
                  )
                }
              />
            </span>
          )}
        </div>
      );
    }
    if (each.kind === "option") {
      const { line } = each;
      return (
        <TakenRow
          line={line}
          onStep={(by, holding) =>
            onChange(target, (held) =>
              stepOption(catalogues, held, line.optionId, by, holding),
            )
          }
          onRemove={() =>
            onChange(target, (held) =>
              dropOption(catalogues, held, line.optionId),
            )
          }
        />
      );
    }
    if (each.kind === "datafax") {
      const { line } = each;
      return (
        <TakenRow
          line={line}
          onStep={(by, holding) =>
            onChange(target, (held) =>
              line.swapped > 0
                ? stepVehicleCard(
                    catalogues,
                    list,
                    held,
                    VEHICLE_CARD.heavyFlamer,
                    by,
                    holding,
                  )
                : stepDatafax(catalogues, held, line.rowId, by),
            )
          }
          onRemove={() =>
            onChange(target, (held) =>
              line.swapped > 0
                ? stepVehicleCard(
                    catalogues,
                    list,
                    held,
                    VEHICLE_CARD.heavyFlamer,
                    -1,
                  )
                : dropDatafax(catalogues, held, line.rowId),
            )
          }
        />
      );
    }
    if (each.kind === "item") {
      const { line } = each;
      return (
        <TakenRow
          line={line}
          onStep={(by, holding) =>
            onChange(target, (held) =>
              stepItem(catalogues, held, line.slot, by, holding),
            )
          }
          onRemove={() =>
            onChange(target, (held) => removeItem(catalogues, held, line.slot))
          }
        />
      );
    }
    if (each.kind === "vehicleCard") {
      const { line } = each;
      return (
        <TakenRow
          line={line}
          onStep={(by, holding) =>
            onChange(target, (held) =>
              stepVehicleCard(catalogues, list, held, line.cardId, by, holding),
            )
          }
          onRemove={() =>
            onChange(target, (held) =>
              removeVehicleCard(catalogues, held, line.cardId),
            )
          }
        />
      );
    }
    if (each.kind === "mountOption") {
      const { line } = each;
      return (
        <div className={LINE_CLASS}>
          <span className="min-w-0">{line.label}</span>
          {figure(line.price)}
          <ChipButton
            glyph={TIMES}
            label={`Remove ${line.name}`}
            onClick={() =>
              onArmy((held) => dropMounts(catalogues, list, held, unit.key))
            }
          />
        </div>
      );
    }
    if (each.kind === "mountApart") {
      const { line } = each;
      return (
        <div className={stated ? PLAIN_LINE_CLASS : LINE_CLASS}>
          <span className="min-w-0">{line.label}</span>
          {figure(line.price)}
        </div>
      );
    }
    if (each.kind === "ride") {
      const { line } = each;
      return (
        <TakenRow
          line={line}
          onStep={() => undefined}
          onRemove={() =>
            onArmy((held) => dropRide(catalogues, held, line.rideKey))
          }
        />
      );
    }
    const { line } = each;
    return (
      <>
        <TakenRow
          line={line}
          moreReason={
            line.heldBy.length > 0
              ? `reason-${unit.key}-${line.key}`
              : undefined
          }
          onStep={(by, holding) =>
            onChange(target, (held) =>
              stepCard(
                catalogues,
                list,
                held,
                line.profileId,
                line.cardId,
                by,
                holding,
                army,
              ),
            )
          }
          onRemove={() =>
            onChange(target, (held) =>
              removeCard(held, line.profileId, line.cardId),
            )
          }
        />
        {line.heldBy.length > 0 && (
          <Reason id={`reason-${unit.key}-${line.key}`}>
            The other {line.name} is held by{" "}
            <HolderLinks holders={line.heldBy} />.
          </Reason>
        )}
      </>
    );
  };

  return (
    <>
      {unit.givenName !== undefined && (
        <p className={EYEBROW_CLASS}>{defaultName(catalogues, army, unit)}</p>
      )}
      <div className={UNIT_HEAD_CLASS}>
        <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">
          {name}
        </h3>
        <span className={LEADER_CLASS} aria-hidden="true" />
        {saved !== undefined && (
          <span className={FIGURE_CLASS}>was {formatPoints(saved)}</span>
        )}
        <span className={FIGURE_CLASS}>{priceLabel(price)}</span>
      </div>
      {packs
        ? packs.map((line, index) => (
            <p
              key={line}
              className={clsx(
                plain,
                stated && index === packs.length - 1 && "pb-1",
              )}
            >
              {line}
            </p>
          ))
        : models && <p className={clsx(plain, stated && "pb-1")}>{models}</p>}
      {!stated && counts.map(countLine)}
      {updated && <p className={plain}>Updated since the list was saved.</p>}
      {groups.length > 0 && (
        <dl className="flex flex-col gap-1">
          {groups.map((group) =>
            group.lines.map((each, index) => (
              <Labelled
                key={each.key}
                label={group.label}
                repeated={index > 0}
                close={stated}
              >
                {each.indent ? (
                  <div className={INDENTS[each.indent]}>{blockLine(each)}</div>
                ) : (
                  blockLine(each)
                )}
              </Labelled>
            )),
          )}
        </dl>
      )}
      {toMake && <p className={plain}>{toMake}</p>}
      {goneChoices.map((row) => (
        <div key={row.choiceId} className="flex flex-col gap-1">
          <div className={clsx(HEAD_CLASS, "py-2")}>
            <span className="min-w-0">{row.snapshot.name}</span>
            <span className={LEADER_CLASS} aria-hidden="true" />
            <span className={FIGURE_CLASS}>
              {formatPoints(row.snapshot.price)}
            </span>
            {!stated && (
              <ChipButton
                glyph={TIMES}
                label={`Remove ${row.snapshot.name}`}
                onClick={() => onRemoveGone(row)}
              />
            )}
          </div>
          <p className={plain}>{GONE_NOTE}</p>
        </div>
      ))}
      {naming !== null && (
        <div className="flex flex-col gap-2 py-2">
          <label htmlFor={`name-${unit.key}`} className={FIELD_LABEL_CLASS}>
            Name
          </label>
          <input
            ref={nameRef}
            id={`name-${unit.key}`}
            type="text"
            maxLength={GIVEN_NAME_MAX}
            value={naming}
            onChange={(event) => {
              const typed = event.target.value;
              setNaming(typed);
              clearTimeout(pausing.current);
              pausing.current = setTimeout(() => commitName(typed), NAME_PAUSE);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              rename(null);
            }}
            className={FIELD_CLASS}
          />
        </div>
      )}
      {!stated && (
        <div className={FOOT_CLASS}>
          {offers &&
            (open ? (
              <button
                type="button"
                onClick={() => toggle(false)}
                className={TEXT_BUTTON_CLASS}
              >
                Close
              </button>
            ) : (
              <button
                ref={optionsRef}
                type="button"
                aria-label={`Options for ${name}`}
                onClick={() => toggle(true)}
                className={TEXT_BUTTON_CLASS}
              >
                Options
              </button>
            ))}
          {naming === null ? (
            <button
              ref={renameRef}
              type="button"
              aria-label={`Rename ${name}`}
              onClick={() => rename(unit.givenName ?? "")}
              className={TEXT_BUTTON_CLASS}
            >
              Rename
            </button>
          ) : (
            <button
              type="button"
              onClick={() => rename(null)}
              className={TEXT_BUTTON_CLASS}
            >
              Done
            </button>
          )}
          <span className="grow" />
          <button
            type="button"
            aria-label={`Remove ${name}`}
            onClick={() => onRemoveUnit(unit.key)}
            className={TEXT_BUTTON_CLASS}
          >
            Remove
          </button>
        </div>
      )}
      {!stated && offers && open && (
        <div className={PANEL_CLASS}>
          <h4
            ref={headingRef}
            tabIndex={-1}
            className={clsx(FIELD_LABEL_CLASS, "focus:outline-none")}
          >
            Options for {name}
          </h4>
          {panelGroups.map((group) => (
            <div key={group.key} className="flex flex-col gap-1">
              <p className={LABEL_CLASS}>{group.label}</p>
              <ul className="flex flex-col gap-1">
                {group.key === "wargear" &&
                  panel?.sets.flatMap((profile) => [
                    <li
                      key={`sets-${profile.profileId}`}
                      className={PLAIN_CLASS}
                    >
                      {`${profile.name} ${DASH} one of`}
                    </li>,
                    ...profile.sets.map((set) => {
                      const name = `${profile.name} with ${set.label}`;
                      return (
                        <li
                          key={`set-${profile.profileId}-${set.alternative}`}
                          className={clsx(LINE_CLASS, "pl-6")}
                        >
                          <div className="min-w-0">{set.label}</div>
                          <span className="grow" />
                          <ChipButton
                            glyph={set.taken ? TIMES : "+"}
                            label={`${set.taken ? "Remove" : "Add"} ${name}`}
                            disabled={!set.taken && !set.open}
                            onClick={() =>
                              onChange(unit.key, (held) =>
                                set.taken
                                  ? removeSet(
                                      catalogues,
                                      held,
                                      profile.profileId,
                                      set.alternative,
                                    )
                                  : stepSet(
                                      catalogues,
                                      held,
                                      profile.profileId,
                                      set.alternative,
                                      1,
                                    ),
                              )
                            }
                          />
                        </li>
                      );
                    }),
                  ])}
                {group.key === "wargear" &&
                  panel?.boughtBy === null &&
                  own?.datafaxParts(0)}
                {group.options.flatMap((offered) => {
                  const sentence = {
                    option: offered.option,
                    previous: offered.previous,
                    members: offered.members,
                    profiles:
                      offered.character?.profiles ?? panel?.profiles ?? [],
                    unitId: offered.character?.unitId ?? panel?.unitId ?? 0,
                    links: false,
                    stop: false,
                  };
                  const under = offered.choice !== null || offered.run !== null;
                  const level = offered.character ? 1 : 0;
                  const lead =
                    offered.choice === "first" || offered.run === "first"
                      ? [
                          <li
                            key={`lead-${offered.key}`}
                            className={PLAIN_CLASS}
                          >
                            {offered.byName ? (
                              MUST_TAKE_ONE_OF
                            ) : (
                              <OptionSentence
                                {...sentence}
                                part="lead"
                                of={offered.run ? "any" : "one"}
                              />
                            )}
                          </li>,
                        ]
                      : [];
                  const itemRow = (item: OfferedItem, at: number) => (
                    <li
                      key={`${offered.key}-${item.slot.itemId}`}
                      className={clsx(LINE_CLASS, INDENTS[at])}
                    >
                      <div className="flex min-w-0 items-baseline gap-2">
                        <ItemWords
                          item={item.item}
                          links={false}
                          after={
                            under && offered.inPlaceOf
                              ? `, in place of ${offered.inPlaceOf}`
                              : undefined
                          }
                        />
                      </div>
                      {item.price === null ? (
                        <span className="grow" />
                      ) : (
                        <>
                          <span className={LEADER_CLASS} aria-hidden="true" />
                          <span className={FIGURE_CLASS}>{item.price}</span>
                        </>
                      )}
                      {pairs?.items.has(itemKey(item.slot)) ? (
                        <StepPair
                          line={pairs.items.get(itemKey(item.slot))!}
                          onStep={(by, holding) =>
                            onChange(unit.key, (held) =>
                              stepItem(
                                catalogues,
                                held,
                                item.slot,
                                by,
                                holding,
                              ),
                            )
                          }
                        />
                      ) : (
                        <ChipButton
                          glyph={item.taken ? TIMES : "+"}
                          label={`${item.taken ? "Remove" : "Add"} ${item.name}`}
                          disabled={!item.taken && !item.open}
                          onClick={() =>
                            onChange(unit.key, (held) =>
                              item.taken
                                ? removeItem(catalogues, held, item.slot)
                                : takeItem(catalogues, held, item.slot),
                            )
                          }
                        />
                      )}
                    </li>
                  );
                  const startingRow = (weapon: StartingWeapon) => (
                    <li
                      key={`${offered.key}-starting-${weapon.rowId}`}
                      className={clsx(LINE_CLASS, INDENTS[level + 1])}
                    >
                      <div className="min-w-0">{weapon.name}</div>
                      {weapon.paired ? (
                        <>
                          {weapon.paired.price === null ? (
                            <span className="grow" />
                          ) : (
                            <>
                              <span
                                className={LEADER_CLASS}
                                aria-hidden="true"
                              />
                              <span className={FIGURE_CLASS}>
                                {weapon.paired.price}
                              </span>
                            </>
                          )}
                          <span className="flex shrink-0 items-baseline gap-x-6">
                            <ChipButton
                              glyph={MINUS}
                              label={`One fewer ${weapon.name}`}
                              disabled={!weapon.paired.fewer}
                              onClick={() =>
                                onChange(unit.key, (held) =>
                                  stepStarting(
                                    catalogues,
                                    held,
                                    offered.id,
                                    weapon.rowId,
                                    -1,
                                  ),
                                )
                              }
                            />
                            <ChipButton
                              glyph="+"
                              label={`One more ${weapon.name}`}
                              disabled={!weapon.paired.more}
                              onClick={() =>
                                onChange(unit.key, (held) =>
                                  stepStarting(
                                    catalogues,
                                    held,
                                    offered.id,
                                    weapon.rowId,
                                    1,
                                  ),
                                )
                              }
                            />
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="grow" />
                          <ChipButton
                            glyph={weapon.carried ? TIMES : "+"}
                            label={`${weapon.carried ? "Remove" : "Add"} ${weapon.name}`}
                            disabled={!weapon.open}
                            onClick={() =>
                              onChange(unit.key, (held) =>
                                weapon.carried
                                  ? putDownWeapon(
                                      catalogues,
                                      held,
                                      offered.id,
                                      weapon.rowId,
                                    )
                                  : takeBackWeapon(held, weapon.rowId),
                              )
                            }
                          />
                        </>
                      )}
                    </li>
                  );
                  if (offered.halves) {
                    return [
                      <li
                        key={`${offered.key}-head`}
                        className={clsx(PLAIN_CLASS, INDENTS[level])}
                      >
                        {offered.name}
                      </li>,
                      ...offered.halves.map((half) => (
                        <li
                          key={`${offered.key}-${half.half}`}
                          className={clsx(LINE_CLASS, INDENTS[level + 1])}
                        >
                          <div className="min-w-0">{half.label}</div>
                          {figure(half.cost)}
                          <ChipButton
                            glyph={half.taken ? TIMES : "+"}
                            label={`${half.taken ? "Remove" : "Add"} ${offered.name}, ${half.label.toLowerCase()}`}
                            onClick={() =>
                              onChange(unit.key, (held) =>
                                stepHalf(
                                  catalogues,
                                  held,
                                  offered.id,
                                  half.half,
                                  !half.taken,
                                ),
                              )
                            }
                          />
                        </li>
                      )),
                    ];
                  }
                  if (offered.sections.length > 0) {
                    return [
                      ...lead,
                      ...(under
                        ? []
                        : [
                            <li
                              key={offered.key}
                              className={clsx(PLAIN_LINE_CLASS, INDENTS[level])}
                            >
                              <div className="min-w-0">
                                <OptionSentence {...sentence} />
                              </div>
                            </li>,
                          ]),
                      ...offered.starting.map(startingRow),
                      ...(offered.sections.length === 1
                        ? offered.sections[0].items.map((item) =>
                            itemRow(item, level + 1),
                          )
                        : offered.sections.map((section) => (
                            <SectionRows
                              key={`${offered.key}-section-${section.id}`}
                              name={section.name}
                              items={section.items}
                              level={level + 1}
                              row={itemRow}
                            />
                          ))),
                    ];
                  }
                  return [
                    ...lead,
                    <li
                      key={offered.key}
                      className={clsx(LINE_CLASS, under && "pl-6")}
                    >
                      <div className="min-w-0">
                        {offered.byName ? (
                          offered.name
                        ) : (
                          <>
                            <OptionSentence
                              {...sentence}
                              option={
                                under && offered.keeps
                                  ? { ...offered.option, note: null }
                                  : offered.option
                              }
                              part={under ? "rest" : undefined}
                            />
                            {under &&
                              offered.keeps &&
                              `, ${KEPT} ${offered.keeps}`}
                          </>
                        )}
                      </div>
                      {offered.cost === null ? (
                        <span className="grow" />
                      ) : (
                        <>
                          <span className={LEADER_CLASS} aria-hidden="true" />
                          <span className={FIGURE_CLASS}>{offered.cost}</span>
                        </>
                      )}
                      {pairs?.options.has(offered.id) ? (
                        <StepPair
                          line={pairs.options.get(offered.id)!}
                          onStep={(by, holding) =>
                            onChange(unit.key, (held) =>
                              stepOption(
                                catalogues,
                                held,
                                offered.id,
                                by,
                                holding,
                              ),
                            )
                          }
                        />
                      ) : (
                        <ChipButton
                          glyph={offered.taken ? TIMES : "+"}
                          label={
                            offered.splits
                              ? `${offered.taken ? "Rejoin" : "Split"} ${name}`
                              : `${offered.taken ? "Remove" : "Add"} ${offered.name}`
                          }
                          disabled={!offered.taken && !offered.open}
                          onClick={() =>
                            offered.splits
                              ? onArmy((held) =>
                                  splitSquad(
                                    catalogues,
                                    list,
                                    held,
                                    unit.key,
                                    !offered.taken,
                                  ),
                                )
                              : onChange(unit.key, (held) =>
                                  offered.taken
                                    ? dropOption(catalogues, held, offered.id)
                                    : takeOption(catalogues, held, offered.id),
                                )
                          }
                        />
                      )}
                    </li>,
                    ...(offered.id === panel?.boughtBy
                      ? (own?.broughtRows(1) ?? [])
                      : []),
                  ];
                })}
                {group.key === "special" && rideRows()}
                {group.key === "special" && mountRows()}
                {group.key === "special" && joinRows()}
                {group.key === "special" && commanderRow()}
              </ul>
            </div>
          ))}
          {vehicleOffer && (panel?.boughtBy ?? null) === null && (
            <div className="flex flex-col gap-1">
              <p className={LABEL_CLASS}>{vehicleOffer.label}</p>
              <ul className="flex flex-col gap-1">{own?.vehicleDecks(0)}</ul>
            </div>
          )}
          {offer.map((group) => (
            <div
              key={`cards-${group.profileId}`}
              className="flex flex-col gap-1"
            >
              <div className="flex flex-wrap items-baseline gap-x-3">
                <p className={LABEL_CLASS}>{group.label}</p>
                <span className="text-lg">{allowance(group.limit)}</span>
              </div>
              <ul className="flex flex-col gap-1">
                {group.decks.map((deck) => (
                  <SectionRows
                    key={`cards-${group.profileId}-deck-${deck.id}`}
                    name={deck.name}
                    items={deck.cards}
                    level={0}
                    row={(card, at) => cardRow(group, card, at)}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

const Band: React.FC<{
  group: BandGroup;
  warnings: Warning[];
  army: UnitTaken[];
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  was: ReadonlyMap<string, number>;
  updated: ReadonlySet<string>;
  goneChoices: GoneChoice[];
  onAdd: (entryId: number, grade?: number) => void;
  onChange: Change;
  onArmy: ChangeArmy;
  commander: string | null;
  onCommander: (key: string | null) => void;
  onRemoveUnit: (key: string) => void;
  onRemoveGone: (row: GoneRow) => void;
  stated?: boolean;
}> = ({
  group,
  warnings,
  army,
  list,
  catalogues,
  prices,
  was,
  updated,
  goneChoices,
  onAdd,
  onChange,
  onArmy,
  commander,
  onCommander,
  onRemoveUnit,
  onRemoveGone,
  stated = false,
}): React.JSX.Element => {
  const [open, setOpen] = useState(false);
  const moved = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    (open ? headingRef.current : addRef.current)?.focus();
  }, [open]);

  const toggle = (next: boolean) => {
    moved.current = true;
    setOpen(next);
  };

  const blocks = [
    ...group.units.map((unit) => (
      <UnitBlock
        key={unit.key}
        unit={unit}
        army={army}
        list={list}
        catalogues={catalogues}
        price={blockPrice(prices, army, unit)}
        prices={prices}
        saved={was.get(unit.key)}
        updated={updated.has(unit.key)}
        goneChoices={goneChoices.filter((row) => row.unitId === unit.key)}
        onChange={onChange}
        onArmy={onArmy}
        commander={commander}
        onCommander={onCommander}
        onRemoveUnit={onRemoveUnit}
        onRemoveGone={onRemoveGone}
        stated={stated}
      />
    )),
    ...group.gone.map((row) => (
      <>
        <div className={UNIT_HEAD_CLASS}>
          <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">
            {row.snapshot.name}
          </h3>
          <span className={LEADER_CLASS} aria-hidden="true" />
          <span className={FIGURE_CLASS}>
            {formatPoints(row.snapshot.total)}
          </span>
        </div>
        <p className={stated ? PLAIN_CLASS : ROW_CLASS}>{GONE_NOTE}</p>
        {!stated && (
          <div className={FOOT_CLASS}>
            <span className="grow" />
            <button
              type="button"
              onClick={() => onRemoveGone(row)}
              className={TEXT_BUTTON_CLASS}
            >
              Remove
            </button>
          </div>
        )}
      </>
    )),
  ];
  const keys = [
    ...group.units.map((unit) => unit.key),
    ...group.gone.map((row) => row.unitId),
  ];

  return (
    <section className="border-t-4 border-frame">
      <SectionBar as="h2" title={group.name} note={group.note} />
      <BandWarnings warnings={warnings} />
      {blocks.map((block, index) => {
        const live = index < group.units.length;
        return (
          <article
            key={keys[index]}
            id={live ? `unit-${keys[index]}` : undefined}
            tabIndex={live ? -1 : undefined}
            className={clsx(
              BLOCK_CLASS,
              index > 0 && "border-t-4 border-frame",
              live &&
                "outline-none target:outline-solid target:outline-4 target:-outline-offset-4 target:outline-2ed-light-yellow",
            )}
          >
            {block}
          </article>
        );
      })}
      {!stated &&
        group.lines.length > 0 &&
        (open ? (
          <div
            className={clsx(
              "flex flex-col gap-2 px-4 md:px-8 py-4",
              blocks.length > 0 && "border-t-4 border-frame",
            )}
          >
            <div className="flex justify-between items-center gap-4">
              <h3
                ref={headingRef}
                tabIndex={-1}
                className={clsx(FIELD_LABEL_CLASS, "focus:outline-none")}
              >
                Add to {group.name}
              </h3>
              <button
                type="button"
                onClick={() => toggle(false)}
                className={TEXT_BUTTON_CLASS}
              >
                Close
              </button>
            </div>
            <ul className="flex flex-col gap-1">
              {group.lines.flatMap((line) =>
                line.grades
                  ? [
                      <PickerLine
                        key={line.entryId}
                        name={line.name}
                        source={line.source}
                        allowance={line.allowance}
                        disabled={Boolean(line.disabled || line.held)}
                        why={whyOff(line)}
                        held={line.held}
                        reasonId={`reason-${group.key}-${line.entryId}`}
                      />,
                      ...line.grades.map((grade) => (
                        <PickerLine
                          key={`${line.entryId}-${grade.profileId}`}
                          name={grade.name}
                          price={grade.price}
                          indented
                          reasons={lineReasons(
                            `reason-${group.key}-${line.entryId}`,
                            line,
                          )}
                          disabled={Boolean(line.disabled || line.held)}
                          onAdd={() => onAdd(line.entryId, grade.profileId)}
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
                        reasonId={`reason-${group.key}-${line.entryId}`}
                        reasons={lineReasons(
                          `reason-${group.key}-${line.entryId}`,
                          line,
                        )}
                        onAdd={() => onAdd(line.entryId)}
                      />,
                    ],
              )}
            </ul>
          </div>
        ) : (
          <div
            className={clsx(
              "px-4 md:px-8 py-4",
              blocks.length > 0 && "border-t-4 border-frame",
            )}
          >
            <button
              ref={addRef}
              type="button"
              onClick={() => toggle(true)}
              className={SECONDARY_BUTTON_CLASS}
            >
              Add unit
            </button>
          </div>
        ))}
    </section>
  );
};

export const ListEditor: React.FC<{
  list: SavedList;
  savedAt: string;
  units: UnitTaken[];
  gone: GoneRow[];
  updated: string[];
  snapshots: [string, { total: number }][];
  catalogues: [number, Catalogue][];
}> = (props): React.JSX.Element => {
  const router = useRouter();
  const { list } = props;

  const [catalogues] = useState<ReadonlyMap<number, Catalogue>>(
    () => new Map(props.catalogues),
  );
  const [units, setUnits] = useState<UnitTaken[]>(() =>
    props.units.map((unit) => inPanelOrder(catalogues, unit)),
  );
  const [gone, setGone] = useState<GoneRow[]>(props.gone);
  const [nominated, setNominated] = useState<string | null>(
    list.commanderUnitKey,
  );
  const [muted, setMuted] = useState(list.warningsMuted);
  const [updated, setUpdated] = useState<ReadonlySet<string>>(
    () => new Set(props.updated),
  );
  const [snapshots, setSnapshots] = useState<
    ReadonlyMap<string, { total: number }>
  >(() => new Map(props.snapshots));
  const [unsaved, setUnsaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [savedSince, setSavedSince] = useState(false);
  const [loaded] = useState(() => ({
    savedAt: props.savedAt,
    gone: props.gone,
  }));
  const [base, setBase] = useState(props.savedAt);
  const busy = useRef(false);
  const changes = useRef(0);

  useEffect(() => {
    const draft = readDraft(
      draftStorage(),
      list.id,
      loaded.savedAt,
      catalogues,
      loaded.gone,
    );
    if (!draft) return;
    const kept = new Set(draft.gone);
    changes.current += 1;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the draft is browser-only, so it is read after hydration
    setUnits(draft.units);
    setNominated(draft.commander ?? null);
    if (draft.muted !== undefined) setMuted(draft.muted);
    setGone(loaded.gone.filter((row) => kept.has(goneId(row))));
    setUnsaved(true);
  }, [catalogues, list.id, loaded]);

  useEffect(() => {
    if (!unsaved) return;
    writeDraft(draftStorage(), list.id, {
      base,
      units,
      gone: gone.map(goneId),
      commander: nominated,
      muted,
    });
  }, [base, gone, list.id, muted, nominated, units, unsaved]);

  const prices = useMemo(
    () => priceList(catalogues, units),
    [catalogues, units],
  );
  const groups = useMemo(
    () => bandGroups(catalogues, list, units, gone, prices),
    [catalogues, list, prices, units, gone],
  );
  const army = useMemo(() => orderForSaving(groups), [groups]);
  // LB-285
  const commander = useMemo(
    () => reconcileCommander(catalogues, list, army, nominated),
    [army, catalogues, list, nominated],
  );
  if (commander !== nominated) {
    setNominated(commander);
  }
  const warnings = useMemo(
    () => listWarnings(catalogues, list, army, gone, prices),
    [army, catalogues, gone, list, prices],
  );
  const barWarning = muted ? null : warningsLine(warnings);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = barRef.current;
    if (!element) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty(
        "--jump-bar-height",
        `${Math.round(element.getBoundingClientRect().height)}px`,
      );
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    publish();
    return () => {
      observer.disconnect();
      root.style.removeProperty("--jump-bar-height");
    };
  }, []);
  const priceOf = useMemo(
    () => new Map(prices.units.map((price) => [price.unitKey, price])),
    [prices],
  );
  const was = useMemo(
    () =>
      new Map(
        priceNotes(units, prices, snapshots).map((priceNote) => [
          priceNote.unitKey,
          priceNote.was,
        ]),
      ),
    [prices, units, snapshots],
  );
  const goneChoices = useMemo(() => gone.filter(isGoneChoice), [gone]);
  const toSave = somethingToSave(unsaved || pending, was.size, updated.size);
  const viewRef = useRef<HTMLAnchorElement>(null);
  const saved = useRef(false);
  useEffect(() => {
    if (!saved.current || toSave) return;
    saved.current = false;
    viewRef.current?.focus();
  }, [toSave]);

  const changed = () => {
    changes.current += 1;
    setUnsaved(true);
  };

  // LB-276
  const landing = useRef<string | null>(null);
  useEffect(() => {
    const key = landing.current;
    landing.current = null;
    const block = key && document.getElementById(`unit-${key}`);
    if (block) {
      replaceLocation(`#unit-${key}`);
      block.focus({ preventScroll: true });
    }
  }, [units]);

  const add = (entryId: number, grade?: number) => {
    const unit = unitToAdd(
      catalogues,
      list,
      entryId,
      grade,
      crypto.randomUUID(),
      army,
    );
    if (!unit) return;
    landing.current = unit.key;
    setUnits((held) => [...held, unit]);
    changed();
  };

  const change: Change = (key, next) => {
    setUnits((held) =>
      reconcileAffiliations(
        catalogues,
        reconcileRides(
          catalogues,
          list,
          reconcileJoins(
            catalogues,
            list,
            reconcileMounts(
              catalogues,
              list,
              held.map((unit) =>
                unit.key === key
                  ? reconcileVehicleCards(
                      catalogues,
                      reconcileDatafax(
                        catalogues,
                        reconcileCards(catalogues, list, next(unit)),
                      ),
                    )
                  : unit,
              ),
              () => crypto.randomUUID(),
            ),
          ),
        ),
      ),
    );
    changed();
  };

  const changeArmy: ChangeArmy = (next) => {
    setUnits((held) => reconcileAffiliations(catalogues, next(held)));
    changed();
  };

  const nominate = (key: string | null) => {
    setNominated(key);
    changed();
  };

  const mute = () => {
    setMuted((held) => !held);
    changed();
  };

  const removeUnit = (key: string) => {
    setUnits((held) => withoutUnit(held, key));
    setGone((held) => held.filter((row) => row.unitId !== key));
    changed();
  };

  const removeGone = (row: GoneRow) => {
    if (row.choiceId === undefined) {
      const lost = new Set([
        row.unitId,
        ...ridesOf(units, row.unitId).map((ride) => ride.key),
      ]);
      setUnits((held) => withoutUnit(held, row.unitId));
      setGone((held) =>
        held.filter((candidate) => !lost.has(candidate.unitId)),
      );
    } else {
      setGone((held) =>
        held.filter((candidate) => candidate.choiceId !== row.choiceId),
      );
    }
    changed();
  };

  const save = async (over = false) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setNote(null);
    setSavedSince(false);
    const mark = changes.current;
    const document = toSaveDocument(
      { ...list, commanderUnitKey: commander, warningsMuted: muted },
      orderForSaving(groups),
      gone,
      prices,
      catalogues,
      (ref) => choiceName(catalogues, ref),
      {
        at: new Date().toISOString(),
        total: listTotal(prices, gone),
        breaches: warnings.count,
      },
    );
    let savedAt: string;
    try {
      savedAt = await saveList(
        supabaseBrowser,
        document,
        over ? undefined : base,
      );
    } catch (error) {
      busy.current = false;
      setPending(false);
      if (error instanceof SavedSinceError) {
        setSavedSince(true);
      } else {
        setNote("The list could not be saved.");
      }
      return;
    }
    setSnapshots(
      new Map(document.units.map((unit) => [unit.id, unit.snapshot])),
    );
    setUpdated(new Set());
    setBase(savedAt);
    if (changes.current === mark) {
      setUnsaved(false);
      removeDraft(draftStorage(), list.id);
    }
    saved.current = true;
    busy.current = false;
    setPending(false);
    router.refresh();
  };

  const discard = () => {
    setUnits(props.units.map((unit) => inPanelOrder(catalogues, unit)));
    setGone(props.gone);
    setNominated(list.commanderUnitKey);
    setMuted(list.warningsMuted);
    setUnsaved(false);
    setNote(null);
    setSavedSince(false);
    removeDraft(draftStorage(), list.id);
  };

  const reload = () => {
    removeDraft(draftStorage(), list.id);
    window.location.reload();
  };

  return (
    <>
      <div
        ref={barRef}
        aria-busy={pending}
        className="sticky top-0 z-10 bg-background flex flex-wrap items-center gap-x-8 gap-y-4 px-4 md:px-8 py-4 border-b-4 border-frame -mb-1"
      >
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
              unnominated(catalogues, list, army, commander),
              muted ? warnings.count : 0,
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {unsaved && (
            <>
              <p className="text-lg">Unsaved changes.</p>
              <button
                type="button"
                disabled={pending}
                onClick={discard}
                className={TEXT_BUTTON_CLASS}
              >
                Discard changes
              </button>
            </>
          )}
          <button
            type="button"
            disabled={pending}
            onClick={mute}
            className={TEXT_BUTTON_CLASS}
          >
            {muted ? "Show warnings" : "Mute warnings"}
          </button>
          {toSave ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => save()}
              className={PRIMARY_BUTTON_CLASS}
            >
              {pending ? "Saving list" : "Save list"}
            </button>
          ) : (
            <Link
              ref={viewRef}
              href={`/army-list-builder/${list.id}`}
              className={clsx(PRIMARY_BUTTON_CLASS, "inline-flex items-center")}
            >
              View list
            </Link>
          )}
        </div>
        {barWarning && (
          <div className="basis-full">
            <WarningStrip live>
              <p>{barWarning}</p>
            </WarningStrip>
          </div>
        )}
        {note && (
          <div className="basis-full">
            <Note note={note} />
          </div>
        )}
        {savedSince && (
          <div className="basis-full flex flex-wrap items-center gap-x-6 gap-y-2">
            <Note note="The list has been saved elsewhere since it was opened here." />
            <button
              type="button"
              disabled={pending}
              onClick={() => save(true)}
              className={TEXT_BUTTON_CLASS}
            >
              Save anyway
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={reload}
              className={TEXT_BUTTON_CLASS}
            >
              Discard changes and reload
            </button>
          </div>
        )}
      </div>
      {groups.every((group) => group.count === 0) && (
        <div className={SECTION_CLASS}>
          <p className={NOTE_CLASS}>No units.</p>
        </div>
      )}
      {groups.map((group) => (
        <Band
          key={group.key}
          group={group}
          warnings={
            muted || group.bandId === null
              ? []
              : (warnings.bands.get(group.bandId) ?? [])
          }
          army={army}
          list={list}
          catalogues={catalogues}
          prices={priceOf}
          was={was}
          updated={updated}
          goneChoices={goneChoices}
          onAdd={add}
          onChange={change}
          onArmy={changeArmy}
          commander={commander}
          onCommander={nominate}
          onRemoveUnit={removeUnit}
          onRemoveGone={removeGone}
        />
      ))}
    </>
  );
};

const NOTHING = () => undefined;

// LB-122 and its Laters, LB-293
export const ListView: React.FC<
  React.ComponentProps<typeof ListEditor> & {
    listRating: number | null;
    owner?: { shareToken: string | null };
  }
> = (props): React.JSX.Element => {
  const { list, gone } = props;
  const catalogues = useMemo<ReadonlyMap<number, Catalogue>>(
    () => new Map(props.catalogues),
    [props.catalogues],
  );
  const units = useMemo(
    () => props.units.map((unit) => inPanelOrder(catalogues, unit)),
    [catalogues, props.units],
  );
  const prices = useMemo(
    () => priceList(catalogues, units),
    [catalogues, units],
  );
  const groups = useMemo(
    () => bandGroups(catalogues, list, units, gone, prices),
    [catalogues, list, prices, units, gone],
  );
  const army = useMemo(() => orderForSaving(groups), [groups]);
  const commander = useMemo(
    () => reconcileCommander(catalogues, list, army, list.commanderUnitKey),
    [army, catalogues, list],
  );
  const warnings = useMemo(
    () => listWarnings(catalogues, list, army, gone, prices),
    [army, catalogues, gone, list, prices],
  );
  const priceOf = useMemo(
    () => new Map(prices.units.map((price) => [price.unitKey, price])),
    [prices],
  );
  const was = useMemo(
    () =>
      new Map(
        priceNotes(units, prices, new Map(props.snapshots)).map((priceNote) => [
          priceNote.unitKey,
          priceNote.was,
        ]),
      ),
    [prices, units, props.snapshots],
  );
  const updated = useMemo(() => new Set(props.updated), [props.updated]);
  const goneChoices = useMemo(() => gone.filter(isGoneChoice), [gone]);
  const muted = list.warningsMuted;
  const barWarning = muted ? null : warningsLine(warnings);
  const rating =
    commanderRating(catalogues, army, commander) ?? props.listRating;
  const sharing = useSharing(list.id, props.owner?.shareToken ?? null);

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
              unnominated(catalogues, list, army, commander),
              muted ? warnings.count : 0,
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {rating !== null && (
            <div className="flex items-baseline gap-3">
              <Link
                href="/rules/how-to-play#Default_Strategy_Ratings"
                className={clsx(LABEL_CLASS, "underline underline-offset-4")}
              >
                Strategy Rating
              </Link>
              <span>{rating}</span>
            </div>
          )}
          {props.owner && (
            <>
              <Link
                href={`/army-list-builder/${list.id}/edit`}
                className="inline-flex items-center min-h-11 underline underline-offset-4"
              >
                Edit
              </Link>
              {sharing.control}
            </>
          )}
        </div>
        {barWarning && (
          <div className="basis-full">
            <WarningStrip>
              <p>{barWarning}</p>
            </WarningStrip>
          </div>
        )}
        {props.owner && sharing.panel}
      </div>
      {groups.every((group) => group.count === 0) && (
        <div className={SECTION_CLASS}>
          <p className={NOTE_CLASS}>No units.</p>
        </div>
      )}
      {statedBands(groups, warnings, muted).map((group) => (
        <Band
          key={group.key}
          group={group}
          warnings={
            muted || group.bandId === null
              ? []
              : (warnings.bands.get(group.bandId) ?? [])
          }
          army={army}
          list={list}
          catalogues={catalogues}
          prices={priceOf}
          was={was}
          updated={updated}
          goneChoices={goneChoices}
          onAdd={NOTHING}
          onChange={NOTHING}
          onArmy={NOTHING}
          commander={commander}
          onCommander={NOTHING}
          onRemoveUnit={NOTHING}
          onRemoveGone={NOTHING}
          stated
        />
      ))}
    </>
  );
};
