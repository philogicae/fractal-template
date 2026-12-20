"use client"

import type React from "react"
import { createContext, useContext, useEffect, useMemo, useState } from "react"
import { type JusticeMeasurer, justiceMeasurer } from "./measure"

export interface JusticeContextValue {
  measurer: JusticeMeasurer
  /** Bumped when web fonts finish loading; invalidates measured layouts. */
  fontRevision: number
  enabled: boolean
}

const DEFAULT_CONTEXT: JusticeContextValue = {
  measurer: justiceMeasurer,
  fontRevision: 0,
  enabled: true,
}

const JusticeContext = createContext<JusticeContextValue>(DEFAULT_CONTEXT)

export function useJusticeContext(): JusticeContextValue {
  return useContext(JusticeContext)
}

/**
 * Mounted once in `Providers`. Shares the measurement service/cache and
 * invalidates layouts when fonts swap in after first paint.
 */
export function JusticeProvider({
  children,
  measurer = justiceMeasurer,
  enabled = true,
}: {
  children: React.ReactNode
  measurer?: JusticeMeasurer
  enabled?: boolean
}): React.ReactElement {
  const [fontRevision, setFontRevision] = useState(0)

  useEffect(() => {
    if (!enabled || !document.fonts) return
    const fonts = document.fonts as FontFaceSet
    let disposed = false
    let timer: number | null = null
    const scheduleRefresh = (): void => {
      if (disposed || timer !== null) return
      const run = (): void => {
        timer = null
        if (disposed) return
        measurer.invalidate()
        setFontRevision((value) => value + 1)
      }
      if (typeof window.requestAnimationFrame === "function") {
        timer = window.requestAnimationFrame(run)
      } else {
        timer = window.setTimeout(run, 0)
      }
    }
    const onLoadingDone = (): void => scheduleRefresh()
    fonts.addEventListener?.("loadingdone", onLoadingDone)
    if (fonts.status === "loading" || fonts.status === undefined) {
      // Resolves once initial faces are ready; late loads also emit loadingdone.
      void Promise.resolve(fonts.ready)
        .then(() => scheduleRefresh())
        .catch(() => {})
    }
    return () => {
      disposed = true
      fonts.removeEventListener?.("loadingdone", onLoadingDone)
      if (timer !== null) {
        if (typeof window.cancelAnimationFrame === "function") {
          window.cancelAnimationFrame(timer)
        } else {
          window.clearTimeout(timer)
        }
      }
    }
  }, [enabled, measurer])

  const value = useMemo<JusticeContextValue>(
    () => ({ measurer, fontRevision, enabled }),
    [measurer, fontRevision, enabled]
  )
  return (
    <JusticeContext.Provider value={value}>{children}</JusticeContext.Provider>
  )
}
