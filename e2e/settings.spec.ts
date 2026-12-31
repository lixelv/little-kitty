import type { Page } from "@playwright/test"

import { expect, test } from "./kitty"

const tile = (page: Page, part: string, name: string) => page.getByRole("radiogroup", { name: part, exact: true }).getByRole("radio", { name, exact: true })

test("the main page dresses the cat, and it is still so after a new start of the page", async ({ kitty, settings }) => {
  await tile(settings, "Head", "Crown").check({ force: true })
  await expect.poll(() => kitty.rule("crown")?.when).toContain("always")
  await tile(settings, "Head", "Halo").check({ force: true })
  await expect.poll(() => kitty.rule("halo")?.when).toContain("always")
  // Only one thing is always on a part of the body.
  expect(kitty.rule("crown")?.when).not.toContain("always")
  await settings.reload()
  await expect(tile(settings, "Head", "Halo")).toBeChecked()
  await tile(settings, "Head", "Nothing").check({ force: true })
  await expect.poll(() => kitty.rule("halo")?.when).not.toContain("always")
})

test("each part of the body can be chosen for", async ({ kitty, settings }) => {
  for (const part of ["Head", "Ears", "Face", "Neck", "Paws", "Keyboard", "Beside the keyboard", "When you type fast"]) {
    const tiles = settings.getByRole("radiogroup", { name: part, exact: true }).getByRole("radio")
    const names = () => tiles.evaluateAll((all) => all.map((one) => one.ariaLabel))
    const before = await names()
    await tiles.last().check({ force: true })
    await expect(tiles.last(), part).toBeChecked()
    // They stay where they are under the pointer.
    expect(await names()).toEqual(before)
  }
  await expect.poll(() => kitty.config().accessories.filter((rule) => rule.when.includes("always")).length).toBeGreaterThan(6)
})

test("the colour of the cat, the size and the boxes", async ({ kitty, settings }) => {
  await settings.getByRole("radiogroup", { name: "Cat", exact: true }).getByRole("radio").last().check({ force: true })
  await expect.poll(() => kitty.config().color).not.toBe("system")
  const size = settings.getByRole("combobox", { name: "Size" })
  await size.click()
  await settings.getByRole("option", { name: "large" }).click()
  await expect.poll(() => kitty.config().size).toBe("large")
  await expect(size).toHaveText("large")
  for (const [title, key] of [
    ["Let clicks through", "clickThrough"],
    ["Start with the system", "autostart"],
    ["Show the clipboard", "clipboard"],
    ["Hide the cat from others", "hidden"],
  ] as const) {
    const box = settings.getByRole("checkbox", { name: title })
    const was = kitty.config()[key]
    await box.click()
    await expect.poll(() => kitty.config()[key], title).toBe(!was)
    await box.click()
    await expect.poll(() => kitty.config()[key], title).toBe(was)
  }
})

test("a list comes down, and goes with a second press, with Escape and with a press elsewhere", async ({ settings }) => {
  const size = settings.getByRole("combobox", { name: "Size" })
  const list = settings.getByRole("listbox", { name: "Size" })
  await size.click()
  await expect(list).toBeVisible()
  await size.click()
  await expect(list).toBeHidden()
  await size.click()
  await settings.keyboard.press("Escape")
  await expect(list).toBeHidden()
  await size.click()
  await settings.getByRole("heading", { name: "Outfits" }).click()
  await expect(list).toBeHidden()
  await size.focus()
  await settings.keyboard.press("ArrowDown")
  await settings.keyboard.press("Home")
  await settings.keyboard.press("Enter")
  await expect(size).toHaveText("small")
})

test("every language can be chosen, and back", async ({ kitty, settings }) => {
  for (const [at, lang] of ["ru", "de", "es", "fr", "ja", "zh", "ko"].entries()) {
    await settings.getByRole("combobox").nth(1).click()
    await settings.getByRole("option").nth(at + 1).click()
    await expect.poll(() => kitty.config().language === lang || kitty.config().language === "system").toBe(true)
    await expect(settings.getByText("What to wear when")).toBeHidden()
  }
  await settings.getByRole("combobox").nth(1).click()
  await settings.getByRole("option").first().click()
  await expect(settings.getByText("What to wear when")).toBeVisible()
  // The menu does it, too.
  kitty.menu("language-de")
  await expect(settings.getByText("What to wear when")).toBeHidden()
})

