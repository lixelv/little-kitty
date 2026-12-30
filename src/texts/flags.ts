import type { Lang } from "./languages"

/* A flag for each language, cell by cell as the cat is drawn: nine rows of fifteen, with an outline around them. */

const INKS: Record<string, string> = { w: "#ffffff", k: "#171717", r: "#da2f35", b: "#0058c9", n: "#1d3a7a", q: "#f5d90a", Q: "#ff990a" }
const rows = (...stripes: [letter: string, tall: number][]) => stripes.flatMap(([letter, tall]) => Array<string>(tall).fill(letter.repeat(15)))

const FLAGS: Record<Lang, readonly string[]> = {
  en: ["wrnnnnwrwnnnnrw", "nwwrnnwrwnnrwwn", "nnnwwrwrwrwwnnn", "wwwwwwwrwwwwwww", "rrrrrrrrrrrrrrr", "wwwwwwwrwwwwwww", "nnnwwrwrwrwwnnn", "nwwrnnwrwnnrwwn", "wrnnnnwrwnnnnrw"],
  ru: rows(["w", 3], ["b", 3], ["r", 3]),
  de: rows(["k", 3], ["r", 3], ["q", 3]),
  es: ["rrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrr", "qqqQqqqqqqqqqqq", "qqrrrqqqqqqqqqq", "qqrwrqqqqqqqqqq", "qqrrrqqqqqqqqqq", "qqqrqqqqqqqqqqq", "rrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrr"],
  fr: Array<string>(9).fill("bbbbbwwwwwrrrrr"),
  ja: ["wwwwwwwwwwwwwww", "wwwwwwwwwwwwwww", "wwwwwwrrrwwwwww", "wwwwwrrrrrwwwww", "wwwwwrrrrrwwwww", "wwwwwrrrrrwwwww", "wwwwwwrrrwwwwww", "wwwwwwwwwwwwwww", "wwwwwwwwwwwwwww"],
  zh: ["rrrrrrrqrrrrrrr", "rrrqrrrrqrrrrrr", "rqqqqqrrrrrrrrr", "rrqqqrrrqrrrrrr", "rrqrqrrqrrrrrrr", "rrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrr", "rrrrrrrrrrrrrrr"],
  ko: ["wwwwwwwwwwwwwww", "wwkkwwwwwwwkkww", "wwkwwwrrrwwwkww", "wwwwwrrrrrwwwww", "wwwwwrrrbbwwwww", "wwwwwbbbbbwwwww", "wwkwwwbbbwwwkww", "wwkkwwwwwwwkkww", "wwwwwwwwwwwwwww"],
}

export const FLAG = { width: 17, height: 11 }
/** What to draw in a picture of that size, a cell being 1 by 1: a path for each colour. The outline is `currentColor`, its corners are left out. */
export function flagOf(lang: Lang): { color: string; path: string }[] {
  const { width, height } = FLAG
  const paths = new Map([["currentColor", `M1 0h${width - 2}v1h1v${height - 2}h-1v1h-${width - 2}v-1h-1v-${height - 2}h1z`]])
  FLAGS[lang].forEach((line, y) => {
    for (const { 0: run, index } of line.matchAll(/(.)\1*/g)) {
      const color = INKS[run[0]]
      paths.set(color, `${paths.get(color) ?? ""}M${index + 1} ${y + 1}h${run.length}v1h-${run.length}z`)
    }
  })
  return [...paths].map(([color, path]) => ({ color, path }))
}
