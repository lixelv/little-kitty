import { useLayoutEffect, useRef, type RefObject } from "react"

import { resist, settle, type Moving } from "./spring"

type Row = Moving & { top: number }
const calm = matchMedia("(prefers-reduced-motion: reduce)")

/**
 * The rows of a list slide to their places when their order changes, and the one in the hand
 * follows it. `order` changes with the order. The list must be positioned, so that the rows' tops are its own.
 */
export function useSliding(list: RefObject<HTMLElement | null>, order: string) {
  const inside = useRef({
    rows: new Map<HTMLElement, Row>(),
    order: "",
    frame: 0,
    before: 0,
    /** `grip` is from the row's top to the hand. */
    hand: null as { row: HTMLElement; grip: number; y: number; at: number } | null,
  }).current

  const place = (el: HTMLElement, row: Row) => (el.style.translate = row.at ? `0 ${row.at}px` : "")
  const step = (now: number) => {
    const dt = Math.min(0.05, (now - inside.before) / 1000)
    inside.before = now
    let moving = false
    for (const [el, row] of inside.rows) {
      if (el === inside.hand?.row) continue
      Object.assign(row, calm.matches ? { at: 0, speed: 0 } : settle(row, dt))
      place(el, row)
      moving ||= row.at !== 0 || row.speed !== 0
    }
    inside.frame = moving ? requestAnimationFrame(step) : 0
  }
  const start = () => {
    if (inside.frame) return
    inside.before = performance.now()
    inside.frame = requestAnimationFrame(step)
  }
  /** Puts the row in the hand under it. */
  const hold = () => {
    const { hand } = inside
    const row = hand && inside.rows.get(hand.row)
    if (!row) return
    const y = hand.y - list.current!.getBoundingClientRect().top - hand.grip
    const last = list.current!.clientHeight - hand.row.offsetHeight
    const top = y < 0 ? resist(y) : y > last ? last + resist(y - last) : y
    row.at = top - row.top
    place(hand.row, row)
  }

  useLayoutEffect(() => {
    const moved = inside.order !== "" && inside.order !== order
    inside.order = order
    const now = new Set<HTMLElement>()
    for (const el of list.current!.children as Iterable<HTMLElement>) {
      now.add(el)
      const top = el.offsetTop
      const row = inside.rows.get(el)
      if (!row) inside.rows.set(el, { top, at: 0, speed: 0 })
      else {
        // It stays where it is seen and goes from there.
        if (moved) row.at += row.top - top
        row.top = top
        place(el, row)
      }
    }
    for (const el of inside.rows.keys()) if (!now.has(el)) inside.rows.delete(el)
    hold()
    if (moved) start()
  })
  useLayoutEffect(() => () => {
    cancelAnimationFrame(inside.frame)
    inside.frame = 0
  }, [inside])

  return {
    take(row: HTMLElement, y: number) {
      inside.hand = { row, grip: y - row.getBoundingClientRect().top, y, at: performance.now() }
    },
    /** Where the row in the hand is now, from the list's top. */
    follow(y: number) {
      const { hand } = inside
      const row = hand && inside.rows.get(hand.row)
      if (!row) return null
      const now = performance.now()
      const speed = ((y - hand.y) / Math.max(1, now - hand.at)) * 1000
      row.speed = row.speed * 0.5 + speed * 0.5
      Object.assign(hand, { y, at: now })
      hold()
      return row.top + row.at
    },
    /** It goes on from there at the hand's speed. */
    drop() {
      const row = inside.hand && inside.rows.get(inside.hand.row)
      // A hand that stopped before it let go throws nothing.
      if (row && performance.now() - inside.hand!.at > 80) row.speed = 0
      inside.hand = null
      start()
    },
  }
}
