import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "vitest"

import { DownloadButton } from "./download-button"

test("with a link it is a link", () => {
  const html = renderToStaticMarkup(<DownloadButton system="mac" url="https://example.com/a.dmg" />)
  expect(html).toMatch(/^<a /)
  expect(html).toContain('href="https://example.com/a.dmg"')
  expect(html).toContain("Download for Mac")
})

test("without one it is a disabled button", () => {
  const html = renderToStaticMarkup(<DownloadButton system="windows" url={null} />)
  expect(html).toMatch(/^<button /)
  expect(html).toContain('disabled=""')
  expect(html).not.toContain("href")
  expect(html).toContain("Download for Windows")
})
