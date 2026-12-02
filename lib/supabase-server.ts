import { Database } from "@/database.types";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export const supabaseServer = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient<Database>(
    `https://${process.env.NEXT_PUBLIC_SUPABASE_PROJECT_ID!}.supabase.co`,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // A Server Component cannot write cookies; the proxy writes them.
          }
        },
      },
    },
  );
});

export async function signedIn(): Promise<{
  sub: string;
  email: string;
} | null> {
  const client = await supabaseServer();
  const { data } = await client.auth.getClaims();

  return data ? { sub: data.claims.sub, email: data.claims.email ?? "" } : null;
}
