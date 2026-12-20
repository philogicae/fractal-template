/**
 * Shared Justice typography policy.
 *
 * The engine supports horizontal LTR, space-delimited prose in Latin/Greek/
 * Cyrillic-like scripts. Everything else keeps native wrapping rather than
 * risking broken shaping, reversed order, or bad justification.
 */

export const JUSTICE_MIN_WIDTH_PX = 160
export const JUSTICE_MIN_WORDS = 2
export const JUSTICE_OPTOUT_ATTRIBUTE = "data-justice"
export const JUSTICE_OPTOUT_SELECTOR =
  '[data-justice="off"], [contenteditable]:not([contenteditable="false"]), input, textarea, select, button, a, [role="button"], label, code, pre, kbd, samp, table'

export type JusticeFallbackReason =
  | "disabled"
  | "unsupported-content"
  | "unsupported-script"
  | "single-word"
  | "single-line"
  | "hidden"
  | "rtl"
  | "alignment"
  | "display"
  | "spacing"
  | "white-space"
  | "narrow"
  | "long-word"
  | "measure"
  | "solve"
  | "overflow"

interface JusticeStyleView {
  direction?: string
  writingMode?: string
  textAlign?: string
  whiteSpace?: string
  letterSpacing?: string
  wordSpacing?: string
  display?: string
  textOverflow?: string
  lineClamp?: string
}

const UNSUPPORTED_SCRIPT =
  /[^\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{Script=Common}\p{Script=Inherited}]/u
const BIDI_CONTROL = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/u
const WORD = /[^ \t\r\n\f]+/g

export function isSupportedJusticeText(text: string): boolean {
  if (!text.trim()) return false
  if (BIDI_CONTROL.test(text)) return false
  if (UNSUPPORTED_SCRIPT.test(text)) return false
  return true
}

export function countJusticeWords(text: string): number {
  let count = 0
  for (const _ of text.matchAll(WORD)) count += 1
  return count
}

export function isJusticeRuntimeSupported(): boolean {
  return (
    typeof Intl !== "undefined" &&
    typeof (Intl as { Segmenter?: unknown }).Segmenter === "function"
  )
}

/**
 * Reject DOM contexts where justified line blocks would fight the existing
 * layout: RTL, centered/right-aligned display copy, single-line truncation,
 * tracked labels and inline boxes.
 */
export function justiceStyleFallbackReason(
  style: JusticeStyleView
): JusticeFallbackReason | null {
  const direction = style.direction?.trim().toLowerCase()
  if (direction === "rtl") return "rtl"
  const writingMode = style.writingMode?.trim().toLowerCase()
  if (writingMode && writingMode !== "horizontal-tb") return "rtl"

  const align = style.textAlign?.trim().toLowerCase()
  if (
    align &&
    align !== "start" &&
    align !== "left" &&
    align !== "-webkit-left"
  ) {
    return "alignment"
  }

  const whiteSpace = style.whiteSpace?.trim().toLowerCase()
  if (whiteSpace === "nowrap" || whiteSpace === "pre") {
    return "white-space"
  }
  if (style.textOverflow?.trim().toLowerCase() === "ellipsis") {
    return "white-space"
  }
  const lineClamp = style.lineClamp?.trim().toLowerCase()
  if (lineClamp && lineClamp !== "none") return "white-space"

  const letterSpacing = style.letterSpacing?.trim().toLowerCase()
  if (
    letterSpacing &&
    letterSpacing !== "normal" &&
    Math.abs(Number.parseFloat(letterSpacing)) > 0.01
  ) {
    return "spacing"
  }
  const wordSpacing = style.wordSpacing?.trim().toLowerCase()
  if (
    wordSpacing &&
    wordSpacing !== "normal" &&
    Math.abs(Number.parseFloat(wordSpacing)) > 0.01
  ) {
    return "spacing"
  }

  const display = style.display?.trim().toLowerCase()
  if (
    display === "inline" ||
    display === "inline-block" ||
    display === "contents"
  ) {
    return "display"
  }
  return null
}
