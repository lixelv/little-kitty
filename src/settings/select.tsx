import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react"

import { FLAG, flagOf } from "../texts/flags"
import type { Lang } from "../texts/languages"

interface Option<T extends string> {
  id: T
  name: string
  /** A picture before the name. */
  picture?: ReactNode
  /** A word beside the name, in the list only. */
  mark?: string
}

/** One of a few, in a list that comes down under the button. */
export function Select<T extends string>({ label, value, options, onPick }: { label: string; value: T; options: readonly Option<T>[]; onPick: (id: T) => void }) {
  const [open, setOpen] = useState(false)
  const chosen = Math.max(0, options.findIndex(({ id }) => id === value))
  const [at, setAt] = useState(chosen)
  const list = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: "", when: 0 })
  const name = useId()

  // The window may end right under the button.
  useEffect(() => void (open && list.current?.scrollIntoView({ block: "nearest" })), [open])

  const show = () => {
    setAt(chosen)
    setOpen(true)
  }
  const pick = (i: number) => {
    setOpen(false)
    if (options[i].id !== value) onPick(options[i].id)
  }
  const key = (e: KeyboardEvent) => {
    const to = { ArrowDown: Math.min(at + 1, options.length - 1), ArrowUp: Math.max(at - 1, 0), Home: 0, End: options.length - 1 }[e.key]
    if (to !== undefined) {
      e.preventDefault()
      if (open) setAt(to)
      else show()
    } else if ((e.key === "Enter" || e.key === " ") && open) {
      e.preventDefault()
      pick(at)
    } else if (e.key === "Escape" && open) {
      e.preventDefault()
      setOpen(false)
    } else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // The first letters of a name lead to it.
      const { text, when } = typed.current
      const start = (e.timeStamp - when < 800 ? text : "") + e.key.toLowerCase()
      typed.current = { text: start, when: e.timeStamp }
      const found = options.findIndex(({ name }) => name.toLowerCase().startsWith(start))
      if (found < 0) return
      if (!open) setOpen(true)
      setAt(found)
    }
  }

  return (
    <div className="line choice">
      <span id={`${name}-label`}>{label}</span>
      <div className="combo select">
        <button
          type="button"
          role="combobox"
          aria-labelledby={`${name}-label`}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-controls={`${name}-list`}
          aria-activedescendant={open ? `${name}-${at}` : undefined}
          onClick={(e) => {
            // WebKit gives a button no focus with a press, and the list closes when that goes.
            e.currentTarget.focus()
            if (open) setOpen(false)
            else show()
          }}
          // It would take it away again with the next one, and open the list anew instead of closing it.
          onMouseDown={(e) => e.preventDefault()}
          onKeyDown={key}
          onBlur={() => setOpen(false)}
        >
          {options[chosen].picture}
          {options[chosen].name}
        </button>
        {open && (
          // The button keeps the focus.
          <ul ref={list} id={`${name}-list`} role="listbox" aria-labelledby={`${name}-label`} onMouseDown={(e) => e.preventDefault()}>
            {options.map(({ id, name: title, picture, mark }, i) => (
              <li key={id} id={`${name}-${i}`} role="option" aria-selected={i === chosen} className={i === at ? "at" : ""} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(i)}>
                <span className="tick" aria-hidden>
                  {i === chosen ? "✓" : ""}
                </span>
                {picture}
                <span className="grow">{title}</span>
                {mark && <span className="hint">{mark}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export const Flag = ({ lang }: { lang: Lang }) => (
  <svg className="flag" viewBox={`0 0 ${FLAG.width} ${FLAG.height}`} width={FLAG.width} height={FLAG.height} shapeRendering="crispEdges" aria-hidden>
    {flagOf(lang).map(({ color, path }) => (
      <path key={color} fill={color} d={path} />
    ))}
  </svg>
)
