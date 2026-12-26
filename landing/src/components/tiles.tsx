import { useState, type ReactNode } from "react"

import { cn } from "cn"

export interface Tile<T extends string> {
  id: T
  title: string
  picture: ReactNode
}

interface Props<T extends string> {
  label: string
  name: string
  /** Whose looks they are, for those who do not see the pictures. */
  of?: string
  tiles: readonly Tile<T>[]
  value: T | null
  /** What to say when none of them is chosen. */
  other?: string
  wide?: boolean
  onPick: (id: T) => void
}

/** Pictures to choose one of. What is under the pointer, or else what is chosen, is named beside the title. */
export function Tiles<T extends string>({ label, name, of, tiles, value, other, wide, onPick }: Props<T>) {
  const [at, setAt] = useState<T | null>(null)
  const named = tiles.find(({ id }) => id === (at ?? value))
  return (
    <div role="radiogroup" aria-label={of ? `${label}: ${of}` : label}>
      <p aria-hidden className="mb-2 flex items-baseline gap-2">
        <span className="font-medium">{label}</span>
        <span className="truncate text-sm text-muted-foreground">{named?.title ?? other}</span>
      </p>
      <div className={cn("grid justify-start gap-2", wide ? "grid-cols-[repeat(auto-fill,66px)]" : "grid-cols-[repeat(auto-fill,51px)]")}>
        {tiles.map(({ id, title, picture }) => (
          <label
            key={id}
            onPointerEnter={(e) => e.pointerType === "mouse" && setAt(id)}
            onPointerLeave={() => setAt(null)}
            className="relative cursor-pointer rounded-md outline-2 outline-offset-1 outline-transparent transition-[outline-color,scale] duration-150 hover:outline-border active:scale-95 has-checked:outline-foreground has-focus-visible:outline-dashed has-focus-visible:outline-foreground motion-reduce:transition-none"
          >
            <input type="radio" name={name} aria-label={title} checked={value === id} onChange={() => onPick(id)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            {picture}
          </label>
        ))}
      </div>
    </div>
  )
}
