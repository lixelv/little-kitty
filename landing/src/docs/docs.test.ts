import { expect, test } from "vitest"

import { en } from "@/texts/docs/en"
import { ru } from "@/texts/docs/ru"
import type { Block, Docs, Page } from "@/texts/docs"
import { DEMOS, demoOf, WORLD, type DemoId } from "./demos"
import { BUILT_IN, example, THINGS, type Example } from "./examples"
import { markdownOf } from "./markdown"
import { LINK, PIECES } from "./rich"

const LANGUAGES = { en, ru }
const pagesOf = (docs: Docs) => docs.groups.flatMap(({ pages }) => pages)
const deep = (blocks: readonly Block[]): Block[] => blocks.flatMap((block) => [block, ...(typeof block === "object" && "steps" in block ? block.steps.flatMap((step) => deep(step.blocks)) : [])])
const placesOf = (page: Page) => deep(page.blocks).flatMap((block) => (typeof block === "object" && "id" in block ? [block.id] : []))

/** The words of a block, each with the place it stands in. */
function wordsOf(block: Block): string[] {
  if (typeof block === "string") return [block]
  if ("h2" in block) return [block.h2]
  if ("h3" in block) return [block.h3]
  if ("list" in block) return block.list
  if ("api" in block) return block.api.map(([, , what]) => what)
  if ("rows" in block) return block.rows.map(([, what]) => what)
  if ("note" in block) return [block.note]
  if ("steps" in block) return block.steps.map(({ title }) => title)
  return []
}
const marks = (text: string) => text.split(PIECES).filter((_, i) => i % 2).map((piece) => LINK.exec(piece)?.[2] ?? piece).sort()

/** All that has to be the same in both languages. */
function boneOf(block: Block): unknown {
  const words = wordsOf(block).map(marks)
  if (typeof block === "string") return words
  if ("h2" in block) return ["h2", block.id]
  if ("h3" in block) return ["h3", block.id]
  // Comments and the names of triggers are for people, and so is the tree of folders.
  if ("code" in block) return block.lang === "text" ? block.lang : block.code.replace(/ *--.*/g, "").replace(/trigger\("[^"]*"/, "trigger(")
  if ("api" in block) return [block.api.length, words]
  if ("rows" in block) return [block.rows.length, words]
  if ("steps" in block) return block.steps.map(({ blocks }) => blocks.map(boneOf))
  if ("example" in block) return block.example
  if ("list" in block || "note" in block) return words
  return block
}

test("both languages say the same", () => {
  expect(pagesOf(ru).map(({ slug }) => slug)).toEqual(pagesOf(en).map(({ slug }) => slug))
  for (const [i, page] of pagesOf(en).entries()) expect(pagesOf(ru)[i].blocks.map(boneOf), page.title).toEqual(page.blocks.map(boneOf))
})

for (const [lang, docs] of Object.entries(LANGUAGES)) {
  test(`${lang}: every link leads somewhere`, () => {
    const pages = new Map(pagesOf(docs).map((page) => [page.slug, page]))
    expect(pages.size).toBe(pagesOf(docs).length)
    for (const page of pages.values()) {
      const blocks = deep(page.blocks)
      expect(new Set(placesOf(page)).size, page.title).toBe(placesOf(page).length)
      for (const to of [page.lead, ...blocks.flatMap(wordsOf)].flatMap(marks).filter((mark) => !mark.startsWith("`") && !mark.startsWith("https:"))) {
        const [slug, id] = to.split("#")
        expect(pages.has(slug), `${page.title}: ${to}`).toBe(true)
        if (id) expect(placesOf(pages.get(slug)!), `${page.title}: ${to}`).toContain(id)
      }
      for (const block of blocks) if (typeof block === "object" && "cards" in block) for (const slug of block.cards) expect(pages.has(slug), slug).toBe(true)
    }
  })

  test(`${lang}: what is JSON can be read, and a page can be copied`, () => {
    for (const page of pagesOf(docs)) {
      for (const block of deep(page.blocks)) if (typeof block === "object" && "code" in block && block.lang === "json") expect(() => JSON.parse(block.code), block.code).not.toThrow()
      const text = markdownOf(page, "https://example.com/", docs.heads, "windows")
      expect(text).toContain(`# ${page.title}\n`)
      expect(text).not.toMatch(/undefined|\]\((?!https:)[a-z]/)
    }
  })
}

test("every example is shown", () => {
  const blocks = pagesOf(en).flatMap(({ blocks }) => deep(blocks))
  const shown = blocks.flatMap((block): readonly Example[] => (typeof block === "string" ? [] : "demo" in block ? DEMOS[block.demo].files : "example" in block ? [block.example] : []))
  const all = Object.keys(import.meta.glob("./examples/*")).map((path) => path.split("/").at(-1))
  expect([...new Set(shown)].sort()).toEqual(all.sort())
  expect(new Set(blocks.flatMap((block) => (typeof block === "object" && "demo" in block ? [block.demo] : []))).size).toBe(Object.keys(DEMOS).length)
})

test("a demo begins with its thing on, and only shows things that there are", () => {
  for (const id of Object.keys(DEMOS) as DemoId[]) {
    const demo = demoOf(id)
    const world = { ...WORLD, ...demo.start }
    if (demo.returns && !demo.always && id !== "stick") expect(demo.returns(world), id).toBe(true)
    const wear = typeof demo.wear === "function" ? demo.wear(world) : demo.wear
    if (wear.startsWith("my-")) expect(THINGS, id).toHaveProperty(wear)
    for (const file of demo.files) expect(example(file)).not.toBe("")
  }
  expect(Object.keys(BUILT_IN)).toHaveLength(16)
})
