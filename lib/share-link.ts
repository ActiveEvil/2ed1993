import type { Database } from "@/database.types";
import { assertNoQueryErrors } from "@/lib/query-errors";
import type { SupabaseClient } from "@supabase/supabase-js";

type Client = SupabaseClient<Database>;

const CONTEXT = "lib/share-link";
const TOKEN = /^[A-Za-z0-9_-]{22}$/;

export const isShareToken = (text: string): boolean => TOKEN.test(text);

export const newShareToken = (): string =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const readToken = async (
  client: Client,
  listId: string,
): Promise<string | null> => {
  const { data, error } = await client
    .from("saved_lists")
    .select("share_token")
    .eq("id", listId)
    .single();

  assertNoQueryErrors(CONTEXT, error);

  return data?.share_token ?? null;
};

// Both read the row back: a write the policy refuses reports no error.
export async function shareList(
  client: Client,
  listId: string,
): Promise<string> {
  const { error } = await client
    .from("saved_lists")
    .update({ share_token: newShareToken() })
    .eq("id", listId)
    .is("share_token", null);

  assertNoQueryErrors(CONTEXT, error);

  const token = await readToken(client, listId);
  if (!token) throw new Error(`${CONTEXT}: the list was not shared`);

  return token;
}

export async function stopSharing(
  client: Client,
  listId: string,
): Promise<void> {
  const { error } = await client
    .from("saved_lists")
    .update({ share_token: null })
    .eq("id", listId)
    .not("share_token", "is", null);

  assertNoQueryErrors(CONTEXT, error);

  if (await readToken(client, listId)) {
    throw new Error(`${CONTEXT}: the list is still shared`);
  }
}
