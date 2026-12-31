/* A real app with a folder of its own, and its pages in a WebKit where the mouse and the keys can be moved. */
import { spawn, type ChildProcess } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { connect, type Socket } from "node:net"
import { setPriority } from "node:os"
import { dirname, join } from "node:path"
import { createInterface } from "node:readline"

import { test as base, type Page } from "@playwright/test"

import type { AppState, Config } from "../src/rules"

const ID = "com.lixelv.desktop-cat-e2e"
export const BINARY = join(import.meta.dirname, "../target/e2e/debug/desktop-cat")
/** They would show something on the screen, ask for a permission, or go online. Here it is only written down that they were asked for. */
const OUTSIDE = new Set(["request_input", "request_bluetooth", "request_shots", "instant_shots", "open_shortcuts", "open_releases", "open_drive", "install_update", "check_update", "show_menu", "give", "give_sticker", "show_palette", "close_palette", "grab", "copy_link"])

export interface Start {
  config?: Partial<Config>
  /** Everything is open from the start, unless it is false. */
  all?: boolean
  /** By their paths in the folder of the app. */
  files?: Record<string, string>
}

export class Kitty {
  readonly home = mkdtempSync("/tmp/kitty-")
  readonly folder = join(this.home, "Library/Application Support", ID)
  /** What the pages have asked for that must not happen here. */
  readonly asked: { cmd: string; args: Record<string, unknown> }[] = []
  /** What the cat has on, each time that it changes. */
  readonly wears: string[][] = []
  /** What a page is told instead of how it is. */
  over: Partial<AppState> = {}
  private app!: ChildProcess
  private socket!: Socket
  private last = 0
  private waiting = new Map<number, { done: (value: unknown) => void; failed: (error: unknown) => void }>()
  private pages = new Set<Page>()
  /** The pages have heard all that was said until now. */
  private told: Promise<unknown> = Promise.resolve()
  /** All that the app has said, but for the state. */
  readonly events: { event: string; payload: unknown }[] = []

  async start({ config, all = true, files = {} }: Start = {}) {
    // Without the clipboard it does not look for screenshots either.
    this.write("config.json", JSON.stringify({ language: "en", autostart: false, clipboard: false, ...config }))
    this.write("progress.json", JSON.stringify({ all }))
    for (const [path, text] of Object.entries(files)) this.write(path, text)
    mkdirSync(join(this.home, "Downloads"), { recursive: true })
    const path = join(this.home, "e2e.sock")
    this.app = spawn(BINARY, [], { env: { ...process.env, HOME: this.home, KITTY_E2E: path }, stdio: ["ignore", "ignore", "pipe"] })
    if (this.app.pid) setPriority(this.app.pid, 10)
    let said = ""
    this.app.stderr!.on("data", (text) => (said += text))
    for (let i = 0; !existsSync(path); i++) {
      if (i > 150 || this.app.exitCode !== null) throw new Error(`the app did not start: ${said}`)
      await new Promise((done) => setTimeout(done, 100))
    }
    this.socket = connect(path)
    createInterface({ input: this.socket }).on("line", (line) => this.hear(JSON.parse(line)))
    // Its own page has to be there to pass the questions on.
    for (let i = 0; ; i++) {
      const state = await Promise.race([this.invoke("get_state"), new Promise((done) => setTimeout(done, 500))])
      if (state) return
      if (i > 20) throw new Error(`the app does not answer: ${said}`)
    }
  }

  private hear(said: { id: number; ok: boolean; value: unknown } | { event: string; payload: unknown }) {
    if ("id" in said) {
      const waiting = this.waiting.get(said.id)
      this.waiting.delete(said.id)
      // As in the app: a page hears of a change before the answer to what has made it.
      return void this.told.then(() => (said.ok ? waiting?.done(said.value) : waiting?.failed(said.value)))
    }
    if (said.event !== "state") this.events.push(said)
    for (const page of this.pages) this.tell(page, said.event, said.event === "state" ? { ...(said.payload as AppState), ...this.over } : said.payload)
  }

  /** Tells one page of an event. */
  tell(page: Page, event: string, payload: unknown) {
    this.told = Promise.all([this.told, page.evaluate(([event, payload]) => (window as unknown as { kittyHears?: (event: unknown, payload: unknown) => void }).kittyHears?.(event, payload), [event, payload]).catch(() => {})])
  }

