"use client"

import { LanguageSwitcher } from "@components/LanguageSwitcher"
import { ThemeToggle } from "@components/ThemeToggle"
import { siteConfig } from "@config/site"
import type { Dictionary } from "@i18n/config"
import { useDict } from "@i18n/LocaleProvider"
import { useClickOutside } from "@utils/click-outside"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useState } from "react"

const navLinks = siteConfig.nav

/** Map a nav entry's `labelKey` to its translated label. */
function navLabel(
  dict: Dictionary,
  key: (typeof navLinks)[number]["labelKey"]
): string {
  return dict.nav[key]
}

interface NavLinkProps {
  href: string
  label: string
  isActive: boolean
  external: boolean
  onClick?: () => void
  mobile?: boolean
}

function NavLink({
  href,
  label,
  isActive,
  external,
  onClick,
  mobile = false,
}: NavLinkProps): React.ReactElement {
  const className = mobile
    ? [
        "block w-full px-3 py-2 rounded-md text-xs font-medium transition-colors tracking-[-0.13px]",
        isActive
          ? "bg-(--color-accent-primary)/10 text-(--color-text-primary)"
          : "text-(--color-text-muted) hover:text-(--color-text-primary) hover:bg-(--color-bg-surface)/60",
      ].join(" ")
    : [
        "relative inline-flex items-center px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors duration-200 tracking-[-0.13px]",
        isActive
          ? "text-(--color-text-primary) after:content-[''] after:absolute after:inset-x-2.5 after:bottom-0.5 after:h-px after:bg-(--color-accent-primary)"
          : "text-(--color-text-muted) hover:text-(--color-text-primary) hover:bg-(--color-bg-surface)/60",
      ].join(" ")

  if (external) {
    return (
      <a href={href} onClick={onClick} className={className}>
        {label}
      </a>
    )
  }
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={isActive ? "page" : undefined}
      className={className}
    >
      {label}
    </Link>
  )
}

function NavList({
  pathname,
  dict,
  mobile = false,
  onItemClick,
}: {
  pathname: string
  dict: Dictionary
  mobile?: boolean
  onItemClick?: () => void
}): React.ReactElement {
  return (
    <>
      {navLinks.map((link) => (
        <NavLink
          key={link.href}
          href={link.href}
          label={navLabel(dict, link.labelKey)}
          isActive={pathname === link.href}
          external={"external" in link && link.external === true}
          onClick={onItemClick}
          mobile={mobile}
        />
      ))}
    </>
  )
}

function MobileMenuButton({
  open,
  onToggle,
  label,
  openLabel,
  closeLabel,
}: {
  open: boolean
  onToggle: () => void
  label: string
  openLabel: string
  closeLabel: string
}): React.ReactElement {
  return (
    <button
      type="button"
      id="mobile-menu-trigger"
      aria-label={label}
      aria-expanded={open}
      onClick={onToggle}
      className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-(--color-text-muted) hover:text-(--color-text-primary) hover:bg-(--color-bg-surface)/70 transition-colors cursor-pointer"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <title>{open ? closeLabel : openLabel}</title>
        {open ? (
          <>
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </>
        ) : (
          <>
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </>
        )}
      </svg>
    </button>
  )
}

function Logo(): React.ReactElement {
  return (
    <Link
      href="/"
      className="flex items-center gap-2 sm:gap-2.5 md:gap-3 hover:opacity-80 transition-opacity min-w-0"
    >
      <div className="logo-halo w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 shrink-0 relative">
        <Image
          src="/images/logo.gif"
          alt=""
          fill
          className="object-contain"
          sizes="(max-width: 640px) 24px, (max-width: 768px) 28px, 32px"
          unoptimized
        />
      </div>
      <span className="text-sm sm:text-base md:text-lg font-semibold text-(--color-text-primary) tracking-tighter truncate">
        {siteConfig.shortName}
      </span>
    </Link>
  )
}

/**
 * Bar-less header with logo, typographic navigation, controls, and mobile menu.
 * Sits directly on the page canvas: no sticky pill, background, border, or shadow.
 */
export function NavBar(): React.ReactElement {
  const pathname = usePathname()
  const dict = useDict()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [prevPathname, setPrevPathname] = useState(pathname)

  // A route change closes the menu; adjusting during render avoids an effect
  // and a second paint.
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setMobileOpen(false)
  }

  const toggleMobile = useCallback(() => setMobileOpen((open) => !open), [])
  const closeMobile = useCallback(() => setMobileOpen(false), [])

  // Close menu when clicking anywhere on the page, except inside the dropdown
  // itself or its trigger; Escape also closes it.
  useClickOutside(
    mobileOpen,
    ["mobile-menu-dropdown", "mobile-menu-trigger"],
    closeMobile
  )

  return (
    <header className="relative z-40 w-full">
      <div className="mx-auto flex h-(--navbar-height-mobile) sm:h-(--navbar-height) w-full items-center justify-between px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3">
        <Logo />

        <div className="flex items-center gap-1 sm:gap-1.5">
          <nav className="hidden md:flex items-center gap-1">
            <NavList pathname={pathname} dict={dict} />
          </nav>

          <span
            aria-hidden="true"
            className="hidden md:inline-block h-3.5 w-px bg-(--color-border-default)/60 mx-1.5"
          />
          <LanguageSwitcher />
          <ThemeToggle />

          <MobileMenuButton
            open={mobileOpen}
            onToggle={toggleMobile}
            label={dict.nav.toggleMenu}
            openLabel={dict.nav.openMenu}
            closeLabel={dict.nav.closeMenu}
          />
        </div>
      </div>
      {/* Mobile menu dropdown - frosted popover floating over the canvas */}
      {mobileOpen && (
        <nav
          id="mobile-menu-dropdown"
          className="md:hidden absolute top-[calc(100%+4px)] right-4 sm:right-6 lg:right-8 min-w-50 bg-(--color-bg-elevated)/92 backdrop-blur-xl border border-(--color-border-default)/80 rounded-lg shadow-xl z-50 animate-fade-in"
        >
          <div className="flex flex-col p-1.5 gap-0.5">
            <NavList
              pathname={pathname}
              dict={dict}
              mobile
              onItemClick={closeMobile}
            />
          </div>
        </nav>
      )}
    </header>
  )
}
