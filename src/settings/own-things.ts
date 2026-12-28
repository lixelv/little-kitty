import { stillOf, type OwnFrames, type OwnThings } from "../cat/own"
import { isOwn, type OwnId } from "../rules"

/* The user's own things as the app told of them last. All pictures and names here are of them, however deep in the page. */

let known: OwnThings = {}
/** Before anything is drawn. */
export const know = (things: OwnThings) => void (known = things)
export const ownThing = (id: OwnId) => (id in known ? known[id] : undefined)

/** Those of these things that are the user's own, standing still. */
export const ownFrames = (ids: readonly string[], looks: Readonly<Partial<Record<string, string>>> = {}): OwnFrames =>
  Object.fromEntries(ids.filter(isOwn).flatMap((id) => (id in known ? [[id, stillOf(known[id], looks[id])]] : [])))
