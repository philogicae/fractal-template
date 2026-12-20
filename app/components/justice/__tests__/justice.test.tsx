import type React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  flattenJusticeChildren,
  segmentJusticeNodes,
  sliceJusticeSegmentRuns,
  validateJusticeSegments,
} from "../flatten"
import { JusticeProvider } from "../JusticeProvider"
import { JusticeText } from "../JusticeText"
import { JusticeMeasurer } from "../measure"
import {
  countJusticeWords,
  isSupportedJusticeText,
  JUSTICE_MIN_WIDTH_PX,
  justiceStyleFallbackReason,
} from "../policy"
import {
  collectJusticeMeasureRequests,
  JusticeFallbackError,
  prepareJusticeSegments,
  solveJusticeSegments,
} from "../solve"

function fakeRect(width: number, height = 20): DOMRect {
  return {
    width,
    height,
    top: 0,
    bottom: height,
    left: 0,
    right: width,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  } as DOMRect
}

function fakeMeasure(text: string, styleKey: string): number {
  if (styleKey.includes("code|")) return text.length * 10
  if (styleKey.includes("strong|")) return text.length * 8
  return text.length * 7
}

function CustomInline(): React.ReactElement {
  return <span>custom</span>
}

import { act } from "react"
import { renderProbe, setupReactAct } from "../../../test/react"

setupReactAct()

function render(ui: React.ReactElement): {
  container: HTMLElement
  unmount: () => void
} {
  const probe = renderProbe(ui)
  return { container: probe.container, unmount: probe.unmount }
}

const flush = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve()
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
}

async function waitFor(
  check: () => void | Promise<void>,
  timeout = 1500
): Promise<void> {
  const start = Date.now()
  let lastError: unknown
  for (;;) {
    try {
      await check()
      return
    } catch (error) {
      lastError = error
    }
    if (Date.now() - start > timeout) throw lastError
    await flush()
  }
}

describe("justice policy", () => {
  it("accepts space-delimited LTR Latin/Greek/Cyrillic prose", () => {
    expect(isSupportedJusticeText("Hello world — déjà vu, naïve café.")).toBe(
      true
    )
    expect(isSupportedJusticeText("Καλημέρα κόσμε")).toBe(true)
    expect(isSupportedJusticeText("Привет мир")).toBe(true)
    expect(countJusticeWords("one two  three")).toBe(3)
  })

  it("rejects RTL, CJK, unsupported scripts and bidi controls", () => {
    expect(isSupportedJusticeText("مرحبا بالعالم")).toBe(false)
    expect(isSupportedJusticeText("שלום עולם")).toBe(false)
    expect(isSupportedJusticeText("中文 段落 测试")).toBe(false)
    expect(isSupportedJusticeText("日本語のテキスト")).toBe(false)
    expect(isSupportedJusticeText("ภาษาไทย")).toBe(false)
    expect(isSupportedJusticeText("Hello \u202Eworld")).toBe(false)
    expect(isSupportedJusticeText("   ")).toBe(false)
  })

  it("classifies computed style fallbacks", () => {
    expect(justiceStyleFallbackReason({ direction: "rtl" })).toBe("rtl")
    expect(justiceStyleFallbackReason({ textAlign: "center" })).toBe(
      "alignment"
    )
    expect(justiceStyleFallbackReason({ textAlign: "right" })).toBe("alignment")
    expect(justiceStyleFallbackReason({ whiteSpace: "nowrap" })).toBe(
      "white-space"
    )
    expect(justiceStyleFallbackReason({ whiteSpace: "pre" })).toBe(
      "white-space"
    )
    expect(justiceStyleFallbackReason({ textOverflow: "ellipsis" })).toBe(
      "white-space"
    )
    expect(justiceStyleFallbackReason({ letterSpacing: "0.04em" })).toBe(
      "spacing"
    )
    expect(justiceStyleFallbackReason({ wordSpacing: "2px" })).toBe("spacing")
    expect(justiceStyleFallbackReason({ display: "inline-block" })).toBe(
      "display"
    )
    expect(justiceStyleFallbackReason({ writingMode: "vertical-rl" })).toBe(
      "rtl"
    )
    expect(
      justiceStyleFallbackReason({
        direction: "ltr",
        textAlign: "start",
        whiteSpace: "pre-wrap",
        letterSpacing: "normal",
        wordSpacing: "normal",
        display: "block",
      })
    ).toBeNull()
  })
})

