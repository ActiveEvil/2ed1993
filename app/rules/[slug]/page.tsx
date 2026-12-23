import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CHIP_CLASS } from "@/components/Chip";
import { MagazineBand, SectionHeading } from "@/components/Heading";
import { Highlighter, HighlighterLink } from "@/components/Highlighter";
import { dimensionsOf } from "@/components/ImageWithCredit";
import { JumpBar } from "@/components/JumpBar";
import { Panel } from "@/components/Panel";
import { TitleBand } from "@/components/TitleBand";
import { generateAnchorId, hasFactionChapter, ruleHref } from "@/lib/anchors";
import { bandHeadings, markExtensions } from "@/lib/magazine";
import { joinWithinBudget, pageTitle } from "@/lib/metadata";
import { extractSubsections } from "@/lib/sections";
import { assertNoQueryErrors, supabase } from "@/lib/supabase";
import { clsx } from "clsx";
import { notFound } from "next/navigation";
import { Metadata } from "next/types";

export const revalidate = 3600;

export async function generateStaticParams() {
  return [];
}

const CONTEXT = "/rules/[slug]";

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const loadFactionRules = (factionId: number) =>
  supabase
    .from("unit_special_rule_assignments")
    .select(
      "rule:unit_special_rules(id, name, rule, anchor, wargear_items(id), rules(id, name, rule_categories(slug, name))), units!inner(id, name, source, faction_id, army_list_entries(id, unit_categories(army_lists(slug, factions(slug)))))",
    )
    .eq("units.faction_id", factionId)
    .is("army_list_entry_id", null)
    .order("id", { referencedTable: "units.army_list_entries" });

type AssignmentRow = NonNullable<
  Awaited<ReturnType<typeof loadFactionRules>>["data"]
>[number];

type Carrier = { id: number; name: string; href: string | null };

type FactionRule = {
  ruleId: number;
  name: string;
  anchor: string;
  prose: string;
  target: NonNullable<AssignmentRow["rule"]>["rules"];
  targetAnchor: string | null;
  source: string | null;
  carriers: Carrier[];
};

const carrierHref = (unit: AssignmentRow["units"]): string | null => {
  const list = unit.army_list_entries[0]?.unit_categories?.army_lists ?? null;

  return list
    ? `/factions/${list.factions.slug}/${list.slug}#${generateAnchorId(unit.name)}`
    : null;
};

const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name);

const collectFactionRules = (rows: AssignmentRow[]): FactionRule[] => {
  const collected = new Map<number, FactionRule>();

  for (const row of rows) {
    const rule = row.rule;

    if (!rule || rule.rule === null || !hasFactionChapter(rule)) {
      continue;
    }

    const entry = collected.get(rule.id) ?? {
      ruleId: rule.id,
      name: rule.name,
      anchor: generateAnchorId(rule.name),
      prose: rule.rule,
      target: rule.rules,
      targetAnchor: rule.anchor,
      source: row.units.source,
      carriers: [],
    };

    if (entry.source !== row.units.source) {
      entry.source = null;
    }

    if (!entry.carriers.some(({ id }) => id === row.units.id)) {
      entry.carriers.push({
        id: row.units.id,
        name: row.units.name,
        href: carrierHref(row.units),
      });
    }

    collected.set(rule.id, entry);
  }

  return [...collected.values()]
    .map((rule) => ({ ...rule, carriers: [...rule.carriers].sort(byName) }))
    .sort(byName);
};

const buildFactionRuleHtml = (
  rule: FactionRule,
  currentSlug: string,
  includePointer: boolean,
): string => {
  const parts: string[] = [];

  if (includePointer && rule.target) {
    const href = ruleHref(rule.target, rule.targetAnchor);
    const suffix =
      rule.target.rule_categories.slug === currentSlug
        ? "."
        : ` in ${escapeHtml(rule.target.rule_categories.name)}.`;

    parts.push(
      `<p>See <a href="${href}">${escapeHtml(rule.target.name)}</a>${suffix}</p>`,
    );
  }

  parts.push(rule.prose);

  if (rule.carriers.length > 0) {
    const names = rule.carriers.map((carrier) =>
      carrier.href
        ? `<a href="${carrier.href}">${escapeHtml(carrier.name)}</a>`
        : escapeHtml(carrier.name),
    );

    parts.push(`<p>Carried by ${names.join(", ")}.</p>`);
  }

  return parts.join("");
};

const GOLDEN_RULE_SLUG = "the-golden-rule";

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  const { data: category, error: categoryError } = await supabase
    .from("rule_categories")
    .select("name, faction_id, factions(name), rules(name, position)")
    .eq("slug", params.slug)
    .order("position", { referencedTable: "rules" })
    .single();

  assertNoQueryErrors(CONTEXT, categoryError);

  if (category) {
    const title = pageTitle(category.name);

    if (params.slug === GOLDEN_RULE_SLUG) {
      return {
        title,
        description:
          "The Golden Rule of Warhammer 40,000 2nd Edition, the one that says the players should agree how to settle anything the rules do not cover.",
      };
    }

    if (category.rules.length === 0 && category.factions) {
      const { data: assignments, error: assignmentsError } =
        category.faction_id === null
          ? { data: [] as AssignmentRow[], error: null }
          : await loadFactionRules(category.faction_id);

      assertNoQueryErrors(CONTEXT, assignmentsError);

      if (collectFactionRules(assignments ?? []).length === 0) {
        notFound();
      }

      return {
        title,
        description: `The special rules carried by ${category.factions.name} units in Warhammer 40,000 2nd Edition, listed with the units that have them.`,
      };
    }

    const ruleNames = category.rules.map(({ name }) => name);

    return {
      title,
      description: joinWithinBudget(
        ruleNames,
        `The ${category.name} in Warhammer 40,000 2nd Edition, covering `,
        ".",
      ),
    };
  }

  notFound();
}

