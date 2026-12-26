import { HighlighterLink } from "./Highlighter";
import { dimensionsOf, ImageWithCredit } from "./ImageWithCredit";
import { WeaponProfileRow, forBearer } from "./WeaponProfile";
import { WeaponStrip, rangedCells } from "./WeaponStrip";
import { generateAnchorId } from "@/lib/anchors";
import type { DatafaxGrantMode } from "@/lib/catalogue";
import { factionColors, factionInk } from "@/lib/factions";
import { markExtensions } from "@/lib/magazine";
import { clsx } from "clsx";
import Link from "next/link";
import { Fragment } from "react";

const DASH = "–";
const DICE_TOP = 6;

export type DatafaxData = {
  speed_slow: number | null;
  speed_combat: number | null;
  speed_fast: number | null;
  ram_strength: number | null;
  ram_damage: string | null;
  ram_save_modifier: number | null;
  crew: number | null;
  crew_detail: string | null;
  transport_capacity: number | null;
  transport_detail: string | null;
  capacity_inside: number | null;
  capacity_roof: number | null;
  open_topped: boolean | null;
  large_target: boolean | null;
  points: number | null;
  deployment: string | null;
  location_dice: string;
  note: string | null;
  motive_types: { name: string } | null;
  datafax_annotations: {
    id: number;
    field: string;
    note: string;
  }[];
  datafax_images: {
    images: {
      file_name: string;
      artist: string | null;
      title: string;
      width: number | null;
      height: number | null;
    };
  }[];
  datafax_weapons: {
    id: number;
    mount: string | null;
    firing_arc_degrees: number | null;
    arc_note: string | null;
    linked_group: number | null;
    quantity: number;
    alternative: number;
    optional: boolean;
    points: number | null;
    targeter: boolean;
    name_as_printed: string | null;
    built_in_of: number | null;
    replaces_datafax_weapon_id: number | null;
    grant_mode: DatafaxGrantMode | null;
    add_points: number | null;
    datafax_weapon_ammunition: {
      weapon_profile_id: number;
      points: number | null;
    }[];
    weapons: {
      name: string;
      weapon_profiles: (WeaponProfileRow & { id: number })[];
    };
  }[];
  datafax_locations: {
    id: number;
    roll_min: number;
    roll_max: number;
    name: string;
    armour_front: number | null;
    armour_side_rear: number | null;
    damage_chart_id: number | null;
    note: string | null;
  }[];
  damage_charts: {
    id: number;
    name: string;
    dice: string;
    note: string | null;
    damage_chart_results: {
      id: number;
      roll_min: number;
      roll_max: number;
      effect: string;
    }[];
  }[];
};

const MARKERS = ["†", "‡", "§", "¶"];

const marker = (index: number): string => MARKERS[index] ?? String(index + 1);

const FACE_HEADING = "font-subtitle text-xl text-2ed-dark-red";
const SUB_HEADING = "font-subtitle uppercase tracking-wide text-sm";
const RUN_LABEL =
  "shrink-0 w-24 font-subtitle uppercase tracking-widest text-xs";
const HEAD_CELL = "px-2 py-1 font-subtitle text-xs text-white";
const FACE_ROW = "bg-card-face even:bg-card-stripe text-sm";
const DATA_TABLE = "w-full bg-black border-4 border-black border-collapse";
const LINK = "underline underline-offset-4";
const MIDDOT = " · ";
const TARGETER = ", with Targeter";

type DataRun = { field?: string; label: string; value: React.ReactNode };

const balance = <Block extends { weight: number }>(
  blocks: Block[],
  offset = 0,
): [Block[], Block[]] => {
  if (blocks.length > 12) {
    const half = Math.ceil(blocks.length / 2);
    return [blocks.slice(0, half), blocks.slice(half)];
  }

  const total = offset + blocks.reduce((sum, { weight }) => sum + weight, 0);
  let best = 0;
  let bestGap = Infinity;

  for (let mask = 0; mask < 1 << blocks.length; mask++) {
    let left = offset;
    for (let i = 0; i < blocks.length; i++) {
      if (mask & (1 << i)) left += blocks[i].weight;
    }
    const gap = Math.abs(total - 2 * left);
    if (gap < bestGap) {
      bestGap = gap;
      best = mask;
    }
  }

  return [
    blocks.filter((_, i) => best & (1 << i)),
    blocks.filter((_, i) => !(best & (1 << i))),
  ];
};

