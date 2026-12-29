import { expect, test } from "vitest"

import { APPS, codeFor, systemOf } from "./system"

test("the system is told by the browser, and a phone has none of the two", () => {
  expect(systemOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0", 0)).toBe("windows")
  // A laptop with a touch screen.
  expect(systemOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0", 10)).toBe("windows")
  expect(systemOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15", 0)).toBe("mac")
  expect(systemOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15", 5)).toBeNull()
  expect(systemOf("Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15", 5)).toBeNull()
  expect(systemOf("Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36", 5)).toBeNull()
  expect(systemOf("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36", 0)).toBeNull()
})

test("on Windows every app in an example is a file in small letters", () => {
  const scripts = Object.values(import.meta.glob<string>("../docs/examples/*.lua", { query: "?raw", import: "default", eager: true }))
  for (const script of scripts) expect(codeFor("windows", script)).not.toMatch(/"(com|us|dev)\./)
  for (const name of Object.values(APPS)) expect(name).toMatch(/^[a-z-]+\.exe$/)
  expect(codeFor("mac", scripts[0])).toBe(scripts[0])
})
