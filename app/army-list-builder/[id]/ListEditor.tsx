"use client";

import { AlliesPicker } from "./AlliesPicker";
import { Landed } from "./BlockLink";
import {
  type Change,
  type ChangeArmy,
  LINE_CLASS,
  PickerLines,
  ROW_CLASS,
  Reason,
  TakenRow,
} from "./EditorParts";
import {
  BandWarnings,
  BlockFrame,
  CommanderName,
  FixedLine,
  changedNote,
  goneNote,
  GoneChoiceLine,
  HolderLinks,
  INDENTS,
  LABEL_CLASS,
  Labelled,
  ListHead,
  SECTION_CLASS,
  UnitHead,
  figure,
  isFixedLine,
} from "./ListParts";
import { UnitOptions } from "./UnitOptions";
import { readCatalogue } from "./read-catalogue";
import { ListFields } from "@/app/army-list-builder/ListFields";
import { ModeChoice } from "@/app/army-list-builder/ModeChoice";
import { ChipButton, MINUS } from "@/components/ChipButton";
import {
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  NOTE_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
  WarningStrip,
} from "@/components/Controls";
import { replaceLocation } from "@/components/RouterHistory";
import { SectionBar } from "@/components/SectionBar";
import { EYEBROW_CLASS } from "@/components/TitleBand";
import type { AllyChooser, OpenedList } from "@/lib/ally-lists";
import type { Catalogue } from "@/lib/catalogue";
import {
  draftLists,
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
  type GoneChoice,
  type ListDetails,
  type ListSource,
  SUPPORT_BAND,
  type TypedDetails,
  bandGroups,
  blockGroups,
  commanderOffer,
  cardOffer,
  choiceName,
  countLines,
  dropDatafax,
  dropOption,
  hasOptionPanel,
  inPanelOrder,
  isGoneChoice,
  listChoicesToMake,
  listDetails,
  listTotal,
  lootLines,
  modelsLine,
  battlePackLines,
  removeSet,
  orderForSaving,
  priceLabel,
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
  joinOffer,
  reconcileJoins,
  withoutUnit,
  reconcileDatafax,
  reconcileVehicleCards,
  removeCard,
  removeItem,
  removeVehicleCard,
  stepCard,
  stepSet,
  stepCount,
  stepDatafax,
  stepItem,
  stepOption,
  stepVehicleCard,
  summaryLine,
  commanderLine,
  toMakeLine,
  eyebrowLine,
  GIVEN_NAME_MAX,
  shownName,
  armyListName,
  offersMute,
  somethingToSave,
  holdsLoot,
  withGivenName,
  withListDetails,
  unitToAdd,
  vehicleCardOffer,
} from "@/lib/list-editor";
import { type Warning, listWarnings, warningsLine } from "@/lib/list-warnings";
import { TIMES } from "@/lib/option-scope";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, VEHICLE_CARD, priceList } from "@/lib/pricing";
import {
  type GoneRow,
  type SavedList,
  SavedSinceError,
  muteWarnings,
  priceNotes,
  saveList,
  toSaveDocument,
} from "@/lib/saved-list";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { type UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const FOOT_CLASS = "flex items-baseline gap-x-3";
const NAME_PAUSE = 200;

const UnitBlock: React.FC<{
  unit: UnitTaken;
  army: UnitTaken[];
  list: SavedList;
  looted: OpenedList[];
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
}> = ({
  unit,
  army,
  list,
  looted,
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

  const name = shownName(catalogues, army, unit);
  const eyebrow = eyebrowLine(catalogues, list, looted, army, unit);
  const counts = countLines(catalogues, unit);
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
  const offers = Boolean(
    hasOptionPanel(catalogues, unit) ||
    cardOffer(catalogues, list, unit, army).length > 0 ||
    vehicleCardOffer(catalogues, list, unit) ||
    rideOffer(catalogues, list, unit, army) ||
    mountOffer(catalogues, list, unit, army, prices) ||
    joinOffer(catalogues, list, unit, army) ||
    commanderOffer(catalogues, list, unit, army, commander),
  );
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

  const blockLine = (each: BlockLine) => {
    const target = each.of ?? unit.key;
    if (isFixedLine(each)) {
      return <FixedLine each={each} className={ROW_CLASS} />;
    }
    if (each.kind === "starting") {
      const { line } = each;
      const set = line.set;
      if (!set) {
        return <p className={ROW_CLASS}>{line.label}</p>;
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
        <div className={LINE_CLASS}>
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
      {eyebrow !== null && <p className={EYEBROW_CLASS}>{eyebrow}</p>}
      <UnitHead
        name={name}
        was={saved === undefined ? undefined : formatPoints(saved)}
        price={priceLabel(price)}
      />
      {packs
        ? packs.map((line) => (
            <p key={line} className={ROW_CLASS}>
              {line}
            </p>
          ))
        : models && <p className={ROW_CLASS}>{models}</p>}
      {counts.map(countLine)}
      {updated && (
        <p className={ROW_CLASS}>
          {changedNote(armyListName(catalogues, list, unit.listId), name)}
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
                close={false}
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
      {toMake && <p className={ROW_CLASS}>{toMake}</p>}
      {goneChoices.map((row) => (
        <GoneChoiceLine
          key={row.choiceId}
          name={row.snapshot.name}
          price={formatPoints(row.snapshot.price)}
          armyList={armyListName(catalogues, list, unit.listId)}
          className={ROW_CLASS}
        >
          <ChipButton
            glyph={TIMES}
            label={`Remove ${row.snapshot.name}`}
            onClick={() => onRemoveGone(row)}
          />
        </GoneChoiceLine>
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
      {offers && open && (
        <UnitOptions
          unit={unit}
          army={army}
          list={list}
          catalogues={catalogues}
          prices={prices}
          commander={commander}
          name={name}
          headingRef={headingRef}
          onChange={onChange}
          onArmy={onArmy}
          onCommander={onCommander}
        />
      )}
    </>
  );
};

// LB-309 · Later, LB-309 · Later (3), LB-315
const LootLines: React.FC<{
  looted: OpenedList[];
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
  army: UnitTaken[];
  reasonPrefix: string;
  onHold: (listId: number) => Promise<boolean>;
  onAdd: (entryId: number, grade?: number, from?: ListSource) => void;
}> = ({
  looted,
  list,
  catalogues,
  army,
  reasonPrefix,
  onHold,
  onAdd,
}): React.JSX.Element => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all(looted.map(({ listId }) => onHold(listId))).then((read) => {
      if (live && !read.every(Boolean)) setFailed(true);
    });
    return () => {
      live = false;
    };
  }, [looted, onHold]);

  return (
    <>
      <h4 className={clsx(LABEL_CLASS, "pt-2")}>
        Looted vehicles and support weapons
      </h4>
      <p className={ROW_CLASS}>
        Each is crewed by Orks and carries no Targeter.
      </p>
      {failed ? (
        <Note note="The army list could not be read." />
      ) : looted.every(({ listId }) => catalogues.has(listId)) ? (
        <ul className="flex flex-col gap-1">
          <PickerLines
            lines={lootLines(catalogues, list, looted, army)}
            reasonPrefix={reasonPrefix}
            onAdd={onAdd}
          />
        </ul>
      ) : (
        <p role="status" className={ROW_CLASS}>
          Reading army list
        </p>
      )}
    </>
  );
};

const Band: React.FC<{
  group: BandGroup;
  warnings: Warning[];
  army: UnitTaken[];
  list: SavedList;
  looted: OpenedList[];
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  was: ReadonlyMap<string, number>;
  updated: ReadonlySet<string>;
  goneChoices: GoneChoice[];
  onAdd: (entryId: number, grade?: number, from?: ListSource) => void;
  onChange: Change;
  onArmy: ChangeArmy;
  commander: string | null;
  onCommander: (key: string | null) => void;
  onRemoveUnit: (key: string) => void;
  onRemoveGone: (row: GoneRow) => void;
  unframed: boolean;
  picker?: React.ReactNode;
  loot?: React.ReactNode;
}> = ({
  group,
  warnings,
  army,
  list,
  looted,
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
  unframed,
  picker,
  loot,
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

  const unitBlock = (unit: UnitTaken) => (
    <UnitBlock
      unit={unit}
      army={army}
      list={list}
      looted={looted}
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
    />
  );
  const goneBlock = (row: BandGroup["gone"][number]) => (
    <>
      <UnitHead
        name={row.snapshot.name}
        price={formatPoints(row.snapshot.total)}
      />
      <p className={ROW_CLASS}>
        {goneNote(
          armyListName(catalogues, list, row.row.army_list_id),
          row.snapshot.name,
        )}
      </p>
      <div className={FOOT_CLASS}>
        <span className="grow" />
        <button
          type="button"
          aria-label={`Remove ${row.snapshot.name}`}
          onClick={() => onRemoveGone(row)}
          className={TEXT_BUTTON_CLASS}
        >
          Remove
        </button>
      </div>
    </>
  );
  const blocks = group.units.length + group.gone.length;

  return (
    <section className="border-t-4 border-frame">
      <SectionBar as="h2" title={group.name} note={group.note} />
      <BandWarnings warnings={warnings} />
      {(group.key === "allies" ? group.lists : [group]).map((held, at) => (
        <Fragment key={"listId" in held ? held.listId : held.key}>
          {"listId" in held && (
            <ListHead name={held.name} note={held.note} first={at === 0} />
          )}
          {held.units.map((unit, index) => (
            <BlockFrame
              key={unit.key}
              unitKey={unit.key}
              first={index === 0}
              unframed={unframed}
            >
              {unitBlock(unit)}
            </BlockFrame>
          ))}
          {held.gone.map((row, index) => (
            <BlockFrame
              key={row.unitId}
              unitKey={null}
              first={held.units.length + index === 0}
            >
              {goneBlock(row)}
            </BlockFrame>
          ))}
        </Fragment>
      ))}
      {(group.lines.length > 0 || picker || loot) &&
        (open ? (
          <div
            className={clsx(
              "flex flex-col gap-2 px-4 md:px-8 py-4",
              blocks > 0 && "border-t-4 border-frame",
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
            {picker ?? (
              <>
                {group.lines.length > 0 && (
                  <ul className="flex flex-col gap-1">
                    <PickerLines
                      lines={group.lines}
                      reasonPrefix={`reason-${group.key}`}
                      onAdd={onAdd}
                    />
                  </ul>
                )}
                {loot}
              </>
            )}
          </div>
        ) : (
          <div
            className={clsx(
              "px-4 md:px-8 py-4",
              blocks > 0 && "border-t-4 border-frame",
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

// LB-302
const DetailsSection: React.FC<{
  details: ListDetails;
  strictOffered: boolean;
  armyList: string;
  headingRef: React.Ref<HTMLHeadingElement>;
  onApply: (typed: TypedDetails) => void;
  onClose: () => void;
}> = ({
  details,
  strictOffered,
  armyList,
  headingRef,
  onApply,
  onClose,
}): React.JSX.Element => {
  const [name, setName] = useState(details.name);
  const [points, setPoints] = useState(String(details.pointsLimit));

  return (
    <div className="flex flex-col gap-2 px-4 md:px-8 py-4 mt-1 border-b-4 border-frame -mb-1">
      <div className="flex justify-between items-center gap-4">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className={clsx(FIELD_LABEL_CLASS, "focus:outline-none")}
        >
          List details
        </h3>
        <button type="button" onClick={onClose} className={TEXT_BUTTON_CLASS}>
          Close
        </button>
      </div>
      <div className="flex flex-col items-start gap-6">
        <ListFields
          name={name}
          points={points}
          whiteDwarf={details.includeWhiteDwarf}
          citadelJournal={details.includeCitadelJournal}
          onName={(typed) => {
            setName(typed);
            onApply({ name: typed });
          }}
          onPoints={(typed) => {
            setPoints(typed);
            onApply({ pointsLimit: typed });
          }}
          onWhiteDwarf={(include) => onApply({ includeWhiteDwarf: include })}
          onCitadelJournal={(include) =>
            onApply({ includeCitadelJournal: include })
          }
        />
        <ModeChoice
          mode={details.mode}
          strictOffered={strictOffered}
          armyList={armyList}
          onPick={(mode) => onApply({ mode })}
        />
      </div>
    </div>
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
  allies: AllyChooser;
  allyOrder: number[];
  looted: OpenedList[];
  redirects: number;
}> = (props): React.JSX.Element => {
  const router = useRouter();

  const [details, setDetails] = useState<ListDetails>(() =>
    listDetails(props.list),
  );
  const list = useMemo(
    () => ({ ...props.list, ...details }),
    [props.list, details],
  );
  const [catalogues, setCatalogues] = useState<ReadonlyMap<number, Catalogue>>(
    () => new Map(props.catalogues),
  );
  const known = useRef(catalogues);
  const reading = useRef(new Map<number, Promise<boolean>>());
  const { redirects } = props;
  // LB-315
  const hold = useCallback(
    (listId: number): Promise<boolean> => {
      if (known.current.has(listId)) return Promise.resolve(true);
      const running = reading.current.get(listId);
      if (running) return running;
      const next = readCatalogue(listId, redirects)
        .then(
          (catalogue) => {
            if (!catalogue) return false;
            known.current = new Map(known.current).set(listId, catalogue);
            setCatalogues(known.current);
            return true;
          },
          () => false,
        )
        .finally(() => reading.current.delete(listId));
      reading.current.set(listId, next);
      return next;
    },
    [redirects],
  );
  const [units, setUnits] = useState<UnitTaken[]>(() =>
    props.units.map((unit) => inPanelOrder(catalogues, unit)),
  );
  const [gone, setGone] = useState<GoneRow[]>(props.gone);
  const [nominated, setNominated] = useState<string | null>(
    list.commanderUnitKey,
  );
  const [mutedHeld, setMuted] = useState(list.warningsMuted);
  const [savedMode, setSavedMode] = useState(props.list.mode);
  // LB-319
  const muted = details.mode !== "strict" && mutedHeld;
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
    list: props.list,
    looted: props.looted,
  }));
  const [base, setBase] = useState(props.savedAt);
  const busy = useRef(false);
  const changes = useRef(0);
  const [muting, setMuting] = useState(false);
  const mutingNow = useRef(false);
  const muteRef = useRef<HTMLButtonElement>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [resets, setResets] = useState(0);
  const detailsMoved = useRef(false);
  const detailsHeadRef = useRef<HTMLHeadingElement>(null);
  const detailsRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!detailsMoved.current) return;
    detailsMoved.current = false;
    (detailsOpen ? detailsHeadRef.current : detailsRef.current)?.focus();
  }, [detailsOpen]);

  const toggleDetails = (next: boolean) => {
    detailsMoved.current = true;
    setDetailsOpen(next);
  };

  useEffect(() => {
    const storage = draftStorage();
    const apply = () => {
      const draft = readDraft(
        storage,
        list.id,
        loaded.savedAt,
        known.current,
        loaded.gone,
      );
      if (!draft) return;
      const kept = new Set(draft.gone);
      changes.current += 1;
      setUnits(draft.units);
      setNominated(draft.commander ?? null);
      setDetails((typed) => ({
        name: draft.name ?? typed.name,
        pointsLimit: draft.pointsLimit ?? typed.pointsLimit,
        includeWhiteDwarf: draft.includeWhiteDwarf ?? typed.includeWhiteDwarf,
        includeCitadelJournal:
          draft.includeCitadelJournal ?? typed.includeCitadelJournal,
        mode: draft.mode ?? typed.mode,
      }));
      setGone(loaded.gone.filter((row) => kept.has(goneId(row))));
      setUnsaved(true);
    };
    // LB-309 · Later (2)
    const wanted = draftLists(storage, list.id, (drafted) =>
      holdsLoot(known.current, loaded.list, drafted)
        ? loaded.looted.map((opened) => opened.listId)
        : [],
    ).filter((listId) => !known.current.has(listId));
    if (wanted.length === 0) {
      apply();
      return;
    }
    let live = true;
    Promise.all(wanted.map(hold)).then((read) => {
      if (!live) return;
      if (read.every(Boolean)) {
        apply();
      } else {
        setNote("The army list could not be read.");
      }
    });
    return () => {
      live = false;
    };
  }, [hold, list.id, loaded]);

  useEffect(() => {
    if (!unsaved) return;
    writeDraft(draftStorage(), list.id, {
      base,
      units,
      gone: gone.map(goneId),
      commander: nominated,
      ...details,
    });
  }, [base, details, gone, list.id, nominated, units, unsaved]);

  const prices = useMemo(
    () => priceList(catalogues, units),
    [catalogues, units],
  );
  const offersAllies =
    props.allies.named.length + props.allies.other.length > 0;
  const groups = useMemo(
    () =>
      bandGroups(
        catalogues,
        list,
        units,
        gone,
        prices,
        offersAllies,
        props.allyOrder,
      ),
    [catalogues, list, prices, units, gone, offersAllies, props.allyOrder],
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
  // LB-287 · Later (2)
  const commanding = useMemo(
    () => commanderLine(catalogues, list, army, commander),
    [army, catalogues, commander, list],
  );
  const warnings = useMemo(
    () =>
      listWarnings(
        catalogues,
        { ...list, commanderUnitKey: commander },
        army,
        gone,
        prices,
      ),
    [army, catalogues, commander, gone, list, prices],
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

  // LB-276 · Later
  const [unframed, setUnframed] = useState(false);
  const landed = useCallback(() => setUnframed(false), []);
  useEffect(() => {
    const clear = (event: Event) => {
      const framed = document.querySelector("article:target");
      if (
        framed &&
        !(event.target instanceof Node && framed.contains(event.target))
      ) {
        setUnframed(true);
      }
    };
    document.addEventListener("click", clear, true);
    document.addEventListener("focusin", clear, true);
    return () => {
      document.removeEventListener("click", clear, true);
      document.removeEventListener("focusin", clear, true);
    };
  }, []);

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

  const add = (entryId: number, grade?: number, from?: ListSource) => {
    const unit = unitToAdd(
      catalogues,
      list,
      entryId,
      grade,
      crypto.randomUUID(),
      army,
      from,
    );
    if (!unit) return;
    landing.current = unit.key;
    setUnframed(false);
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

  const applyDetails = (typed: TypedDetails) => {
    const next = withListDetails(details, typed);
    if (next === details) return;
    setDetails(next);
    changed();
  };

  // LB-291
  const mute = async () => {
    if (mutingNow.current) return;
    mutingNow.current = true;
    const next = !muted;
    const held = document.activeElement === muteRef.current;
    setMuting(true);
    setNote(null);
    try {
      await muteWarnings(supabaseBrowser, list.id, next);
      setMuted(next);
      router.refresh();
    } catch {
      setNote(
        next
          ? "The warnings could not be muted."
          : "The warnings could not be shown.",
      );
    }
    mutingNow.current = false;
    setMuting(false);
    if (held) requestAnimationFrame(() => muteRef.current?.focus());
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
      { ...list, commanderUnitKey: commander },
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
    setSavedMode(document.mode);
    if (document.mode === "strict") setMuted(false);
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
    setDetails(listDetails(props.list));
    setResets((held) => held + 1);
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
    <Landed value={landed}>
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
              muted ? warnings.count : 0,
            )}
          </p>
          {commanding && (
            <p className="flex flex-wrap items-baseline gap-x-3 text-lg">
              <span className={LABEL_CLASS}>Commander</span>
              <CommanderName holder={commanding.holder} />
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {unsaved && (
            <>
              <p className="text-lg">Unsaved changes</p>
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
          {!detailsOpen && (
            <button
              ref={detailsRef}
              type="button"
              onClick={() => toggleDetails(true)}
              className={TEXT_BUTTON_CLASS}
            >
              List details
            </button>
          )}
          {offersMute(savedMode, details.mode) && (
            <button
              ref={muteRef}
              type="button"
              disabled={pending || muting}
              onClick={mute}
              className={TEXT_BUTTON_CLASS}
            >
              {muted ? "Show warnings" : "Mute warnings"}
            </button>
          )}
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
            <Note note="The list has a newer version. Saving here replaces it." />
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
              Open the newer version
            </button>
          </div>
        )}
      </div>
      {detailsOpen && (
        <DetailsSection
          key={resets}
          details={details}
          strictOffered={
            catalogues.get(list.armyListId)?.list.strict_ready === true
          }
          armyList={armyListName(catalogues, list, list.armyListId)}
          headingRef={detailsHeadRef}
          onApply={applyDetails}
          onClose={() => toggleDetails(false)}
        />
      )}
      {groups.every((group) => group.count === 0) && (
        <div className={SECTION_CLASS}>
          <p className={NOTE_CLASS}>The list has no units.</p>
        </div>
      )}
      {groups.map((group) => (
        <Band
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
          onAdd={add}
          onChange={change}
          onArmy={changeArmy}
          commander={commander}
          onCommander={nominate}
          onRemoveUnit={removeUnit}
          onRemoveGone={removeGone}
          unframed={unframed}
          loot={
            group.bandId !== null &&
            group.name === SUPPORT_BAND &&
            props.looted.length > 0 ? (
              <LootLines
                looted={props.looted}
                list={list}
                catalogues={catalogues}
                army={army}
                reasonPrefix={`reason-${group.key}-loot`}
                onHold={hold}
                onAdd={add}
              />
            ) : undefined
          }
          picker={
            group.key === "allies" && offersAllies ? (
              <AlliesPicker
                chooser={props.allies}
                host={armyListName(catalogues, list, list.armyListId)}
                list={list}
                catalogues={catalogues}
                army={army}
                onHold={hold}
                onAdd={add}
              />
            ) : undefined
          }
        />
      ))}
    </Landed>
  );
};
