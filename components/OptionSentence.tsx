import { number } from "@/lib/allowance";
import { generateAnchorId, wargearCardHref } from "@/lib/anchors";
import type { GrantMode } from "@/lib/catalogue";
import { markExtensions } from "@/lib/magazine";
import type { OptionGroup } from "@/lib/option-order";
import Link from "next/link";
import { Fragment } from "react";

export const DASH = "–";
export const TIMES = "×";
const OR = "\u2014or\u2014 ";
export const LINK = "underline underline-offset-4";
const BLOCK_HTML = /<(p|section|ul)(\s|>)/i;
const ANCHOR_TAG = /<\/?a(\s[^>]*)?>/gi;

export const isBlockHtml = (html: string | null): boolean =>
  Boolean(html && BLOCK_HTML.test(html));

export type WargearCardRef = {
  name: string;
  origin: string;
  wargear_cards_availabilities: {
    availabilities: { name: string; position: number } | null;
  }[];
};

export type VehicleCardRef = {
  name: string;
  origin: string;
  vehicle_cards_availabilities: {
    availabilities: { name: string; position: number } | null;
  }[];
};

export type EquipmentOption = {
  id: number;
  option_group: OptionGroup;
  alternative: number;
  optional: boolean;
  models_min: number | null;
  models_max: number | null;
  models_per: number | null;
  whole_unit: boolean;
  quantity: number | null;
  grant_mode: GrantMode | null;
  restriction: string | null;
  note: string | null;
  profile: { name: string } | null;
  upgrade: { name: string; units: { id: number; name: string } } | null;
  replaces: { name: string } | null;
  grants: { name: string } | null;
  grants_armour: { name: string } | null;
  replaces_armour: { name: string } | null;
  card: WargearCardRef | null;
  vehicle_card: VehicleCardRef | null;
  unit_option_categories: {
    position: number;
    wargear_categories: {
      category: string;
      wargear_items: { special_rule_id: number | null }[];
    };
  }[];
};

export type SentenceProfile = {
  name: string;
  models_min: number;
  models_max: number | null;
};

const Sections: React.FC<{
  sections: string[];
  categoryHref?: (category: string) => string | null;
}> = ({ sections, categoryHref }): React.JSX.Element => (
  <>
    {sections.map((section, index) => {
      const href = categoryHref?.(section) ?? null;

      return (
        <Fragment key={section}>
          {index > 0 && ", "}
          {href ? (
            <Link className={LINK} href={href}>
              {section}
            </Link>
          ) : (
            section
          )}
        </Fragment>
      );
    })}
  </>
);

const grantsRules = (option: EquipmentOption): boolean =>
  option.unit_option_categories.length > 0 &&
  option.unit_option_categories.every(
    ({ wargear_categories: { wargear_items } }) =>
      wargear_items.length > 0 &&
      wargear_items.every(({ special_rule_id }) => special_rule_id !== null),
  );

const ruleNoun = (sections: string[]): readonly [string, string] => {
  const words = new Set(
    sections.map((section) =>
      section.slice(section.lastIndexOf(" ") + 1).toLowerCase(),
    ),
  );
  const many = words.size === 1 ? [...words][0] : "abilities";

  return [
    many.endsWith("ies") ? `${many.slice(0, -3)}y` : many.replace(/s$/, ""),
    many,
  ];
};

const weaponHref = (name: string): string =>
  `/wargear/weapons#${generateAnchorId(name)}`;

const armourHref = (name: string): string =>
  `/wargear/armour#${generateAnchorId(name)}`;

const scopeOf = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): string | null => {
  const isSingleModelUnit = profiles.every(
    (profile) => profile.models_max === 1,
  );
  const grantee = option.profile
    ? profiles.find(({ name }) => name === option.profile?.name)
    : undefined;

  if (!isSingleModelUnit && option.whole_unit && grantsRules(option)) {
    return "The unit";
  }

  const starting = profiles.filter(({ models_min }) => models_min > 0);
  const wholeStarting =
    !option.profile ||
    (starting.length === 1 && starting[0].name === option.profile.name);

  return isSingleModelUnit
    ? null
    : option.models_max === null
      ? option.whole_unit
        ? option.optional && wholeStarting
          ? "The whole unit"
          : option.profile
            ? "all models"
            : "All models"
        : option.profile
          ? grantee && grantee.models_max !== 1
            ? "any model"
            : null
          : "Any model"
      : option.models_per !== null
        ? `up to ${option.models_max} in ${option.models_per}`
        : option.models_min === option.models_max
          ? `${option.models_max} model${option.models_max === 1 ? "" : "s"}`
          : option.models_min === null
            ? `up to ${option.models_max} model${option.models_max === 1 ? "" : "s"}`
            : `${option.models_min}${DASH}${option.models_max} models`;
};

