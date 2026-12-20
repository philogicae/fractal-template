"use client"

import { cn } from "@utils/tw"
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import {
  flattenJusticeChildren,
  type JusticeFlattenResult,
  type JusticeSegment,
  type JusticeStyleLayer,
  segmentJusticeNodes,
  sliceJusticeSegmentRuns,
} from "./flatten"
import { useJusticeContext } from "./JusticeProvider"
import {
  countJusticeWords,
  isJusticeRuntimeSupported,
  isSupportedJusticeText,
  JUSTICE_MIN_WORDS,
  JUSTICE_OPTOUT_ATTRIBUTE,
  JUSTICE_OPTOUT_SELECTOR,
  type JusticeFallbackReason,
  justiceStyleFallbackReason,
} from "./policy"
import {
  collectJusticeMeasureRequests,
  JusticeFallbackError,
  type JusticeLinePlan,
  type JusticePreparedSegment,
  type JusticeSegmentPlan,
  prepareJusticeSegments,
  solveJusticeSegments,
} from "./solve"

type JusticeTag =
  | "p"
  | "div"
  | "span"
  | "li"
  | "blockquote"
  | "dd"
  | "dt"
  | "figcaption"
  | "h1"
  | "h2"
  | "h3"
  | "h4"
  | "h5"
  | "h6"

type JusticeTagProps<T extends JusticeTag> = Omit<
  React.ComponentPropsWithoutRef<T>,
  "children" | "className" | "style"
>

type JusticeTextProps<T extends JusticeTag> = {
  as?: T
  children?: React.ReactNode
  className?: string
  style?: React.CSSProperties
  /** Override automatic detection of `whitespace-pre-wrap`/`pre-line`. */
  preserveNewlines?: boolean
  enabled?: boolean
} & JusticeTagProps<T>

interface JusticeLayoutState {
  key: string
  contentSignature: string
  classNameKey: string
  fontRevision: number
  preserveNewlines: boolean
  width: number
  segments: JusticeSegmentPlan[]
}

interface JusticeStyleView extends Record<string, string | undefined> {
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

/* v8 ignore next: SSR fallback is never exercised by jsdom tests */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect

function computedStyle(el: HTMLElement): CSSStyleDeclaration | null {
  try {
    return window.getComputedStyle(el)
  } catch {
    return null
  }
}

function resolveTextAlign(el: HTMLElement, initial: string): string {
  let value = initial.trim().toLowerCase()
  let node: HTMLElement | null = el.parentElement
  while ((!value || value === "match-parent") && node) {
    value = computedStyle(node)?.textAlign.trim().toLowerCase() ?? ""
    node = node.parentElement
  }
  return value === "match-parent" ? "start" : value
}

function readStyleView(el: HTMLElement): JusticeStyleView {
  const style = computedStyle(el)
  if (!style) return {}
  return {
    direction: style.direction,
    writingMode: style.writingMode,
    textAlign: resolveTextAlign(el, style.textAlign),
    whiteSpace: style.whiteSpace,
    letterSpacing: style.letterSpacing,
    wordSpacing: style.wordSpacing,
    display: style.display,
    textOverflow: style.textOverflow,
    lineClamp: style.getPropertyValue("-webkit-line-clamp"),
  }
}

function contentBoxWidth(el: HTMLElement): number {
  const rect = el.getBoundingClientRect()
  if (!Number.isFinite(rect.width) || rect.width <= 0) return 0
  const style = computedStyle(el)
  if (!style) return rect.width
  const padding =
    (Number.parseFloat(style.paddingLeft) || 0) +
    (Number.parseFloat(style.paddingRight) || 0)
  const border =
    (Number.parseFloat(style.borderLeftWidth) || 0) +
    (Number.parseFloat(style.borderRightWidth) || 0)
  const width = rect.width - padding - border
  return Math.max(width, 0)
}

function isNearViewport(el: HTMLElement, margin = 300): boolean {
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return false
  const height =
    window.innerHeight || document.documentElement.clientHeight || 0
  if (height <= 0) return true
  return rect.bottom >= -margin && rect.top <= height + margin
}

function detectPreserveNewlines(
  el: HTMLElement,
  override: boolean | undefined
): boolean {
  if (override !== undefined) return override
  const whiteSpace = computedStyle(el)?.whiteSpace?.trim().toLowerCase() ?? ""
  return (
    whiteSpace === "pre-wrap" ||
    whiteSpace === "pre-line" ||
    whiteSpace === "break-spaces"
  )
}

function cloneElementProps(
  props: Record<string, unknown>,
  mode: "probe" | "render",
  usedIds?: Set<string>
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(props)) {
    if (mode === "probe" && (key.startsWith("on") || key === "id")) continue
    if (mode === "render" && key === "id" && typeof value === "string") {
      if (usedIds?.has(value)) continue
      usedIds?.add(value)
    }
    result[key] = value
  }
  return result
}

