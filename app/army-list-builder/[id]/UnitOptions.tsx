"use client";

import {
  CardRow,
  type Change,
  type ChangeArmy,
  KEPT,
  LINE_CLASS,
  Reason,
  SectionRows,
  StepPair,
  TakenRow,
  allowance,
  describedBy,
} from "./EditorParts";
import {
  FIGURE_CLASS,
  HolderLinks,
  INDENTS,
  JoinedLine,
  LABEL_CLASS,
  LEADER_CLASS,
  PLAIN_CLASS,
  PLAIN_LINE_CLASS,
  figure,
} from "./ListParts";
import { ChipButton, MINUS } from "@/components/ChipButton";
import { FIELD_LABEL_CLASS } from "@/components/Controls";
import { MagazineMark } from "@/components/Heading";
import { ItemWords } from "@/components/ItemWords";
import { OptionSentence } from "@/components/OptionSentence";
import type { Catalogue } from "@/lib/catalogue";
import {
  type CountedRow,
  type MountGroup,
  MUST_TAKE_ONE_OF,
  type OfferedCard,
  type OfferedCardGroup,
  type OfferedDatafaxRow,
  type OfferedItem,
  type OfferedVehicleCard,
  type StartingWeapon,
  commanderOffer,
  cardKey,
  cardOffer,
  fitLocation,
  dropDatafax,
  dropOption,
  fitDatafax,
  itemKey,
  loadDatafax,
  splitSquad,
  stepHalf,
  stepMountHalf,
  optionPanel,
  panelPairs,
  removeSet,
  putDownWeapon,
  dropMounts,
  dropRide,
  mountOffer,
  rideOffer,
  setMountApart,
  stepMount,
  takeMounts,
  takeRide,
  joinOffer,
  joinUnit,
  leaveUnit,
  removeCard,
  removeItem,
  removeVehicleCard,
  stepCard,
  stepSet,
  stepStarting,
  stepCountedWeapon,
  stepDatafax,
  stepItem,
  stepOption,
  stepVehicleCard,
  takeItem,
  takeBackWeapon,
  takeOption,
  vehicleCardLines,
  vehicleCardOffer,
} from "@/lib/list-editor";
import { DASH, TIMES } from "@/lib/option-scope";
import { type UnitPrice } from "@/lib/pricing";
import { type SavedList } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";
import { clsx } from "clsx";
import { Fragment } from "react";

const PANEL_CLASS =
  "flex flex-col gap-2 -mx-4 md:-mx-8 mt-1 -mb-4 px-4 md:px-8 pt-3 pb-4 bg-stripe";

