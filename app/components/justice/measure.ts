/**
 * Shared hidden-DOM measurement service for Justice paragraphs.
 *
 * Word widths are measured in the document with spans that inherit the exact
 * font/style context of a rendered inline probe. Widths are cached by the full
 * computed font signature + text, shared across paragraphs and widths, and
 * invalidated when fonts finish loading.
 */

export interface JusticeMeasureRequest {
  leaf: HTMLElement
  texts: readonly string[]
}

const MAX_WIDTH_CACHE = 20_000

const SIGNATURE_PROPERTIES = [
  "font-family",
  "font-size",
  "font-weight",
  "font-style",
  "font-stretch",
  "font-size-adjust",
  "font-kerning",
  "font-optical-sizing",
  "font-variant",
  "font-variant-caps",
  "font-variant-ligatures",
  "font-variant-numeric",
  "font-variant-east-asian",
  "font-feature-settings",
  "font-variation-settings",
  "font-synthesis",
  "text-rendering",
  "text-transform",
  "text-indent",
] as const

function cacheKey(signature: string, text: string): string {
  return `${signature}\u0000${text}`
}

export class JusticeMeasurer {
  private widths = new Map<string, number>()
  private signatures = new WeakMap<
    HTMLElement,
    { version: number; signature: string }
  >()
  private version = 0

  get cacheSize(): number {
    return this.widths.size
  }

  get cacheVersion(): number {
    return this.version
  }

  invalidate(): void {
    this.widths.clear()
    this.signatures = new WeakMap()
    this.version += 1
  }

  /** Full font/shaping signature used to key shared width cache entries. */
  styleSignature(leaf: HTMLElement): string {
    /* v8 ignore next: server-side measurement is never invoked */
    if (typeof window === "undefined") return ""
    const cached = this.signatures.get(leaf)
    if (cached && cached.version === this.version) return cached.signature
    let signature = ""
    try {
      const style = window.getComputedStyle(leaf)
      signature = SIGNATURE_PROPERTIES.map((property) =>
        style.getPropertyValue(property)
      ).join("|")
    } catch {
      signature = ""
    }
    this.signatures.set(leaf, { version: this.version, signature })
    return signature
  }

  /**
   * Measure many missing fragments in one layout pass. Temporary spans are
   * appended next to each probe leaf so CSS descendant rules (e.g. inline code
   * font/class selectors) apply exactly as in rendered lines.
   */
  warm(requests: readonly JusticeMeasureRequest[]): void {
    /* v8 ignore next: server-side measurement is never invoked */
    if (typeof window === "undefined" || typeof document === "undefined") return
    const pending = new Map<
      string,
      { leaf: HTMLElement; text: string; signature: string }
    >()
    for (const request of requests) {
      const signature = this.styleSignature(request.leaf)
      for (const text of request.texts) {
        if (!text) continue
        const key = cacheKey(signature, text)
        if (this.widths.has(key) || pending.has(key)) continue
        pending.set(key, { leaf: request.leaf, text, signature })
      }
    }
    if (pending.size === 0) return

    const created: Array<{
      span: HTMLSpanElement
      key: string
    }> = []
    for (const [key, item] of pending) {
      const parent = item.leaf.parentElement
      if (!parent) continue
      const span = document.createElement("span")
      span.setAttribute("aria-hidden", "true")
      span.textContent = item.text
      span.style.cssText =
        "display:inline-block;white-space:pre;letter-spacing:0;word-spacing:0;"
      parent.appendChild(span)
      created.push({ span, key })
    }

    for (const { span, key } of created) {
      try {
        const width = span.getBoundingClientRect().width
        if (Number.isFinite(width) && width >= 0) {
          this.widths.set(key, width)
          if (this.widths.size > MAX_WIDTH_CACHE) {
            this.widths.delete(this.widths.keys().next().value as string)
          }
        }
      } catch {
        // Leave uncached: measure() will surface the failure to the fallback.
      }
    }
    for (const { span } of created) {
      span.remove()
    }
  }

  measure(leaf: HTMLElement, text: string): number {
    if (!text) return 0
    const signature = this.styleSignature(leaf)
    const key = cacheKey(signature, text)
    const cached = this.widths.get(key)
    if (cached !== undefined) return cached
    this.warm([{ leaf, texts: [text] }])
    const measured = this.widths.get(key)
    return measured ?? Number.NaN
  }
}

export const justiceMeasurer = new JusticeMeasurer()
