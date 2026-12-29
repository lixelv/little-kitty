export type Lang = "lua" | "json" | "bash" | "text"
export type Kind = "comment" | "string" | "word" | "number" | "call" | "plain"

const WORDS = "and break do else elseif end false for function goto if in local nil not or repeat return then true until while"

/** Tried in this order at every place; what none of them takes is plain. */
const RULES: Record<Lang, [Kind, RegExp][]> = {
  lua: [
    ["comment", /--[^\n]*/y],
    ["string", /"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/y],
    ["word", new RegExp(`\\b(?:${WORDS.replaceAll(" ", "|")})\\b`, "y")],
    ["number", /\b\d+(?:\.\d+)?\b/y],
    ["call", /\b[A-Za-z_]\w*(?=\()/y],
    ["plain", /[A-Za-z_]\w*/y],
  ],
  json: [
    ["call", /"(?:\\.|[^"\\\n])*"(?=\s*:)/y],
    ["string", /"(?:\\.|[^"\\\n])*"/y],
    ["word", /\b(?:true|false|null)\b/y],
    ["number", /-?\b\d+(?:\.\d+)?\b/y],
  ],
  bash: [["string", /"[^"\n]*"/y]],
  text: [],
}

/** The code in pieces, all of it. */
export function highlight(code: string, lang: Lang): [Kind, string][] {
  const pieces: [Kind, string][] = []
  const add = (kind: Kind, text: string) => {
    const last = pieces.at(-1)
    if (last?.[0] === kind) last[1] += text
    else pieces.push([kind, text])
  }
  for (let at = 0; at < code.length; ) {
    const found = RULES[lang].flatMap(([kind, rule]): [Kind, string][] => {
      rule.lastIndex = at
      const text = rule.exec(code)?.[0]
      return text ? [[kind, text]] : []
    })[0] ?? ["plain", code[at]]
    add(...found)
    at += found[1].length
  }
  return pieces
}
