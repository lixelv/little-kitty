import { COLORS, skinOf, type Color } from "@app/cat/coats"

import { Cat } from "@/components/cat"
import { useMedia } from "@/lib/use-media"

const NOTHING: [] = []
const ALL = (Object.keys(COLORS) as Color[]).filter((color) => color !== "system")

/** All of them at once, and each is alive. */
export function Skins() {
  const light = useMedia("(prefers-color-scheme: light)")
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-10 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-x-4">
      {ALL.map((color) => (
        <li key={color} className="flex flex-col items-center">
          <div className="flex w-full justify-center border-b border-foreground/20">
            <Cat wear={NOTHING} kind={null} {...skinOf(color, light)} className="w-[110px]" />
          </div>
          <p className="mt-3 text-center text-sm">{COLORS[color]}</p>
        </li>
      ))}
    </ul>
  )
}
