import type { OwnThing, OwnThings } from "@app/cat/own"

/** The files of the folder "examples" as they are: `crates/cat-core/tests/docs.rs` runs them in the app's own engine. */
const files = import.meta.glob<string>("./examples/*", { query: "?raw", import: "default", eager: true })
export type Example = `${string}.lua` | `${string}.json`

export function example(name: Example): string {
  const text = files[`./examples/${name}`]
  if (!text) throw new Error(`no example ${name}`)
  return text
}
/** What a file may leave out is as the app fills it in. */
function thing(name: string): OwnThing {
  const { looks, ...file } = JSON.parse(example(`${name}.json`)) as OwnThing
  return { ...file, moves: file.moves ?? [], looks: looks.map((look) => ({ ...look, pieces: look.pieces ?? [] })) }
}
const NAMES = ["balloon", "bandana", "battery", "cap", "lamp", "mug", "party"] as const

export const THINGS = { ...Object.fromEntries(NAMES.map((name) => [`my-${name}`, thing(name)])), "my-night": thing("desk") } as OwnThings

const scripts = import.meta.glob<string>("../../../crates/cat-core/src/triggers/defaults/*.lua", { query: "?raw", import: "default", eager: true })
/** The app's own triggers, by their ids. */
export const BUILT_IN: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(scripts).map(([path, text]) => [path.replace(/^.*\/|\.lua$/g, ""), text]))
