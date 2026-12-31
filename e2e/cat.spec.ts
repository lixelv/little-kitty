import { createHash } from "node:crypto"
import type { Page } from "@playwright/test"

import { expect, test, type Kitty } from "./kitty"

const drawn = async (page: Page) => {
  const pixels = await page.evaluate(() => {
    const canvas = document.querySelector("canvas")!
    return [...canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data]
  })
  return { some: pixels.some(Boolean), hash: createHash("md5").update(JSON.stringify(pixels)).digest("hex") }
}
/** After its fall at the start. */
const sits = async (kitty: Kitty, page: Page) => {
  await kitty.show(page, "cat")
  await expect.poll(async () => (await drawn(page)).some).toBe(true)
  await page.waitForTimeout(2500)
}

test.use({ viewport: { width: 88, height: 124 } })

test("the cat is there, and a key moves its paw", async ({ kitty, page }) => {
  await sits(kitty, page)
  const looks = new Set<string>()
  // Not a real key: only this page is told of it.
  for (let i = 0; i < 12; i++) {
    kitty.tell(page, "input", { type: "key", code: "KeyF", down: i % 2 === 0 })
    await page.waitForTimeout(90)
    looks.add((await drawn(page)).hash)
  }
  expect(looks.size).toBeGreaterThan(1)
})

test("it is dressed at once when the settings change", async ({ kitty, page }) => {
  await sits(kitty, page)
  const colours = () => page.evaluate(() => {
    const canvas = document.querySelector("canvas")!
    const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height)
    return new Set(Array.from({ length: data.length / 4 }, (_, i) => data.slice(i * 4, i * 4 + 4).join())).size
  })
  const state = await kitty.invoke<{ config: import("../src/rules").Config }>("get_state")
  await kitty.invoke("save_config", { config: { ...state.config, color: "black", accessories: state.config.accessories.map((rule) => (rule.id === "none" ? rule : { ...rule, when: [] })) } })
  await page.waitForTimeout(2500)
  const bare = await colours()
  const { config } = await kitty.invoke<{ config: import("../src/rules").Config }>("get_state")
  const parrot = config.accessories.find(({ id }) => id === "parrot")!
  await kitty.invoke("save_config", { config: { ...config, accessories: [{ ...parrot, when: ["always"] }, ...config.accessories.filter((rule) => rule !== parrot)] } })
  await expect.poll(colours).toBeGreaterThan(bare)
})

test("what is tried on is on the cat, and comes off when it is over", async ({ kitty, page }) => {
  await sits(kitty, page)
  const on = () => kitty.wears.at(-1)?.includes("parrot")
  await kitty.invoke("try_on", { id: "parrot", look: null })
  await expect.poll(on).toBe(true)
  // That another thing is over does not matter to it.
  await kitty.invoke("end_trial", { id: "bow" })
  await page.waitForTimeout(700)
  expect(on()).toBe(true)
  await kitty.invoke("end_trial", { id: "parrot" })
  await expect.poll(on).toBe(false)
})

test("a right click asks for the palette", async ({ kitty, page }) => {
  await sits(kitty, page)
  await page.mouse.click(40, 60, { button: "right" })
  // Its page asks how the cat looks.
  await expect.poll(() => kitty.invoke("palette_look")).toMatchObject({ light: expect.any(Boolean) })
})