describe("justice flattening and segmentation", () => {
  it("flattens styled inline runs with their nested layer chains and props", () => {
    const flat = flattenJusticeChildren(
      <>
        The{" "}
        <strong>
          bold <em>mixed</em>
        </strong>{" "}
        and{" "}
        <a href="/docs" title="Docs">
          linked
        </a>{" "}
        <code>inline code</code> end.
      </>
    )
    expect(flat.supported).toBe(true)
    expect(flat.text).toBe("The bold mixed and linked inline code end.")
    const mixed = flat.nodes.find(
      (node) => node.kind === "text" && node.text === "mixed"
    )
    expect(mixed?.kind).toBe("text")
    if (mixed?.kind !== "text") throw new Error("mixed run missing")
    expect(mixed.layers.map((layer) => layer.tag)).toEqual(["strong", "em"])
    const linked = flat.nodes.find(
      (node) => node.kind === "text" && node.text === "linked"
    )
    if (linked?.kind !== "text") throw new Error("link run missing")
    expect(linked.layers[0]?.props.href).toBe("/docs")
    expect(linked.layers[0]?.props.title).toBe("Docs")
  })

  it("falls back for non-inline or custom elements", () => {
    // biome-ignore lint/performance/noImgElement: checks that images are rejected from Justice prose.
    expect(flattenJusticeChildren(<img alt="x" />).supported).toBe(false)
    expect(flattenJusticeChildren(<CustomInline />).supported).toBe(false)
    expect(flattenJusticeChildren(<kbd>Ctrl</kbd>).supported).toBe(false)
    expect(flattenJusticeChildren(<div>block</div>).supported).toBe(false)
    expect(
      flattenJusticeChildren(
        // biome-ignore lint/security/noDangerouslySetInnerHtml: checks that raw-HTML elements are rejected by the Justice flattener.
        <span dangerouslySetInnerHTML={{ __html: "<b>x</b>" }} />
      ).supported
    ).toBe(false)
  })

  it("splits significant newlines and hard breaks while preserving styled runs", () => {
    const nodes = flattenJusticeChildren(
      <>
        First <strong>bold line</strong>
        <br />
        {"\n"}second line{"\n"}
        third <code>code line</code>
      </>
    ).nodes
    const segments = segmentJusticeNodes(nodes, true)
    expect(segments?.map((segment) => segment.text)).toEqual([
      "First bold line",
      "second line",
      "third code line",
    ])
    expect(
      segments?.[0]?.runs.some(
        (run) => run.styleKey.includes("strong|") && run.text === "bold line"
      )
    ).toBe(true)
    expect(
      segments?.[2]?.runs.some(
        (run) => run.styleKey.includes("code|") && run.text === "code line"
      )
    ).toBe(true)
  })

  it("collapses newlines when the element does not preserve them", () => {
    const nodes = flattenJusticeChildren("One\ntwo three").nodes
    expect(segmentJusticeNodes(nodes, false)?.map((s) => s.text)).toEqual([
      "One two three",
    ])
  })

  it("returns null for leading, consecutive, trailing or blank lines", () => {
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            <br />
            leading break
          </>
        ).nodes,
        true
      )
    ).toBeNull()
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            first
            <br />
            <br />
            second
          </>
        ).nodes,
        true
      )
    ).toBeNull()
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            trailing
            <br />
          </>
        ).nodes,
        true
      )
    ).toBeNull()
    expect(
      segmentJusticeNodes(flattenJusticeChildren("a\n \nb").nodes, true)
    ).toBeNull()
  })

  it("validates segments contain supported multi-word prose", () => {
    const ok = segmentJusticeNodes(
      flattenJusticeChildren("One supported sentence.").nodes,
      true
    )
    expect(ok).not.toBeNull()
    if (!ok) return
    expect(validateJusticeSegments(ok)).toBe(true)
    const arabic = segmentJusticeNodes(
      flattenJusticeChildren("مرحبا بالعالم").nodes,
      true
    )
    if (arabic) expect(validateJusticeSegments(arabic)).toBe(false)
    const single = segmentJusticeNodes(
      flattenJusticeChildren("Single").nodes,
      true
    )
    if (single) expect(validateJusticeSegments(single)).toBe(false)
  })

  it("slices styled runs across line ranges and merges adjacent same-style slices", () => {
    const segments = segmentJusticeNodes(
      flattenJusticeChildren(
        <>
          <strong>bold words</strong> and <code>code here</code>
        </>
      ).nodes,
      false
    )
    if (!segments?.[0]) throw new Error("segment missing")
    const segment = segments[0]
    expect(sliceJusticeSegmentRuns(segment, 0, 4)).toEqual([
      {
        text: "bold",
        styleKey: expect.stringContaining("strong|"),
        layers: segment.runs[0]?.layers,
      },
    ])
    const cross = sliceJusticeSegmentRuns(segment, 5, 17)
    expect(cross.map((slice) => slice.text)).toEqual(["words", " and ", "co"])
    expect(cross[0]?.styleKey).toContain("strong|")
    expect(cross[1]?.styleKey).toBe("")
    expect(cross[2]?.styleKey).toContain("code|")
  })
})