  invoke<T = unknown>(cmd: string, args: unknown = {}): Promise<T> {
    const id = ++this.last
    return new Promise((done, failed) => {
      this.waiting.set(id, { done: done as (value: unknown) => void, failed })
      this.socket.write(`${JSON.stringify({ invoke: { id, cmd, args } })}\n`)
    })
  }
  menu(id: string) {
    this.socket.write(`${JSON.stringify({ menu: id })}\n`)
  }
  /** A file or a link, as the system opens it. */
  open(url: string) {
    this.socket.write(`${JSON.stringify({ open: url })}\n`)
  }

  /** The window of the settings is closed. */
  closed() {
    this.socket.write(`${JSON.stringify("closed")}\n`)
  }

  /** Opens one of the pages, bound to this app. */
  async show(page: Page, name: "settings" | "palette" | "cat" = "settings") {
    await page.exposeFunction("kittyAsk", async (cmd: string, args: Record<string, unknown>) => {
      if (OUTSIDE.has(cmd)) {
        this.asked.push({ cmd, args })
        return { ok: true, value: null }
      }
      if (cmd === "wears") this.wears.push(args.things as string[])
      try {
        const value = await this.invoke(cmd, args)
        return { ok: true, value: cmd === "get_state" ? { ...(value as AppState), ...this.over } : value }
      } catch (value) {
        return { ok: false, value }
      }
    })
    await page.addInitScript((label) => {
      const heard = new Map<number, { event: string; run: (event: unknown) => void }>()
      const callbacks = new Map<number, (event: unknown) => void>()
      let last = 0
      const kitty = window as unknown as Record<string, any>
      kitty.kittyHears = (event: string, payload: unknown) => heard.forEach((one, id) => one.event === event && one.run({ event, id, payload }))
      kitty.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: (_: string, id: number) => heard.delete(id) }
      kitty.__TAURI_INTERNALS__ = {
        metadata: { currentWindow: { label }, currentWebview: { label, windowLabel: label } },
        transformCallback: (run: (event: unknown) => void) => (callbacks.set(++last, run), last),
        invoke: async (cmd: string, args: Record<string, any> = {}) => {
          if (cmd === "plugin:event|listen") return heard.set(args.handler, { event: args.event, run: callbacks.get(args.handler)! }), args.handler
          if (cmd === "plugin:event|unlisten") return void heard.delete(args.eventId)
          if (cmd.startsWith("plugin:")) return
          const { ok, value } = await kitty.kittyAsk(cmd, args instanceof Uint8Array ? [...args] : args)
          if (ok) return value
          throw value
        },
      }
    }, name)
    this.pages.add(page)
    await page.goto(`/${name}.html`)
  }

  path = (name: string) => join(this.folder, name)
  has = (name: string) => existsSync(this.path(name))
  read = (name: string) => readFileSync(this.path(name), "utf8")
  config = () => JSON.parse(this.read("config.json")) as Config
  rule = (id: string) => this.config().accessories.find((rule) => rule.id === id)
  write(name: string, text: string) {
    mkdirSync(dirname(this.path(name)), { recursive: true })
    writeFileSync(this.path(name), text)
  }

  async stop() {
    this.pages.clear()
    this.socket?.destroy()
    if (this.app && this.app.exitCode === null) {
      const over = new Promise((done) => this.app.once("exit", done))
      const timer = setTimeout(() => this.app.kill("SIGKILL"), 3000)
      await over
      clearTimeout(timer)
    }
    rmSync(this.home, { recursive: true, force: true })
  }
}

/** `kitty` is started by the test itself, `settings` is the usual way: the app and its settings. */
export const test = base.extend<{ start: Start; kitty: Kitty; settings: Page }>({
  start: [{}, { option: true }],
  kitty: async ({ page, start }, use) => {
    const wrong: string[] = []
    page.on("pageerror", (error) => wrong.push(String(error)))
    page.on("console", (message) => message.type() === "error" && wrong.push(message.text()))
    const kitty = new Kitty()
    try {
      await kitty.start(start)
      await use(kitty)
    } finally {
      await kitty.stop()
    }
    if (wrong.length) throw new Error(`the page had mistakes:\n${wrong.join("\n")}`)
  },
  settings: async ({ kitty, page }, use) => {
    await kitty.show(page)
    await page.getByRole("button", { name: "Triggers" }).waitFor()
    await use(page)
  },
})
export { expect } from "@playwright/test"
