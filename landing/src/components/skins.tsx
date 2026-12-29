import { COLORS, skinOf } from "@app/cat/coats"
import { t } from "@app/texts"

import { Cat } from "@/components/cat"
import { useLight } from "@/lib/theme"

const NOTHING: [] = []
const ALL = COLORS.filter((color) => color !== "system")

/** All of them at once, and each is alive. */
export function Skins() {
  const light = useLight()
  return (
    <ul className="grid grid-cols-2 gap-x-6 gap-y-10 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 lg:gap-x-4">
      {ALL.map((color) => (
        <li key={color} className="flex flex-col items-center">
          <div className="flex w-full justify-center border-b border-foreground/20">
            <Cat wear={NOTHING} kind={null} {...skinOf(color, light)} className="w-[110px]" />
          </div>
          <p className="mt-3 text-center text-sm">{t.colors[color]}</p>
        </li>
      ))}
    </ul>
  )
}
