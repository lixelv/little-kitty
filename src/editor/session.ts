import type { OwnThing } from "../cat/own"
import type { OwnId } from "../rules"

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
  save: (id: OwnId | null, thing: OwnThing) => Promise<OwnId>
  /** For good. */
  drop: (id: OwnId) => Promise<unknown>
  /** Has it any triggers? */
  isWorn: (id: OwnId) => boolean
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
export function createSession(id: OwnId | null, opened: OwnThing, app: App) {
  const isNew = id === null
  let saved = canon(opened)
  /** What was sent and may still come back, the oldest first. */
  let sent: string[] = []
  let going: Promise<boolean> | null = null
  let failed = false

  async function run() {
    for (let text = canon(it.now); text !== saved && !it.stopped; text = canon(it.now)) {
      sent.push(text)
      try {
        const made = await app.save(it.id, it.now)
        saved = text
        if (failed) app.onFailed(null)
        failed = false
        if (it.id === null) {
          it.id = made
          app.onMade()
        }
      } catch (error) {
        sent = sent.filter((other) => other !== text)
        failed = true
        app.onFailed(String(error))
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
    /** It was deleted: nothing is saved any more. */
    stopped: false,

    /** Saves whatever is not saved yet, and waits for it. False if it could not. */
    flush: (): Promise<boolean> => (going ??= run().finally(() => (going = null))),
    /** There is no time to wait. */
    hurry() {
      const text = canon(it.now)
      if (it.stopped || text === saved || text === sent.at(-1)) return
      if (!going) return void it.flush()
      // One that has no id yet cannot be sent twice.
      if (it.id === null) return
      sent.push(text)
      void app.save(it.id, it.now).catch(() => {})
    },
    /** The app has told how it is kept. True if somebody else has changed it, and nothing here is lost with that. */
    heard(thing: OwnThing) {
      const text = canon(thing)
      const mine = sent.lastIndexOf(text)
      if (mine >= 0) sent.splice(0, mine)
      if (mine >= 0 || text === saved || canon(it.now) !== saved) return false
      saved = text
      sent = []
      return true
    },
    /** Its page is left. A new one that is as it was at first, and that nothing puts on, is taken away. */
    async end() {
      // What failed may have been on its way already.
      if (!(await it.flush()) && !(await it.flush())) return
      if (isNew && it.id && !it.stopped && canon(it.now) === canon(opened) && !app.isWorn(it.id)) await app.drop(it.id).catch((error) => app.onFailed(String(error)))
    },
  }
  return it
}
