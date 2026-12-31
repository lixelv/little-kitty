import type { Page } from "@playwright/test"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"

import type { OwnThing } from "../src/cat/own"
import { COLS, ROWS } from "../src/cat/grid"
import { expect, test, type Kitty } from "./kitty"

const things = (page: Page) => page.getByRole("button", { name: /^My things/ }).click()
const create = async (page: Page, where: string) => {
  await things(page)
  await page.getByRole("button", { name: "New thing" }).click()
  await page.getByRole("button", { name: where, exact: true }).click()
}
const thing = (kitty: Kitty, id: string) => JSON.parse(kitty.read(`things/${id}.json`)) as OwnThing
const press = async (page: Page, x: number, y: number) => {
  const canvas = page.getByRole("application")
  const { width, height } = (await canvas.boundingBox())!
  await canvas.click({ position: { x: ((x + 0.5) * width) / COLS, y: ((y + 0.5) * height) / ROWS } })
}
const cells = (one: OwnThing) => one.looks[0].pieces!.flatMap(({ frames }) => frames[0]).join("").replaceAll(".", "").length

test("a thing is drawn, undone, named, worn and tried on", async ({ kitty, settings }) => {
  await create(settings, "Head")
  await press(settings, 10, 3)
  await expect.poll(() => kitty.has("things/my-new-thing.json")).toBe(true)
  await expect.poll(() => cells(thing(kitty, "my-new-thing"))).toBe(1)
  await press(settings, 12, 3)
  await expect.poll(() => cells(thing(kitty, "my-new-thing"))).toBe(2)
  await settings.keyboard.press("Meta+z")
  await expect.poll(() => cells(thing(kitty, "my-new-thing"))).toBe(1)
  await settings.getByRole("button", { name: "Redo", exact: true }).click()
  await expect.poll(() => cells(thing(kitty, "my-new-thing"))).toBe(2)
  await settings.keyboard.press("e")
  await expect(settings.getByRole("button", { name: /^Eraser/ })).toHaveAttribute("aria-pressed", "true")
  await press(settings, 12, 3)
  await expect.poll(() => cells(thing(kitty, "my-new-thing"))).toBe(1)
  await settings.getByRole("textbox", { name: "Name of the thing" }).fill("Lamp")
  await expect.poll(() => thing(kitty, "my-new-thing").name).toBe("Lamp")
  await settings.getByRole("checkbox", { name: "Always wear" }).click()
  await expect.poll(() => kitty.rule("my-new-thing")?.when).toEqual(["always"])
  // On top of all the others.
  expect(kitty.config().accessories[0].id).toBe("my-new-thing")
  await settings.getByRole("button", { name: "Try it on" }).click()
  await expect(settings.getByRole("button", { name: "On the cat now" })).toBeVisible()
  await expect.poll(() => kitty.events.some(({ event }) => event === "trial")).toBe(true)
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.getByRole("button", { name: /^Lamp/ })).toBeVisible()
})

test("what is tried on comes off when the page is left, and when the window is closed", async ({ kitty, settings }) => {
  const over = () => kitty.events.filter(({ event }) => event === "trial-over").map(({ payload }) => payload)
  await create(settings, "Head")
  await press(settings, 10, 3)
  const tryOn = async () => {
    await settings.getByRole("button", { name: "Try it on" }).click()
    await expect(settings.getByRole("button", { name: "On the cat now" })).toBeVisible()
  }
  await tryOn()
  // The way to a new trigger and back is no end.
  await settings.getByRole("combobox", { name: /When to wear/ }).fill("Tea")
  await settings.getByRole("option", { name: "+ New trigger" }).click()
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.getByRole("button", { name: "On the cat now" })).toBeVisible()
  expect(over()).toEqual([])
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect.poll(over).toEqual(["my-new-thing"])
  await settings.getByRole("button", { name: /^New thing/ }).last().click()
  await tryOn()
  kitty.closed()
  await expect.poll(over).toEqual(["my-new-thing", "my-new-thing"])
})

test("a new thing that nothing was done with is not kept", async ({ kitty, settings }) => {
  await create(settings, "Neck")
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.getByRole("heading", { name: "My things" })).toBeVisible()
  expect(kitty.has("things")).toBe(false)
})