describe("justice engine integration", () => {
  it("collects styled word pieces and the first-space style for batch measurement", () => {
    const segments = segmentJusticeNodes(
      flattenJusticeChildren(
        <>
          The <strong>bold phrase</strong> uses <code>inline code</code>.
        </>
      ).nodes,
      false
    )
    if (!segments) throw new Error("segments missing")
    const requests = collectJusticeMeasureRequests(segments)
    expect(requests.has("")).toBe(true)
    expect(requests.get("")?.has(" ")).toBe(true)
    const strongKey = Array.from(requests.keys()).find((key) =>
      key.includes("strong|")
    )
    const codeKey = Array.from(requests.keys()).find((key) =>
      key.includes("code|")
    )
    expect(strongKey).toBeDefined()
    expect(requests.get(strongKey ?? "")?.has("bold")).toBe(true)
    expect(requests.get(strongKey ?? "")?.has("phrase")).toBe(true)
    expect(codeKey).toBeDefined()
    expect(requests.get(codeKey ?? "")?.has("inline")).toBe(true)
    expect(requests.get(codeKey ?? "")?.has("code")).toBe(true)
  })

  it("prepares and solves styled runs into complete, gap-free line ranges", () => {
    const flat = flattenJusticeChildren(
      <>
        The operations team reviewed <strong>ingestion throughput</strong> and{" "}
        <code>inline code</code> across every active workspace with consistent
        spacing and readable measure.
      </>
    )
    const segments = segmentJusticeNodes(flat.nodes, false)
    if (!segments?.[0]) throw new Error("segment missing")
    const prepared = prepareJusticeSegments(segments, fakeMeasure)
    const solved = solveJusticeSegments(prepared, 280)
    expect(solved.lineCount).toBeGreaterThan(1)
    const segment = segments[0]
    const lines = solved.segments[0]?.lines ?? []
    expect(lines.length).toBe(solved.lineCount)
    expect(lines[0]?.start).toBe(0)
    expect(lines.at(-1)?.end).toBe(segment.text.trimEnd().length)
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]
      const previous = lines[index - 1]
      if (!line) continue
      if (previous) {
        expect(segment.text.slice(previous.end, line.start).trim()).toBe("")
      }
      expect(
        sliceJusticeSegmentRuns(segment, line.start, line.end).length
      ).toBeGreaterThan(0)
      expect(Number.isFinite(line.wordSpacing)).toBe(true)
      expect(Number.isFinite(line.tracking)).toBe(true)
      expect(Number.isFinite(line.opening)).toBe(true)
      expect(Number.isFinite(line.hanging)).toBe(true)
    }
  })

  it("rejects narrow measures and unbreakable overlong words with typed fallbacks", () => {
    const segment = segmentJusticeNodes(
      flattenJusticeChildren("One two three four").nodes,
      false
    )
    if (!segment) throw new Error("segment missing")
    const prepared = prepareJusticeSegments(segment, fakeMeasure)
    expect(() =>
      solveJusticeSegments(prepared, JUSTICE_MIN_WIDTH_PX - 1)
    ).toThrow(JusticeFallbackError)
    try {
      solveJusticeSegments(prepared, JUSTICE_MIN_WIDTH_PX - 1)
    } catch (error) {
      expect((error as JusticeFallbackError).reason).toBe("narrow")
    }
    const longSegment = segmentJusticeNodes(
      flattenJusticeChildren(
        "A supercalifragilisticexpialidocious_token_that_never_breaks more words"
      ).nodes,
      false
    )
    if (!longSegment) throw new Error("long segment missing")
    const longPrepared = prepareJusticeSegments(longSegment, fakeMeasure)
    try {
      solveJusticeSegments(longPrepared, 200)
      throw new Error("expected fallback")
    } catch (error) {
      expect(error).toBeInstanceOf(JusticeFallbackError)
      expect((error as JusticeFallbackError).reason).toBe("long-word")
    }
  })

  it("propagates invalid measurements so the caller can fall back cleanly", () => {
    const segments = segmentJusticeNodes(
      flattenJusticeChildren("One two three").nodes,
      false
    )
    if (!segments) throw new Error("segments missing")
    expect(() => prepareJusticeSegments(segments, () => Number.NaN)).toThrow(
      RangeError
    )
    expect(() => prepareJusticeSegments(segments, () => 0)).toThrow(RangeError)
  })
})

