import React, { act } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { renderProbe, setupReactAct } from "../../../test/react"
import {
  flattenJusticeChildren,
  type JusticeFlatNode,
  type JusticeSegment,
  segmentJusticeNodes,
  sliceJusticeSegmentRuns,
  validateJusticeSegments,
} from "../flatten"
import { JusticeProvider } from "../JusticeProvider"
import { JusticeMeasurer } from "../measure"
import { justiceStyleFallbackReason } from "../policy"
import {
  collectJusticeMeasureRequests,
  JusticeFallbackError,
  prepareJusticeSegments,
  solveJusticeSegments,
} from "../solve"

setupReactAct()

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

function fakeMeasure(text: string): number {
  return text.length * 7
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ""
})

describe("justice edge paths", () => {
  it("covers policy line clamp fallback", () => {
    expect(justiceStyleFallbackReason({ lineClamp: "2" })).toBe("white-space")
  })

  it("covers measurement guards, style failures, detached leaves and cache eviction", () => {
    const root = document.createElement("div")
    const leaf = document.createElement("span")
    root.appendChild(leaf)
    document.body.appendChild(root)
    const measurer = new JusticeMeasurer()

    vi.spyOn(window, "getComputedStyle").mockImplementationOnce(() => {
      throw new Error("style failure")
    })
    expect(measurer.styleSignature(leaf)).toBe("")

    expect(measurer.measure(leaf, "")).toBe(0)
    measurer.warm([{ leaf, texts: [""] }])
    measurer.warm([])
    const detached = document.createElement("span")
    measurer.warm([{ leaf: detached, texts: ["x"] }])
    expect(measurer.measure(detached, "x")).toBeNaN()

    const widths = (measurer as unknown as { widths: Map<string, number> })
      .widths
    for (let index = 0; index < 20_000; index += 1) {
      widths.set(`key-${index}`, index)
    }
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      () => fakeRect(10, 10)
    )
    measurer.warm([{ leaf, texts: ["fresh"] }])
    expect(measurer.cacheSize).toBe(20_000)
    expect(measurer.measure(leaf, "another")).toBe(10)
    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockReturnValueOnce(fakeRect(Number.NaN, 10))
    measurer.warm([{ leaf, texts: ["nan-width"] }])
    vi.spyOn(
      HTMLElement.prototype,
      "getBoundingClientRect"
    ).mockReturnValueOnce(fakeRect(-2, 10))
    measurer.warm([{ leaf, texts: ["negative-width"] }])
    expect(measurer.cacheSize).toBe(20_000)
  })

  it("covers flatten prop serialization and unsupported children", () => {
    const complex = React.createElement(
      "span",
      {
        "data-arr": [1, "a"],
        "data-obj": { b: null, a: 1 },
        "data-sym": Symbol("s"),
      },
      "two words"
    )
    const flat = flattenJusticeChildren(complex)
    expect(flat.supported).toBe(true)
    expect([...flat.styleLayers.keys()][0]).toContain('data-arr:[1,"a"]')
    expect([...flat.styleLayers.keys()][0]).toContain("data-obj:{")
    expect([...flat.styleLayers.keys()][0]).toContain("data-sym:")

    expect(flattenJusticeChildren(null).supported).toBe(true)
    expect(flattenJusticeChildren(undefined).supported).toBe(true)
    expect(flattenJusticeChildren(true).supported).toBe(true)
    expect(flattenJusticeChildren("").text).toBe("")
    expect(flattenJusticeChildren(42).text).toBe("42")
    expect(
      flattenJusticeChildren(["ok", React.createElement("img", { key: "img" })])
        .supported
    ).toBe(false)
    expect(flattenJusticeChildren({} as React.ReactNode).supported).toBe(false)
    const proxy = new Proxy(
      {},
      {
        get() {
          throw new Error("boom")
        },
      }
    )
    expect(flattenJusticeChildren(proxy as React.ReactNode).supported).toBe(
      false
    )
  })

  it("covers segmentation breaks, blank lines and run slicing edge cases", () => {
    const typedNodes: JusticeFlatNode[] = [
      { kind: "text", text: "one ", layers: [], styleKey: "" },
      { kind: "text", text: "two", layers: [], styleKey: "" },
    ]
    expect(segmentJusticeNodes(typedNodes, false)?.[0]?.text).toBe("one two")
    expect(
      segmentJusticeNodes(
        [{ kind: "text", text: "", layers: [], styleKey: "" }],
        false
      )
    ).toBeNull()
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            {" "}
            <br />
            ok
          </>
        ).nodes,
        true
      )
    ).toBeNull()
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            First
            <br />
            {"\n"}Second
          </>
        ).nodes,
        true
      )?.map((segment) => segment.text)
    ).toEqual(["First", "Second"])
    expect(
      segmentJusticeNodes(
        flattenJusticeChildren(
          <>
            First
            <br />
            {"\n"}
            <strong>Second</strong>
          </>
        ).nodes,
        true
      )?.map((segment) => segment.text)
    ).toEqual(["First", "Second"])
    expect(
      segmentJusticeNodes(flattenJusticeChildren("a\n\nb").nodes, true)
    ).toBeNull()
    expect(
      segmentJusticeNodes(flattenJusticeChildren("\na b").nodes, true)
    ).toBeNull()
    expect(
      segmentJusticeNodes(flattenJusticeChildren("a\n ").nodes, true)
    ).toBeNull()
    expect(
      segmentJusticeNodes(flattenJusticeChildren("a\n \nb").nodes, true)
    ).toBeNull()

    const valid: JusticeSegment = {
      text: "one two",
      runs: [{ text: "one two", styleKey: "", layers: [], start: 0, end: 7 }],
    }
    expect(validateJusticeSegments([{ ...valid, text: "مرحبا" }])).toBe(false)
    expect(validateJusticeSegments([{ ...valid, text: "one" }])).toBe(false)

    const malformed: JusticeSegment = {
      text: "abcdef",
      runs: [
        { text: "", styleKey: "zero", layers: [], start: 1, end: 1 },
        { text: "", styleKey: "empty", layers: [], start: 0, end: 2 },
        { text: "ab", styleKey: "s", layers: [], start: 0, end: 2 },
        { text: "cd", styleKey: "s", layers: [], start: 2, end: 4 },
        { text: "ef", styleKey: "t", layers: [], start: 4, end: 6 },
      ],
    }
    expect(sliceJusticeSegmentRuns(malformed, 0, 6)).toEqual([
      {
        text: "abcd",
        styleKey: "s",
        layers: [],
      },
      { text: "ef", styleKey: "t", layers: [] },
    ])
  })

  it("covers solve measurement edge cases and empty segments", () => {
    const single = segmentJusticeNodes(
      flattenJusticeChildren("Word").nodes,
      false
    )
    if (single) {
      collectJusticeMeasureRequests(single)
    }
    collectJusticeMeasureRequests([{ text: "one two", runs: [] }])
    collectJusticeMeasureRequests([
      {
        text: "one two",
        runs: [
          {
            text: "one",
            styleKey: "base",
            layers: [],
            start: 0,
            end: 3,
          },
        ],
      },
    ])
    collectJusticeMeasureRequests([
      {
        text: "ab",
        runs: [
          {
            text: "",
            styleKey: "zero",
            layers: [],
            start: 1,
            end: 1,
          },
          {
            text: "ab",
            styleKey: "base",
            layers: [],
            start: 0,
            end: 2,
          },
        ],
      },
    ])
    expect(() => solveJusticeSegments([], 300)).toThrow(JusticeFallbackError)

    const segments = segmentJusticeNodes(
      flattenJusticeChildren("One two three four five six seven").nodes,
      false
    )
    if (!segments?.[0]) throw new Error("segments missing")
    const prepared = prepareJusticeSegments(segments, fakeMeasure)
    const base = prepared[0]
    if (!base) throw new Error("prepared missing")
    const corruptStarts = {
      ...base,
      prepared: { ...base.prepared, starts: undefined },
    }
    expect(() => solveJusticeSegments([corruptStarts], 300)).toThrow(
      JusticeFallbackError
    )
    const corruptIndex = {
      ...base,
      prepared: { ...base.prepared, starts: [] },
    }
    expect(() => solveJusticeSegments([corruptIndex], 300)).toThrow(
      JusticeFallbackError
    )
    const shortSegment = segmentJusticeNodes(
      flattenJusticeChildren("aaaaa typesetting paragraph").nodes,
      false
    )
    if (!shortSegment) throw new Error("short segment missing")
    const shortPrepared = prepareJusticeSegments(shortSegment, fakeMeasure)
    expect(() => solveJusticeSegments(shortPrepared, 160)).toThrow(
      JusticeFallbackError
    )
  })

  it("covers JusticeProvider guards, timers and font invalidation branches", async () => {
    const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts")
    const originalRaf = Object.getOwnPropertyDescriptor(
      window,
      "requestAnimationFrame"
    )
    const originalCancelRaf = Object.getOwnPropertyDescriptor(
      window,
      "cancelAnimationFrame"
    )

    const disabled = renderProbe(
      <JusticeProvider enabled={false}>
        <span>disabled</span>
      </JusticeProvider>
    )
    disabled.unmount()

    const noFonts = renderProbe(
      <JusticeProvider>
        <span>no fonts</span>
      </JusticeProvider>
    )
    noFonts.unmount()

    const listeners = new Map<string, Set<() => void>>()
    const fontSet = {
      status: "loading",
      ready: Promise.resolve(),
      addEventListener: (event: string, handler: () => void) => {
        const set = listeners.get(event) ?? new Set()
        set.add(handler)
        listeners.set(event, set)
      },
      removeEventListener: (event: string, handler: () => void) => {
        listeners.get(event)?.delete(handler)
      },
    }
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: fontSet,
    })
    const queued: FrameRequestCallback[] = []
    const rafSpy = vi
      .spyOn(window, "requestAnimationFrame")
      .mockImplementation((callback) => {
        queued.push(callback)
        return queued.length
      })
    const cancelSpy = vi
      .spyOn(window, "cancelAnimationFrame")
      .mockImplementation(() => {})
    const measurer = new JusticeMeasurer()
    const invalidateSpy = vi.spyOn(measurer, "invalidate")
    const probe = renderProbe(
      <JusticeProvider measurer={measurer}>
        <span>timer</span>
      </JusticeProvider>
    )
    await act(async () => {
      await Promise.resolve()
    })
    for (const handler of listeners.get("loadingdone") ?? []) {
      handler()
      handler()
    }
    expect(queued.length).toBeGreaterThan(0)
    probe.unmount()
    expect(cancelSpy).toHaveBeenCalled()
    const pending = queued.splice(0)
    await act(async () => {
      for (const callback of pending) callback(0)
    })
    expect(invalidateSpy).not.toHaveBeenCalled()
    expect(rafSpy).toHaveBeenCalled()

    // Timeout fallback and clearTimeout cleanup branch.
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: undefined,
    })
    Object.defineProperty(window, "cancelAnimationFrame", {
      configurable: true,
      value: undefined,
    })
    const timeoutProbe = renderProbe(
      <JusticeProvider measurer={measurer}>
        <span>timeout</span>
      </JusticeProvider>
    )
    const timerHandler = [...(listeners.get("loadingdone") ?? [])][0]
    timerHandler?.()
    timeoutProbe.unmount()

    // Loaded status does not schedule ready invalidation; undefined does.
    Object.defineProperty(fontSet, "status", {
      configurable: true,
      value: "loaded",
    })
    const loaded = renderProbe(
      <JusticeProvider measurer={measurer}>
        <span>loaded</span>
      </JusticeProvider>
    )
    loaded.unmount()
    Object.defineProperty(fontSet, "status", {
      configurable: true,
      value: undefined,
    })
    const undefinedStatus = renderProbe(
      <JusticeProvider measurer={measurer}>
        <span>undefined</span>
      </JusticeProvider>
    )
    await act(async () => {
      await Promise.resolve()
    })
    undefinedStatus.unmount()

    if (originalRaf) {
      Object.defineProperty(window, "requestAnimationFrame", originalRaf)
    } else {
      Reflect.deleteProperty(window, "requestAnimationFrame")
    }
    if (originalCancelRaf) {
      Object.defineProperty(window, "cancelAnimationFrame", originalCancelRaf)
    } else {
      Reflect.deleteProperty(window, "cancelAnimationFrame")
    }
    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts)
    } else {
      Reflect.deleteProperty(document, "fonts")
    }
  })

  it("handles rejected font readiness without throwing", async () => {
    const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts")
    const listeners = new Set<() => void>()
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: {
        status: "loading",
        ready: Promise.reject(new Error("font ready failed")),
        addEventListener: (_event: string, handler: () => void) => {
          listeners.add(handler)
        },
        removeEventListener: (_event: string, handler: () => void) => {
          listeners.delete(handler)
        },
      },
    })
    const measurer = new JusticeMeasurer()
    const probe = renderProbe(
      <JusticeProvider measurer={measurer}>
        <span>rejected</span>
      </JusticeProvider>
    )
    await act(async () => {
      await Promise.resolve()
      await Promise.resolve()
    })
    probe.unmount()
    if (originalFonts) {
      Object.defineProperty(document, "fonts", originalFonts)
    } else {
      Reflect.deleteProperty(document, "fonts")
    }
  })
})
