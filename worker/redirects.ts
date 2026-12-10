// Old URLs from before 2026-12-10, when Hungarian was the default at / and English
// lived under /en/. English moved to /, Hungarian to /hu/. Old Hungarian day URLs
// (/YYYY-MM-DD/) now are the English days, so they can't be redirected.
export function redirect(url: URL): string | null {
  const { pathname } = url;
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const rest = pathname.slice(3) || "/";
    return new URL(rest, url).href;
  }
  if (pathname === "/archivum/" || pathname === "/archivum") return new URL("/hu/archivum/", url).href;
  return null;
}
