import type React from "react"
import { act } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { renderProbe, setupReactAct } from "../../../test/react"
import { JusticeProvider } from "../JusticeProvider"
import { JusticeText } from "../JusticeText"
import { JusticeMeasurer } from "../measure"
import { JusticeFallbackError } from "../solve"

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

function block(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>("[data-justice-block]")
  if (!el) throw new Error("block missing")
  return el
}

let mockWidth = 320
let rectOverride: ((el: HTMLElement) => DOMRect | null) | null = null
let resizeCallbacks: ResizeObserverCallback[] = []
let rafQueue: FrameRequestCallback[] = []
let originalResizeObserver: typeof ResizeObserver | undefined
let originalWindowResizeObserver: typeof ResizeObserver | undefined

const TEXT =
  "The operations team reviewed ingestion throughput, extraction quality and metadata links across all active workspaces with inline code and consistent spacing for every reader."

function CustomInline(): React.ReactElement {
  return <span>custom</span>
}

function Custom(): React.ReactElement {
  return <span>custom</span>
}

function triggerResize(width: number, useEmptyEntry = false): void {
  mockWidth = width
  for (const callback of resizeCallbacks) {
    callback(
      [
        (useEmptyEntry
          ? {}
          : { contentRect: { width } }) as ResizeObserverEntry,
      ],
      {} as ResizeObserver
    )
  }
}

async function flushRaf(): Promise<void> {
  await act(async () => {
    const queued = rafQueue.splice(0)
    for (const callback of queued) callback(0)
  })
}

beforeEach(() => {
  mockWidth = 320
  rectOverride = null
  resizeCallbacks = []
  rafQueue = []
  originalResizeObserver = globalThis.ResizeObserver
  originalWindowResizeObserver = window.ResizeObserver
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
      if (rectOverride) {
        const override = rectOverride(this)
        if (override) return override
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
  window.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver
  globalThis.ResizeObserver =
    MockResizeObserver as unknown as typeof ResizeObserver
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    rafQueue.push(callback)
    return rafQueue.length
  })
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  window.ResizeObserver = originalWindowResizeObserver as typeof ResizeObserver
  globalThis.ResizeObserver = originalResizeObserver as typeof ResizeObserver
  document.body.innerHTML = ""
})

