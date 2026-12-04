import { ItemWords, type WordedItem } from "@/components/ItemWords";
import { loadCatalogue } from "@/lib/catalogue";
import { wordedItem } from "@/lib/item-words";
import { assertNoQueryErrors } from "@/lib/query-errors";
import { createHash } from "node:crypto";
import { renderToStaticMarkup } from "react-dom/server";

const CONTEXT = "scripts/builder/check-item-words";

const md5 = (text: string): string =>
  createHash("md5").update(text).digest("hex");

const words = (item: WordedItem, links: boolean): string =>
  renderToStaticMarkup(<ItemWords item={item} links={links} />)
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();

// lib/supabase builds its client on import, so it is loaded only once the script runs.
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

    const items = (page.data?.wargear_categories ?? []).flatMap(
      ({ wargear_items }) => wargear_items,
    );
    const rendered = items.map((item) =>
      renderToStaticMarkup(<ItemWords item={item} />),
    );

    const ids = new Set([...items, ...catalogue.items].map((item) => item.id));
    let listFailures = 0;

    for (const itemId of ids) {
      const onPage = items.find((each) => each.id === itemId);
      const catalogued = catalogue.items.find((each) => each.id === itemId);
      const fromPage = onPage ? words(onPage, true) : "not listed";
      const fromCatalogue = catalogued
        ? words(wordedItem(catalogue, catalogued), false)
        : "not listed";

      if (fromPage !== fromCatalogue) {
        listFailures += 1;
        console.log(
          `FAIL item ${itemId}\n    page:      ${fromPage}\n    catalogue: ${fromCatalogue}`,
        );
      }
    }

    console.log(
      `list ${id} ${slug}: ${items.length} items, markup md5 ${md5(rendered.join("\n"))}`,
    );
    console.log(
      `${listFailures === 0 ? "ok  " : "FAIL"} list ${id} ${slug}: items failed ${listFailures} of ${ids.size}`,
    );
    cases += ids.size;
    failures += listFailures;
  }

  console.log(`cases failed ${failures} of ${cases}`);

  return failures;
}

checkLists().then(
  (failures) => process.exit(failures > 0 ? 1 : 0),
  (error) => {
    console.error(error);
    process.exit(1);
  },
);
