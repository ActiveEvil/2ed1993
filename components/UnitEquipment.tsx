import {
  LabelledGroup,
  LabelledRow,
  LabelledTable,
} from "@/components/CharacteristicProfile";
import { LINK, OptionSentence, isBlockHtml } from "@/components/OptionSentence";
import {
  generateAnchorId,
  ruleHref,
  vehicleCardHref,
  wargearCardHref,
} from "@/lib/anchors";
import { markExtensions } from "@/lib/magazine";
import {
  type OptionGroup,
  optionNeighbours,
  optionOrder,
} from "@/lib/option-order";
import {
  DASH,
  type EquipmentOption,
  TIMES,
  type VehicleCardRef,
  type WargearCardRef,
} from "@/lib/option-scope";
import { clsx } from "clsx";
import Link from "next/link";
import { Fragment } from "react";

export const cards = (count: number): string =>
  `${count} wargear card${count === 1 ? "" : "s"}`;

export const ruleName = (name: string): string => name.split(" (")[0];

type ProfileWeapon = {
  id: number;
  quantity: number;
  alternative: number;
  position: number;
  weapons: { name: string };
};

type ProfileArmour = {
  armour_id: number;
  position: number;
  alternative: number;
  save_override: string | null;
  armour: { name: string };
};

type ProfileWargearCard = {
  position: number;
  card: WargearCardRef;
};

type ProfileVehicleCard = {
  position: number;
  card: VehicleCardRef;
};

export type EquipmentProfile = {
  id: number;
  name: string;
  models_min: number;
  models_max: number | null;
  unit_profile_weapons: ProfileWeapon[];
  unit_profile_armour: ProfileArmour[];
  unit_profile_wargear_cards: ProfileWargearCard[];
  unit_profile_vehicle_cards: ProfileVehicleCard[];
};

export type SpecialRule = {
  id: number;
  name: string;
  rule: string | null;
  rule_id: number | null;
  anchor: string | null;
  wargear_items: { id: number }[];
  rules: {
    id: number;
    name: string;
    rule_categories: { slug: string };
  } | null;
};

export type SpecialRuleAssignment = {
  position: number;
  note: string | null;
  unit_profile_id: number | null;
  rule: SpecialRule | null;
};

export type EquipmentUnit = {
  id: number;
  name: string;
  unit_profiles: EquipmentProfile[];
  unit_options: EquipmentOption[];
  unit_special_rule_assignments: SpecialRuleAssignment[];
};

const Loadout: React.FC<{
  weapons: ProfileWeapon[];
  armour?: ProfileArmour[];
}> = ({ weapons, armour = [] }): React.JSX.Element => {
  const alternatives = new Map<number, ProfileWeapon[]>();

  for (const weapon of weapons) {
    const bucket = alternatives.get(weapon.alternative) ?? [];
    bucket.push(weapon);
    alternatives.set(weapon.alternative, bucket);
  }

  const armourByAlternative = new Map<number, ProfileArmour[]>();

  for (const piece of armour) {
    const bucket = armourByAlternative.get(piece.alternative) ?? [];
    bucket.push(piece);
    armourByAlternative.set(piece.alternative, bucket);
  }

  const loadouts = [...alternatives.entries()].sort(([a], [b]) => a - b);

  return (
    <>
      {loadouts.map(([alternative, group], loadout) => (
        <Fragment key={alternative}>
          {loadout > 0 && (
            <span className="font-subtitle">{" \u2014or\u2014 "}</span>
          )}
          {group.map((weapon, index) => (
            <Fragment key={weapon.id}>
              {index > 0 && ", "}
              {weapon.quantity > 1 && `${weapon.quantity} ${TIMES} `}
              <Link
                className={LINK}
                href={`/wargear/weapons#${generateAnchorId(weapon.weapons.name)}`}
              >
                {weapon.weapons.name}
              </Link>
            </Fragment>
          ))}
          {(armourByAlternative.get(alternative) ?? []).map((piece) => (
            <Fragment key={`armour-${piece.armour_id}`}>
              {", "}
              <Link
                className={LINK}
                href={`/wargear/armour#${generateAnchorId(piece.armour.name)}`}
              >
                {piece.armour.name}
              </Link>
              {piece.save_override && ` (${piece.save_override})`}
            </Fragment>
          ))}
        </Fragment>
      ))}
    </>
  );
};