test("an outfit is saved, put on, replaced and deleted", async ({ kitty, settings }) => {
  await tile(settings, "Head", "Crown").check({ force: true })
  const name = settings.getByRole("textbox", { name: "Name of the outfit" })
  await name.fill("Work")
  await name.press("Enter")
  await expect(settings.getByRole("button", { name: "On", exact: true })).toBeDisabled()
  await tile(settings, "Head", "Halo").check({ force: true })
  await settings.getByRole("button", { name: "Wear", exact: true }).click()
  await expect(tile(settings, "Head", "Crown")).toBeChecked()
  await tile(settings, "Head", "Halo").check({ force: true })
  await name.fill("Work")
  await settings.getByRole("button", { name: "Replace" }).click()
  await expect.poll(() => kitty.config().outfits[0].accessories.find((rule) => rule.id === "halo")?.when).toContain("always")
  // From the menu.
  await tile(settings, "Head", "Nothing").check({ force: true })
  await expect.poll(() => kitty.rule("halo")?.when).not.toContain("always")
  kitty.menu("outfit-0")
  await expect(tile(settings, "Head", "Halo")).toBeChecked()
  await settings.getByRole("button", { name: "Delete the outfit “Work”" }).click()
  await settings.waitForTimeout(500)
  await settings.getByRole("button", { name: "Really delete?" }).click()
  await expect.poll(() => kitty.config().outfits).toEqual([])
})

test("the notices do what they say", async ({ kitty, settings, page }) => {
  kitty.over = { inputAllowed: false, update: { version: "9.9.9", installing: false, error: "no network" } }
  await page.reload()
  await settings.getByRole("button", { name: "Allow" }).click()
  await settings.getByRole("button", { name: "Download it myself" }).click()
  await settings.getByRole("button", { name: "Try again" }).click()
  await settings.getByRole("button", { name: "Update", exact: true }).click()
  expect(kitty.asked.map(({ cmd }) => cmd)).toEqual(["request_input", "open_releases", "install_update", "install_update"])
  kitty.over = { inputAllowed: true, update: null }
  await page.reload()
  await settings.getByRole("button", { name: "Check for updates" }).click()
  await expect.poll(() => kitty.asked.at(-1)?.cmd).toBe("check_update")
})

test("a config.json with a mistake is told of and left alone, and goes on once it is right", async ({ kitty, settings }) => {
  const good = kitty.read("config.json")
  kitty.write("config.json", "{ nonsense")
  await expect(settings.getByRole("alert")).toContainText("There is a mistake in config.json")
  await expect(settings.getByRole("checkbox", { name: "Let clicks through" })).toBeDisabled()
  expect(kitty.read("config.json")).toBe("{ nonsense")
  kitty.write("config.json", good.replace('"clickThrough": false', '"clickThrough": true'))
  await expect(settings.getByRole("alert")).toBeHidden()
  await expect(settings.getByRole("checkbox", { name: "Let clicks through" })).toBeChecked()
})

test("the page “Advanced”", async ({ kitty, settings }) => {
  kitty.over = { playingApps: ["com.example.radio"] }
  await settings.reload()
  await settings.getByRole("button", { name: /^Advanced/ }).click()
  await settings.getByRole("button", { name: "Do not count as music" }).click()
  await expect.poll(() => kitty.config().audio.ignore).toEqual(["com.example.radio"])
  await settings.getByRole("button", { name: "Count as music", exact: true }).click()
  await expect.poll(() => kitty.config().audio.ignore).toEqual([])
  await settings.getByRole("checkbox", { name: /draw things/ }).click()
  await expect(settings.getByText(/claude mcp add/)).toBeVisible()
  await expect.poll(() => kitty.has("mcp.sock")).toBe(true)
  await settings.getByRole("checkbox", { name: /draw things/ }).click()
  await expect.poll(() => kitty.has("mcp.sock")).toBe(false)
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.getByRole("heading", { name: "Outfits" })).toBeVisible()
})

test.describe("nothing is earned yet", () => {
  test.use({ start: { all: false } })

  test("what is locked cannot be chosen, and everything opens at once, for good", async ({ kitty, settings }) => {
    const crown = settings.getByRole("radiogroup", { name: "Head", exact: true }).getByRole("radio", { name: /^Crown/ })
    const accessories = kitty.rule("crown")
    await crown.click({ force: true })
    await expect(crown).not.toBeChecked()
    expect(kitty.rule("crown")).toEqual(accessories)
    await settings.getByRole("button", { name: /^Advanced/ }).click()
    const all = settings.getByRole("button", { name: "Open everything at once" })
    await all.click()
    // Twice by habit is no answer, and it asks only for a while.
    await settings.getByRole("button", { name: "Open everything for good?" }).click()
    await expect(all).toBeVisible({ timeout: 8000 })
    await all.click()
    await settings.getByRole("heading", { name: "Sound" }).click()
    await expect(all).toBeVisible()
    await all.click()
    await settings.waitForTimeout(500)
    await settings.getByRole("button", { name: "Open everything for good?" }).click()
    await expect(settings.getByRole("heading", { name: "Everything at once" })).toBeHidden()
    expect(JSON.parse(kitty.read("progress.json")).all).toBe(true)
    await settings.getByRole("button", { name: "‹ Back" }).click()
    await tile(settings, "Head", "Crown").check({ force: true })
    await expect.poll(() => kitty.rule("crown")?.when).toContain("always")
  })
})
