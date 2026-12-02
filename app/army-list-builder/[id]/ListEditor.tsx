"use client";

import { Breadcrumbs } from "@/components/Breadcrumbs";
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
import { dimensionsOf } from "@/components/ImageWithCredit";
import type { Image } from "@/components/ImageWithCredit";
import { Panel } from "@/components/Panel";
import { SectionBar } from "@/components/SectionBar";
import { EYEBROW_CLASS, TitleBand } from "@/components/TitleBand";
import { type Catalogue, loadCatalogue } from "@/lib/catalogue";
import {
  type BandGroup,
  type CountField,
  type GoneChoice,
  type OfferedLine,
  bandGroups,
  countFields,
  isGoneChoice,
  modelsLine,
  orderForSaving,
  priceLabel,
  profileName,
  summaryLine,
  unitName,
  unitToAdd,
  withCount,
} from "@/lib/list-editor";
import { formatPoints } from "@/lib/points";
import { type UnitPrice, type UnitTaken, priceList } from "@/lib/pricing";
import {
  type GoneRow,
  type SavedList,
  checkAgainstCatalogue,
  fromSavedRows,
  loadSavedList,
  priceNotes,
  saveList,
  toSaveDocument,
} from "@/lib/saved-list";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { clsx } from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

type View = "reading" | "missing" | "failed" | "unreadable" | "ready";

type Loaded = {
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
};

const SECTION_CLASS = "flex flex-col items-start gap-6 p-4 md:p-8";
const BLOCK_CLASS = "flex flex-col gap-1 px-4 md:px-8 py-4";
const HEAD_CLASS = "flex flex-wrap items-baseline gap-x-3 text-lg";
const LEADER_CLASS =
  "grow shrink-0 basis-8 border-b-2 border-dotted border-leader-ink";
const FIGURE_CLASS = "shrink-0 whitespace-nowrap";
const GONE_NOTE = "No longer in the army list.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const whyOff = (line: OfferedLine) =>
  line.disabled && `${line.disabled.option} is off.`;

const VIEW_NOTES: Record<Exclude<View, "reading" | "ready">, string> = {
  missing: "The list could not be found.",
  failed: "The list could not be read.",
  unreadable: "The army list could not be read.",
};

const CountInput: React.FC<{
  id: string;
  field: CountField;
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
    <div
      className={clsx(
        "flex items-baseline gap-x-3 min-h-11 text-lg",
        indented && "pl-6",
      )}
    >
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
        <button
          type="button"
          disabled={disabled}
          onClick={onAdd}
          className={clsx(TEXT_BUTTON_CLASS, "shrink-0")}
        >
          Add
        </button>
      )}
    </div>
    {why && <p className="text-lg">{why}</p>}
  </li>
);