export const UnitOptions: React.FC<{
  unit: UnitTaken;
  army: UnitTaken[];
  list: SavedList;
  catalogues: ReadonlyMap<number, Catalogue>;
  prices: ReadonlyMap<string, UnitPrice>;
  commander: string | null;
  name: string;
  headingRef: React.Ref<HTMLHeadingElement>;
  onChange: Change;
  onArmy: ChangeArmy;
  onCommander: (key: string | null) => void;
}> = ({
  unit,
  army,
  list,
  catalogues,
  prices,
  commander,
  name,
  headingRef,
  onChange,
  onArmy,
  onCommander,
}): React.JSX.Element => {
  const panel = optionPanel(catalogues, unit);
  const offer = cardOffer(catalogues, list, unit, army);
  const vehicleOffer = vehicleCardOffer(catalogues, list, unit);
  const rides = rideOffer(catalogues, list, unit, army);
  const mounts = mountOffer(catalogues, list, unit, army, prices);
  const joins = joinOffer(catalogues, list, unit, army);
  const command = commanderOffer(catalogues, list, unit, army, commander);
  const panelGroups = [
    ...(panel?.groups ?? []),
    ...((rides || mounts || joins || command) &&
    !panel?.groups.some((group) => group.key === "special")
      ? [{ key: "special" as const, label: "Special", options: [] }]
      : []),
  ];
  const pairs = panelPairs(catalogues, list, unit, army);

  const cardRow = (group: OfferedCardGroup, card: OfferedCard, at: number) => {
    const reasonId = `reason-${unit.key}-${group.profileId}-${card.cardId}`;
    const pair = pairs.cards.get(cardKey(group.profileId, card.cardId));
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
              ...(part.reason === null
                ? []
                : [
                    <li key={`${part.key}-reason`} className={INDENTS[at]}>
                      <Reason id={`reason-${of.key}-${part.key}`}>
                        {part.reason}
                      </Reason>
                    </li>,
                  ]),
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
  const own = vehicleRows(unit, { panel, offer: vehicleOffer, pairs });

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
                <Reason id={`${reasonId}-why`}>{ride.disabled.why}</Reason>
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

  return (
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
                <li key={`sets-${profile.profileId}`} className={PLAIN_CLASS}>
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
              own.datafaxParts(0)}
            {group.options.flatMap((offered) => {
              const sentence = {
                option: offered.option,
                previous: offered.previous,
                members: offered.members,
                profiles: offered.character?.profiles ?? panel?.profiles ?? [],
                unitId: offered.character?.unitId ?? panel?.unitId ?? 0,
                links: false,
                stop: false,
              };
              const under = offered.choice !== null || offered.run !== null;
              const level = offered.character ? 1 : 0;
              const lead =
                offered.choice === "first" || offered.run === "first"
                  ? [
                      <li key={`lead-${offered.key}`} className={PLAIN_CLASS}>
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
              const needsId = `reason-${unit.key}-option-${offered.key}`;
              const needs = describedBy([offered.reason !== null && needsId]);
              const reasons = [
                ...(offered.reason === null
                  ? []
                  : [
                      <Reason key="needs" id={needsId}>
                        {offered.reason}
                      </Reason>,
                    ]),
                ...(offered.sections.length === 1 &&
                offered.sections[0].reason !== null
                  ? [
                      <Reason key="section" id={`${needsId}-section`}>
                        {offered.sections[0].reason}
                      </Reason>,
                    ]
                  : []),
              ];
              const itemRow = (item: OfferedItem, at: number) => (
                <li
                  key={`${offered.key}-${item.slot.itemId}`}
                  className={clsx(LINE_CLASS, INDENTS[at])}
                >
                  <div className="min-w-0">
                    <ItemWords
                      item={item.item}
                      links={false}
                      stacked
                      after={
                        [
                          item.needed === null ? "" : `, ${item.needed}`,
                          under && offered.inPlaceOf
                            ? `, in place of ${offered.inPlaceOf}`
                            : "",
                        ].join("") || undefined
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
                  {pairs.items.has(itemKey(item.slot)) ? (
                    <StepPair
                      line={pairs.items.get(itemKey(item.slot))!}
                      moreReason={needs}
                      onStep={(by, holding) =>
                        onChange(unit.key, (held) =>
                          stepItem(catalogues, held, item.slot, by, holding),
                        )
                      }
                    />
                  ) : (
                    <ChipButton
                      glyph={item.taken ? TIMES : "+"}
                      label={`${item.taken ? "Remove" : "Add"} ${item.name}`}
                      disabled={!item.taken && !item.open}
                      describedBy={needs}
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
                          <span className={LEADER_CLASS} aria-hidden="true" />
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
                        <li key={offered.key} className={INDENTS[level]}>
                          <div className={PLAIN_LINE_CLASS}>
                            <div className="min-w-0">
                              <OptionSentence {...sentence} />
                            </div>
                          </div>
                          {reasons}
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
                          reason={
                            section.reason && (
                              <Reason id={`${needsId}-section-${section.id}`}>
                                {section.reason}
                              </Reason>
                            )
                          }
                          row={itemRow}
                        />
                      ))),
                ];
              }
              return [
                ...lead,
                <li key={offered.key} className={clsx(under && "pl-6")}>
                  <div className={LINE_CLASS}>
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
                    {pairs.options.has(offered.id) ? (
                      <StepPair
                        line={pairs.options.get(offered.id)!}
                        moreReason={needs}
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
                        describedBy={needs}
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
                  </div>
                  {reasons}
                </li>,
                ...(offered.id === panel?.boughtBy ? own.broughtRows(1) : []),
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
          <ul className="flex flex-col gap-1">{own.vehicleDecks(0)}</ul>
        </div>
      )}
      {offer.map((group) => (
        <div key={`cards-${group.profileId}`} className="flex flex-col gap-1">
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
  );
};
