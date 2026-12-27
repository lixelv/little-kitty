import type { Accessory } from "../cat/cat-art"
import type { Skin } from "../cat/coats"
import type { Prize, PrizeId, Progress } from "../rules"
import { Mirror } from "./mirror"
import { long, RARITIES, titleOf } from "./names"

/** The cat, and how far off the next thing is. */
export function ProgressCard({ progress: { minutes, open, all, due }, prizes, wear, skin }: { progress: Progress; prizes: readonly Prize[]; wear: readonly Accessory[]; skin: Skin }) {
  const has = (id: PrizeId) => all || open.includes(id)
  const next = prizes.findIndex(({ id }) => !has(id))
  const before = prizes[next - 1]?.at ?? 0
  const count = prizes.filter(({ id }) => has(id)).length
  return (
    <section className="card">
      <Mirror wear={wear} {...skin} />
      <div className="far">
        <h2>{next < 0 ? "Открыто всё" : `Открыто ${count} из ${prizes.length}`}</h2>
        {next >= 0 && (
          <>
            <p>
              {due
                ? "Есть новая вещь! Котик откроет её, когда ты перестанешь печатать."
                : `Следующая вещь: ${titleOf(prizes[next].id)}, ${RARITIES[prizes[next].rarity]}. Осталось ${long(prizes[next].at - minutes)} печати.`}
            </p>
            <progress max={prizes[next].at - before} value={Math.max(0, Math.min(minutes, prizes[next].at) - before)} aria-label="До следующей вещи" />
            <p className="hint">Минута это 20 нажатий, больше одной за минуту не набрать. Записываются только минуты, а не клавиши.</p>
          </>
        )}
      </div>
    </section>
  )
}