describe("JusticeText edge rendering and observers", () => {
  it("covers default tag, unsupported content, opt-out ancestors and runtime fallback", async () => {
    const fallback = renderProbe(<JusticeText>Two words</JusticeText>)
    expect(fallback.container.firstElementChild?.tagName).toBe("DIV")
    fallback.unmount()

    const unsupported = renderProbe(
      <JusticeText as="p">
        <CustomInline />
      </JusticeText>
    )
    await waitFor(() =>
      expect(
        block(unsupported.container).getAttribute("data-justice-reason")
      ).toBe("unsupported-content")
    )
    unsupported.unmount()

    const blank = renderProbe(
      <JusticeText as="p">
        {"Two words"}
        <br />
      </JusticeText>
    )
    await waitFor(() =>
      expect(block(blank.container).getAttribute("data-justice-reason")).toBe(
        "unsupported-content"
      )
    )
    blank.unmount()

    const optout = renderProbe(
      <div data-justice="off">
        <JusticeText as="p">{TEXT}</JusticeText>
      </div>
    )
    await waitFor(() =>
      expect(block(optout.container).getAttribute("data-justice-reason")).toBe(
        "disabled"
      )
    )
    optout.unmount()

    const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter")
    Object.defineProperty(Intl, "Segmenter", {
      configurable: true,
      value: undefined,
    })
    const runtime = renderProbe(<JusticeText as="p">{TEXT}</JusticeText>)
    await waitFor(() =>
      expect(block(runtime.container).getAttribute("data-justice-reason")).toBe(
        "unsupported-script"
      )
    )
    runtime.unmount()
    if (descriptor) {
      Object.defineProperty(Intl, "Segmenter", descriptor)
    } else {
      Reflect.deleteProperty(Intl, "Segmenter")
    }
  })

  it("covers computed style failures, align inheritance, whitespace modes and cloned inline props", async () => {
    const styleSpy = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation(() => {
        throw new Error("no style")
      })
    const styleFail = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() => {
      expect(block(styleFail.container)).toBeTruthy()
    })
    styleSpy.mockRestore()
    styleFail.unmount()

    const realGet = window.getComputedStyle.bind(window)
    const parentStyleSpy = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation((element) => {
        if (
          (element as HTMLElement).classList?.contains("style-throw-parent")
        ) {
          throw new Error("parent style unavailable")
        }
        return realGet(element)
      })
    const ancestorThrows = renderProbe(
      <div className="style-throw-parent">
        <JusticeText as="p" style={{ textAlign: "match-parent" }}>
          {TEXT}
        </JusticeText>
      </div>
    )
    await waitFor(() =>
      expect(
        block(ancestorThrows.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    ancestorThrows.unmount()
    parentStyleSpy.mockRestore()

    let fallbackAlign: string | undefined
    vi.spyOn(window, "getComputedStyle").mockImplementation((element) => {
      const html = element as HTMLElement
      const align = html?.dataset?.justiceAlign ?? fallbackAlign
      if (align === undefined) return realGet(element)
      const base = realGet(element)
      return new Proxy(base, {
        get(target, property) {
          if (property === "textAlign") return align
          const value = Reflect.get(target, property)
          return typeof value === "function" ? value.bind(target) : value
        },
      }) as CSSStyleDeclaration
    })
    const matchParent = renderProbe(
      <div data-justice-align="center">
        <JusticeText as="p" data-justice-align="match-parent">
          {TEXT}
        </JusticeText>
      </div>
    )
    await waitFor(() =>
      expect(
        block(matchParent.container).getAttribute("data-justice-reason")
      ).toBe("alignment")
    )
    matchParent.unmount()

    const emptyAlign = renderProbe(
      <div data-justice-align="left">
        <JusticeText as="p" data-justice-align="">
          {TEXT}
        </JusticeText>
      </div>
    )
    await waitFor(() =>
      expect(
        block(emptyAlign.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    emptyAlign.unmount()

    fallbackAlign = "match-parent"
    const allMatch = renderProbe(
      <JusticeText as="p" data-justice-align="match-parent">
        {TEXT}
      </JusticeText>
    )
    await waitFor(() =>
      expect(block(allMatch.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    allMatch.unmount()
    fallbackAlign = undefined

    const preserve = renderProbe(
      <JusticeProvider>
        <JusticeText as="p" preserveNewlines>
          {
            "First line with enough words to justify.\nSecond line with enough words to justify."
          }
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(preserve.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    expect(
      block(preserve.container).querySelectorAll("[data-justice-line]").length
    ).toBeGreaterThanOrEqual(2)
    preserve.unmount()

    const whitespaceModes = renderProbe(
      <JusticeProvider>
        <div>
          <JusticeText as="p" style={{ whiteSpace: "pre-wrap" }}>
            {"First wrap line words\nSecond wrap line words"}
          </JusticeText>
          <JusticeText as="p" style={{ whiteSpace: "pre-line" }}>
            {"First line words\nSecond line words"}
          </JusticeText>
          <JusticeText as="p" style={{ whiteSpace: "break-spaces" }}>
            {"First spaces line words\nSecond spaces line words"}
          </JusticeText>
        </div>
      </JusticeProvider>
    )
    await waitFor(() => {
      const blocks = [
        ...whitespaceModes.container.querySelectorAll<HTMLElement>(
          "[data-justice-block]"
        ),
      ]
      expect(blocks.length).toBe(3)
    })
    whitespaceModes.unmount()

    const handler = vi.fn()
    const inline = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">
          <a href="/docs" id="dup" onClick={handler}>
            first link with enough words to wrap across lines
          </a>{" "}
          and <span id="dup">second segment with enough words to wrap too</span>
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(inline.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    const anchor = block(inline.container).querySelector(
      "[data-justice-line] a"
    )
    expect(anchor?.getAttribute("href")).toBe("/docs")
    expect(
      block(inline.container).querySelector("[data-justice-line] span")
    ).toBeTruthy()
    inline.unmount()
  })

  it("covers resize coalescing, RAF/timeout cleanup, resize fallback and re-activation", async () => {
    const probe = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    const initialLines = block(probe.container).querySelectorAll(
      "[data-justice-line]"
    ).length
    triggerResize(320)
    const sameQueued = rafQueue.splice(0)
    await act(async () => {
      for (const callback of sameQueued) callback(0)
    })
    const firstResize = resizeCallbacks[0]
    if (!firstResize) throw new Error("resize callback missing")
    triggerResize(210)
    triggerResize(220)
    triggerResize(230, true)
    const queued = rafQueue.splice(0)
    await act(async () => {
      for (const callback of queued) callback(0)
      for (const callback of queued) callback(0)
    })
    await waitFor(() =>
      expect(
        block(probe.container).querySelectorAll("[data-justice-line]").length
      ).not.toBe(initialLines)
    )

    mockWidth = 420
    probe.render(
      <JusticeProvider>
        <JusticeText as="p" className="reactivated">
          {TEXT}
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(probe.container).className).toContain("reactivated")
    )
    probe.render(
      <JusticeProvider>
        <JusticeText as="p" className="reactivated-2">
          {TEXT}
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(probe.container).className).toContain("reactivated-2")
    )

    triggerResize(260)
    probe.unmount()
    expect(
      vi.mocked(window.cancelAnimationFrame).mock.calls.length
    ).toBeGreaterThan(0)
    firstResize(
      [{ contentRect: { width: 280 } } as ResizeObserverEntry],
      {} as ResizeObserver
    )

    // requestAnimationFrame/cancelAnimationFrame unavailable branches.
    const rafDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "requestAnimationFrame"
    )
    const cancelDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "cancelAnimationFrame"
    )
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: undefined,
    })
    Object.defineProperty(window, "cancelAnimationFrame", {
      configurable: true,
      value: undefined,
    })
    const timeoutProbe = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(timeoutProbe.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    const timeoutCallback = resizeCallbacks.at(-1)
    timeoutCallback?.(
      [{ contentRect: { width: 230 } } as ResizeObserverEntry],
      {} as ResizeObserver
    )
    timeoutProbe.unmount()
    await flush()
    if (rafDescriptor) {
      Object.defineProperty(window, "requestAnimationFrame", rafDescriptor)
    }
    if (cancelDescriptor) {
      Object.defineProperty(window, "cancelAnimationFrame", cancelDescriptor)
    }

    // ResizeObserver unavailable: window resize fallback.
    const savedRO = globalThis.ResizeObserver
    const savedWindowRO = window.ResizeObserver
    Reflect.deleteProperty(globalThis, "ResizeObserver")
    Reflect.deleteProperty(window, "ResizeObserver")
    const fallbackProbe = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(fallbackProbe.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    mockWidth = 230
    await act(async () => {
      window.dispatchEvent(new Event("resize"))
    })
    await flushRaf()
    await waitFor(() =>
      expect(
        block(fallbackProbe.container).querySelectorAll("[data-justice-line]")
          .length
      ).toBeGreaterThan(initialLines)
    )
    fallbackProbe.unmount()
    globalThis.ResizeObserver = savedRO
    window.ResizeObserver = savedWindowRO
  })

  it("covers IntersectionObserver lazy activation, no-IO fallback and resize cleanup", async () => {
    let observerCallback: IntersectionObserverCallback | null = null
    let disconnect = vi.fn()
    class MockIntersectionObserver {
      root = null
      rootMargin = ""
      thresholds = []
      constructor(callback: IntersectionObserverCallback) {
        observerCallback = callback
      }
      observe(): void {}
      unobserve(): void {}
      takeRecords(): IntersectionObserverEntry[] {
        return []
      }
      disconnect = disconnect
    }
    const originalIO = globalThis.IntersectionObserver
    globalThis.IntersectionObserver =
      MockIntersectionObserver as unknown as typeof IntersectionObserver
    rectOverride = (el) =>
      el === document.body
        ? null
        : Object.assign(fakeRect(320, 10), {
            top: 10_000,
            bottom: 10_010,
          })
    const lazy = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    const blockEl = block(lazy.container)
    expect(blockEl.getAttribute("data-justice-state")).toBe("native")
    const callback = observerCallback as IntersectionObserverCallback | null
    if (!callback) throw new Error("observer callback missing")
    await act(async () => {
      callback([{ isIntersecting: false } as IntersectionObserverEntry], {
        disconnect,
      } as unknown as IntersectionObserver)
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {
        disconnect,
      } as unknown as IntersectionObserver)
    })
    await waitFor(() =>
      expect(blockEl.getAttribute("data-justice-state")).toBe("enhanced")
    )
    lazy.unmount()

    // Unmount while IO pending, then invoke callback after disposal.
    disconnect = vi.fn()
    observerCallback = null
    const pending = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    const pendingCallback =
      observerCallback as IntersectionObserverCallback | null
    pending.unmount()
    await act(async () => {
      pendingCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        { disconnect } as unknown as IntersectionObserver
      )
    })

    // No IntersectionObserver fallback activates when width exists.
    Reflect.deleteProperty(globalThis, "IntersectionObserver")
    const noIO = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(noIO.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    noIO.unmount()

    // No IO and zero width leaves native.
    rectOverride = () => fakeRect(0, 0)
    const zero = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    expect(block(zero.container).getAttribute("data-justice-state")).toBe(
      "native"
    )
    zero.unmount()
    if (originalIO) {
      globalThis.IntersectionObserver = originalIO
    } else {
      Reflect.deleteProperty(globalThis, "IntersectionObserver")
    }
  })

  it("covers post-activation opt-out, width zero, style change, content change and measure failures", async () => {
    const probe = renderProbe(
      <div>
        <JusticeProvider>
          <JusticeText as="p">{TEXT}</JusticeText>
        </JusticeProvider>
      </div>
    )
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    const wrapper = probe.container.firstElementChild as HTMLElement
    wrapper.setAttribute("data-justice", "off")
    triggerResize(240)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-reason")).toBe(
        "disabled"
      )
    )
    triggerResize(250)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-reason")).toBe(
        "disabled"
      )
    )
    wrapper.removeAttribute("data-justice")
    triggerResize(260)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )

    block(probe.container).style.textAlign = "center"
    triggerResize(270)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-reason")).toBe(
        "alignment"
      )
    )
    block(probe.container).style.textAlign = ""
    triggerResize(280)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )

    triggerResize(0)
    await flushRaf()
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-reason")).toBe(
        "hidden"
      )
    )
    probe.unmount()
    mockWidth = 320

    const disabled = renderProbe(
      <JusticeProvider>
        <JusticeText as="p" enabled={false}>
          {TEXT}
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(disabled.container).getAttribute("data-justice-reason")
      ).toBe("disabled")
    )
    expect(block(disabled.container).getAttribute("data-justice")).toBe("off")
    disabled.unmount()

    const reactivating = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(reactivating.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    reactivating.render(
      <JusticeProvider>
        <JusticeText as="p">
          <Custom />
        </JusticeText>
      </JusticeProvider>
    )
    await flush()
    reactivating.render(
      <JusticeProvider>
        <JusticeText as="p">Short</JusticeText>
      </JusticeProvider>
    )
    await flush()
    reactivating.unmount()

    const failing = new JusticeMeasurer()
    vi.spyOn(failing, "measure").mockImplementation(() => {
      throw new RangeError("bad measure")
    })
    const measureFail = renderProbe(
      <JusticeProvider measurer={failing}>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(measureFail.container).getAttribute("data-justice-reason")
      ).toBe("measure")
    )
    measureFail.unmount()

    const fallbackFailing = new JusticeMeasurer()
    vi.spyOn(fallbackFailing, "measure").mockImplementation(() => {
      throw new JusticeFallbackError("measure")
    })
    const fallbackMeasure = renderProbe(
      <JusticeProvider measurer={fallbackFailing}>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(fallbackMeasure.container).getAttribute("data-justice-reason")
      ).toBe("measure")
    )
    fallbackMeasure.unmount()

    const styleFailing = new JusticeMeasurer()
    vi.spyOn(styleFailing, "styleSignature").mockImplementation(() => {
      throw new Error("style signature failed")
    })
    const styleError = renderProbe(
      <JusticeProvider measurer={styleFailing}>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(styleError.container).getAttribute("data-justice-reason")
      ).toBe("solve")
    )
    styleError.unmount()
  })

  it("handles zero content width and viewport-height fallbacks", async () => {
    const zero = renderProbe(
      <JusticeProvider>
        <JusticeText as="p" style={{ paddingLeft: "1000px" }}>
          {TEXT}
        </JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(zero.container).getAttribute("data-justice-reason")).toBe(
        "hidden"
      )
    )
    expect(block(zero.container).getAttribute("data-justice-state")).toBe(
      "native"
    )
    zero.unmount()

    const innerHeightDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "innerHeight"
    )
    Object.defineProperty(window, "innerHeight", {
      configurable: true,
      value: 0,
    })
    const heightFallback = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(
        block(heightFallback.container).getAttribute("data-justice-state")
      ).toBe("enhanced")
    )
    heightFallback.unmount()
    if (innerHeightDescriptor) {
      Object.defineProperty(window, "innerHeight", innerHeightDescriptor)
    } else {
      Reflect.deleteProperty(window, "innerHeight")
    }
  })

  it("prunes its layout cache after repeated distinct width changes", async () => {
    const probe = renderProbe(
      <JusticeProvider>
        <JusticeText as="p">{TEXT}</JusticeText>
      </JusticeProvider>
    )
    await waitFor(() =>
      expect(block(probe.container).getAttribute("data-justice-state")).toBe(
        "enhanced"
      )
    )
    for (let index = 0; index < 82; index += 1) {
      triggerResize(301 + index)
      await flushRaf()
    }
    expect(block(probe.container).getAttribute("data-justice-state")).toBe(
      "enhanced"
    )
    probe.unmount()
  })
})