function probeLayerProps(layer: JusticeStyleLayer): Record<string, unknown> {
  const props = cloneElementProps(layer.props, "probe")
  if (layer.tag === "a" && props.tabIndex === undefined) {
    props.tabIndex = -1
  }
  return props
}

function renderProbeLayers(
  layers: readonly JusticeStyleLayer[],
  depth: number,
  leaf: React.ReactNode
): React.ReactNode {
  if (depth >= layers.length) return leaf
  const layer = layers[depth] as JusticeStyleLayer
  return React.createElement(
    layer.tag,
    probeLayerProps(layer),
    renderProbeLayers(layers, depth + 1, leaf)
  )
}

function renderSlices(
  slices: ReturnType<typeof sliceJusticeSegmentRuns>,
  keyPrefix: string,
  usedIds: Set<string>
): React.ReactNode[] {
  return slices.map((slice, sliceIndex) => {
    if (slice.layers.length === 0) return slice.text
    return slice.layers.reduceRight<React.ReactNode>(
      (child, layer, layerIndex) =>
        React.createElement(
          layer.tag,
          {
            key: `${keyPrefix}-${sliceIndex}-${layerIndex}`,
            ...cloneElementProps(layer.props, "render", usedIds),
          },
          child
        ),
      slice.text
    )
  })
}

function renderJusticeLines(
  segments: readonly JusticeSegment[],
  layout: JusticeLayoutState
): React.ReactNode[] {
  const usedIds = new Set<string>()
  const lines: React.ReactNode[] = []
  let lineOrdinal = 0
  layout.segments.forEach((segmentPlan, segmentIndex) => {
    const segment = segments[segmentIndex] as JusticeSegment
    segmentPlan.lines.forEach((line, lineIndex) => {
      const key = `justice-line-${lineOrdinal}`
      lineOrdinal += 1
      const slices = sliceJusticeSegmentRuns(segment, line.start, line.end)
      const lastLineOfSegment = lineIndex === segmentPlan.lines.length - 1
      const lastSegment = segmentIndex === layout.segments.length - 1
      // Keep a collapsible space/newline in the DOM between block lines so
      // narration and copied text retain word/line separation without width.
      // Generated line breaks at an existing source hyphen are contiguous, so
      // omit the separator there and copied text keeps the original word.
      const nextLine = segmentPlan.lines[lineIndex + 1] as JusticeLinePlan
      let separator: React.ReactNode = null
      if (lastLineOfSegment) {
        separator = lastSegment ? null : "\n"
      } else if (line.end !== nextLine.start) {
        separator = " "
      }
      lines.push(
        <React.Fragment key={key}>
          <span
            className="justice-line"
            data-justice-line=""
            style={
              {
                "--justice-word-spacing": `${line.wordSpacing}px`,
                "--justice-tracking": `${line.tracking}px`,
                "--justice-opening": `${line.opening}px`,
              } as React.CSSProperties
            }
          >
            {renderSlices(slices, key, usedIds)}
          </span>
          {separator}
        </React.Fragment>
      )
    })
  })
  return lines
}

function validateSegments(
  flat: JusticeFlattenResult,
  preserveNewlines: boolean
): { segments: JusticeSegment[] | null; reason: JusticeFallbackReason | null } {
  const segments = segmentJusticeNodes(flat.nodes, preserveNewlines)
  if (!segments) {
    return { segments: null, reason: "unsupported-content" }
  }
  let words = 0
  for (const segment of segments) {
    if (!isSupportedJusticeText(segment.text)) {
      return { segments: null, reason: "unsupported-script" }
    }
    words += countJusticeWords(segment.text)
  }
  if (words < JUSTICE_MIN_WORDS) {
    return { segments: null, reason: "single-word" }
  }
  return { segments, reason: null }
}