export default async function Page(props: {
  params: Promise<{ slug: string }>;
}) {
  const params = await props.params;
  const { data: category, error: categoryError } = await supabase
    .from("rule_categories")
    .select(
      "name, faction_id, position, rule_sections(name, numbered), images(file_name, artist, title, width, height), rules(name, rule, source, position)",
    )
    .eq("slug", params.slug)
    .order("position", { referencedTable: "rules" })
    .single();

  assertNoQueryErrors(CONTEXT, categoryError);

  if (category) {
    const { data: assignments, error: assignmentsError } =
      category.faction_id === null
        ? { data: [] as AssignmentRow[], error: null }
        : await loadFactionRules(category.faction_id);

    assertNoQueryErrors(CONTEXT, assignmentsError);

    const factionRules = collectFactionRules(assignments ?? []);

    if (
      category.faction_id !== null &&
      category.rules.length === 0 &&
      factionRules.length === 0
    ) {
      notFound();
    }

    const hero = category.images[0] ?? null;
    const eyebrow = [
      category.rule_sections.name,
      category.rule_sections.numbered
        ? `Chapter ${category.position + 1}`
        : null,
    ]
      .filter((part): part is string => part !== null)
      .join(" \u00b7 ");

    const chapterList: {
      key: string;
      id: string | null;
      name: string;
      rule: string;
      source: string | null;
    }[] = category.rules.map((item) => {
      const id = generateAnchorId(item.name);

      return {
        key: `chapter-${id}`,
        id,
        name: item.name,
        rule: item.rule,
        source: item.source,
      };
    });

    const chapterByAnchor = new Map(
      chapterList.map((chapter, index) => [chapter.id, index]),
    );

    const subsectionAnchors = new Set(
      chapterList.flatMap((chapter) =>
        extractSubsections(chapter.rule).map(({ id }) => id),
      ),
    );

    for (const rule of factionRules) {
      const anchor = rule.anchor;
      const targetsThisChapter = chapterByAnchor.get(anchor);

      if (targetsThisChapter !== undefined) {
        chapterList[targetsThisChapter].rule += buildFactionRuleHtml(
          rule,
          params.slug,
          false,
        );
        continue;
      }

      const html = buildFactionRuleHtml(rule, params.slug, true);

      if (subsectionAnchors.has(anchor)) {
        chapterList.push({
          key: `unit-rule-${rule.ruleId}`,
          id: null,
          name: rule.name,
          rule: html,
          source: rule.source,
        });
        continue;
      }

      chapterByAnchor.set(anchor, chapterList.length);
      chapterList.push({
        key: `unit-rule-${rule.ruleId}`,
        id: anchor,
        name: rule.name,
        rule: html,
        source: rule.source,
      });
    }

    const chapters = chapterList.map((chapter) => ({
      ...chapter,
      subsections: extractSubsections(chapter.rule),
      html:
        chapter.source === null
          ? markExtensions(chapter.rule)
          : bandHeadings(markExtensions(chapter.rule)),
    }));

    const jumpItems = chapters.flatMap(({ id, name, source, subsections }) =>
      id === null
        ? []
        : [
            {
              id,
              label: name,
              source,
              subsections: subsections.map((subsection) => ({
                id: subsection.id,
                label: subsection.name,
              })),
            },
          ],
    );

    return (
      <>
        <Highlighter />
        <Breadcrumbs
          crumbs={[
            { href: "/", anchor: "2ed1993" },
            { href: "/rules", anchor: "Rules" },
            { anchor: category.name },
          ]}
        />
        <Panel as="main" className="flex flex-col w-full max-w-5xl">
          <TitleBand
            title={category.name}
            eyebrow={eyebrow}
            image={
              hero && {
                src: `images/${hero.file_name}`,
                title: hero.title,
                artist: hero.artist,
                dimensions: dimensionsOf(hero),
              }
            }
          />
          <div className="flex flex-col lg:flex-row">
            {jumpItems.length > 1 && <JumpBar rail items={jumpItems} />}
            <div className="flex flex-col gap-8 md:gap-12 min-w-0 grow p-4 md:p-8">
              {chapters.map((chapter) => (
                <section
                  key={chapter.key}
                  id={chapter.id ?? undefined}
                  className={clsx(
                    "flex flex-col gap-4",
                    chapter.source !== null && "mag",
                  )}
                >
                  <div className="flex flex-col gap-4 w-full">
                    {chapter.source === null ? (
                      <SectionHeading>{chapter.name}</SectionHeading>
                    ) : (
                      <MagazineBand source={chapter.source}>
                        {chapter.name}
                      </MagazineBand>
                    )}
                    {chapter.subsections.length > 0 && (
                      <div className="flex flex-wrap gap-x-2 gap-y-4">
                        {chapter.subsections.map((subsection) => (
                          <HighlighterLink
                            key={subsection.id}
                            href={`/rules/${params.slug}#${subsection.id}`}
                            className={CHIP_CLASS}
                          >
                            {subsection.name}
                          </HighlighterLink>
                        ))}
                      </div>
                    )}
                  </div>
                  <section
                    className="dynamic-content measure flex flex-col gap-4"
                    dangerouslySetInnerHTML={{ __html: chapter.html }}
                  />
                </section>
              ))}
            </div>
          </div>
        </Panel>
      </>
    );
  }

  notFound();
}
