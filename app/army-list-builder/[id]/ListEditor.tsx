"use client";

import { ChipButton, MINUS } from "@/components/Chip";
import {
  FIELD_CLASS,
  FIELD_LABEL_CLASS,
  NOTE_CLASS,
  Note,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
  TEXT_BUTTON_CLASS,
} from "@/components/Controls";
import { MagazineMark } from "@/components/Heading";
import { OptionSentence, TIMES } from "@/components/OptionSentence";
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
  type CountField,
  type GoneChoice,
  MUST_TAKE_ONE_OF,
  type OfferedLine,
  bandGroups,
  choiceName,
  countFields,
  inPanelOrder,
  isGoneChoice,
  listChoicesToMake,
  modelsLine,
  optionPanel,
  orderForSaving,
  priceLabel,
  reconcileOptions,
  removeOption,
  stepOption,
  summaryLine,
  takeOption,
  takenLines,
  toMakeLine,
  unitName,
  unitToAdd,
  withCount,
} from "@/lib/list-editor";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, type UnitTaken, priceList } from "@/lib/pricing";
import {
  type GoneRow,
  type SavedList,
  priceNotes,
  saveList,
  toSaveDocument,
} from "@/lib/saved-list";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const BLOCK_CLASS = "flex flex-col gap-1 px-4 md:px-8 py-4";
const HEAD_CLASS = "flex flex-wrap items-baseline gap-x-3 text-lg";
const LEADER_CLASS =
  "grow shrink-0 basis-8 border-b-2 border-dotted border-leader-ink";
const FIGURE_CLASS = "shrink-0 whitespace-nowrap";
const LINE_CLASS = "flex items-baseline gap-x-3 min-h-11 text-lg";
const GONE_NOTE = "No longer in the army list.";

const whyOff = (line: OfferedLine) =>
  line.disabled && `${line.disabled.option} is off.`;

const CountInput: React.FC<{
  id: string;
  field: Pick<CountField, "label" | "min" | "max" | "value">;
  onCount: (value: number) => void;
}> = ({ id, field, onCount }): React.JSX.Element => {
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className={FIELD_LABEL_CLASS}>
        {field.label}
      </label>
      <div className="w-24">
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={field.min}
          max={field.max ?? undefined}
          step={1}
          value={draft ?? field.value}
          onChange={(event) => {
            setDraft(event.target.value);
            if (event.target.value.trim() !== "") {
              const value = Number(event.target.value);
              if (Number.isFinite(value)) onCount(value);
            }
          }}
          onBlur={() => setDraft(null)}
          className={FIELD_CLASS}
        />
      </div>
    </div>
  );
};

const PickerLine: React.FC<{
  name: string;
  source?: string | null;
  allowance?: string | null;
  price?: string;
  indented?: boolean;
  disabled?: boolean;
  why?: string;
  onAdd?: () => void;
}> = ({
  name,
  source,
  allowance,
  price,
  indented,
  disabled,
  why,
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
          onClick={onAdd}
        />
      )}
    </div>
    {why && <p className="text-lg">{why}</p>}
  </li>
);

type Change = (key: string, next: (unit: UnitTaken) => UnitTaken) => void;