/**
 * Shared prose block layout powered by Justice.
 *
 * SSR and the first client render keep native children. Visible blocks are
 * enhanced in layout effects before paint (with that synchronous measurement
 * commit); offscreen blocks wait for IntersectionObserver. Width changes reuse
 * Prepared measurements and coalesce through rAF; unsupported contexts fall
 * back to the original native DOM untouched.
 */
export function JusticeText<T extends JusticeTag = "div">({
  as,
  children,
  className,
  style,
  preserveNewlines,
  enabled = true,
  ...rest
}: JusticeTextProps<T>): React.ReactElement {
  const Tag = (as ?? "div") as React.ElementType
  const context = useJusticeContext()
  const flat = useMemo(() => flattenJusticeChildren(children), [children])
  const flatRef = useRef(flat)
  flatRef.current = flat
  const flatSignature = flat.signature
  const contextEnabled = enabled && context.enabled
  const containerRef = useRef<HTMLElement | null>(null)
  const probeRefs = useRef(new Map<string, HTMLElement>())
  const probeCallbacks = useRef(
    new Map<string, React.RefCallback<HTMLElement>>()
  )
  const activatedRef = useRef(false)
  const layoutRef = useRef<JusticeLayoutState | null>(null)
  const preparedRef = useRef<{
    key: string
    segments: JusticePreparedSegment[]
  } | null>(null)
  const layoutCacheRef = useRef(new Map<string, JusticeLayoutState>())

  const [activated, setActivated] = useState(false)
  const [width, setWidth] = useState(0)
  const [layout, setLayout] = useState<JusticeLayoutState | null>(null)
  const [fallbackReason, setFallbackReason] =
    useState<JusticeFallbackReason | null>(null)

  const getProbeRef = useCallback((styleKey: string) => {
    let callback = probeCallbacks.current.get(styleKey)
    if (!callback) {
      callback = (node: HTMLElement | null) => {
        if (node) probeRefs.current.set(styleKey, node)
        else probeRefs.current.delete(styleKey)
      }
      probeCallbacks.current.set(styleKey, callback)
    }
    return callback
  }, [])

  // Activation + observers: synchronous pre-paint solve for visible blocks,
  // IntersectionObserver lazy activation for offscreen blocks, ResizeObserver
  // for width changes (rAF coalesced).
  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current as HTMLElement
    void flatSignature
    const currentFlat = flatRef.current
    preparedRef.current = null
    layoutCacheRef.current.clear()

    if (!contextEnabled) {
      setLayout(null)
      setFallbackReason("disabled")
      return
    }
    if (!currentFlat.supported) {
      setLayout(null)
      setFallbackReason("unsupported-content")
      return
    }
    if (el.closest(JUSTICE_OPTOUT_SELECTOR)) {
      setLayout(null)
      setFallbackReason("disabled")
      return
    }
    if (!isJusticeRuntimeSupported()) {
      setLayout(null)
      setFallbackReason("unsupported-script")
      return
    }
    const styleReason = justiceStyleFallbackReason(readStyleView(el))
    if (styleReason) {
      setLayout(null)
      setFallbackReason(styleReason)
      return
    }
    const mode = detectPreserveNewlines(el, preserveNewlines)
    const checked = validateSegments(currentFlat, mode)
    if (!checked.segments) {
      setLayout(null)
      setFallbackReason(checked.reason)
      return
    }

    let disposed = false
    let resizeObserver: ResizeObserver | null = null
    let intersectionObserver: IntersectionObserver | null = null
    let rafId: number | null = null
    let pendingWidth: number | null = null
    let windowResizeHandler: (() => void) | null = null

    const scheduleWidth = (nextWidth: number): void => {
      if (disposed) return
      pendingWidth = Number.isFinite(nextWidth) && nextWidth > 0 ? nextWidth : 0
      if (rafId !== null) return
      const run = (): void => {
        rafId = null
        if (disposed || pendingWidth === null) return
        const value = pendingWidth
        pendingWidth = null
        setWidth((previous) =>
          Math.abs(previous - value) < 0.25 ? previous : value
        )
      }
      if (typeof window.requestAnimationFrame === "function") {
        rafId = window.requestAnimationFrame(run)
      } else {
        rafId = window.setTimeout(run, 0)
      }
    }

    const attachResizeObserver = (): void => {
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries.at(-1)
          const measured = entry?.contentRect?.width
          scheduleWidth(
            measured !== undefined && Number.isFinite(measured)
              ? measured
              : contentBoxWidth(el)
          )
        })
        resizeObserver.observe(el)
      } else {
        const onResize = (): void => scheduleWidth(contentBoxWidth(el))
        windowResizeHandler = onResize
        window.addEventListener("resize", onResize)
      }
    }

    const activate = (): void => {
      if (disposed) return
      activatedRef.current = true
      setActivated(true)
      const nextWidth = contentBoxWidth(el)
      setWidth((previous) =>
        Math.abs(previous - nextWidth) < 0.25 ? previous : nextWidth
      )
      attachResizeObserver()
    }

    if (activatedRef.current) {
      attachResizeObserver()
      const currentWidth = contentBoxWidth(el)
      setWidth((previous) =>
        Math.abs(previous - currentWidth) < 0.25 ? previous : currentWidth
      )
    } else if (isNearViewport(el)) {
      activate()
    } else if (typeof IntersectionObserver !== "undefined") {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            intersectionObserver?.disconnect()
            intersectionObserver = null
            activate()
          }
        },
        { rootMargin: "300px 0px" }
      )
      intersectionObserver.observe(el)
    } else if (contentBoxWidth(el) > 0) {
      // jsdom/no-IO environments: activate once measured width exists.
      activate()
    }

    return () => {
      disposed = true
      if (rafId !== null) {
        if (typeof window.cancelAnimationFrame === "function") {
          window.cancelAnimationFrame(rafId)
        } else {
          window.clearTimeout(rafId)
        }
      }
      resizeObserver?.disconnect()
      intersectionObserver?.disconnect()
      if (windowResizeHandler) {
        window.removeEventListener("resize", windowResizeHandler)
      }
    }
    // Content changes invalidate caches via signature; identical re-renders keep
    // observers and measured Prepared segments alive.
  }, [contextEnabled, enabled, flatSignature, preserveNewlines, className])

  // Solve effect: runs after probes commit (activation render) and whenever
  // width / content / font revision changes.
  useIsomorphicLayoutEffect(() => {
    const el = containerRef.current as HTMLElement
    if (!activated) return
    void flatSignature
    const currentFlat = flatRef.current
    if (!contextEnabled || !currentFlat.supported) return
    if (el.closest(JUSTICE_OPTOUT_SELECTOR)) {
      if (layoutRef.current) {
        layoutRef.current = null
        setLayout(null)
      }
      setFallbackReason("disabled")
      return
    }
    if (width <= 0) {
      if (layoutRef.current) {
        layoutRef.current = null
        setLayout(null)
      }
      setFallbackReason("hidden")
      return
    }
    const styleReason = justiceStyleFallbackReason(readStyleView(el))
    if (styleReason) {
      layoutRef.current = null
      setLayout(null)
      setFallbackReason(styleReason)
      return
    }
    const mode = detectPreserveNewlines(el, preserveNewlines)
    const checked = validateSegments(currentFlat, mode)
    if (!checked.segments) {
      layoutRef.current = null
      setLayout(null)
      setFallbackReason(checked.reason)
      return
    }
    const segments = checked.segments
    const leaves = probeRefs.current
    const styleKeys = Array.from(currentFlat.styleLayers.keys())
    const measurer = context.measurer
    try {
      const styleSignature = styleKeys
        .slice()
        .sort()
        .map(
          (key) =>
            `${key}\u0003${measurer.styleSignature(leaves.get(key) as HTMLElement)}`
        )
        .join("\u0002")
      const contentKey = `${currentFlat.signature}\u0002${className ?? ""}\u0002${context.fontRevision}\u0002${styleSignature}\u0002${mode}`
      const widthKey = `${contentKey}\u0002${width.toFixed(2)}`
      const cachedLayout = layoutCacheRef.current.get(widthKey)
      if (cachedLayout) {
        layoutRef.current = cachedLayout
        setLayout(cachedLayout)
        setFallbackReason(null)
        return
      }
      const preparedKey = `${currentFlat.signature}\u0002${styleSignature}\u0002${context.fontRevision}\u0002${mode}`
      let preparedEntry = preparedRef.current
      if (!preparedEntry || preparedEntry.key !== preparedKey) {
        try {
          const requests = collectJusticeMeasureRequests(segments)
          const batch: Array<{ leaf: HTMLElement; texts: string[] }> = []
          for (const [styleKey, texts] of requests) {
            batch.push({
              leaf: leaves.get(styleKey) as HTMLElement,
              texts: [...texts],
            })
          }
          measurer.warm(batch)
          const preparedSegments = prepareJusticeSegments(
            segments,
            (text, styleKey) =>
              measurer.measure(leaves.get(styleKey) as HTMLElement, text)
          )
          preparedEntry = { key: preparedKey, segments: preparedSegments }
          preparedRef.current = preparedEntry
          layoutCacheRef.current.clear()
        } catch (error) {
          preparedRef.current = null
          if (error instanceof JusticeFallbackError) throw error
          throw new JusticeFallbackError("measure")
        }
      }
      let solved: ReturnType<typeof solveJusticeSegments>
      try {
        solved = solveJusticeSegments(preparedEntry.segments, width)
      } catch (error) {
        if (error instanceof JusticeFallbackError) throw error
        throw new JusticeFallbackError("solve")
      }
      if (solved.lineCount <= 1) {
        layoutRef.current = null
        setLayout(null)
        setFallbackReason("single-line")
        return
      }
      const state: JusticeLayoutState = {
        key: widthKey,
        contentSignature: currentFlat.signature,
        classNameKey: className ?? "",
        fontRevision: context.fontRevision,
        preserveNewlines: mode,
        width,
        segments: solved.segments,
      }
      layoutRef.current = state
      layoutCacheRef.current.set(widthKey, state)
      if (layoutCacheRef.current.size > 80) {
        layoutCacheRef.current.delete(
          layoutCacheRef.current.keys().next().value as string
        )
      }
      setLayout(state)
      setFallbackReason(null)
    } catch (error) {
      layoutRef.current = null
      setLayout(null)
      setFallbackReason(
        error instanceof JusticeFallbackError ? error.reason : "solve"
      )
    }
  }, [
    activated,
    width,
    contextEnabled,
    context.fontRevision,
    context.measurer,
    flatSignature,
    className,
    preserveNewlines,
  ])

  const contentSignature = flat.signature
  const classNameKey = className ?? ""
  const activeLayout =
    activated &&
    contextEnabled &&
    flat.supported &&
    layout &&
    layout.contentSignature === contentSignature &&
    layout.classNameKey === classNameKey &&
    layout.fontRevision === context.fontRevision
      ? layout
      : null
  const activeSegments = activeLayout
    ? segmentJusticeNodes(flat.nodes, activeLayout.preserveNewlines)
    : null

  const showProbes =
    contextEnabled && flat.supported && activated && flat.styleLayers.size > 0
  const probeNodes = showProbes
    ? Array.from(flat.styleLayers.entries()).map(([styleKey, layers]) => (
        <React.Fragment key={`probe-${styleKey}`}>
          {renderProbeLayers(
            layers,
            0,
            <span ref={getProbeRef(styleKey)} className="justice-probe-leaf" />
          )}
        </React.Fragment>
      ))
    : null

  return (
    <Tag
      {...rest}
      ref={containerRef}
      className={cn(className)}
      style={style}
      {...{ [JUSTICE_OPTOUT_ATTRIBUTE]: enabled ? undefined : "off" }}
      data-justice-block=""
      data-justice-state={activeLayout ? "enhanced" : "native"}
      data-justice-reason={
        activeLayout ? undefined : (fallbackReason ?? undefined)
      }
    >
      {probeNodes ? (
        <span
          className="justice-probes"
          aria-hidden="true"
          data-justice-probes=""
        >
          {probeNodes}
        </span>
      ) : null}
      {activeLayout && activeSegments
        ? renderJusticeLines(activeSegments, activeLayout)
        : children}
    </Tag>
  )
}