const textWeight = (html: string): number => {
  const text = html.replace(/<[^>]+>/g, "");
  return 26 + Math.ceil(text.length / 58) * 26;
};

const points = (value: number): string =>
  value === 0
    ? "Free"
    : `${Number.isInteger(value) ? value : value.toFixed(1)} point${value === 1 ? "" : "s"}`;

const cost = (value: number): string =>
  value === 0 ? "Free" : `+${points(value)}`;

type Fitting = {
  mount: string | null;
  firing_arc_degrees: number | null;
  arc_note: string | null;
};

const fitting = (weapon: Fitting): React.ReactNode => (
  <>
    {weapon.mount && <>, {weapon.mount}</>}
    {weapon.firing_arc_degrees === null ? (
      weapon.arc_note && <>, {weapon.arc_note}</>
    ) : (
      <>, {weapon.firing_arc_degrees}&deg; field of fire</>
    )}
  </>
);

const sameFitting = (a: Fitting, b: Fitting): boolean =>
  a.mount === b.mount &&
  a.firing_arc_degrees === b.firing_arc_degrees &&
  a.arc_note === b.arc_note;

type Replacement = {
  replaces_datafax_weapon_id: number | null;
  grant_mode: DatafaxGrantMode | null;
  add_points: number | null;
};

const sameReplacement = (a: Replacement, b: Replacement): boolean =>
  a.replaces_datafax_weapon_id === b.replaces_datafax_weapon_id &&
  a.grant_mode === b.grant_mode &&
  a.add_points === b.add_points;

const joinList =
  (conjunction: string) =>
  (parts: React.ReactNode[]): React.ReactNode[] =>
    parts.flatMap((part, index) =>
      index === 0
        ? [part]
        : [index === parts.length - 1 ? conjunction : ", ", part],
    );

const joinOr = joinList(" or ");
const joinAnd = joinList(" and ");

const stat = (value: number | null): string =>
  value === null ? DASH : String(value);

const range = (min: number, max: number | null): string =>
  max === null || max === min
    ? String(min)
    : max === DICE_TOP
      ? `${min}+`
      : `${min}${DASH}${max}`;

const Run: React.FC<{
  label: string;
  marker?: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, marker, children }): React.JSX.Element => (
  <div className="flex gap-3">
    <dt className={RUN_LABEL}>{label}</dt>
    <dd className="min-w-0">
      {children}
      {marker}
    </dd>
  </div>
);