const UnitBlock: React.FC<{
  unit: UnitTaken;
  catalogues: ReadonlyMap<number, Catalogue>;
  price: UnitPrice | undefined;
  saved: number | undefined;
  updated: boolean;
  goneChoices: GoneChoice[];
  onCount: (unit: UnitTaken, field: CountField, value: number) => void;
  onChange: Change;
  onRemoveUnit: (key: string) => void;
  onRemoveGone: (row: GoneRow) => void;
}> = ({
  unit,
  catalogues,
  price,
  saved,
  updated,
  goneChoices,
  onCount,
  onChange,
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

  const name = unitName(catalogues, unit);
  const fields = countFields(catalogues, unit);
  const models = modelsLine(catalogues, unit);
  const toMake = toMakeLine(catalogues, unit);
  const panel = optionPanel(catalogues, unit);

  return (
    <>
      <div className={HEAD_CLASS}>
        <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">
          {name}
        </h3>
        <span className={LEADER_CLASS} aria-hidden="true" />
        {saved !== undefined && (
          <span className={FIGURE_CLASS}>was {formatPoints(saved)}</span>
        )}
        <span className={FIGURE_CLASS}>{priceLabel(price)}</span>
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={() => onRemoveUnit(unit.key)}
          className={TEXT_BUTTON_CLASS}
        >
          Remove
        </button>
      </div>
      {models && <p className="text-lg">{models}</p>}
      {updated && <p className="text-lg">Updated since the list was saved.</p>}
      {takenLines(catalogues, unit, price).map((line) => (
        <div key={line.optionId} className={LINE_CLASS}>
          <span className="min-w-0">{line.label}</span>
          <span className={LEADER_CLASS} aria-hidden="true" />
          <span className={FIGURE_CLASS}>{line.price}</span>
          {line.stepped ? (
            <span className="flex shrink-0 items-baseline gap-x-6">
              <ChipButton
                glyph={MINUS}
                label={`One fewer ${line.name}`}
                onClick={() =>
                  onChange(unit.key, (held) =>
                    stepOption(catalogues, held, line.optionId, -1),
                  )
                }
              />
              <ChipButton
                glyph="+"
                label={`One more ${line.name}`}
                disabled={!line.more}
                onClick={() =>
                  onChange(unit.key, (held) =>
                    stepOption(catalogues, held, line.optionId, 1),
                  )
                }
              />
            </span>
          ) : (
            <ChipButton
              glyph={TIMES}
              label={`Remove ${line.name}`}
              onClick={() =>
                onChange(unit.key, (held) => removeOption(held, line.optionId))
              }
            />
          )}
        </div>
      ))}
      {toMake && <p className="text-lg">{toMake}</p>}
      {goneChoices.map((row) => (
        <div key={row.choiceId} className="flex flex-col gap-1">
          <div className={HEAD_CLASS}>
            <span className="min-w-0">{row.snapshot.name}</span>
            <span className={LEADER_CLASS} aria-hidden="true" />
            <span className={FIGURE_CLASS}>
              {formatPoints(row.snapshot.price)}
            </span>
            <ChipButton
              glyph={TIMES}
              label={`Remove ${row.snapshot.name}`}
              onClick={() => onRemoveGone(row)}
            />
          </div>
          <p className="text-lg">{GONE_NOTE}</p>
        </div>
      ))}
      {fields.length > 0 && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-2">
          {fields.map((field) => (
            <CountInput
              key={field.profileId ?? field.kind}
              id={`${unit.key}-${field.profileId ?? field.kind}`}
              field={field}
              onCount={(value) => onCount(unit, field, value)}
            />
          ))}
        </div>
      )}
      {panel &&
        (open ? (
          <div className="flex flex-col gap-2 mt-2">
            <div className="flex justify-between items-center gap-4">
              <h4
                ref={headingRef}
                tabIndex={-1}
                className={clsx(FIELD_LABEL_CLASS, "focus:outline-none")}
              >
                Options for {name}
              </h4>
              <button
                type="button"
                onClick={() => toggle(false)}
                className={TEXT_BUTTON_CLASS}
              >
                Close
              </button>
            </div>
            {panel.groups.map((group) => (
              <div key={group.key} className="flex flex-col gap-1">
                <p className={FIELD_LABEL_CLASS}>{group.label}</p>
                <ul className="flex flex-col gap-1">
                  {group.options.flatMap((offered) => {
                    const sentence = {
                      option: offered.option,
                      previous: offered.previous,
                      members: offered.members,
                      profiles: panel.profiles,
                      unitId: panel.unitId,
                      links: false,
                      stop: false,
                    };
                    return [
                      ...(offered.choice === "first"
                        ? [
                            <li key={`lead-${offered.id}`} className="text-lg">
                              {offered.byName ? (
                                MUST_TAKE_ONE_OF
                              ) : (
                                <OptionSentence {...sentence} part="lead" />
                              )}
                            </li>,
                          ]
                        : []),
                      <li
                        key={offered.id}
                        className={clsx(LINE_CLASS, offered.choice && "pl-6")}
                      >
                        <div className="min-w-0">
                          {offered.byName ? (
                            offered.name
                          ) : (
                            <OptionSentence
                              {...sentence}
                              part={offered.choice ? "rest" : undefined}
                            />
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
                        <ChipButton
                          glyph={offered.taken ? TIMES : "+"}
                          label={`${offered.taken ? "Remove" : "Add"} ${offered.name}`}
                          disabled={!offered.taken && !offered.open}
                          onClick={() =>
                            onChange(unit.key, (held) =>
                              offered.taken
                                ? removeOption(held, offered.id)
                                : takeOption(catalogues, held, offered.id),
                            )
                          }
                        />
                      </li>,
                    ];
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <button
            ref={optionsRef}
            type="button"
            aria-label={`Options for ${name}`}
            onClick={() => toggle(true)}
            className={clsx(TEXT_BUTTON_CLASS, "self-start")}
          >
            Options
          </button>
        ))}
    </>
  );
};

const Band: React.FC<{
  group: BandGroup;
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  was: ReadonlyMap<string, number>;
  updated: ReadonlySet<string>;
  goneChoices: GoneChoice[];
  onAdd: (entryId: number, grade?: number) => void;
  onCount: (unit: UnitTaken, field: CountField, value: number) => void;
  onChange: Change;
  onRemoveUnit: (key: string) => void;
  onRemoveGone: (row: GoneRow) => void;
}> = ({
  group,
  catalogues,
  prices,
  was,
  updated,
  goneChoices,
  onAdd,
  onCount,
  onChange,
  onRemoveUnit,
  onRemoveGone,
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
        catalogues={catalogues}
        price={prices.get(unit.key)}
        saved={was.get(unit.key)}
        updated={updated.has(unit.key)}
        goneChoices={goneChoices.filter((row) => row.unitId === unit.key)}
        onCount={onCount}
        onChange={onChange}
        onRemoveUnit={onRemoveUnit}
        onRemoveGone={onRemoveGone}
      />
    )),
    ...group.gone.map((row) => (
      <>
        <div className={HEAD_CLASS}>
          <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">
            {row.snapshot.name}
          </h3>
          <span className={LEADER_CLASS} aria-hidden="true" />
          <span className={FIGURE_CLASS}>
            {formatPoints(row.snapshot.total)}
          </span>
          <button
            type="button"
            onClick={() => onRemoveGone(row)}
            className={TEXT_BUTTON_CLASS}
          >
            Remove
          </button>
        </div>
        <p className="text-lg">{GONE_NOTE}</p>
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
      {blocks.map((block, index) => (
        <article
          key={keys[index]}
          className={clsx(BLOCK_CLASS, index > 0 && "border-t-4 border-frame")}
        >
          {block}
        </article>
      ))}
      {group.lines.length > 0 &&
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
                        disabled={Boolean(line.disabled)}
                        why={whyOff(line)}
                      />,
                      ...line.grades.map((grade) => (
                        <PickerLine
                          key={`${line.entryId}-${grade.profileId}`}
                          name={grade.name}
                          price={grade.price}
                          indented
                          disabled={Boolean(line.disabled)}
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
                        disabled={Boolean(line.disabled)}
                        why={whyOff(line)}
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
  const [updated, setUpdated] = useState<ReadonlySet<string>>(
    () => new Set(props.updated),
  );
  const [snapshots, setSnapshots] = useState<
    ReadonlyMap<string, { total: number }>
  >(() => new Map(props.snapshots));
  const [unsaved, setUnsaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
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
    setGone(loaded.gone.filter((row) => kept.has(goneId(row))));
    setUnsaved(true);
  }, [catalogues, list.id, loaded]);

  useEffect(() => {
    if (!unsaved) return;
    writeDraft(draftStorage(), list.id, {
      base,
      units,
      gone: gone.map(goneId),
    });
  }, [base, gone, list.id, units, unsaved]);

  const prices = useMemo(
    () => priceList(catalogues, units),
    [catalogues, units],
  );
  const groups = useMemo(
    () => bandGroups(catalogues, list, units, gone, prices),
    [catalogues, list, prices, units, gone],
  );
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

  const changed = () => {
    changes.current += 1;
    setUnsaved(true);
  };

  const add = (entryId: number, grade?: number) => {
    const unit = unitToAdd(
      catalogues,
      list,
      entryId,
      grade,
      crypto.randomUUID(),
    );
    if (!unit) return;
    setUnits((held) => [...held, unit]);
    changed();
  };

  const count = (unit: UnitTaken, field: CountField, value: number) => {
    const next = reconcileOptions(catalogues, withCount(unit, field, value));
    setUnits((held) =>
      held.map((candidate) => (candidate.key === unit.key ? next : candidate)),
    );
    changed();
  };

  const change: Change = (key, next) => {
    setUnits((held) =>
      held.map((unit) => (unit.key === key ? next(unit) : unit)),
    );
    changed();
  };

  const removeUnit = (key: string) => {
    setUnits((held) => held.filter((unit) => unit.key !== key));
    setGone((held) => held.filter((row) => row.unitId !== key));
    changed();
  };

  const removeGone = (row: GoneRow) => {
    setGone((held) =>
      held.filter((candidate) =>
        row.choiceId === undefined
          ? candidate.unitId !== row.unitId
          : candidate.choiceId !== row.choiceId,
      ),
    );
    changed();
  };

  const save = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setNote(null);
    const mark = changes.current;
    const document = toSaveDocument(
      list,
      orderForSaving(groups),
      gone,
      prices,
      catalogues,
      (ref) => choiceName(catalogues, ref),
    );
    let savedAt: string;
    try {
      savedAt = await saveList(supabaseBrowser, document);
    } catch {
      busy.current = false;
      setPending(false);
      setNote("The list could not be saved.");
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
    busy.current = false;
    setPending(false);
    router.refresh();
  };

  const discard = () => {
    setUnits(props.units.map((unit) => inPanelOrder(catalogues, unit)));
    setGone(props.gone);
    setUnsaved(false);
    setNote(null);
    removeDraft(draftStorage(), list.id);
  };

  return (
    <>
      <div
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
            onClick={save}
            className={PRIMARY_BUTTON_CLASS}
          >
            {pending ? "Saving list" : "Save list"}
          </button>
        </div>
        {note && (
          <div className="basis-full">
            <Note note={note} />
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
          catalogues={catalogues}
          prices={priceOf}
          was={was}
          updated={updated}
          goneChoices={goneChoices}
          onAdd={add}
          onCount={count}
          onChange={change}
          onRemoveUnit={removeUnit}
          onRemoveGone={removeGone}
        />
      ))}
    </>
  );
};
