import { codeFor, SYSTEMS, type System } from "@/lib/system"
import type { Block, Page } from "@/texts/docs"
import { DEMOS } from "./demos"
import { BUILT_IN, example, type Example } from "./examples"
import { langOf, nameOf } from "./files"

const fence = (code: string, lang: string, file?: string) => `${file ? `\`${file}\`\n\n` : ""}\`\`\`${lang}\n${code.trimEnd()}\n\`\`\``
const table = (rows: readonly (readonly string[])[], heads: readonly string[]) =>
  [heads, heads.map(() => "---"), ...rows].map((cells) => `| ${cells.map((cell) => cell.replaceAll("|", "\\|")).join(" | ")} |`).join("\n")

/** For notes, or for whoever helps to write a script. `base` is where the links lead. */
export function markdownOf({ title, lead, blocks }: Page, base: string, heads: { name: string; type: string; what: string }, system: System): string {
  const fileOf = (name: Example, file = nameOf(name)) => fence(codeFor(system, example(name)), langOf(name), file)
  const linked = (text: string) => text.replace(/\]\((?!https:)([^)#]*)(#[^)]*)?\)/g, (_, slug: string, id = "") => `](${base}${slug && `${slug}/`}${id})`)
  const shown = (block: Block): string => {
    if (typeof block === "string") return linked(block)
    if ("h2" in block) return `## ${block.h2}`
    if ("h3" in block) return `### ${block.h3}`
    if ("demo" in block) return DEMOS[block.demo].files.map((name) => fileOf(name)).join("\n\n")
    if ("example" in block) return fileOf(block.example, block.file)
    if ("mac" in block) return fence(block[system], block.lang, SYSTEMS[system])
    if ("code" in block) return fence(codeFor(system, block.code), block.lang, block.file)
    if ("api" in block) return table(block.api.map(([name, type, what]) => [`\`${name}\``, `\`${type}\``, linked(what)]), [heads.name, heads.type, heads.what])
    if ("rows" in block) return table(block.rows.map(([code, what]) => [`\`${code}\``, linked(what)]), [heads.name, heads.what])
    if ("note" in block) return `> ${linked(block.note)}`
    if ("cards" in block) return block.cards.map((slug) => `- ${base}${slug}/`).join("\n")
    if ("steps" in block) return block.steps.map(({ title, blocks }, i) => [`${i + 1}. ${title}`, ...blocks.map(shown)].join("\n\n")).join("\n\n")
    if ("show" in block) return block.show === "triggers" ? Object.entries(BUILT_IN).map(([id, text]) => fence(text, "lua", `${id}.lua`)).join("\n\n") : ""
    return block.list.map((item) => `- ${linked(item)}`).join("\n")
  }
  return `${[`# ${title}`, lead, ...blocks.map(shown)].filter(Boolean).join("\n\n")}\n`
}
