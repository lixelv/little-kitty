import type { Page } from "@playwright/test"

import { blank } from "../src/editor/model"
import type { AppState } from "../src/rules"
import { expect, test } from "./kitty"

/* In WebKit the second press used to take the focus from the button, and it only asked again. */

const WORK = 'trigger("Work", function()\n  return false\nend)\n'
const LAMP = JSON.stringify({ ...blank("top"), name: "Lamp" })

/** The first press asks, the second one does it. */
async function really(page: Page, name = "Delete", sure = "Really delete?") {
  await page.getByRole("button", { name, exact: true }).click()
  const asks = page.getByRole("button", { name: sure })
  // As fast as nobody answers: by habit.
  await asks.click()
  await expect(asks).toBeVisible()
  await page.waitForTimeout(500)
  await asks.click()
}

test.use({ start: { files: { "triggers/my-work.lua": WORK, "things/my-lamp.json": LAMP, "things/my-lamp.lua": 'trigger("Mine", function() return true end)\n', "things/my-bad.json": "{ nonsense" } } })

test("a trigger, and it comes back", async ({ kitty, settings }) => {
  await settings.getByRole("button", { name: /^Triggers/ }).click()
  await settings.getByRole("button", { name: /^Work/ }).click()
  await really(settings)
  await expect(settings.getByRole("heading", { name: "Deleted" })).toBeVisible()
  expect(kitty.has("triggers/my-work.lua")).toBe(false)
  await settings.getByRole("button", { name: "Restore" }).click()
  await expect(settings.getByRole("button", { name: /^Work/ })).toBeVisible()
  expect(kitty.read("triggers/my-work.lua")).toBe(WORK)
})

test("a thing, and it comes back", async ({ kitty, settings }) => {
  await settings.getByRole("button", { name: /^My things/ }).click()
  await settings.getByRole("button", { name: /^Lamp/ }).click()
  await really(settings)
  await expect(settings.getByRole("heading", { name: "Deleted" })).toBeVisible()
  expect(kitty.has("things/my-lamp.json")).toBe(false)
  expect(kitty.rule("my-lamp")).toBeUndefined()
  await settings.getByRole("button", { name: "Restore" }).click()
  await expect(settings.getByRole("button", { name: /^Lamp/ })).toBeVisible()
  // Its triggers, too, and its line in the list.
  expect(kitty.has("things/my-lamp.lua")).toBe(true)
  await expect.poll(async () => (await kitty.invoke<AppState>("get_state")).config.accessories.some(({ id }) => id === "my-lamp")).toBe(true)
})

test("the triggers of one thing", async ({ kitty, settings }) => {
  await settings.getByRole("button", { name: /^My things/ }).click()
  await settings.getByRole("button", { name: /^Lamp/ }).click()
  await really(settings, "Delete them all")
  await expect(settings.getByRole("button", { name: "Create a file" })).toBeVisible()
  await expect.poll(() => kitty.has("things/my-lamp.lua")).toBe(false)
})

test("a file that cannot be read", async ({ kitty, settings }) => {
  await settings.getByRole("button", { name: /^My things/ }).click()
  await expect(settings.getByRole("heading", { name: "Cannot be read" })).toBeVisible()
  await really(settings)
  await expect(settings.getByRole("heading", { name: "Cannot be read" })).toBeHidden()
  expect(kitty.has("things/my-bad.json")).toBe(false)
})
