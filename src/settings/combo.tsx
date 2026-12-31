import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react"

import { t } from "../texts"
import { search } from "./search"

export interface Choice<T extends string> {
  id: T
  name: string
  /** A word beside the name. */
  mark?: string
}

interface Props<T extends string> {
  label: string
  placeholder: string
  choices: readonly Choice<T>[]
  /** What is picked, also what is no choice any more. */
  picked: readonly (Choice<T> & { gone?: boolean })[]
  onToggle: (id: T) => void
  /** Only one can be picked, and then the list closes. */
  single?: boolean
  /** The last line of the list; it gets what was typed. */
  more?: { title: string; onPick: (typed: string) => void }
}

/** What is picked, as chips, and a field that opens a list with a search. */
export function Combo<T extends string>({ label, placeholder, choices, picked, onToggle, single, more }: Props<T>) {
  const [typed, setTyped] = useState("")
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const name = useId()
  const found = search(choices, typed)
  const last = found.length - 1 + (more ? 1 : 0)
  const on = (id: T) => picked.some((choice) => choice.id === id)

  // The window may end right under the field.
  useEffect(() => void (open && list.current?.scrollIntoView({ block: "nearest" })), [open])

  const go = (to: number) => {
    setAt(to)
    list.current?.children[to]?.scrollIntoView({ block: "nearest" })
  }
  const close = () => {
    setOpen(false)
    setTyped("")
    setAt(0)
  }
  const pick = (i: number) => {
    if (i < found.length) onToggle(found[i].id)
    else more?.onPick(typed.trim())
    if (single || i >= found.length) return close()
    // The next one is searched anew, and the line stays under the pointer.
    if (typed) go(0)
    setTyped("")
  }
  const key = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      if (!open) return setOpen(true)
      const step = e.key === "ArrowDown" ? 1 : last
      if (last >= 0) go((at + step) % (last + 1))
    } else if (e.key === "Enter" && open) {
      e.preventDefault()
      if (at <= last) pick(at)
    } else if (e.key === "Escape" && open) {
      e.preventDefault()
      close()
    } else if (e.key === "Backspace" && !typed && picked.length > 0) onToggle(picked.at(-1)!.id)
  }

  const line = (i: number, content: React.ReactNode, selected?: boolean) => (
    <li key={i} id={`${name}-${i}`} role="option" aria-selected={!!selected} className={[i === at && "at", i === found.length && "more"].filter(Boolean).join(" ")} onPointerMove={() => i !== at && setAt(i)} onClick={() => pick(i)}>
      <span className="tick" aria-hidden>
        {selected ? "✓" : ""}
      </span>
      {content}
    </li>
  )

  return (
    <div className="combo">
      {/* A press anywhere in the box is one on the field. */}
      <label className="field">
        {picked.map(({ id, name, gone }) => (
          <span key={id} className={gone ? "chip gone" : "chip"}>
            {name}
            {/* The field keeps the focus: else the list closes under a press, the page moves, and the press is lost. */}
            <button type="button" aria-label={t.combo.drop(name)} onMouseDown={(e) => e.preventDefault()} onClick={(e) => (e.preventDefault(), onToggle(id))}>
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={`${name}-list`}
          aria-activedescendant={open && at <= last ? `${name}-${at}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder={single && picked.length > 0 ? "" : placeholder}
          value={typed}
          onChange={(e) => (setTyped(e.target.value), setAt(0), setOpen(true))}
          onClick={() => setOpen(true)}
          onKeyDown={key}
          onBlur={close}
        />
      </label>
      {open && (
        // The field keeps the focus.
        <ul ref={list} id={`${name}-list`} role="listbox" aria-label={label} aria-multiselectable={!single} onMouseDown={(e) => e.preventDefault()}>
          {found.map(({ id, name, mark }, i) =>
            line(
              i,
              <>
                <span className="grow">{name}</span>
                {mark && <span className="hint">{mark}</span>}
              </>,
              on(id),
            ),
          )}
          {more && line(found.length, <span className="grow">{more.title}</span>)}
          {last < 0 && (
            <li className="hint" role="presentation">
              {t.combo.nothing}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}
