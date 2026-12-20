/**
 * Client-side locale preference mirror.
 *
 * Writes `NEXT_LOCALE` synchronously before the Server Action runs so
 * `router.refresh()` always reads the new preference even when a browser or
 * extension delays/blocks Set-Cookie on fetch responses. The cookie is a
 * functional preference (not sensitive), so it is intentionally readable by
 * the client for this fallback.
 */
export const LOCALE_COOKIE = "NEXT_LOCALE"

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365

export function rememberLocale(
  locale: string,
  protocol: string = window.location.protocol
): void {
  const secure = protocol === "https:" ? "; Secure" : ""
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not supported everywhere.
  document.cookie = `${LOCALE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not supported everywhere.
  document.cookie = `${LOCALE_COOKIE}=${encodeURIComponent(locale)}; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`
}
