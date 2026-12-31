import { useState } from "react"

import type { Color, Skin } from "../cat/coats"
import { asToday, drawnAs, stylesOf, worn, type Active, type Config, type Opened } from "../rules"
import { t } from "../texts"
import { Danger } from "./danger"
import { dropOutfit, isOn, MOST_OUTFITS, NAME_LENGTH, saveOutfit, wearOutfit } from "./edit"
import { ownThings } from "./own-things"
import { Preview } from "./preview"

/** All that is worn and the cat's colour, under a name. */
export function Outfits({ config, active, opened, skinOf, onChange }: { config: Config; active: Active; opened: Opened; skinOf: (color: Color) => Skin; onChange: (config: Config) => void }) {
  const [name, setName] = useState("")
  const known = config.outfits.some((outfit) => outfit.name === name.trim())
  const next = saveOutfit(config, name)
  return (
    <section>
      <div className="title">
        <h2>{t.outfits.title}</h2>
      </div>
      {config.outfits.length === 0 && <p className="hint">{t.outfits.hint}</p>}
      <ul className="apps outfits">
        {config.outfits.map((outfit) => {
          const on = isOn(config, outfit)
          return (
            <li key={outfit.name}>
              <Preview wear={drawnAs(asToday(outfit.accessories, active, opened), worn(outfit.accessories, active, opened), "both", opened, ownThings())} looks={stylesOf(asToday(outfit.accessories, active, opened))} {...skinOf(outfit.color)} whole />
              <span className="name">{outfit.name}</span>
              <button className={on ? undefined : "primary"} disabled={on} onClick={() => onChange(wearOutfit(config, outfit.name))}>
                {on ? t.outfits.on : t.outfits.wear}
              </button>
              <Danger sure={t.sure} label={t.outfits.remove(outfit.name)} onGo={() => onChange(dropOutfit(config, outfit.name))}>
                {t.remove}
              </Danger>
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
        <input type="text" aria-label={t.outfits.name} placeholder={t.outfits.example} maxLength={NAME_LENGTH} value={name} onChange={(e) => setName(e.target.value)} />
        <button disabled={!next}>{known ? t.outfits.replace : t.outfits.save}</button>
      </form>
      {config.outfits.length >= MOST_OUTFITS && <p className="hint">{t.outfits.most(MOST_OUTFITS)}</p>}
    </section>
  )
}
