import { spawn } from "node:child_process"
import { createInterface } from "node:readline"

import { BINARY, expect, test, type Kitty } from "./kitty"

/** Speaks to the app as Claude Code does. */
async function claude(kitty: Kitty) {
  const child = spawn(BINARY, ["mcp"], { env: { ...process.env, HOME: kitty.home }, stdio: ["pipe", "pipe", "ignore"] })
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  let last = 0
  const ask = async (method: string, params: unknown = {}) => {
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: ++last, method, params })}\n`)
    return JSON.parse((await lines.next()).value as string) as { result?: any; error?: unknown }
  }
  await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } })
  child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })}\n`)
  return { ask, call: async (name: string, args: unknown = {}) => (await ask("tools/call", { name, arguments: args })).result, end: () => child.kill() }
}

test("Claude Code is let in only when it may, and writes a trigger that the settings show", async ({ kitty, settings }) => {
  const outside = await claude(kitty)
  expect((await outside.call("list")).isError).toBe(true)
  outside.end()
  await settings.getByRole("button", { name: /^Advanced/ }).click()
  await settings.getByRole("checkbox", { name: /draw things/ }).click()
  await expect.poll(() => kitty.has("mcp.sock")).toBe(true)
  const inside = await claude(kitty)
  const { tools } = (await inside.ask("tools/list")).result
  expect(tools.map(({ name }: { name: string }) => name).sort()).toEqual(["delete", "guide", "list", "preview", "read", "save_thing", "save_trigger", "try_on"])
  const saved = await inside.call("save_trigger", { script: 'trigger("Tea", function() return true end)' })
  expect(saved.isError, JSON.stringify(saved)).toBeFalsy()
  await settings.getByRole("button", { name: "‹ Back" }).click()
  await settings.getByRole("button", { name: /^Triggers/ }).click()
  await expect(settings.getByRole("button", { name: /^Tea/ })).toBeVisible()
  await inside.call("delete", { id: "my-tea" })
  await expect(settings.getByRole("button", { name: /^Tea/ })).toBeHidden()
  inside.end()
})