export const Datafax: React.FC<{
  datafax: DatafaxData;
  factionSlug: string | null;
  unitName: string;
  origin: string;
  unitTypeName: string;
  titleHref?: string;
}> = ({
  datafax,
  factionSlug,
  unitName,
  origin,
  unitTypeName,
  titleHref,
}): React.JSX.Element => {
  const ink = factionInk[factionSlug ?? ""] ?? "text-2ed-white";
  const [Title, Heading, Subheading] = titleHref
    ? (["h3", "h4", "h5"] as const)
    : (["h4", "h5", "h6"] as const);

  const speeds = [
    { label: "Slow", value: datafax.speed_slow },
    { label: "Combat", value: datafax.speed_combat },
    { label: "Fast", value: datafax.speed_fast },
  ].filter(
    (speed): speed is { label: string; value: number } => speed.value !== null,
  );

  const ram = [
    { label: "Str", value: stat(datafax.ram_strength) },
    { label: "Dam", value: datafax.ram_damage ?? DASH },
    { label: "Save", value: stat(datafax.ram_save_modifier) },
  ];

  const capacity: {
    field?: string;
    label: string;
    value: number | string | null;
  }[] = [
    {
      field: "crew",
      label: "Crew",
      value: datafax.crew_detail ?? datafax.crew,
    },
    {
      field: "transport",
      label: "Transport",
      value: datafax.transport_detail ?? datafax.transport_capacity,
    },
    { label: "Inside", value: datafax.capacity_inside },
    { label: "Roof", value: datafax.capacity_roof },
  ];

  const type = [
    datafax.motive_types?.name ?? null,
    datafax.open_topped ? "Open topped" : null,
    datafax.large_target ? "Large target" : null,
  ].filter((part): part is string => part !== null);

  const allRuns: (DataRun | null)[] = [
    speeds.length
      ? {
          field: "movement",
          label: "Movement",
          value: speeds
            .map(({ label, value }) => `${label} ${value}"`)
            .join(MIDDOT),
        }
      : null,
    type.length
      ? { field: "type", label: "Type", value: type.join(MIDDOT) }
      : null,
    datafax.ram_strength !== null ||
    datafax.ram_damage !== null ||
    datafax.ram_save_modifier !== null
      ? {
          field: "ram",
          label: "Ram value",
          value: ram
            .map(({ label, value }) => `${label} ${value}`)
            .join(MIDDOT),
        }
      : null,
    ...capacity.map(({ field, label, value }) =>
      value === null ? null : { field, label, value: String(value) },
    ),
    datafax.points !== null
      ? { field: "points", label: "Points", value: points(datafax.points) }
      : null,
  ];

  const runs = allRuns.filter((run): run is DataRun => run !== null);

  const image = datafax.datafax_images[0]?.images ?? null;

  const footnotes = [
    ...new Set(
      datafax.datafax_locations
        .map(({ note }) => note)
        .filter((note): note is string => note !== null),
    ),
  ];

  const annotationMarker = (field: string | undefined): React.ReactNode =>
    datafax.datafax_annotations.map(
      (annotation, index) =>
        annotation.field === field && (
          <sup key={annotation.id}>{marker(footnotes.length + index)}</sup>
        ),
    );

  const chartAnchor = (name: string): string =>
    generateAnchorId(`${unitName} ${name} Damage Chart`);

  const mounted = datafax.datafax_weapons.filter(
    ({ built_in_of }) => built_in_of === null,
  );

  const weapons = mounted.map((weapon) => ({
    ...weapon,
    linked:
      weapon.linked_group === null
        ? null
        : mounted
              .filter(
                ({ linked_group }) => linked_group === weapon.linked_group,
              )
              .reduce((total, { quantity }) => total + quantity, 0) === 2
          ? "twin linked"
          : "linked",
  }));

  const builtIn = (parent: (typeof weapons)[number]): React.ReactNode => {
    const sets: DatafaxData["datafax_weapons"][] = [];

    for (const child of datafax.datafax_weapons) {
      if (child.built_in_of !== parent.id) continue;
      const set =
        child.alternative === 0
          ? undefined
          : sets.find(([first]) => first.alternative === child.alternative);
      if (set) {
        set.push(child);
      } else {
        sets.push([child]);
      }
    }

    return (
      sets.length > 0 && (
        <>
          , with built-in{" "}
          {joinAnd(
            sets.map((set) => (
              <Fragment key={set[0].id}>
                {joinOr(
                  set.map((child) => (
                    <Fragment key={child.id}>
                      <Link
                        className={LINK}
                        href={`/wargear/weapons#${generateAnchorId(child.weapons.name)}`}
                      >
                        {child.name_as_printed ?? child.weapons.name}
                      </Link>
                      {!sameFitting(child, parent) && fitting(child)}
                    </Fragment>
                  )),
                )}
              </Fragment>
            )),
          )}
        </>
      )
    );
  };

  const replacement = (
    members: (typeof weapons)[number][],
  ): React.ReactNode => {
    const [first] = members;
    const replaced = datafax.datafax_weapons.find(
      ({ id }) => id === first.replaces_datafax_weapon_id,
    );

    return (
      replaced !== undefined &&
      members.every((weapon) => sameReplacement(weapon, first)) && (
        <>
          {" "}
          in place of {replaced.quantity > 1 ? "one" : "the"}{" "}
          <Link
            className={LINK}
            href={`/wargear/weapons#${generateAnchorId(replaced.weapons.name)}`}
          >
            {replaced.name_as_printed ?? replaced.weapons.name}
          </Link>
          {first.grant_mode === "add_or_replace" && (
            <>
              , or in addition
              {first.add_points !== null && first.add_points > 0 && (
                <> at {cost(first.add_points)} more</>
              )}
            </>
          )}
        </>
      )
    );
  };

  const weaponData = datafax.datafax_weapons
    .map(({ weapons, datafax_weapon_ammunition }) => ({
      name: weapons.name,
      profiles: datafax_weapon_ammunition.length
        ? datafax_weapon_ammunition.flatMap((round) => {
            const profile = weapons.weapon_profiles.find(
              ({ id }) => id === round.weapon_profile_id,
            );
            return profile ? [{ ...profile, points: round.points }] : [];
          })
        : weapons.weapon_profiles.map((profile) => ({
            ...profile,
            points: null,
          })),
    }))
    .filter(
      (weapon, index, all) =>
        all.findIndex(
          ({ name, profiles }) =>
            name === weapon.name &&
            profiles.map(({ id }) => id).join() ===
              weapon.profiles.map(({ id }) => id).join(),
        ) === index,
    );

  const weaponGroups: {
    key: string;
    shared: boolean;
    members: (typeof weapons)[number][];
  }[] = [];

  for (const weapon of weapons) {
    const group =
      weapon.alternative === 0
        ? undefined
        : weaponGroups.find(({ key }) => key === `alt${weapon.alternative}`);

    if (group) {
      group.members.push(weapon);
    } else {
      weaponGroups.push({
        key:
          weapon.alternative === 0
            ? `w${weapon.id}`
            : `alt${weapon.alternative}`,
        shared: true,
        members: [weapon],
      });
    }
  }

  for (const group of weaponGroups) {
    const [first] = group.members;
    group.shared = group.members.every((weapon) => sameFitting(weapon, first));
  }

  const hasFrontData = Boolean(
    image ||
    runs.length ||
    weaponGroups.length ||
    datafax.deployment ||
    datafax.note,
  );

  const hasDamageData = Boolean(
    datafax.datafax_locations.length || datafax.damage_charts.length,
  );

  const locationBlock: {
    key: string;
    weight: number;
    node: React.ReactNode;
  }[] = [
    ...(datafax.datafax_locations.length
      ? [
          {
            key: "locations",
            weight:
              60 +
              datafax.datafax_locations.length * 30 +
              footnotes.reduce((total, note) => total + textWeight(note), 0),
            node: (
              <div className="flex flex-col gap-1">
                <Heading
                  id={generateAnchorId(`${unitName} Hit Location Chart`)}
                  className={SUB_HEADING}
                >
                  Hit Location Chart ({datafax.location_dice})
                </Heading>
                <table className={clsx(DATA_TABLE, "text-center")}>
                  <thead>
                    <tr>
                      <th scope="col" rowSpan={2} className={HEAD_CELL}>
                        {datafax.location_dice}
                      </th>
                      <th
                        scope="col"
                        rowSpan={2}
                        className={clsx(HEAD_CELL, "text-left")}
                      >
                        Location
                      </th>
                      <th scope="colgroup" colSpan={2} className={HEAD_CELL}>
                        Armour
                      </th>
                    </tr>
                    <tr>
                      <th scope="col" className={HEAD_CELL}>
                        Front
                      </th>
                      <th scope="col" className={HEAD_CELL}>
                        Side/Rear
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {datafax.datafax_locations.map((location) => {
                      const note =
                        location.note === null
                          ? -1
                          : footnotes.indexOf(location.note);
                      const chart = datafax.damage_charts.find(
                        ({ id }) => id === location.damage_chart_id,
                      );

                      return (
                        <tr key={location.id} className={FACE_ROW}>
                          <th scope="row" className="px-2 py-1">
                            {range(location.roll_min, location.roll_max)}
                          </th>
                          <td className="px-2 py-1 text-left">
                            {chart ? (
                              <Link
                                className={LINK}
                                href={`#${chartAnchor(chart.name)}`}
                              >
                                {location.name}
                              </Link>
                            ) : (
                              location.name
                            )}
                            {note >= 0 && <sup>{marker(note)}</sup>}
                          </td>
                          <td className="px-2 py-1">
                            {stat(location.armour_front)}
                          </td>
                          <td className="px-2 py-1">
                            {stat(location.armour_side_rear)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {Boolean(footnotes.length) && (
                    <tfoot>
                      {footnotes.map((note, index) => (
                        <tr key={note}>
                          <td
                            colSpan={4}
                            className="px-2 py-1 bg-card-face text-xs text-left"
                          >
                            <sup>{marker(index)}</sup>{" "}
                            <span
                              className="dynamic-content compact"
                              dangerouslySetInnerHTML={{ __html: note }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tfoot>
                  )}
                </table>
              </div>
            ),
          },
        ]
      : []),
  ];

  const chartBlocks = datafax.damage_charts.map((chart) => ({
    key: `chart-${chart.id}`,
    weight:
      52 +
      (chart.note ? textWeight(chart.note) : 0) +
      chart.damage_chart_results.reduce(
        (total, result) => total + textWeight(result.effect),
        0,
      ),
    node: (
      <div key={chart.id} className="flex flex-col gap-1">
        <Heading id={chartAnchor(chart.name)} className={SUB_HEADING}>
          {chart.name} Damage Chart ({chart.dice})
        </Heading>
        {chart.note && (
          <div
            className="dynamic-content compact flex flex-col gap-2 text-sm"
            dangerouslySetInnerHTML={{ __html: chart.note }}
          />
        )}
        {Boolean(chart.damage_chart_results.length) && (
          <table className={clsx(DATA_TABLE, "text-left")}>
            <thead>
              <tr>
                <th scope="col" className={HEAD_CELL}>
                  {chart.dice}
                </th>
                <th scope="col" className={HEAD_CELL}>
                  Effect
                </th>
              </tr>
            </thead>
            <tbody>
              {chart.damage_chart_results.map((result) => (
                <tr key={result.id} className={FACE_ROW}>
                  <th
                    scope="row"
                    className="px-2 py-1 text-center align-top whitespace-nowrap"
                  >
                    {range(result.roll_min, result.roll_max)}
                  </th>
                  <td className="px-2 py-1 text-pretty">
                    <div
                      className="dynamic-content compact flex flex-col gap-2"
                      dangerouslySetInnerHTML={{ __html: result.effect }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    ),
  }));

  const [leftCharts, rightCharts] = balance(
    chartBlocks,
    locationBlock.reduce((sum, { weight }) => sum + weight, 0),
  );

  const damageColumns = [[...locationBlock, ...leftCharts], rightCharts];

  return (
    <section
      className={clsx(
        "flex flex-col gap-2 p-2 border-4 border-frame shadow-xl",
        factionColors[factionSlug ?? ""] ?? "bg-2ed-dark-blue",
      )}
    >
      <div className="flex justify-between items-baseline gap-4 px-1">
        <Title
          className={clsx(
            "font-subtitle uppercase text-xl md:text-2xl leading-tight",
            ink,
          )}
        >
          {titleHref ? (
            <HighlighterLink
              className="hover:underline underline-offset-4"
              href={titleHref}
            >
              {unitName}
            </HighlighterLink>
          ) : (
            unitName
          )}
        </Title>
        <span className={clsx("font-subtitle text-lg whitespace-nowrap", ink)}>
          Datafax
        </span>
      </div>

      {hasFrontData && (
        <div className="flex flex-col gap-3 p-3 bg-card-face text-2ed-black">
          <Heading className={FACE_HEADING}>{unitTypeName} data</Heading>
          <div className="flex flex-col md:flex-row gap-4">
            {image && (
              <div className="w-full md:w-56 shrink-0">
                <ImageWithCredit
                  src={`images/${image.file_name}`}
                  title={image.title}
                  artist={image.artist}
                  dimensions={dimensionsOf(image)}
                  aspect="aspect-retro"
                  width="side-from-md"
                />
              </div>
            )}
            <dl className="flex flex-col gap-1.5 min-w-0 grow text-sm">
              {runs.map((run) => (
                <Run
                  key={run.label}
                  label={run.label}
                  marker={annotationMarker(run.field)}
                >
                  {run.value}
                </Run>
              ))}
              {Boolean(weaponGroups.length) && (
                <Run label="Weapons" marker={annotationMarker("weapons")}>
                  {weaponGroups.map((group) => {
                    const targeters = group.members.every(
                      ({ targeter }) => targeter,
                    );

                    return (
                      <Fragment key={group.key}>
                        {group.members.length > 1 && "Either "}
                        {joinOr(
                          group.members.map((weapon) => (
                            <Fragment key={weapon.id}>
                              {weapon.quantity > 1 && (
                                <>{weapon.quantity} &times; </>
                              )}
                              <Link
                                className={LINK}
                                href={`/wargear/weapons#${generateAnchorId(weapon.weapons.name)}`}
                              >
                                {weapon.name_as_printed ?? weapon.weapons.name}
                              </Link>
                              {builtIn(weapon)}
                              {weapon.linked && <>, {weapon.linked}</>}
                              {!group.shared && fitting(weapon)}
                              {!targeters && weapon.targeter && TARGETER}
                              {group.members.length > 1 &&
                                weapon.points !== null && (
                                  <> at {cost(weapon.points)}</>
                                )}
                            </Fragment>
                          )),
                        )}
                        {group.shared && fitting(group.members[0])}
                        {targeters && TARGETER}
                        {group.members.every(({ optional }) => optional) && (
                          <>
                            {" may be fitted"}
                            {replacement(group.members)}
                          </>
                        )}
                        {group.members.length === 1 &&
                          group.members[0].points !== null && (
                            <>, at {cost(group.members[0].points)}</>
                          )}
                        {". "}
                      </Fragment>
                    );
                  })}
                </Run>
              )}
              {datafax.deployment && (
                <Run label="Deployment">{datafax.deployment}</Run>
              )}
              {datafax.note && (
                <Run label="Special">
                  <div
                    className="dynamic-content compact flex flex-col gap-2"
                    dangerouslySetInnerHTML={{
                      __html: markExtensions(datafax.note),
                    }}
                  />
                </Run>
              )}
            </dl>
          </div>
          {Boolean(datafax.datafax_annotations.length) && (
            <div className="flex flex-col gap-1 text-xs">
              {datafax.datafax_annotations.map((annotation, index) => (
                <p key={annotation.id}>
                  <sup>{marker(footnotes.length + index)}</sup>{" "}
                  <span
                    className="dynamic-content compact"
                    dangerouslySetInnerHTML={{
                      __html: markExtensions(annotation.note),
                    }}
                  />
                </p>
              ))}
            </div>
          )}
          {Boolean(weaponData.length) && (
            <div className="flex flex-col gap-2">
              <Subheading className={SUB_HEADING}>Weapon data</Subheading>
              {weaponData.map((weapon) => {
                const specials = [
                  ...new Set(
                    weapon.profiles.flatMap((profile) =>
                      forBearer(profile.weapon_special_rules, "Vehicle").map(
                        ({ name }) => name,
                      ),
                    ),
                  ),
                ];

                return (
                  <WeaponStrip
                    key={weapon.name}
                    as="h6"
                    surface="card"
                    name={weapon.name}
                    special={
                      specials.length
                        ? specials.map((name, index) => (
                            <Fragment key={name}>
                              {index > 0 && MIDDOT}
                              <Link
                                className={LINK}
                                href={`/wargear/weapons#${generateAnchorId(name)}_Rule`}
                              >
                                {name}
                              </Link>
                            </Fragment>
                          ))
                        : undefined
                    }
                    profiles={weapon.profiles.map((profile) => ({
                      key: profile.id,
                      label:
                        weapon.profiles.length > 1 || profile.points !== null
                          ? [
                              profile.name,
                              profile.points === null
                                ? null
                                : cost(profile.points),
                            ]
                              .filter((part) => part !== null)
                              .join(MIDDOT)
                          : null,
                      cells: rangedCells(profile),
                    }))}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}

      {hasDamageData && (
        <div className="grid lg:grid-cols-2 gap-3 p-3 bg-card-face text-2ed-black">
          {damageColumns.map((column, index) => (
            <div key={index} className="flex flex-col gap-3">
              {column.map(({ key, node }) => (
                <Fragment key={key}>{node}</Fragment>
              ))}
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-x-4 gap-y-4 px-1">
        <p className={clsx("font-block text-xs", ink)}>{origin}</p>
      </div>
    </section>
  );
};
