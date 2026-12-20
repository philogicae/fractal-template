import React from "react"
import { countJusticeWords, isSupportedJusticeText } from "./policy"

export interface JusticeStyleLayer {
  tag: string
  props: Record<string, unknown>
  /** Style-relevant identity; event handlers and ids are intentionally ignored. */
  key: string
}

export type JusticeFlatNode =
  | {
      kind: "text"
      text: string
      layers: JusticeStyleLayer[]
      styleKey: string
    }
  | { kind: "break" }

export interface JusticeFlattenResult {
  supported: boolean
  nodes: JusticeFlatNode[]
  styleLayers: Map<string, JusticeStyleLayer[]>
  signature: string
  text: string
}

export interface JusticeSegmentRun {
  text: string
  styleKey: string
  layers: JusticeStyleLayer[]
  start: number
  end: number
}

export interface JusticeSegment {
  text: string
  runs: JusticeSegmentRun[]
}

const ALLOWED_INLINE_TAGS = new Set([
  "strong",
  "b",
  "em",
  "i",
  "code",
  "a",
  "del",
  "s",
  "ins",
  "u",
  "mark",
  "small",
  "span",
  "abbr",
  "cite",
  "q",
  "sub",
  "sup",
  "time",
])

function serializeValue(value: unknown): string {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return `[${value.map(serializeValue).join(",")}]`
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${serializeValue(record[key])}`)
      .join(",")}}`
  }
  return ""
}

function styleRelevantProps(props: Record<string, unknown>): string {
  return Object.keys(props)
    .filter(
      (key) =>
        key !== "children" &&
        key !== "key" &&
        key !== "ref" &&
        key !== "node" &&
        !key.startsWith("on") &&
        typeof props[key] !== "function"
    )
    .sort()
    .map((key) => `${key}:${serializeValue(props[key])}`)
    .join(";")
}

function isUnsupportedElement(element: React.ReactElement): boolean {
  const props = element.props as Record<string, unknown> | null
  return Boolean(props && "dangerouslySetInnerHTML" in props)
}

function walk(
  input: React.ReactNode,
  layers: JusticeStyleLayer[],
  nodes: JusticeFlatNode[],
  styleLayers: Map<string, JusticeStyleLayer[]>
): boolean {
  if (input === null || input === undefined || typeof input === "boolean") {
    return true
  }
  if (typeof input === "string" || typeof input === "number") {
    const text = String(input)
    if (!text) return true
    const styleKey = layers.map((layer) => layer.key).join(">")
    const previous = nodes.at(-1)
    if (previous?.kind === "text" && previous.styleKey === styleKey) {
      previous.text += text
      return true
    }
    nodes.push({ kind: "text", text, layers: [...layers], styleKey })
    styleLayers.set(styleKey, [...layers])
    return true
  }
  if (Array.isArray(input)) {
    for (const child of input) {
      if (!walk(child, layers, nodes, styleLayers)) return false
    }
    return true
  }
  if (!React.isValidElement(input)) return false
  if (isUnsupportedElement(input)) return false
  if (input.type === React.Fragment) {
    return walk(
      (input.props as { children?: React.ReactNode }).children,
      layers,
      nodes,
      styleLayers
    )
  }
  if (typeof input.type !== "string") return false
  if (input.type === "br") {
    nodes.push({ kind: "break" })
    return true
  }
  if (!ALLOWED_INLINE_TAGS.has(input.type)) return false
  const props = {
    ...(input.props as Record<string, unknown>),
  }
  delete props.children
  const layer: JusticeStyleLayer = {
    tag: input.type,
    props,
    key: `${input.type}|${styleRelevantProps(props)}`,
  }
  return walk(
    (input.props as { children?: React.ReactNode }).children,
    [...layers, layer],
    nodes,
    styleLayers
  )
}

export function flattenJusticeChildren(
  children: React.ReactNode
): JusticeFlattenResult {
  const nodes: JusticeFlatNode[] = []
  const styleLayers = new Map<string, JusticeStyleLayer[]>()
  let supported = true
  try {
    supported = walk(children, [], nodes, styleLayers)
  } catch {
    supported = false
  }
  if (!supported) {
    return {
      supported: false,
      nodes: [],
      styleLayers: new Map(),
      signature: "",
      text: "",
    }
  }
  const text = nodes
    .map((node) => (node.kind === "text" ? node.text : "\n"))
    .join("")
  const signature = nodes
    .map((node) =>
      node.kind === "text"
        ? `${node.styleKey}\u0004${node.text}`
        : "\u0003break"
    )
    .join("\u0005")
  return { supported: true, nodes, styleLayers, signature, text }
}