const loadoutKey = (profile: {
  unit_profile_weapons: ProfileWeapon[];
  unit_profile_armour: ProfileArmour[];
}): string =>
  [
    profile.unit_profile_weapons
      .map((w) => `${w.alternative}:${w.quantity}:${w.weapons.name}`)
      .join("|"),
    profile.unit_profile_armour
      .filter((piece) => piece.alternative !== 0)
      .map(
        (piece) =>
          `${piece.alternative}:${piece.armour.name}:${piece.save_override ?? ""}`,
      )
      .join("|"),
  ].join("~");

const ArmourLinks: React.FC<{ armour: ProfileArmour[] }> = ({
  armour,
}): React.JSX.Element => (
  <>
    {armour.map((piece, index) => (
      <Fragment key={piece.armour_id}>
        {index > 0 && ", "}
        <Link
          className={LINK}
          href={`/wargear/armour#${generateAnchorId(piece.armour.name)}`}
        >
          {piece.armour.name}
        </Link>
        {piece.save_override && ` (${piece.save_override})`}
      </Fragment>
    ))}
  </>
);

export const unitHasEquipment = (unit: EquipmentUnit): boolean =>
  Boolean(
    unit.unit_profiles.some(
      (profile) =>
        profile.unit_profile_weapons.length ||
        profile.unit_profile_armour.length ||
        profile.unit_profile_wargear_cards.length ||
        profile.unit_profile_vehicle_cards.length,
    ) ||
    unit.unit_options.length ||
    unit.unit_special_rule_assignments.length,
  );