const leadProfileOf = (scope: string | null, option: EquipmentOption) =>
  scope === "The whole unit" ? null : option.profile;

export const hasLead = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): boolean => {
  const scope = scopeOf(profiles, option);
  return Boolean(leadProfileOf(scope, option) || scope);
};

export const sharesLead = (
  profiles: SentenceProfile[],
  a: EquipmentOption,
  b: EquipmentOption,
): boolean =>
  a.profile?.name === b.profile?.name &&
  scopeOf(profiles, a) === scopeOf(profiles, b);

const ANY_OF_SCOPES: ReadonlySet<string | null> = new Set([
  "The whole unit",
  "Any model",
  "any model",
]);

export const leadsAnyOf = (
  profiles: SentenceProfile[],
  option: EquipmentOption,
): boolean => ANY_OF_SCOPES.has(scopeOf(profiles, option));

export const OptionSentence: React.FC<{
  option: EquipmentOption;
  previous: EquipmentOption | null;
  members: EquipmentOption[];
  profiles: SentenceProfile[];
  unitId: number;
  cost?: string | null;
  entryAnchor?: (unitName: string) => string;
  categoryHref?: (category: string) => string | null;
  links?: boolean;
  part?: "lead" | "rest";
  of?: "one" | "any";
  stop?: boolean;
}> = ({
  option,
  previous,
  members,
  profiles,
  unitId,
  cost = null,
  entryAnchor = generateAnchorId,
  categoryHref,
  links = true,
  part,
  of = "one",
  stop = true,
}): React.JSX.Element => {
  const continuation =
    option.alternative !== 0 && previous?.alternative === option.alternative;
  const sections = option.unit_option_categories.map(
    ({ wargear_categories }) => wargear_categories.category,
  );
  const scope = scopeOf(profiles, option);
  const lead =
    !continuation ||
    !previous ||
    previous.profile?.name !== option.profile?.name ||
    scopeOf(profiles, previous) !== scope;
  const granted = Boolean(
    sections.length ||
    option.upgrade ||
    option.grants ||
    option.grants_armour ||
    option.card,
  );
  const compulsory = members.every(({ optional }) => !optional);
  const crew = option.grant_mode === "crew";
  const mustTake = compulsory && granted && !continuation && !crew;
  const rules = grantsRules(option);
  const noun = rules
    ? ruleNoun(sections)
    : sections.every((section) => section.includes("Weapons"))
      ? (["weapon", "weapons"] as const)
      : crew
        ? (["piece", "pieces"] as const)
        : (["item", "equipment"] as const);
  const counted =
    option.quantity === null
      ? noun[1]
      : option.quantity === 1
        ? `one ${noun[0]}`
        : `${number(option.quantity)} different ${noun[1]}`;
  const marked = option.note ? markExtensions(option.note) : null;
  const note = marked && !links ? marked.replace(ANCHOR_TAG, "") : marked;
  const blockNote = isBlockHtml(note);
  const leadProfile = leadProfileOf(scope, option);
  const leadIn = part !== "rest" && lead && Boolean(leadProfile || scope);
  const structured =
    leadIn || granted || Boolean(option.replaces || option.replaces_armour);
  const bare =
    !sections.length && !option.upgrade && !option.replaces && !compulsory;
  const equipped = bare && part !== "rest";
  const replacesOnly =
    !granted && Boolean(option.replaces || option.replaces_armour);
  const card = option.card;
  const named = (
    name: string,
    href: (name: string) => string,
  ): React.ReactNode =>
    links ? (
      <Link className={LINK} href={href(name)}>
        {name}
      </Link>
    ) : (
      name
    );

  if (part === "lead") {
    return (
      <>
        <strong>
          {leadProfile?.name}
          {leadProfile && scope && ", "}
          {scope}
        </strong>
        {` ${DASH} ${of} of`}
      </>
    );
  }

  return (
    <>
      {continuation && part !== "rest" && (
        <span className="font-subtitle">{OR}</span>
      )}
      {leadIn && leadProfile && <strong>{leadProfile.name}</strong>}
      {leadIn && scope && (
        <strong>
          {leadProfile && ", "}
          {scope}
        </strong>
      )}
      {leadIn &&
        Boolean(granted || option.replaces || option.replaces_armour) &&
        ` ${DASH} `}
      {mustTake && (option.upgrade ? "must be " : "must take ")}
      {option.upgrade && (
        <>
          {"upgraded to "}
          {option.upgrade.units.id === unitId
            ? option.upgrade.name
            : named(
                option.upgrade.units.name,
                (name) => `#${entryAnchor(name)}`,
              )}
        </>
      )}
      {option.grants && (
        <>
          {equipped && "equipped with "}
          {crew &&
            !sections.length &&
            `${scope?.endsWith("models") ? "crew" : "crews"} ${
              option.quantity !== null && option.quantity > 1
                ? ""
                : /^[aeiou]/i.test(option.grants.name)
                  ? "an "
                  : "a "
            }`}
          {option.quantity !== null &&
            option.quantity > 1 &&
            `${option.quantity} ${TIMES} `}
          {named(option.grants.name, weaponHref)}
        </>
      )}
      {option.grants_armour && (
        <>
          {option.grants && ", "}
          {!option.grants && equipped && "equipped with "}
          {named(option.grants_armour.name, armourHref)}
        </>
      )}
      {card && (
        <>
          {(option.grants || option.grants_armour) && ", "}
          {!option.grants &&
            !option.grants_armour &&
            equipped &&
            "equipped with "}
          {option.quantity !== null &&
            option.quantity > 1 &&
            `${option.quantity} ${TIMES} `}
          {named(card.name, () => wargearCardHref(card))}
        </>
      )}
      {Boolean(sections.length) && (
        <>
          {option.grant_mode === "add"
            ? rules
              ? `${counted} from `
              : `${option.quantity === null ? `additional ${noun[1]}` : option.quantity === 1 ? `an additional ${noun[0]}` : `${option.quantity} additional ${noun[1]}`} from `
            : option.grant_mode === "replace"
              ? `${option.quantity === null ? noun[1] : option.quantity === 1 ? `one ${noun[0]}` : `${option.quantity} ${noun[1]}`} from `
              : option.grant_mode === "add_or_replace"
                ? "additional or alternative weapons from "
                : option.grant_mode === "take_any"
                  ? rules
                    ? `${option.quantity === null ? `any ${noun[1]}` : `up to ${counted}`} from `
                    : "any combination from "
                  : crew
                    ? `${scope?.endsWith("models") ? "crew" : "crews"} ${option.quantity === null ? noun[1] : option.quantity === 1 ? `one ${noun[0]}` : `${option.quantity} ${noun[1]}`} from `
                    : ""}
          <Sections
            sections={sections}
            categoryHref={links ? categoryHref : undefined}
          />
        </>
      )}
      {option.grant_mode === "replace" &&
        !option.replaces &&
        Boolean(sections.length) &&
        ", in place of a weapon carried"}
      {!replacesOnly && option.replaces && (
        <>
          {", in place of "}
          {named(option.replaces.name, weaponHref)}
        </>
      )}
      {!replacesOnly && option.replaces_armour && (
        <>
          {option.replaces ? ", " : ", in place of "}
          {named(option.replaces_armour.name, armourHref)}
        </>
      )}
      {structured &&
        !replacesOnly &&
        (stop || Boolean(cost) || (note !== null && !blockNote)) &&
        ". "}
      {note && !blockNote && (
        <span
          className="dynamic-content compact"
          dangerouslySetInnerHTML={{ __html: note }}
        />
      )}
      {cost && (
        <>
          {" "}
          <strong>{cost}</strong>
        </>
      )}
      {note && blockNote && (
        <div
          className="dynamic-content compact"
          dangerouslySetInnerHTML={{ __html: note }}
        />
      )}
      {option.restriction && (
        <span className="block">{option.restriction}</span>
      )}
    </>
  );
};
