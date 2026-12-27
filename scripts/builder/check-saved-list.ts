import type { Catalogue } from "@/lib/catalogue";
import { type PriceLine, type UnitPrice, priceList } from "@/lib/pricing";
import { choicePrices, fromSavedRows, toSaveDocument } from "@/lib/saved-list";
import { type UnitTaken } from "@/lib/taken";
import { pricingCases } from "@/scripts/builder/pricing-cases";
import {
  differences,
  listOf,
  nameOf,
  savedListCases,
} from "@/scripts/builder/saved-list-cases";

const LIST_IDS = Array.from({ length: 14 }, (_, index) => index + 1);
const TOLERANCE = 1e-9;

const OWN_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "entry",
  "grade",
  "datafax",
  "substitution_credit",
  "ride_replaced",
]);

const OPTION_LINE_KEYS: ReadonlySet<PriceLine["key"]> = new Set([
  "option",
  "mastery",
  "upgrade",
  "card_grant",
  "surcharge",
]);

function runPartA(): number {
  console.log("Part A");
  let failures = 0;
  for (const savedListCase of savedListCases) {
    let problems: string[];
    try {
      problems = savedListCase.run();
    } catch (error) {
      problems = [error instanceof Error ? error.message : "case threw"];
    }
    console.log(
      `${problems.length === 0 ? "ok  " : "FAIL"} ${savedListCase.id} ${savedListCase.label} (${savedListCase.source})`,
    );
    for (const problem of problems) {
      console.log(`    ${problem}`);
    }
    if (problems.length > 0) {
      failures += 1;
    }
  }
  console.log(`cases failed ${failures} of ${savedListCases.length}`);
  return failures;
}

function withUuids(units: UnitTaken[]): UnitTaken[] {
  const ids = new Map(units.map((unit) => [unit.key, crypto.randomUUID()]));
  const idOf = (key: string) => ids.get(key) ?? key;
  return units.map((unit) => ({
    ...unit,
    key: idOf(unit.key),
    ...(unit.attachedTo
      ? {
          attachedTo: {
            ...unit.attachedTo,
            unitKey: idOf(unit.attachedTo.unitKey),
          },
        }
      : {}),
    ...(unit.mountFor ? { mountFor: idOf(unit.mountFor) } : {}),
    ...(unit.transportFor ? { transportFor: idOf(unit.transportFor) } : {}),
  }));
}

// Told apart here without choicePrices: a line is the unit's own by its key,
// as a models line on the entry row, or as a compulsory option not listed.
function ownLines(unit: UnitTaken, price: UnitPrice): number {
  const listed = new Set(unit.options.map((taken) => taken.unitOptionId));
  const names = (line: PriceLine, table: string) =>
    line.rows.some((row) => row.table === table);
  return price.lines
    .filter((line) =>
      line.key === "models"
        ? names(line, "army_list_entries")
        : OWN_LINE_KEYS.has(line.key) ||
          (OPTION_LINE_KEYS.has(line.key) &&
            !line.rows.some(
              (row) => row.table === "unit_options" && listed.has(row.id),
            )),
    )
    .reduce((total, line) => total + line.amount, 0);
}

function invariantProblems(
  unit: UnitTaken,
  price: UnitPrice,
  catalogue: Catalogue,
): string[] {
  const sum =
    choicePrices(unit, price, catalogue).reduce(
      (total, amount) => total + amount,
      0,
    ) + ownLines(unit, price);
  return Math.abs(sum - price.total) < TOLERANCE
    ? []
    : [`${unit.key}: choices and own lines ${sum}, total ${price.total}`];
}

async function runPartB(): Promise<number> {
  console.log("Part B");
  const { supabase } = await import("@/lib/supabase");
  const { loadCatalogue } = await import("@/lib/catalogue");
  const catalogues = new Map<number, Catalogue>();
  for (const listId of LIST_IDS) {
    const catalogue = await loadCatalogue(supabase, listId);
    if (catalogue) {
      catalogues.set(listId, catalogue);
    } else {
      console.log(`list ${listId}: not found`);
    }
  }

  let failures = 0;
  for (const pricingCase of pricingCases) {
    const units = withUuids(pricingCase.units);
    const prices = priceList(catalogues, units);
    const document = toSaveDocument(
      listOf(pricingCase.listIds[0] ?? units[0].listId),
      units,
      [],
      prices,
      catalogues,
      nameOf,
    );
    const result = fromSavedRows(
      { list: document, units: document.units, choices: document.choices },
      [],
    );
    const problems = [
      ...differences(result.units, units, "units"),
      ...(result.updated.size > 0 ? ["updated not empty"] : []),
      ...(result.gone.length > 0 ? ["gone not empty"] : []),
      ...units.flatMap((unit, index) => {
        const catalogue = catalogues.get(unit.listId);
        return catalogue
          ? invariantProblems(unit, prices.units[index], catalogue)
          : [`${unit.key}: list ${unit.listId} not loaded`];
      }),
    ];
    console.log(
      `${problems.length === 0 ? "ok  " : "FAIL"} ${pricingCase.id} ${pricingCase.label}`,
    );
    for (const problem of problems) {
      console.log(`    ${problem}`);
    }
    if (problems.length > 0) {
      failures += 1;
    }
  }
  console.log(`cases failed ${failures} of ${pricingCases.length}`);
  return failures;
}

async function main(): Promise<number> {
  const partA = runPartA();
  const partB = process.argv.includes("--part=a") ? 0 : await runPartB();
  return partA + partB > 0 ? 1 : 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.log(error instanceof Error ? error.message : "check failed");
    process.exit(1);
  },
);
