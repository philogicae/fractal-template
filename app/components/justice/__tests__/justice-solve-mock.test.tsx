import { afterEach, describe, expect, it, vi } from "vitest"
import { renderProbe } from "../../../test/react"
import { flattenJusticeChildren, segmentJusticeNodes } from "../flatten"
import { JusticeProvider } from "../JusticeProvider"
import { JusticeText } from "../JusticeText"
import {
  JusticeFallbackError,
  prepareJusticeSegments,
  solveJusticeSegments,
} from "../solve"

const state = vi.hoisted(() => ({
  solveOverride: null as null | ((...args: unknown[]) => unknown),
}))

vi.mock("@kitlangton/justice", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@kitlangton/justice")>()
  return {
    ...actual,
    solve: (...args: Parameters<typeof actual.solve>) => {
      if (state.solveOverride) return state.solveOverride(...args)
      return actual.solve(...args)
    },
  }
})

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

const TEXT =
  "The operations team reviewed ingestion throughput, extraction quality and metadata links across all active workspaces with inline code and consistent spacing for every reader."

function segmentsFor(text: string) {
  const segments = segmentJusticeNodes(
    flattenJusticeChildren(text).nodes,
    false
  )
  if (!segments) throw new Error("segments missing")
  return segments
}

const measure = (text: string): number => text.length * 7

afterEach(() => {
  state.solveOverride = null
})

describe("solve edge branches", () => {
  it("falls back when starts are NaN or a line range collapses", () => {
    const segments = segmentsFor("One two three four five")
    const prepared = prepareJusticeSegments(segments, measure)
    const base = prepared[0]
    if (!base) throw new Error("prepared missing")
    const nanStarts = {
      ...base,
      prepared: { ...base.prepared, starts: [Number.NaN] },
    }
    expect(() => solveJusticeSegments([nanStarts], 300)).toThrow(
      JusticeFallbackError
    )

    state.solveOverride = () => ({
      lines: [
        {
          start: 0,
          end: 1,
          startOffset: 5,
          endOffset: 0,
          wordSpacing: 0,
          tracking: 0,
          opening: 0,
          hanging: 0,
          width: 1,
          natural: 1,
          residual: 0,
          relaxed: false,
          cost: 0,
          last: true,
          fitness: 1,
        },
      ],
      cost: 1,
      candidates: 1,
    })
    expect(() => solveJusticeSegments([base], 300)).toThrow(
      JusticeFallbackError
    )
  })

  it("wraps an unexpected solver error as a solve fallback", async () => {
    const rectSpy = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockImplementation(function (this: HTMLElement) {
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
        return fakeRect(320, 60)
      })
    state.solveOverride = () => {
      throw new Error("solver exploded")
    }
    const probe = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    const start = Date.now()
    let reason: string | null = null
    while (Date.now() - start < 1500) {
      const block = probe.container.querySelector<HTMLElement>(
        "[data-justice-block]"
      )
      reason = block?.getAttribute("data-justice-reason") ?? null
      if (reason === "solve") break
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    expect(reason).toBe("solve")
    probe.unmount()
    rectSpy.mockRestore()
  })

  it("falls back on empty/nonfinite layouts and nonfinite line metrics", () => {
    const segments = segmentsFor("One two three four five")
    const prepared = prepareJusticeSegments(segments, measure)
    const base = prepared[0]
    if (!base) throw new Error("prepared missing")
    state.solveOverride = () => ({ lines: [], cost: 1, candidates: 0 })
    expect(() => solveJusticeSegments([base], 300)).toThrow(
      JusticeFallbackError
    )
    state.solveOverride = () => ({
      lines: [
        {
          start: 0,
          end: 1,
          wordSpacing: Number.NaN,
          tracking: 0,
          opening: 0,
          hanging: 0,
          width: 1,
          natural: 1,
          residual: 0,
          relaxed: false,
          cost: 0,
          last: true,
          fitness: 1,
        },
      ],
      cost: 1,
      candidates: 1,
    })
    expect(() => solveJusticeSegments([base], 300)).toThrow(
      JusticeFallbackError
    )
    state.solveOverride = () => ({ lines: [], cost: Number.NaN, candidates: 0 })
    expect(() => solveJusticeSegments([base], 300)).toThrow(
      JusticeFallbackError
    )
  })
})
