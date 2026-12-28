import { useState } from "react"

import type { Color, Skin } from "../cat/coats"
import { asToday, drawnAs, stylesOf, worn, type Config, type Opened, type TriggerId } from "../rules"
import { dropOutfit, isOn, MOST_OUTFITS, NAME_LENGTH, saveOutfit, wearOutfit } from "./edit"
import { Preview } from "./preview"

/** All that is worn and the cat's colour, under a name. */
export function Outfits({ config, active, opened, skinOf, onChange }: { config: Config; active: ReadonlySet<TriggerId>; opened: Opened; skinOf: (color: Color) => Skin; onChange: (config: Config) => void }) {
  const [name, setName] = useState("")
  const known = config.outfits.some((outfit) => outfit.name === name.trim())
  const next = saveOutfit(config, name)
  return (
    <section>
      <div className="title">
        <h2>Наборы</h2>
      </div>
      {config.outfits.length === 0 && <p className="hint">Одень котика и сохрани под именем: вещи, их порядок и цвет вернутся одним нажатием, здесь или из меню.</p>}
      <ul className="apps outfits">
        {config.outfits.map((outfit) => {
          const on = isOn(config, outfit)
          return (
            <li key={outfit.name}>
              <Preview wear={drawnAs(asToday(outfit.accessories, active, opened), worn(outfit.accessories, active, opened), "both", opened)} looks={stylesOf(asToday(outfit.accessories, active, opened))} {...skinOf(outfit.color)} whole />
              <span className="name">{outfit.name}</span>
              <button disabled={on} onClick={() => onChange(wearOutfit(config, outfit.name))}>
                {on ? "Надет" : "Надеть"}
              </button>
              <button aria-label={`Удалить набор «${outfit.name}»`} onClick={() => onChange(dropOutfit(config, outfit.name))}>
                Удалить
              </button>
            </li>
          )
        })}
      </ul>
      <form
        className="below"
        onSubmit={(e) => {
          e.preventDefault()
          if (!next) return
          onChange(next)
          setName("")
        }}
      >
        <input type="text" aria-label="Имя набора" placeholder="Например, «Работа»" maxLength={NAME_LENGTH} value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={!next}>{known ? "Заменить" : "Сохранить то, что надето"}</button>
      </form>
      {config.outfits.length >= MOST_OUTFITS && <p className="hint">Наборов может быть {MOST_OUTFITS}. Чтобы сохранить новый, удали один из старых.</p>}
    </section>
  )
}
