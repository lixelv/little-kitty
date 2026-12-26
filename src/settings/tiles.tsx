import { useState, type ReactNode } from "react"

export interface Tile<T extends string> {
  id: T
  title: string
  /** When it comes, if it cannot be chosen yet. */
  locked?: string
  picture: ReactNode
}

/** Pictures to choose one of. What is under the pointer, or else what is chosen, is named beside the title. */
export function Tiles<T extends string>({ label, name, tiles, value, other, onPick }: { label: string; name: string; tiles: readonly Tile<T>[]; value: T | null; other?: string; onPick: (id: T) => void }) {
  const [at, setAt] = useState<T | null>(null)
  const named = tiles.find(({ id }) => id === (at ?? value))
  return (
    <div role="radiogroup" aria-label={label}>
      <div className="title">
        <h2>{label}</h2>
        <span className="hint" aria-hidden>
          {named ? [named.title, named.locked].filter(Boolean).join(": ") : other}
        </span>
      </div>
      <div className="tiles">
        {tiles.map(({ id, title, locked, picture }) => (
          <label key={id} className={locked ? "tile locked" : "tile"} onPointerEnter={() => setAt(id)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(id)} onBlur={() => setAt(null)}>
            <input type="radio" name={name} aria-label={[title, locked].filter(Boolean).join(": ")} aria-disabled={!!locked} checked={value === id} onChange={() => !locked && onPick(id)} />
            {picture}
          </label>
        ))}
      </div>
    </div>
  )
}
