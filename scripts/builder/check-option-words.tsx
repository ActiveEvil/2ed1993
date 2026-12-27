import { ROUGH_RIDERS } from "@/app/design/fixtures";
import { OptionSentence } from "@/components/OptionSentence";
import { type EquipmentUnit, UnitEquipment } from "@/components/UnitEquipment";
import { generateAnchorId } from "@/lib/anchors";
import { type Catalogue, loadCatalogue } from "@/lib/catalogue";
import {
  OPTION_GROUPS,
  optionNeighbours,
  optionOrder,
} from "@/lib/option-order";
import { type EquipmentOption, type SentenceProfile } from "@/lib/option-scope";
import { equipmentOption } from "@/lib/option-words";
import { assertNoQueryErrors } from "@/lib/query-errors";
import { createHash } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";

const CONTEXT = "scripts/builder/check-option-words";
const COST = "+99 points";

const sectionHref = (category: string): string =>
  `#${generateAnchorId(category)}`;

const md5 = (text: string): string =>
  createHash("md5").update(text).digest("hex");

const wargearCardsMax = (
  profiles: { wargear_cards_max: number | null }[],
): number | null =>
  profiles.length > 0 &&
  profiles.every(
    (profile) => profile.wargear_cards_max === profiles[0].wargear_cards_max,
  )
    ? profiles[0].wargear_cards_max
    : null;

const markup = (unit: EquipmentUnit, cardsMax: number | null = null): string =>
  renderToStaticMarkup(
    <UnitEquipment
      unit={unit}
      compact
      categoryHref={sectionHref}
      optionCosts={new Map(unit.unit_options.map(({ id }) => [id, COST]))}
      wargearCardsMax={cardsMax}
    />,
  );

const words = (
  group: EquipmentOption[],
  option: EquipmentOption,
  profiles: SentenceProfile[],
  unitId: number,
  links: boolean,
): string =>
  renderToStaticMarkup(
    <OptionSentence
      option={option}
      {...optionNeighbours(group, option)}
      profiles={profiles}
      unitId={unitId}
      cost={COST}
      categoryHref={sectionHref}
      links={links}
    />,
  )
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

function compareUnit(catalogue: Catalogue, unit: EquipmentUnit) {
  const problems: string[] = [];
  const profiles =
    catalogue.units.find(({ id }) => id === unit.id)?.unit_profiles ?? [];
  const built = catalogue.unitOptions
    .filter(({ unit_id }) => unit_id === unit.id)
    .map((option) => equipmentOption(catalogue, option));
  const fromPage = optionOrder(unit.unit_options);
  const fromCatalogue = optionOrder(built);
  const ids = new Set([...unit.unit_options, ...built].map(({ id }) => id));

  for (const id of ids) {
    const [page, catalogued] = [
      { order: fromPage, profiles: unit.unit_profiles, links: true },
      { order: fromCatalogue, profiles, links: false },
    ].map((side) => {
      for (const group of OPTION_GROUPS) {
        const option = side.order[group].find((each) => each.id === id);

        if (option) {
          return `${group}: ${words(side.order[group], option, side.profiles, unit.id, side.links)}`;
        }
      }

      return "not listed";
    });

    if (page !== catalogued) {
      problems.push(
        `FAIL option ${id} (${unit.name})\n    page:      ${page}\n    catalogue: ${catalogued}`,
      );
    }
  }

  return { cases: ids.size, problems };
}

// lib/supabase builds its client on import, so the fixture run must not load it.
async function checkLists(): Promise<number> {
  const { supabase } = await import("@/lib/supabase");
  const { loadList } = await import("@/lib/list-page");
  const lists = await supabase
    .from("army_lists")
    .select("id, slug, factions!inner(slug)")
    .order("id");

  assertNoQueryErrors(CONTEXT, lists.error);

  let cases = 0;
  let failures = 0;

  for (const { id, slug, factions } of lists.data ?? []) {
    const [page, catalogue] = await Promise.all([
      loadList(factions.slug, slug),
      loadCatalogue(supabase, id),
    ]);

    assertNoQueryErrors(CONTEXT, page.error);

    if (!catalogue) {
      throw new Error(`${CONTEXT}: list ${id} has no catalogue`);
    }

    const entries = (page.data?.unit_categories ?? []).flatMap(
      ({ army_list_entries }) => army_list_entries,
    );
    const rendered = entries.map((entry) =>
      markup(
        {
          ...entry.units,
          unit_special_rule_assignments:
            entry.units.unit_special_rule_assignments.filter(
              ({ army_list_entry_id }) =>
                army_list_entry_id === null || army_list_entry_id === entry.id,
            ),
        },
        wargearCardsMax(entry.units.unit_profiles),
      ),
    );
    const units = new Map(entries.map(({ units }) => [units.id, units]));
    let listCases = 0;
    let listFailures = 0;

    for (const unit of units.values()) {
      const result = compareUnit(catalogue, unit);

      listCases += result.cases;
      listFailures += result.problems.length;
      result.problems.forEach((problem) => console.log(problem));
    }

    console.log(
      `list ${id} ${slug}: ${entries.length} units, markup md5 ${md5(rendered.join("\n"))}`,
    );
    console.log(
      `${listFailures === 0 ? "ok  " : "FAIL"} list ${id} ${slug}: options failed ${listFailures} of ${listCases}`,
    );
    cases += listCases;
    failures += listFailures;
  }

  console.log(`cases failed ${failures} of ${cases}`);

  return failures;
}

async function main(): Promise<number> {
  if (process.argv.includes("--fixture")) {
    console.log(`fixture markup md5 ${md5(markup(ROUGH_RIDERS.unit))}`);

    return 0;
  }

  return checkLists();
}

main().then(
  (failures) => process.exit(failures > 0 ? 1 : 0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
