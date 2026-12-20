import { type Line, type Prepared, prepare, solve } from "@kitlangton/justice"
import type { JusticeSegment, JusticeSegmentRun } from "./flatten"
import { JUSTICE_MIN_WIDTH_PX, type JusticeFallbackReason } from "./policy"

export class JusticeFallbackError extends Error {
  readonly reason: JusticeFallbackReason

  constructor(reason: JusticeFallbackReason) {
    super(`Justice fallback: ${reason}`)
    this.name = "JusticeFallbackError"
    this.reason = reason
  }
}

export type JusticeWordMeasure = (text: string, styleKey: string) => number

export interface JusticePreparedSegment {
  segment: JusticeSegment
  prepared: Prepared
}

export interface JusticeLinePlan {
  /** UTF-16 offsets inside the segment text. */
  start: number
  end: number
  wordSpacing: number
  tracking: number
  opening: number
  hanging: number
}

export interface JusticeSegmentPlan {
  lines: JusticeLinePlan[]
}

export interface JusticeSolvedLayout {
  segments: JusticeSegmentPlan[]
  lineCount: number
  wordCount: number
}

function styleAtOffset(
  runs: readonly JusticeSegmentRun[],
  offset: number
): string {
  for (const run of runs) {
    if (run.end > offset) return run.styleKey
  }
  const last = runs.at(-1)
  return last ? last.styleKey : ""
}

/**
 * Collect every word-piece measurement prepare() will request (plus the
 * paragraph space style) so the measurement service can batch DOM reads.
 */
export function collectJusticeMeasureRequests(
  segments: readonly JusticeSegment[]
): Map<string, Set<string>> {
  const requests = new Map<string, Set<string>>()
  const add = (styleKey: string, text: string): void => {
    let set = requests.get(styleKey)
    if (!set) {
      set = new Set()
      requests.set(styleKey, set)
    }
    set.add(text)
  }

  for (const segment of segments) {
    let words = 0
    let firstWordEnd = 0
    for (const match of segment.text.matchAll(/[^ \t\r\n\f]+/g)) {
      const wordStart = match.index as number
      const wordEnd = wordStart + match[0].length
      if (words === 0) firstWordEnd = wordEnd
      words += 1
      for (const run of segment.runs) {
        if (run.end <= wordStart) continue
        if (run.start >= wordEnd) break
        const from = Math.max(run.start, wordStart)
        const to = Math.min(run.end, wordEnd)
        if (to > from) {
          add(run.styleKey, segment.text.slice(from, to))
        }
      }
    }
    const spaceOffset = words > 1 ? firstWordEnd : 0
    add(styleAtOffset(segment.runs, spaceOffset), " ")
  }
  return requests
}

export function prepareJusticeSegments(
  segments: readonly JusticeSegment[],
  measure: JusticeWordMeasure
): JusticePreparedSegment[] {
  return segments.map((segment) => {
    const runs = segment.runs.map((run) => ({
      text: run.text,
      style: run.styleKey,
    }))
    const prepared = prepare(runs, (text, style) =>
      measure(text, style as string)
    )
    return { segment, prepared }
  })
}

function lineSourceRange(
  prepared: Prepared,
  line: Line
): [number, number] | null {
  const starts = prepared.starts
  if (!starts) return null
  const firstStart = starts[line.start]
  const lastIndex = line.end - 1
  const lastStart = starts[lastIndex]
  const lastWord = prepared.words[lastIndex]
  if (
    firstStart === undefined ||
    lastStart === undefined ||
    lastWord === undefined
  ) {
    return null
  }
  const start = firstStart + (line.startOffset ?? 0)
  const end = lastStart + (line.endOffset ?? lastWord.length)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null
  }
  return [start, end]
}

export function solveJusticeSegments(
  segments: readonly JusticePreparedSegment[],
  width: number
): JusticeSolvedLayout {
  if (!Number.isFinite(width) || width < JUSTICE_MIN_WIDTH_PX) {
    throw new JusticeFallbackError("narrow")
  }
  let wordCount = 0
  for (const { prepared } of segments) {
    wordCount += prepared.words.length
    for (let index = 0; index < prepared.words.length; index += 1) {
      const wordWidth =
        (prepared.widths[index + 1] as number) -
        (prepared.widths[index] as number)
      if (!Number.isFinite(wordWidth) || wordWidth > width + 1) {
        throw new JusticeFallbackError("long-word")
      }
    }
  }
  if (wordCount < 1) throw new JusticeFallbackError("solve")

  let lineCount = 0
  const plans = segments.map(({ prepared }) => {
    const layout = solve(prepared, width)
    if (!layout.lines.length || !Number.isFinite(layout.cost)) {
      throw new JusticeFallbackError("solve")
    }
    const lines: JusticeLinePlan[] = layout.lines.map((line) => {
      const range = lineSourceRange(prepared, line)
      const values = [
        line.wordSpacing,
        line.tracking,
        line.opening,
        line.hanging,
      ]
      if (!range || !values.every(Number.isFinite)) {
        throw new JusticeFallbackError("solve")
      }
      // Narrow columns can force the balanced solver into extremely loose
      // lines (many times the natural space). Native ragged wrapping reads
      // better there than a line with huge inter-word gaps.
      if (prepared.space > 0 && line.wordSpacing > prepared.space * 3 + 0.5) {
        throw new JusticeFallbackError("narrow")
      }
      return {
        start: range[0],
        end: range[1],
        wordSpacing: line.wordSpacing,
        tracking: line.tracking,
        opening: line.opening,
        hanging: line.hanging,
      }
    })
    lineCount += lines.length
    return { lines }
  })
  return { segments: plans, lineCount, wordCount }
}
