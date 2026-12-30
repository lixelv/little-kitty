import { stillOf, type OwnFrames, type OwnThing, type OwnThings } from "../cat/own"
import { isSimple, readyOf, withOpen } from "../editor/model"
import { isOwn, type AppState, type DrawnId, type Opened } from "../rules"

/* The user's own things, and those of the app that the user has changed, as the app told of them last. All pictures and names here are of them, however deep in the page. */

let known: OwnThings = {}
let scripts: AppState["privates"] = {}
/** The app's things have their names in the language that is spoken, whatever their files say. */
function translated(id: string, thing: OwnThing): OwnThing {
  if (!isSimple(id)) return thing
  const ready = readyOf(id)
  return { ...thing, name: ready.name, looks: thing.looks.map((look) => ({ ...look, name: ready.looks.find((other) => other.id === look.id)?.name ?? look.name })) }
}
let told: OwnThings | null = null
let spoken = ""
/** Before anything is drawn. */
export function know({ things, privates, lang }: Pick<AppState, "things" | "privates" | "lang">) {
  scripts = privates
  if (things === told && lang === spoken) return
  told = things
  spoken = lang
  known = Object.fromEntries(Object.entries(things).map(([id, thing]) => [id, translated(id, thing!)]))
}
export const ownThing = (id: string) => known[id as DrawnId]
/** For `drawnAs`. */
export const ownThings = () => known
/** What can be changed, without the looks that are locked: one of the app's that has no file is as it came. */
export function drawnThing(id: DrawnId, opened: Opened): OwnThing | undefined {
  const thing = ownThing(id) ?? (isSimple(id) ? readyOf(id) : undefined)
  return thing && withOpen(id, thing, opened)
}
/** Can it be drawn anew? Those that are locked cannot. */
export const canChange = (id: string, opened: Opened): id is DrawnId => (isOwn(id) ? id in known : isSimple(id) && opened(id))

/** Which of the triggers that only this thing has are there, and which of them is on. */
export const privateOf = (id: string) => scripts[id as DrawnId]
export const privateOn = (id: string) => privateOf(id)?.triggers.find(({ on }) => on)?.name

/** Those of these things that have a file, standing still. */
export const ownFrames = (ids: readonly string[], looks: Readonly<Partial<Record<string, string>>> = {}): OwnFrames =>
  Object.fromEntries(ids.flatMap((id) => (id in known ? [[id, stillOf(ownThing(id)!, looks[id])]] : [])))