interface MutableRun {
  text: string
  styleKey: string
  layers: JusticeStyleLayer[]
}

function finalizeSegment(
  runs: MutableRun[],
  output: JusticeSegment[]
): boolean {
  const text = runs.map((run) => run.text).join("")
  if (!text.trim()) {
    // Preserve blank/whitespace-only lines via native rendering.
    return false
  }
  let offset = 0
  const segmentRuns: JusticeSegmentRun[] = runs.map((run) => {
    const start = offset
    offset += run.text.length
    return {
      text: run.text,
      styleKey: run.styleKey,
      layers: run.layers,
      start,
      end: offset,
    }
  })
  output.push({ text, runs: segmentRuns })
  return true
}

function appendRun(
  runs: MutableRun[],
  text: string,
  layerRun: MutableRun
): void {
  if (!text) return
  const previous = runs.at(-1)
  if (previous && previous.styleKey === layerRun.styleKey) {
    previous.text += text
    return
  }
  runs.push({ text, styleKey: layerRun.styleKey, layers: layerRun.layers })
}

/**
 * Split flattened runs into independent paragraph segments at explicit `<br>`
 * breaks and, when the element preserves whitespace/newlines, source newlines.
 * Returns null when an empty/whitespace-only line would be lost, so callers can
 * fall back to native rendering.
 */
export function segmentJusticeNodes(
  nodes: readonly JusticeFlatNode[],
  preserveNewlines: boolean
): JusticeSegment[] | null {
  const output: JusticeSegment[] = []
  let runs: MutableRun[] = []

  const closeSegment = (): boolean => {
    const ok = finalizeSegment(runs, output)
    runs = []
    return ok
  }

  let afterBreak = false
  for (const node of nodes) {
    if (node.kind === "break") {
      // Leading, consecutive or trailing breaks create empty/native lines.
      if (runs.length === 0) return null
      if (!closeSegment()) return null
      afterBreak = true
      continue
    }
    // remark-gfm emits a newline text node after a hard-break <br>. Drop that
    // one syntactic newline; remaining newlines still split significant lines.
    let text = node.text
    if (afterBreak) {
      afterBreak = false
      text = text.replace(/^\r\n|^\r|^\n/, "")
      if (!text) continue
    }
    if (!preserveNewlines) {
      appendRun(runs, text.replace(/\r\n|\r|\n/g, " "), {
        text,
        styleKey: node.styleKey,
        layers: node.layers,
      })
      continue
    }
    const parts = text.split(/\r\n|\r|\n/)
    for (let index = 0; index < parts.length; index += 1) {
      if (index > 0) {
        if (runs.length === 0) return null
        if (!closeSegment()) return null
      }
      const part = parts[index] as string
      appendRun(runs, part, {
        text: part,
        styleKey: node.styleKey,
        layers: node.layers,
      })
    }
  }
  // Trailing break leaves an empty segment, preserve native rendering.
  if (runs.length === 0) return null
  if (!closeSegment()) return null
  return output
}

/** Validate every segment contains supported prose and at least one word. */
export function validateJusticeSegments(
  segments: readonly JusticeSegment[]
): boolean {
  let words = 0
  for (const segment of segments) {
    if (!isSupportedJusticeText(segment.text)) return false
    words += countJusticeWords(segment.text)
  }
  return words >= 2
}

export interface JusticeRunSlice {
  text: string
  styleKey: string
  layers: JusticeStyleLayer[]
}

/** Slice a segment's styled runs to a UTF-16 source range for one line. */
export function sliceJusticeSegmentRuns(
  segment: JusticeSegment,
  start: number,
  end: number
): JusticeRunSlice[] {
  const slices: JusticeRunSlice[] = []
  for (const run of segment.runs) {
    if (run.end <= start) continue
    if (run.start >= end) break
    const from = Math.max(run.start, start)
    const to = Math.min(run.end, end)
    if (to <= from) continue
    const text = run.text.slice(from - run.start, to - run.start)
    if (!text) continue
    const previous = slices.at(-1)
    if (previous && previous.styleKey === run.styleKey) {
      previous.text += text
    } else {
      slices.push({ text, styleKey: run.styleKey, layers: run.layers })
    }
  }
  return slices
}
