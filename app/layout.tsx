import "./globals.css"
import { siteConfig } from "@config/site"
import { getCurrentDictionary } from "@i18n/server"
import { Footer } from "@layout/Footer"
import { NavBar } from "@layout/Navbar"
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import { Providers } from "./providers"

const isVercel = !!process.env.VERCEL

/**
 * Full-viewport page background: subtle grid + Linear-style glow rendered
 * behind the bar-less header, main content and footer so the canvas is one
 * continuous surface from top to bottom on every route.
 */
function BackgroundDecor(): React.ReactElement {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none"
    >
      <div
        className="absolute inset-0 opacity-[0.02]"
        style={{
          backgroundImage: `linear-gradient(var(--color-accent-primary) 1px, transparent 1px),
            linear-gradient(90deg, var(--color-accent-primary) 1px, transparent 1px)`,
          backgroundSize: "80px 80px",
        }}
      />
      <div
        className="absolute left-1/2 top-[-10%] h-[500px] w-[500px] -translate-x-1/2 rounded-full blur-3xl opacity-[0.15]"
        style={{
          background:
            "radial-gradient(circle, var(--color-accent-primary) 0%, transparent 70%)",
        }}
      />
    </div>
  )
}

/**
 * Root layout for the Next.js application.
 * Configures fonts, metadata, and global viewport settings.
 * Uses Linear design system: Inter for UI, IBM Plex Mono for code.
 */

const inter = localFont({
  src: "./fonts/InterVariable.woff2",
  variable: "--font-sans",
  weight: "100 900",
  style: "normal",
  preload: true,
  display: "swap",
  adjustFontFallback: "Arial",
})

const ibmPlexMono = localFont({
  src: [
    {
      path: "./fonts/IBMPlexMono-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexMono-500.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-mono",
  // Mono is only used by technical payloads in the playground/error views,
  // below the fold. Preloading it triggers "preloaded but not used" warnings;
  // load it on demand instead.
  preload: false,
  display: "swap",
  adjustFontFallback: "Arial",
})

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: siteConfig.name,
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [...siteConfig.keywords],
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/images/apple-touch-icon.png",
  },
  openGraph: {
    title: siteConfig.name,
    description: siteConfig.description,
    type: "website",
    siteName: siteConfig.name,
    url: siteConfig.url,
    images: [
      {
        url: "/images/screenshot.jpeg",
        width: 2560,
        height: 1440,
        type: "image/jpeg",
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [
      {
        url: "/images/screenshot.jpeg",
        width: 2560,
        height: 1440,
        alt: siteConfig.name,
      },
    ],
  },
}

export const viewport: Viewport = {
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: siteConfig.themeColor.light,
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: siteConfig.themeColor.dark,
    },
  ],
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}): Promise<React.ReactElement> {
  const { locale, dict } = await getCurrentDictionary()
  const cfWebAnalyticsToken = process.env.CF_WEB_ANALYTICS_TOKEN
  // Computed on the server so the prerendered markup and the hydrated
  // client agree - a client-side `new Date().getFullYear()` bakes the
  // build-time year into static HTML and can mismatch across New Year.
  const year = new Date().getFullYear()
  return (
    <html
      lang={locale}
      className={`${inter.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/*
         * Opt out of Dark Reader / Night Eye / Midnight Lizard style
         * extensions - this site ships its own dark mode. Without this they
         * re-color every element (cyan becomes yellow, text-transparent
         * gradients break, Logo classes get rewritten causing hydration
         * mismatches).
         * See https://github.com/darkreader/darkreader#how-to-exclude-a-website
         */}
        <meta name="darkreader-lock" />
        {/* Cloudflare Web Analytics - enabled per instance via CF_WEB_ANALYTICS_TOKEN
        (omit the var to disable); posts RUM data to /cdn-cgi/rum. */}
        {cfWebAnalyticsToken && (
          <script
            type="module"
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={`{"token": "${cfWebAnalyticsToken}"}`}
          />
        )}
      </head>
      <body className="antialiased">
        <BackgroundDecor />
        <Providers locale={locale} dict={dict}>
          <NavBar />
          <main>{children}</main>
          <Footer year={year} />
        </Providers>
        {isVercel && (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  )
}
