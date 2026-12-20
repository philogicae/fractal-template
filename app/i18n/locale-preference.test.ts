import { describe, expect, it, vi } from "vitest"
import { LOCALE_COOKIE, rememberLocale } from "./locale-preference"

function captureCookieWrites(run: () => void): string[] {
  const writes: string[] = []
  const setter = vi
    .spyOn(Document.prototype, "cookie", "set")
    .mockImplementation((value: string) => {
      writes.push(value)
    })
  try {
    run()
  } finally {
    setter.mockRestore()
  }
  return writes
}

describe("rememberLocale", () => {
  it("clears and rewrites NEXT_LOCALE as a host-only Lax cookie on HTTP", () => {
    const writes = captureCookieWrites(() => rememberLocale("fr", "http:"))
    expect(writes).toHaveLength(2)
    expect(writes[0]).toContain(`${LOCALE_COOKIE}=;`)
    expect(writes[0]).toContain("Max-Age=0")
    expect(writes[0]).toContain("Path=/")
    expect(writes[0]).toContain("SameSite=Lax")
    expect(writes[0]).not.toContain("Secure")
    expect(writes[1]).toContain(`${LOCALE_COOKIE}=fr`)
    expect(writes[1]).toContain("Max-Age=31536000")
    expect(writes[1]).toContain("Path=/")
    expect(writes[1]).toContain("SameSite=Lax")
    expect(writes[1]).not.toContain("Secure")
  })

  it("adds Secure when the page is served over HTTPS and encodes the value", () => {
    const writes = captureCookieWrites(() => rememberLocale("zh", "https:"))
    expect(writes).toHaveLength(2)
    for (const write of writes) expect(write).toContain("Secure")
    expect(writes[1]).toContain(`${LOCALE_COOKIE}=zh`)
  })

  it("reads the protocol from window.location by default", () => {
    const writes = captureCookieWrites(() => rememberLocale("de"))
    expect(writes).toHaveLength(2)
    expect(writes[1]).toContain(`${LOCALE_COOKIE}=de`)
  })
})
