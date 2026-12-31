import type { Page } from "@playwright/test"

import { expect, test } from "./kitty"

const list = async (page: Page) => {
  await page.getByRole("button", { name: /^What to wear when/ }).click()
  await page.getByRole("heading", { name: "What to wear when" }).waitFor()
}

test("things get triggers and lose them, by chips and by the list", async ({ kitty, settings }) => {
  await list(settings)
  await settings.locator("button.what", { hasText: "Crown" }).click()
  const field = settings.getByRole("combobox", { name: "When to wear: Crown" })
  await field.fill("music")
  await settings.getByRole("option", { name: "Music plays" }).click()
  await expect.poll(() => kitty.rule("crown")?.when).toContain("audio-playing")
  // As long as a hand presses: the list must not close under it.
  await settings.getByRole("button", { name: "Remove “Music plays”" }).click()
  await expect.poll(() => kitty.rule("crown")?.when).not.toContain("audio-playing")
  await field.fill("no such thing")
  await expect(settings.getByRole("option", { name: "+ New trigger" })).toBeVisible()
  await field.press("Escape")
  await settings.locator("button.what", { hasText: "Crown" }).click()
  await expect(field).toBeHidden()
})

test("the order changes with the arrows and with the grip", async ({ kitty, settings }) => {
  await list(settings)
  const ids = () => kitty.config().accessories.map(({ id }) => id)
  const before = ids()
  const rows = settings.locator("ol.accessories > li")
  await rows.nth(1).getByRole("button", { name: /move up/ }).click()
  await expect.poll(ids).toEqual([before[1], before[0], ...before.slice(2)])
  await rows.nth(0).getByRole("button", { name: /move down/ }).click()
  await expect.poll(ids).toEqual(before)
  await settings.waitForTimeout(600)
  const grip = (await rows.nth(0).locator(".grip").boundingBox())!
  const third = (await rows.nth(2).boundingBox())!
  await settings.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2)
  await settings.mouse.down()
  await settings.mouse.move(grip.x + 5, third.y + third.height * 0.9, { steps: 12 })
  await settings.mouse.up()
  await expect.poll(ids).toEqual([before[1], before[2], before[0], ...before.slice(3)])
})

test("a look, and another one for an event", async ({ kitty, settings }) => {
  await list(settings)
  await settings.locator("button.what", { hasText: "Mittens" }).click()
  const looks = settings.getByRole("radiogroup", { name: "Look", exact: true }).getByRole("radio")
  await settings.getByRole("radiogroup", { name: "When this look is needed" }).getByRole("radio", { name: "Usually" }).check()
  await looks.nth(3).check({ force: true })
  await expect.poll(() => kitty.rule("mittens")?.style).toBeTruthy()
  await settings.getByRole("radiogroup", { name: "When this look is needed" }).getByRole("radio", { name: "Winter" }).check()
  await looks.nth(4).check({ force: true })
  await expect.poll(() => kitty.rule("mittens")?.styles?.winter).toBeTruthy()
})

test("the way to the page of a thing and back finds its line open", async ({ settings }) => {
  await list(settings)
  await settings.locator("button.what", { hasText: "Crown" }).click()
  await settings.getByRole("button", { name: "Change this thing" }).click()
  await expect(settings.getByRole("heading", { name: "Crown" })).toBeVisible()
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.locator("button.what", { hasText: "Crown" })).toHaveAttribute("aria-expanded", "true")
})