export const UnitEquipment: React.FC<{
  unit: EquipmentUnit;
  compact?: boolean;
  className?: string;
  categoryHref?: (category: string) => string | null;
  rulesSlug?: string | null;
  optionCosts?: ReadonlyMap<number, string>;
  wargearCardsMax?: number | null;
  entryAnchor?: (unitName: string) => string;
  sectionRules?: ReadonlyMap<number, string>;
}> = ({
  unit,
  compact = false,
  className,
  categoryHref,
  rulesSlug,
  optionCosts,
  wargearCardsMax,
  entryAnchor = generateAnchorId,
  sectionRules,
}): React.JSX.Element | null => {
  const profiles = unit.unit_profiles;
  const options = unit.unit_options;
  const proseClass = clsx("dynamic-content", compact ? "compact" : "measure");
  const named = profiles.length > 1;
  const specialRules = unit.unit_special_rule_assignments.flatMap(
    (assignment) =>
      assignment.rule
        ? [
            {
              kind: "rule" as const,
              key: `Rule-${assignment.rule.id}`,
              note: assignment.note,
              rule: assignment.rule,
              profile: named
                ? (profiles.find(({ id }) => id === assignment.unit_profile_id)
                    ?.name ?? null)
                : null,
            },
          ]
        : [],
  );
  const armed = profiles.filter(
    (profile) => profile.unit_profile_weapons.length,
  );
  const universalArmour = (profile: EquipmentProfile): ProfileArmour[] =>
    profile.unit_profile_armour.filter((piece) => piece.alternative === 0);
  const scopedArmour = (profile: EquipmentProfile): ProfileArmour[] =>
    profile.unit_profile_armour.filter((piece) => piece.alternative !== 0);
  const armoured = profiles.filter(
    (profile) => universalArmour(profile).length,
  );
  const armourKey = (profile: EquipmentProfile): string =>
    universalArmour(profile)
      .map((piece) => `${piece.armour.name}:${piece.save_override ?? ""}`)
      .join(", ");
  const sharedArmour =
    armoured.length === profiles.length &&
    armoured.every((profile) => armourKey(profile) === armourKey(armoured[0]));
  const sharedWeapons =
    armed.length > 0 &&
    armed.length === profiles.length &&
    armed.every((profile) => loadoutKey(profile) === loadoutKey(armed[0]));
  const wargearCardGrants = profiles.flatMap((profile) =>
    profile.unit_profile_wargear_cards.map((entry) => ({
      key: `wargear-card-${profile.id}-${entry.position}`,
      owner: named ? profile.name : null,
      name: entry.card.name,
      href: wargearCardHref(entry.card),
    })),
  );
  const vehicleCardGrants = [
    ...profiles.flatMap((profile) =>
      profile.unit_profile_vehicle_cards.map((entry) => ({
        key: `vehicle-card-${profile.id}-${entry.position}`,
        owner: named ? profile.name : null,
        name: entry.card.name,
        href: vehicleCardHref(entry.card),
      })),
    ),
    ...options.flatMap((option) =>
      option.vehicle_card
        ? [
            {
              key: `vehicle-card-option-${option.id}`,
              owner: option.profile?.name ?? null,
              name: option.vehicle_card.name,
              href: vehicleCardHref(option.vehicle_card),
            },
          ]
        : [],
    ),
  ];
  const wargearAllowanceText =
    wargearCardsMax != null ? (
      <>
        {wargearCardsMax === 0 ? "no " : `up to ${wargearCardsMax} `}
        <Link className={LINK} href="/wargear/wargear-cards">
          {`wargear card${wargearCardsMax === 1 ? "" : "s"}`}
        </Link>
      </>
    ) : null;

  if (
    !armed.length &&
    !armoured.length &&
    !options.length &&
    !specialRules.length &&
    !wargearCardGrants.length &&
    !vehicleCardGrants.length &&
    !wargearAllowanceText
  ) {
    return null;
  }

  return (
    <LabelledTable
      caption={`${unit.name} equipment and options`}
      compact={compact}
      className={className}
    >
      {Boolean(armed.length) && (
        <LabelledGroup>
          {sharedWeapons ? (
            <LabelledRow label="Weapons" compact={compact}>
              <Loadout
                weapons={armed[0].unit_profile_weapons}
                armour={scopedArmour(armed[0])}
              />
            </LabelledRow>
          ) : (
            armed.map((profile, index) => (
              <LabelledRow
                key={`weapons-${profile.id}`}
                label="Weapons"
                repeated={index > 0}
                compact={compact}
              >
                {named && (
                  <>
                    <strong>{profile.name}</strong>
                    {` ${DASH} `}
                  </>
                )}
                <Loadout
                  weapons={profile.unit_profile_weapons}
                  armour={scopedArmour(profile)}
                />
              </LabelledRow>
            ))
          )}
        </LabelledGroup>
      )}
      {Boolean(armoured.length) && (
        <LabelledGroup>
          {sharedArmour ? (
            <LabelledRow label="Armour" compact={compact}>
              <ArmourLinks armour={universalArmour(armoured[0])} />
            </LabelledRow>
          ) : (
            armoured.map((profile, index) => (
              <LabelledRow
                key={`armour-${profile.id}`}
                label="Armour"
                repeated={index > 0}
                compact={compact}
              >
                {named && (
                  <>
                    <strong>{profile.name}</strong>
                    {` ${DASH} `}
                  </>
                )}
                <ArmourLinks armour={universalArmour(profile)} />
              </LabelledRow>
            ))
          )}
        </LabelledGroup>
      )}
      {(() => {
        const ordered = optionOrder(options);
        const optionRows = (group: OptionGroup, label: string) =>
          ordered[group].map((option) => ({
            kind: "option" as const,
            key: `${label}-${option.id}`,
            group,
            option,
          }));
        const wargearRows = [
          ...wargearCardGrants.map((grant) => ({
            kind: "card" as const,
            key: grant.key,
            owner: grant.owner,
            name: grant.name,
            href: grant.href,
          })),
          ...optionRows("wargear", "Wargear"),
        ];

        return [
          {
            label: "Wargear",
            rows: wargearRows.length
              ? wargearRows
              : wargearAllowanceText
                ? [{ kind: "allowance" as const, key: "wargear-allowance" }]
                : [],
          },
          {
            label: "Vehicle",
            rows: vehicleCardGrants.map((grant) => ({
              kind: "card" as const,
              ...grant,
            })),
          },
          {
            label: "Special",
            rows: [...optionRows("special", "Special"), ...specialRules],
          },
          {
            label: "Support",
            rows: optionRows("support", "Support"),
          },
        ].map(
          ({ label, rows }) =>
            Boolean(rows.length) && (
              <LabelledGroup key={label}>
                {rows.map((row, index) => {
                  const showWargearPrefix =
                    label === "Wargear" &&
                    index === 0 &&
                    Boolean(wargearAllowanceText) &&
                    row.kind !== "allowance";
                  const wargearPrefix = showWargearPrefix ? (
                    <>
                      {wargearAllowanceText}
                      {", "}
                    </>
                  ) : null;

                  if (row.kind === "allowance") {
                    return (
                      <LabelledRow
                        key={row.key}
                        label={label}
                        repeated={index > 0}
                        compact={compact}
                      >
                        {wargearAllowanceText}
                        {"."}
                      </LabelledRow>
                    );
                  }

                  if (row.kind === "rule") {
                    const linked = row.rule.rules;
                    const display = ruleName(row.rule.name);
                    const article = sectionRules?.get(row.rule.id);
                    const href =
                      article !== undefined
                        ? `#${article}`
                        : linked
                          ? ruleHref(linked, row.rule.anchor)
                          : rulesSlug && !row.rule.wargear_items.length
                            ? `/rules/${rulesSlug}#${generateAnchorId(row.rule.name)}`
                            : null;
                    const prose =
                      article === undefined && row.rule.rule
                        ? markExtensions(row.rule.rule)
                        : null;
                    const note = row.note ? markExtensions(row.note) : null;
                    const blockProse = isBlockHtml(prose);
                    const blockNote = isBlockHtml(note);

                    return (
                      <LabelledRow
                        key={row.key}
                        label={label}
                        repeated={index > 0}
                        compact={compact}
                      >
                        {row.profile && (
                          <>
                            <strong>{row.profile}</strong>
                            {` ${DASH} `}
                          </>
                        )}
                        <strong className={blockProse ? "block" : undefined}>
                          {href ? (
                            <Link className={LINK} href={href}>
                              {display}
                            </Link>
                          ) : (
                            display
                          )}
                        </strong>
                        {!blockProse && Boolean(prose || note) && ` ${DASH} `}
                        {prose &&
                          (blockProse ? (
                            <div
                              className={proseClass}
                              dangerouslySetInnerHTML={{ __html: prose }}
                            />
                          ) : (
                            <span
                              className={proseClass}
                              dangerouslySetInnerHTML={{ __html: prose }}
                            />
                          ))}
                        {note && (
                          <>
                            {prose && !blockProse && " "}
                            {blockNote ? (
                              <div
                                className="dynamic-content compact"
                                dangerouslySetInnerHTML={{ __html: note }}
                              />
                            ) : (
                              <span
                                className="dynamic-content compact"
                                dangerouslySetInnerHTML={{ __html: note }}
                              />
                            )}
                          </>
                        )}
                      </LabelledRow>
                    );
                  }

                  if (row.kind === "card") {
                    return (
                      <LabelledRow
                        key={row.key}
                        label={label}
                        repeated={index > 0}
                        compact={compact}
                      >
                        {wargearPrefix}
                        {row.owner && (
                          <>
                            <strong>{row.owner}</strong>
                            {` ${DASH} `}
                          </>
                        )}
                        <Link className={LINK} href={row.href}>
                          {row.name}
                        </Link>
                        {"."}
                      </LabelledRow>
                    );
                  }

                  const option = row.option;

                  return (
                    <LabelledRow
                      key={row.key}
                      label={label}
                      repeated={index > 0}
                      compact={compact}
                    >
                      {wargearPrefix}
                      <OptionSentence
                        option={option}
                        {...optionNeighbours(ordered[row.group], option)}
                        profiles={profiles}
                        unitId={unit.id}
                        cost={optionCosts?.get(option.id)}
                        entryAnchor={entryAnchor}
                        categoryHref={categoryHref}
                      />
                    </LabelledRow>
                  );
                })}
              </LabelledGroup>
            ),
        );
      })()}
    </LabelledTable>
  );
};
