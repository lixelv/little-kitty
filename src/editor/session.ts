import type { OwnThing } from "../cat/own"
import type { DrawnId } from "../rules"

/** The same whatever the order of the fields, and without those that say nothing. */
export const canon = (value: unknown): string =>
  JSON.stringify(value, (_, part) =>
    part && typeof part === "object" && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).filter(([, v]) => v !== false && v !== undefined && !(v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0)).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  )

/** What the app does for it. */
interface App {
  /** Without an id a new one is made. */
  save: (id: DrawnId | null, thing: OwnThing) => Promise<DrawnId>
  /** For good, if it is still this. */
  drop: (id: DrawnId, thing: OwnThing) => Promise<unknown>
  /** Has it any triggers? */
  isWorn: (id: DrawnId) => boolean
  /** The new one has its id. */
  onMade: () => void
  /** Null: it is over. */
  onFailed: (error: string | null) => void
}
export type Session = ReturnType<typeof createSession>
let begun = 0

/**
 * The work on one thing, from the list and back to it. The way to its triggers does not end it. It saves one at a time,
 * and nothing counts as saved before the app has said so. Without an id it is a new one: that is made with its first change.
 */
export function createSession(id: DrawnId | null, opened: OwnThing, app: App) {
  const isNew = id === null
  let saved = canon(opened)
  /** What was sent and may still come back, the oldest first. */
  let sent: string[] = []
  /** What was kept before that. */
  let before = saved
  let going: Promise<boolean> | null = null
  let failed = false

  async function run() {
    for (let text = canon(it.now); text !== saved && !it.stopped; text = canon(it.now)) {
      if (!sent.includes(saved)) before = saved
      sent.push(text)
      try {
        const made = await app.save(it.id, it.now)
        // The app may have told of it already, and of what somebody else did after it.
        if (sent.includes(text)) saved = text
        if (failed) app.onFailed(null)
        failed = false
        if (it.id === null) {
          it.id = made
          app.onMade()
        }
      } catch (error) {
        sent = sent.filter((other) => other !== text)
        failed = !it.stopped
        if (failed) app.onFailed(String(error))
        return false
      }
    }
    return true
  }

  const it = {
    /** Another one for each. */
    serial: ++begun,
    id,
    /** As it was at first. */
    opened,
    /** The editor says what it is now, */
    now: opened,
    /** and which of its looks is shown. */
    look: opened.looks[0].id,
    /** What the editor remembers of itself. */
    work: {} as Record<string, unknown>,
    /** The app has told of it. */
    known: false,
    /** The cat tries it on until then. */
    tried: 0,
    /** It was given triggers of its own here. */
    scripted: false,
    /** It was deleted, or is left as it is: nothing is saved any more. */
    stopped: false,
    /** A trigger is half written in the form: adds it. False if it could not. */
    adding: null as (() => Promise<boolean>) | null,
    /** Saves the triggers that only it has. False if it could not. */
    script: async (): Promise<boolean> => true,

    /** Saves whatever is not saved yet, and waits for it. False if it could not. */
    flush: (): Promise<boolean> => (going ??= run().finally(() => (going = null))),
    /** The same for a new one that nothing was drawn on yet: a trigger was chosen for it, or it is tried on. */
    make: async (): Promise<boolean> => {
      if (it.id !== null) return it.flush()
      await going
      if (it.id === null) saved = ""
      return it.flush()
    },
    /** The app has told how it is kept. True if somebody else has changed it, and nothing here is lost with that. */
    heard(thing: OwnThing) {
      const text = canon(thing)
      const mine = sent.indexOf(text)
      if (mine >= 0) {
        sent = sent.slice(mine + 1)
        before = text
        if (!sent.length) saved = text
        return false
      }
      // What was there before ours may come late.
      if (text === saved || (sent.length && text === before)) return false
      const clean = canon(it.now) === saved
      // Over what is not saved yet it does not go: that is saved over it.
      saved = text
      return clean
    },
    /** Its page is left. False if something is not saved. A new one that is as it was at first, and that nothing puts on, is taken away. */
    async end() {
      // The thing first: triggers without one are not kept.
      if (!(await it.flush()) || !(await it.script())) return false
      if (!isNew || !it.id || it.stopped || canon(it.now) !== canon(opened) || it.scripted || app.isWorn(it.id)) return true
      it.stopped = true
      await app.drop(it.id, it.now).catch(() => {})
      return true
    },
  }
  return it
}
