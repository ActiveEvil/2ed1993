const ORIGIN = "https://2ed1993.com";
const FALLBACK = "/army-list-builder";

export function returnAddress(next: string | null): string {
  if (!next || !next.startsWith("/")) return FALLBACK;
  if (next.startsWith("//") || next.startsWith("/\\")) return FALLBACK;

  const url = new URL(next, ORIGIN);
  if (url.origin !== ORIGIN || url.pathname === "/sign-in") return FALLBACK;

  return next;
}
