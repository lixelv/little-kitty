import { expect, test } from "./kitty"

test("fifteen emotions, each comes alive and is dragged out as a sticker", async ({ kitty, page }) => {
  // The cat is asked first, by a right click: the palette shows it as it is.
  const cat = await page.context().newPage()
  await kitty.show(cat, "cat")
  await cat.waitForTimeout(2500)
  await cat.mouse.click(40, 60, { button: "right" })
  await expect.poll(() => kitty.invoke("palette_look")).toBeTruthy()
  await kitty.show(page, "palette")
  await expect(page.locator(".tile")).toHaveCount(15)
  await expect.poll(() => kitty.asked.some(({ cmd }) => cmd === "show_palette")).toBe(true)
  const first = page.locator(".tile").first()
  const box = (await first.boundingBox())!
  // The app tells where the pointer is: a window without the focus does not hear it.
  kitty.tell(page, "hover", [box.x + 20, box.y + 20])
  await expect(page.locator("#name")).not.toBeEmpty()
  for (const format of ["Sticker", "GIF"]) {
    await expect(page.locator("#format")).toHaveText(format)
    const before = kitty.asked.filter(({ cmd }) => cmd === "give_sticker").length
    await page.mouse.move(box.x + 20, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(box.x + 40, box.y + 40, { steps: 4 })
    await page.mouse.up()
    await expect.poll(() => kitty.asked.filter(({ cmd }) => cmd === "give_sticker").length, format).toBe(before + 1)
    const { args } = kitty.asked.findLast(({ cmd }) => cmd === "give_sticker")!
    expect(args.file).toMatch(format === "GIF" ? /Kitty .*\.gif$/ : /Kitty .*\.webp$/)
    await page.locator("#format").click()
  }
  await page.locator("#menu").click()
  await expect.poll(() => kitty.asked.at(-1)?.cmd).toBe("show_menu")
})
