import type { PostgrestError } from "@supabase/supabase-js";

const isNoRows = (error: PostgrestError): boolean =>
  error.code === "PGRST116" && /\bcontains? 0 rows\b/.test(error.details);

export function assertNoQueryErrors(
  context: string,
  ...errors: (PostgrestError | null)[]
): void {
  const failure = errors.find((error) => error !== null && !isNoRows(error));

  if (failure) {
    throw new Error(`${context}: ${failure.message}`, { cause: failure });
  }
}