describe("justice measurement service", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    document.body.innerHTML = ""
  })

  it("measures with hidden spans, shares cache entries and batches reads", () => {
    const root = document.createElement("div")
    const leaf = document.createElement("span")
    const leaf2 = document.createElement("span")
    root.appendChild(leaf)
    root.appendChild(leaf2)
    document.body.appendChild(root)
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
        const text = this.textContent ?? ""
        return fakeRect(text.length * 6, 12)
      })
    const measurer = new JusticeMeasurer()
    expect(measurer.measure(leaf, "hello")).toBe(30)
    expect(measurer.cacheSize).toBe(1)
    const readsAfterFirst = rectSpy.mock.calls.length
    expect(measurer.measure(leaf, "hello")).toBe(30)
    expect(measurer.measure(leaf2, "hello")).toBe(30)
    expect(rectSpy.mock.calls.length).toBe(readsAfterFirst)
    expect(measurer.cacheSize).toBe(1)

    const readsBeforeBatch = rectSpy.mock.calls.length
    measurer.warm([{ leaf, texts: ["one", "two", "one", "hello"] }])
    expect(rectSpy.mock.calls.length - readsBeforeBatch).toBe(2)
    expect(measurer.cacheSize).toBe(3)

    const version = measurer.cacheVersion
    measurer.invalidate()
    expect(measurer.cacheSize).toBe(0)
    expect(measurer.cacheVersion).toBe(version + 1)
    const readsBeforeRemeasure = rectSpy.mock.calls.length
    expect(measurer.measure(leaf, "hello")).toBe(30)
    expect(rectSpy.mock.calls.length).toBeGreaterThan(readsBeforeRemeasure)
  })

  it("keys cached widths by computed font signature", () => {
    const root = document.createElement("div")
    const leaf = document.createElement("span")
    const other = document.createElement("span")
    other.style.fontSize = "24px"
    root.append(leaf, other)
    document.body.appendChild(root)
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        return fakeRect((this.textContent ?? "").length * 5, 12)
      }
    )
    const measurer = new JusticeMeasurer()
    expect(measurer.styleSignature(leaf)).not.toBe(
      measurer.styleSignature(other)
    )
    expect(measurer.measure(leaf, "same")).toBe(20)
    expect(measurer.measure(other, "same")).toBe(20)
    expect(measurer.cacheSize).toBe(2)
  })
})

