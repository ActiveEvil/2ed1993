"use server";

import { cachedCatalogue } from "./read-list";
import type { Catalogue } from "@/lib/catalogue";
import { signedIn } from "@/lib/supabase-server";

const whole = (value: unknown, least: number): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= least;

// LB-315
export async function readCatalogue(
  listId: number,
  redirects: number,
): Promise<Catalogue | null> {
  if (!whole(listId, 1) || !whole(redirects, 0)) return null;
  try {
    if (!(await signedIn())) return null;
    return await cachedCatalogue(listId, redirects);
  } catch {
    return null;
  }
}