test("a trigger is chosen before anything is drawn", async ({ kitty, settings }) => {
  await create(settings, "Face")
  await settings.getByRole("combobox", { name: "When to wear" }).fill("no net")
  await settings.getByRole("option", { name: "No network" }).click()
  await expect.poll(() => kitty.rule("my-new-thing")?.when).toEqual(["offline"])
  await settings.getByRole("combobox", { name: /When to wear/ }).fill("Tea")
  await settings.getByRole("option", { name: "+ New trigger" }).click()
  await settings.getByRole("button", { name: "Battery level" }).click()
  await settings.getByRole("button", { name: "Save", exact: true }).click()
  // Back at the thing.
  await expect(settings.getByRole("application")).toBeVisible()
  await expect.poll(() => kitty.rule("my-new-thing")?.when).toEqual(["offline", "my-tea"])
})

test("a thing gets triggers of its own before anything is drawn, and nothing jumps when it is saved", async ({ kitty, settings }) => {
  await create(settings, "Head")
  const fold = settings.getByText("Looks, movements, frames and pieces")
  /** On the page, however far it is scrolled. */
  const top = () => fold.evaluate((one) => one.getBoundingClientRect().top + scrollY)
  const before = await top()
  await press(settings, 10, 3)
  await expect.poll(() => kitty.has("things/my-new-thing.json")).toBe(true)
  await expect(settings.getByRole("button", { name: "Delete", exact: true })).toBeVisible()
  expect(await top()).toBeCloseTo(before, 0)
  await settings.getByRole("button", { name: "‹ Back" }).click()

  await settings.getByRole("button", { name: "New thing", exact: true }).first().click()
  await settings.getByRole("button", { name: "Neck", exact: true }).click()
  await settings.getByRole("button", { name: "Create a file" }).click()
  await expect(settings.getByRole("textbox", { name: "Code of the triggers of this thing" })).toHaveValue(/trigger\(/)
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await expect(settings.getByRole("heading", { name: "My things" })).toBeVisible()
  expect(readdirSync(kitty.path("things")).filter((name) => /\.(json|lua)$/.test(name))).toHaveLength(3)
})

test("a keyboard with a piece, and the way back to its colours", async ({ kitty, settings }) => {
  await create(settings, "Keyboard")
  await expect(settings.getByText(/changes only its colors/)).toBeVisible()
  await settings.getByRole("radio", { name: "Keys", exact: true }).click()
  await settings.getByRole("textbox", { name: "Color for the black cat, number" }).fill("#123456")
  await expect.poll(() => kitty.has("things/my-new-keyboard.json") && thing(kitty, "my-new-keyboard").colors.K[0]).toBe("#123456")
  await settings.getByRole("button", { name: "+ Piece" }).click()
  const where = settings.getByRole("combobox", { name: "Where does it go?" })
  // The mouse must not close it before anything is chosen.
  await where.dispatchEvent("mousedown")
  await where.click()
  await expect(where).toBeVisible()
  await where.selectOption({ label: "Head" })
  await expect(settings.getByRole("application")).toBeVisible()
  await press(settings, 10, 3)
  const pieces = settings.getByRole("group", { name: "Pieces of the picture" })
  await pieces.getByRole("button", { name: "Keyboard" }).click()
  await expect(settings.getByRole("application")).toBeHidden()
  await pieces.getByRole("button", { name: "1. Head" }).click()
  await expect(settings.getByRole("application")).toBeVisible()
  await expect.poll(() => cells(thing(kitty, "my-new-keyboard"))).toBe(1)
})

test("looks, frames, a movement and colours", async ({ kitty, settings }) => {
  await create(settings, "Head")
  await press(settings, 10, 3)
  await settings.getByText("Looks, movements, frames and pieces").click()
  await settings.getByRole("button", { name: "+ Look" }).click()
  await settings.getByRole("textbox", { name: "Name of the look" }).fill("Night")
  await expect(settings.getByRole("tab", { name: "Night" })).toHaveAttribute("aria-selected", "true")
  await settings.getByRole("button", { name: "+ Frame" }).click()
  await press(settings, 13, 4)
  await expect.poll(() => thing(kitty, "my-new-thing").looks.map(({ name, pieces }) => [name, pieces![0].frames.length])).toEqual([["Usual", 1], ["Night", 2]])
  await settings.getByRole("button", { name: "Remove frame" }).click()
  await settings.getByRole("button", { name: "+ Transition or movement" }).click()
  const which = settings.getByRole("combobox", { name: "Which movement" })
  await which.click()
  await expect(which).toBeVisible()
  await which.selectOption({ label: "Transition: Usual → Night" })
  await expect.poll(() => thing(kitty, "my-new-thing").moves?.length).toBe(1)
  const colours = settings.getByRole("radiogroup", { name: "Color", exact: true }).getByRole("radio")
  const were = await colours.count()
  await settings.getByRole("button", { name: "+ Color" }).click()
  await expect(colours).toHaveCount(were + 1)
  await settings.getByRole("button", { name: "Undo all changes" }).click()
  await expect.poll(() => thing(kitty, "my-new-thing").looks.length).toBe(1)
})

test("one of the app's things is changed and reset", async ({ kitty, settings }) => {
  await things(settings)
  await settings.getByRole("button", { name: "Scarf", exact: true }).click()
  const reset = settings.getByRole("button", { name: "Reset to factory" })
  await expect(reset).toBeDisabled()
  await settings.keyboard.press("Shift+ArrowUp")
  await expect.poll(() => kitty.has("things/scarf.json")).toBe(true)
  await expect(reset).toBeEnabled()
  await reset.click()
  await settings.waitForTimeout(500)
  await settings.getByRole("button", { name: "Really reset?" }).click()
  await expect.poll(() => kitty.has("things/scarf.json")).toBe(false)
  await expect(reset).toBeDisabled()
})

test("triggers of one thing, by the form and in code", async ({ kitty, settings }) => {
  await create(settings, "Head")
  await press(settings, 10, 3)
  await settings.getByRole("button", { name: "Add with a form" }).click()
  await settings.getByRole("button", { name: "Date and time" }).click()
  await settings.getByRole("button", { name: "Add", exact: true }).click()
  const code = settings.getByRole("textbox", { name: "Code of the triggers of this thing" })
  await expect(code).toHaveValue(/trigger\(/)
  await code.fill('trigger("Now", function() return true end)')
  await expect.poll(() => kitty.has("things/my-new-thing.lua") && kitty.read("things/my-new-thing.lua")).toContain("Now")
  await expect(settings.locator(".private", { hasText: "Now" })).toBeVisible()
  await code.fill("trigger(")
  await expect(settings.getByRole("alert")).toBeVisible()
})

test("a thing goes into a file with its triggers and comes back from it", async ({ kitty, settings }) => {
  await create(settings, "Head")
  await press(settings, 10, 3)
  await settings.getByRole("button", { name: "Create a file" }).click()
  await settings.getByRole("button", { name: "Save as a file" }).click()
  await expect(settings.getByText("Saved:")).toBeVisible()
  const folder = join(kitty.home, "Downloads")
  const [name] = readdirSync(folder)
  expect(name).toBe("New thing.kitty")
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await settings.locator("input[type=file]").setInputFiles({ name, mimeType: "application/x-littlekitty", buffer: readFileSync(join(folder, name)) })
  await expect(settings.getByRole("heading", { name: "Thing from a file" })).toBeVisible()
  await settings.getByRole("button", { name: "Add", exact: true }).click()
  await expect(settings.getByRole("application")).toBeVisible()
  const lua = () => readdirSync(join(kitty.folder, "things")).filter((name) => name.endsWith(".lua"))
  await expect.poll(lua).toHaveLength(2)
  // Opened with the app, as from Finder.
  await settings.getByRole("button", { name: "‹ Back" }).click()
  kitty.open(`file://${encodeURI(join(folder, name))}`)
  await expect(settings.getByRole("heading", { name: "Thing from a file" })).toBeVisible()
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await settings.locator("input[type=file]").setInputFiles({ name: "bad.kitty", mimeType: "text/plain", buffer: Buffer.from("nonsense") })
  await expect(settings.getByRole("alert")).toBeVisible()
})