describe("JusticeText rendering and fallbacks", () => {
  let mockWidth = 320
  let resizeCallbacks: ResizeObserverCallback[] = []
  let rafQueue: FrameRequestCallback[] = []
  let originalResizeObserver: typeof ResizeObserver

  beforeEach(() => {
    mockWidth = 320
    resizeCallbacks = []
    rafQueue = []
    originalResizeObserver = window.ResizeObserver
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        if (
          this.classList.contains("justice-probes") ||
          this.classList.contains("justice-probe-leaf")
        ) {
          return fakeRect(0, 0)
        }
        if (this.closest(".justice-probes")) {
          const per = this.parentElement?.tagName === "CODE" ? 9 : 7
          return fakeRect((this.textContent ?? "").length * per, 14)
        }
        return fakeRect(mockWidth, 60)
      }
    )
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resizeCallbacks.push(callback)
      }
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    }
    window.ResizeObserver =
      MockResizeObserver as unknown as typeof ResizeObserver
    globalThis.ResizeObserver =
      MockResizeObserver as unknown as typeof ResizeObserver
    vi.spyOn(window, "requestAnimationFrame").mockImplementation(
      (callback: FrameRequestCallback) => {
        rafQueue.push(callback)
        return rafQueue.length
      }
    )
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    window.ResizeObserver = originalResizeObserver
    globalThis.ResizeObserver = originalResizeObserver
  })

  async function triggerResize(width: number): Promise<void> {
    mockWidth = width
    await act(async () => {
      for (const callback of resizeCallbacks) {
        callback(
          [{ contentRect: { width } } as ResizeObserverEntry],
          {} as ResizeObserver
        )
      }
      const queued = rafQueue
      rafQueue = []
      for (const callback of queued) callback(0)
    })
  }

  it("enhances multi-line prose before paint while preserving semantic tags and text", async () => {
    const { container } = render(
      <JusticeText as="p" className="prose-copy">
        The operations team reviewed <strong>ingestion throughput</strong>,
        extraction quality and <a href="/docs">metadata links</a> across all
        active workspaces with <code>inline code</code> and consistent spacing
        for every reader.
      </JusticeText>
    )
    const block = container.querySelector<HTMLElement>("[data-justice-block]")
    if (!block) throw new Error("block missing")
    expect(block.tagName).toBe("P")
    expect(block.className).toContain("prose-copy")
    await waitFor(() => expect(block.dataset.justiceState).toBe("enhanced"))
    const lines = [
      ...block.querySelectorAll<HTMLElement>("[data-justice-line]"),
    ]
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) {
      expect(line.style.getPropertyValue("--justice-word-spacing")).toMatch(
        /^-?\d+(?:\.\d+)?px$/
      )
      expect(line.style.getPropertyValue("--justice-tracking")).toMatch(
        /^-?\d+(?:\.\d+)?px$/
      )
    }
    expect(block.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "The operations team reviewed ingestion throughput, extraction quality and metadata links across all active workspaces with inline code and consistent spacing for every reader."
    )
    expect(block.querySelector("[data-justice-line] strong")?.textContent).toBe(
      "ingestion throughput"
    )
    expect(
      block.querySelector("[data-justice-line] a")?.getAttribute("href")
    ).toBe("/docs")
    expect(block.querySelector("[data-justice-line] code")?.textContent).toBe(
      "inline code"
    )
    expect(
      block.querySelector(".justice-probes")?.getAttribute("aria-hidden")
    ).toBe("true")
  })

  it("keeps native children for disabled, RTL/CJK, single-word, centered and single-line blocks", async () => {
    const disabled = render(
      <JusticeProvider enabled={false}>
        <JusticeText as="p">
          A long paragraph that should stay native here.
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        disabled.container
          .querySelector("[data-justice-block]")
          ?.getAttribute("data-justice-state")
      ).toBe("native")
    )
    expect(
      disabled.container
        .querySelector("[data-justice-block]")
        ?.getAttribute("data-justice-reason")
    ).toBe("disabled")

    const scripts = render(
      <div>
        <JusticeText as="p">مرحبا بالعالم هذا نص عربي طويل</JusticeText>
        <JusticeText as="p">中文段落需要保持自然换行</JusticeText>
        <JusticeText as="p">Single</JusticeText>
        <JusticeText as="p" style={{ textAlign: "center" }}>
          A centered display message that stays native.
        </JusticeText>
        <JusticeText as="p">Three words only</JusticeText>
      </div>
    )
    await waitFor(() => {
      const blocks = [
        ...scripts.container.querySelectorAll<HTMLElement>(
          "[data-justice-block]"
        ),
      ]
      expect(blocks.map((block) => block.dataset.justiceState)).toEqual([
        "native",
        "native",
        "native",
        "native",
        "native",
      ])
      expect(blocks.map((block) => block.dataset.justiceReason)).toEqual([
        "unsupported-script",
        "unsupported-script",
        "single-word",
        "alignment",
        "single-line",
      ])
    })
    expect(
      scripts.container.querySelectorAll("[data-justice-line]")
    ).toHaveLength(0)
  })

  it("enhances nothing when every measured width is zero (SSR/jsdom fallback)", async () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => fakeRect(0, 0)
    )
    const { container } = render(
      <JusticeText as="p">
        Layout is unavailable in this environment, so native prose should stay
        untouched without probes or line wrappers.
      </JusticeText>
    )
    const block = container.querySelector<HTMLElement>("[data-justice-block]")
    expect(block?.getAttribute("data-justice-state")).toBe("native")
    expect(block?.querySelector("[data-justice-line]")).toBeNull()
    expect(block?.querySelector("[data-justice-probes]")).toBeNull()
    expect(block?.textContent).toContain("native prose should stay untouched")
  })

  it("falls back on measurement/solve failures and long unbreakable tokens", async () => {
    const { container, unmount } = render(
      <JusticeText as="p">
        A paragraph with a
        supercalifragilisticexpialidocious_token_that_never_breaks and several
        ordinary words to justify.
      </JusticeText>
    )
    await waitFor(() =>
      expect(
        container
          .querySelector("[data-justice-block]")
          ?.getAttribute("data-justice-reason")
      ).toBe("long-word")
    )
    expect(
      container.querySelector("[data-justice-block]")?.textContent
    ).toContain("supercalifragilisticexpialidocious_token_that_never_breaks")
    unmount()

    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => fakeRect(0, 0)
    )
    const failed = render(
      <JusticeText as="p">
        This paragraph should fall back when every measured width is zero.
      </JusticeText>
    )
    // With zero width visibility check fails, so the block stays native.
    expect(
      failed.container
        .querySelector("[data-justice-block]")
        ?.getAttribute("data-justice-state")
    ).toBe("native")
  })

  it("preserves source hyphens across line breaks without inserting copy spaces", async () => {
    const text =
      "Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi omicron pi rho sigma tau upsilon phi chi psi omega long-hyphenated-word after."
    const { container, unmount } = render(
      <JusticeText as="p">{text}</JusticeText>
    )
    await waitFor(() =>
      expect(
        container
          .querySelector("[data-justice-block]")
          ?.getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    const block = container.querySelector("[data-justice-block]")
    const lines = [
      ...(block?.querySelectorAll("[data-justice-line]") ?? []),
    ].map((line) => line.textContent ?? "")
    expect(lines.some((line) => line.endsWith("long-"))).toBe(true)
    expect(lines.some((line) => line.startsWith("hyphenated-word"))).toBe(true)
    expect(block?.textContent?.replace(/\s+/g, " ").trim()).toBe(text)
    unmount()
  })

  it("re-solves on ResizeObserver width changes and reuses Prepared measurements", async () => {
    const measurer = new JusticeMeasurer()
    const warmSpy = vi.spyOn(measurer, "warm")
    const measureSpy = vi.spyOn(measurer, "measure")
    const { container } = render(
      <JusticeProvider measurer={measurer}>
        <JusticeText as="p">
          The review panel keeps long summaries readable when the drawer is
          pinned to its narrowest width while owners confirm every metadata
          field remains accurate after late revisions.
        </JusticeText>
      </JusticeProvider>
    )
    const block = container.querySelector<HTMLElement>("[data-justice-block]")
    if (!block) throw new Error("block missing")
    await waitFor(() => expect(block.dataset.justiceState).toBe("enhanced"))
    const firstLineCount = block.querySelectorAll("[data-justice-line]").length
    const warmCalls = warmSpy.mock.calls.length
    const measureCalls = measureSpy.mock.calls.length
    expect(warmCalls).toBeGreaterThan(0)

    await triggerResize(210)
    await waitFor(() =>
      expect(
        block.querySelectorAll("[data-justice-line]").length
      ).toBeGreaterThan(firstLineCount)
    )
    expect(warmSpy.mock.calls.length).toBe(warmCalls)
    expect(measureSpy.mock.calls.length).toBe(measureCalls)

    // Returning to a previous width reuses the cached layout as well.
    await triggerResize(320)
    await waitFor(() =>
      expect(block.querySelectorAll("[data-justice-line]").length).toBe(
        firstLineCount
      )
    )
    expect(warmSpy.mock.calls.length).toBe(warmCalls)
    expect(measureSpy.mock.calls.length).toBe(measureCalls)
  })

  it("recovers from narrow widths when the container grows again", async () => {
    mockWidth = JUSTICE_MIN_WIDTH_PX - 40
    const { container } = render(
      <JusticeText as="p">
        A flexible column should stay readable while narrow and enhance once it
        becomes wide again.
      </JusticeText>
    )
    const block = container.querySelector<HTMLElement>("[data-justice-block]")
    if (!block) throw new Error("block missing")
    await waitFor(() => expect(block.dataset.justiceReason).toBe("narrow"))
    expect(block.dataset.justiceState).toBe("native")
    await triggerResize(300)
    await waitFor(() => expect(block.dataset.justiceState).toBe("enhanced"))
    expect(
      block.querySelectorAll("[data-justice-line]").length
    ).toBeGreaterThan(1)
  })
})

