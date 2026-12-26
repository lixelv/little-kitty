import type { InputEvent } from "@app/cat/brain"

const ROW = "QWERTYUIOP"

/** The key under a finger: 0 is the left edge of the cat's keyboard, 1 the right one. */
export function tapCode(x: number): string {
  return `Key${ROW[Math.min(ROW.length - 1, Math.max(0, Math.floor(x * ROW.length)))]}`
}

/** Tells about the keyboard and the mouse what the app hears from the system. Nothing is prevented: the page works as usual. */
export function listenPage(input: (e: InputEvent) => void, signal: AbortSignal) {
  const on = { signal, passive: true }
  addEventListener("keydown", (e) => input({ kind: "key-down", code: e.code, repeat: e.repeat, meta: e.metaKey, ctrl: e.ctrlKey, alt: e.altKey }), on)
  addEventListener("keyup", (e) => input({ kind: "key-up", code: e.code }), on)
  // A second button pressed while the first is down comes as a move.
  let held = 0
  const buttons = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || e.buttons === held) return
    held = e.buttons
    input({ kind: "buttons", held })
  }
  for (const type of ["pointerdown", "pointermove", "pointerup"] as const) addEventListener(type, buttons, on)
  addEventListener("wheel", () => input({ kind: "scroll" }), on)
  // Neither another window nor the system's menu says when the key or the button is let go.
  const reset = () => {
    held = 0
    input({ kind: "reset" })
  }
  addEventListener("blur", reset, on)
  addEventListener("pointercancel", reset, on)
  addEventListener("contextmenu", (e) => !e.defaultPrevented && reset(), on)
}
