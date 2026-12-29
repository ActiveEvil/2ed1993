"use server";

import { cachedCatalogue } from "./read-list";
import type { Catalogue } from "@/lib/catalogue";

const whole = (value: unknown, least: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= least;

// LB-315
export async function readCatalogue(
  listId: number,
  redirects: number,
): Promise<Catalogue | null> {
  if (!whole(listId, 1) || !whole(redirects, 0)) return null;
  try {
    return await cachedCatalogue(listId, redirects);
  } catch {
    return null;
  }
}