const Band: React.FC<{
  group: BandGroup;
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  was: ReadonlyMap<string, number>;
  updated: ReadonlySet<string>;
  goneChoices: GoneChoice[];
  onAdd: (entryId: number, grade?: number) => void;
  onCount: (unit: UnitTaken, field: CountField, value: number) => void;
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
    ...group.units.map((unit) => {
      const fields = countFields(catalogues, unit);
      const models = modelsLine(catalogues, unit);
      const saved = was.get(unit.key);
      return (
        <>
          <div className={HEAD_CLASS}>
            <h3 className="min-w-0 shrink font-subtitle text-xl md:text-2xl">
              {unitName(catalogues, unit)}
            </h3>
            <span className={LEADER_CLASS} aria-hidden="true" />
            {saved !== undefined && (
              <span className={FIGURE_CLASS}>was {formatPoints(saved)}</span>
            )}
            <span className={FIGURE_CLASS}>
              {priceLabel(prices.get(unit.key))}
            </span>
            <button
              type="button"
              onClick={() => onRemoveUnit(unit.key)}
              className={TEXT_BUTTON_CLASS}
            >
              Remove
            </button>
          </div>
          {models && <p className="text-lg">{models}</p>}
          {updated.has(unit.key) && (
            <p className="text-lg">Updated since the list was saved.</p>
          )}
          {goneChoices
            .filter((row) => row.unitId === unit.key)
            .map((row) => (
              <div key={row.choiceId} className="flex flex-col gap-1">
                <div className={HEAD_CLASS}>
                  <span className="min-w-0">{row.snapshot.name}</span>
                  <span className={LEADER_CLASS} aria-hidden="true" />
                  <span className={FIGURE_CLASS}>
                    {formatPoints(row.snapshot.price)}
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
        </>
      );
    }),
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
  id: string;
  defaultImage: Image | null;
}> = ({ id, defaultImage }): React.JSX.Element => {
  const router = useRouter();

  const [view, setView] = useState<View>("reading");
  const [name, setName] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [units, setUnits] = useState<UnitTaken[]>([]);
  const [gone, setGone] = useState<GoneRow[]>([]);
  const [updated, setUpdated] = useState<ReadonlySet<string>>(new Set());
  const [snapshots, setSnapshots] = useState<
    ReadonlyMap<string, { total: number }>
  >(new Map());
  const [image, setImage] = useState<Image | null>(null);
  const [unsaved, setUnsaved] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);
  const busy = useRef(false);
  const changes = useRef(0);
  const questionRef = useRef<HTMLParagraphElement>(null);
  const linkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    let current = true;
    supabaseBrowser.auth.getSession().then(async ({ data }) => {
      if (!current) return;
      if (!data.session) {
        router.replace(`/sign-in?next=/army-list-builder/${id}`);
        return;
      }

      if (!UUID.test(id)) {
        setView("missing");
        return;
      }

      let saved: Awaited<ReturnType<typeof loadSavedList>>;
      try {
        saved = await loadSavedList(supabaseBrowser, id);
      } catch {
        if (current) setView("failed");
        return;
      }
      if (!current) return;
      if (!saved) {
        setView("missing");
        return;
      }

      const read = fromSavedRows(saved.rows, saved.redirects);
      setName(read.list.name);

      const listIds = [
        ...new Set([
          read.list.armyListId,
          ...read.rows.units.map((unit) => unit.army_list_id),
        ]),
      ];
      const catalogues = new Map<number, Catalogue>();
      try {
        const rows = await Promise.all(
          listIds.map((listId) => loadCatalogue(supabaseBrowser, listId)),
        );
        rows.forEach((catalogue, index) => {
          if (catalogue) catalogues.set(listIds[index], catalogue);
        });
      } catch {
        if (current) setView("unreadable");
        return;
      }
      if (!current) return;
      const own = catalogues.get(read.list.armyListId);
      if (!own) {
        setView("unreadable");
        return;
      }

      const checked = checkAgainstCatalogue(read.rows, catalogues);
      setLoaded({ list: read.list, catalogues });
      setUnits(checked.units);
      setGone([...read.gone, ...checked.gone]);
      setUpdated(read.updated);
      setSnapshots(
        new Map(read.rows.units.map((unit) => [unit.id, unit.snapshot])),
      );
      setView("ready");

      const { data: faction } = await supabaseBrowser
        .from("factions")
        .select("images(file_name, artist, title, width, height)")
        .eq("id", own.list.faction_id)
        .maybeSingle();
      if (!current) return;
      const art = faction?.images[0];
      if (art) {
        setImage({
          src: `images/${art.file_name}`,
          title: art.title,
          artist: art.artist,
          dimensions: dimensionsOf(art),
        });
      }
    });
    return () => {
      current = false;
    };
  }, [id, router]);

  useEffect(() => {
    if (!unsaved) return;

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      ) {
        return;
      }
      const link = event.target.closest("a[href]");
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute("target") ||
        link.getAttribute("href")?.startsWith("#")
      ) {
        return;
      }
      const url = new URL(link.href);
      if (url.origin !== window.location.origin) return;

      event.preventDefault();
      linkRef.current = link;
      setLeaving(`${url.pathname}${url.search}${url.hash}`);
    };

    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [unsaved]);

  useEffect(() => {
    if (leaving !== null) questionRef.current?.focus();
  }, [leaving]);

  const prices = useMemo(
    () => (loaded ? priceList(loaded.catalogues, units) : null),
    [loaded, units],
  );
  const groups = useMemo(
    () =>
      loaded && prices
        ? bandGroups(loaded.catalogues, loaded.list, units, gone, prices)
        : [],
    [loaded, prices, units, gone],
  );
  const priceOf = useMemo(
    () => new Map(prices?.units.map((price) => [price.unitKey, price])),
    [prices],
  );
  const was = useMemo(
    () =>
      new Map(
        prices
          ? priceNotes(units, prices, snapshots).map((priceNote) => [
              priceNote.unitKey,
              priceNote.was,
            ])
          : [],
      ),
    [prices, units, snapshots],
  );
  const goneChoices = useMemo(() => gone.filter(isGoneChoice), [gone]);

  const changed = () => {
    changes.current += 1;
    setUnsaved(true);
  };

  const add = (entryId: number, grade?: number) => {
    if (!loaded) return;
    const unit = unitToAdd(
      loaded.catalogues,
      loaded.list,
      entryId,
      grade,
      crypto.randomUUID(),
    );
    if (!unit) return;
    setUnits((held) => [...held, unit]);
    changed();
  };

  const count = (unit: UnitTaken, field: CountField, value: number) => {
    const next = withCount(unit, field, value);
    setUnits((held) =>
      held.map((candidate) => (candidate.key === unit.key ? next : candidate)),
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
    if (busy.current || !loaded || !prices) return;
    busy.current = true;
    setPending(true);
    setNote(null);
    const mark = changes.current;
    const document = toSaveDocument(
      loaded.list,
      orderForSaving(groups),
      gone,
      prices,
      loaded.catalogues,
      (ref) =>
        ref.table === "unit_profiles"
          ? profileName(loaded.catalogues, ref.id)
          : "",
    );
    try {
      await saveList(supabaseBrowser, document);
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
    if (changes.current === mark) setUnsaved(false);
    busy.current = false;
    setPending(false);
  };

  const leave = () => {
    if (leaving === null) return;
    setUnsaved(false);
    router.push(leaving);
  };

  const stay = () => {
    setLeaving(null);
    linkRef.current?.focus();
  };

  const title = name ?? "Saved list";

  return (
    <>
      <Breadcrumbs
        crumbs={[
          { href: "/", anchor: "2ed1993" },
          { href: "/army-list-builder", anchor: "Army list builder" },
          { anchor: title },
        ]}
      />
      <Panel as="main" className="flex flex-col w-full max-w-5xl">
        <TitleBand
          eyebrow="Army list builder"
          title={title}
          image={image ?? defaultImage}
        />
        {view === "reading" && (
          <div className={SECTION_CLASS}>
            <p className="text-lg">Reading list</p>
          </div>
        )}
        {view !== "reading" && view !== "ready" && (
          <div className={SECTION_CLASS}>
            <Note note={VIEW_NOTES[view]} />
          </div>
        )}
        {view === "ready" && loaded && prices && (
          <>
            <div
              aria-busy={pending}
              className="sticky top-0 z-10 bg-background flex flex-wrap items-center gap-x-8 gap-y-4 px-4 md:px-8 py-4"
            >
              <div className="flex flex-col flex-1 basis-64 gap-1 min-w-0">
                <p className={EYEBROW_CLASS}>
                  {loaded.catalogues.get(loaded.list.armyListId)?.list.name}
                </p>
                <p className="text-lg">
                  {summaryLine(loaded.list, prices, gone)}
                </p>
              </div>
              {leaving !== null ? (
                <div className="flex flex-col items-start basis-full gap-4">
                  <p
                    ref={questionRef}
                    tabIndex={-1}
                    className="text-lg focus:outline-none"
                  >
                    {loaded.list.name} has unsaved changes. Leaving the page
                    discards them.
                  </p>
                  <div className="flex flex-wrap gap-4">
                    <button
                      type="button"
                      onClick={leave}
                      className={PRIMARY_BUTTON_CLASS}
                    >
                      Leave page
                    </button>
                    <button
                      type="button"
                      onClick={stay}
                      className={SECONDARY_BUTTON_CLASS}
                    >
                      Stay on page
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                    {unsaved && <p className="text-lg">Unsaved changes.</p>}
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
                </>
              )}
            </div>
            {groups.every((group) => group.count === 0) && (
              <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
                <p className={NOTE_CLASS}>No units.</p>
              </div>
            )}
            {groups.map((group) => (
              <Band
                key={group.key}
                group={group}
                catalogues={loaded.catalogues}
                prices={priceOf}
                was={was}
                updated={updated}
                goneChoices={goneChoices}
                onAdd={add}
                onCount={count}
                onRemoveUnit={removeUnit}
                onRemoveGone={removeGone}
              />
            ))}
          </>
        )}
        <div className={clsx(SECTION_CLASS, "border-t-4 border-frame")}>
          <Link
            href="/army-list-builder"
            className="inline-flex items-center min-h-11 underline underline-offset-4"
          >
            Saved lists
          </Link>
        </div>
      </Panel>
    </>
  );
};
