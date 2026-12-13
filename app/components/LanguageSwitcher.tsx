"use client"

import { type Locale, localeMeta, locales } from "@i18n/config"
import { useLocale } from "@i18n/LocaleProvider"
import { useClickOutside } from "@utils/click-outside"
import { cn } from "@utils/tw"
import { useState } from "react"

/**
 * Navbar locale picker. Reads from `useLocale()` and persists the choice
 * via `setLocale` → Server Action → RSC refresh.
 *
 * Custom dropdown implementation that floats over content as a frosted
 * popover, on the same canvas treatment as the rest of the header.
 */
export function LanguageSwitcher(): React.ReactElement {
  const { locale, setLocale, dict, isPending } = useLocale()
  const current = localeMeta[locale]
  const [open, setOpen] = useState(false)

  useClickOutside(open, ["lang-dropdown", "lang-switcher-trigger"], () =>
    setOpen(false)
  )

  const handleSelect = (loc: Locale): void => {
    setLocale(loc)
    setOpen(false)
  }

  const toggle = (): void => setOpen((value) => !value)

  return (
    <div className="relative">
      <button
        type="button"
        id="lang-switcher-trigger"
        disabled={isPending}
        aria-label={`${dict.nav.language}: ${current.native}`}
        aria-expanded={open}
        onClick={toggle}
        className={cn(
          "lang-switcher",
          "inline-flex items-center justify-center h-8 w-8 rounded-md text-sm sm:text-base leading-none",
          "text-(--color-text-muted) hover:text-(--color-text-primary) hover:bg-(--color-bg-surface)/70",
          "transition-colors cursor-pointer disabled:opacity-50"
        )}
      >
        {/* Emoji-font extensions rewrite the flag before hydration. */}
        <span aria-hidden="true" suppressHydrationWarning>
          {current.flag}
        </span>
      </button>

      {open && (
        <div
          id="lang-dropdown"
          className={cn(
            "absolute top-[calc(100%+8px)] right-0 min-w-44",
            "bg-(--color-bg-elevated)/92 backdrop-blur-xl border border-(--color-border-default)/80",
            "rounded-lg shadow-xl z-50 p-1.5 animate-fade-in"
          )}
        >
          <ul aria-label={dict.nav.language} className="flex flex-col gap-0.5">
            {locales.map((loc: Locale) => {
              const meta = localeMeta[loc]
              const isActive = loc === locale
              return (
                <li key={loc}>
                  <button
                    type="button"
                    onClick={() => handleSelect(loc)}
                    className={cn(
                      "w-full flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs cursor-pointer transition-colors text-left",
                      isActive
                        ? "bg-(--color-accent-primary)/10 text-(--color-text-primary) font-medium"
                        : "text-(--color-text-secondary) hover:text-(--color-text-primary) hover:bg-(--color-bg-surface)/70"
                    )}
                  >
                    <span aria-hidden="true" className="text-base leading-none">
                      {meta.flag}
                    </span>
                    <span>{meta.native}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="ml-auto text-(--color-accent-primary)"
                      >
                        ✓
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