describe("JusticeProvider font invalidation", () => {
  it("clears measured caches on ready and loadingdone, and cleans up", async () => {
    const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts")
    const listeners = new Map<string, Set<() => void>>()
    const fontSet = {
      status: "loading",
      ready: Promise.resolve(),
      addEventListener: vi.fn((event: string, handler: () => void) => {
        const set = listeners.get(event) ?? new Set()
        set.add(handler)
        listeners.set(event, set)
      }),
      removeEventListener: vi.fn((event: string, handler: () => void) => {
        listeners.get(event)?.delete(handler)
      }),
    }
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: fontSet,
    })
    const rafQueue: FrameRequestCallback[] = []
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      rafQueue.push(callback)
      return rafQueue.length
    })
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {})
    const flushRaf = async (): Promise<void> => {
      await act(async () => {
        await Promise.resolve()
        const queued = rafQueue.splice(0)
        for (const callback of queued) callback(0)
      })
    }
    const measurer = new JusticeMeasurer()
    const invalidateSpy = vi.spyOn(measurer, "invalidate")
    const { unmount } = render(
      <JusticeProvider measurer={measurer}>
        <span>child</span>
      </JusticeProvider>
    )
    await flushRaf()
    expect(invalidateSpy).toHaveBeenCalledTimes(1)
    await act(async () => {
      for (const handler of listeners.get("loadingdone") ?? []) handler()
    })
    await flushRaf()
    expect(invalidateSpy).toHaveBeenCalledTimes(2)
    unmount()
    expect(fontSet.removeEventListener).toHaveBeenCalled()
    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts)
    } else {
      Reflect.deleteProperty(document, "fonts")
    }
  })
})
