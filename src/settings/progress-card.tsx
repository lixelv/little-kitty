import type { Skin } from "../cat/coats"
import type { Prize, PrizeId, Progress } from "../rules"
import { Mirror, type Dressed } from "./mirror"
import { t } from "../texts"
import { long, titleOf } from "./names"

/** The cat, and how far off the next thing is. */
export function ProgressCard({ progress: { minutes, open, all, due }, prizes, dressed, skin }: { progress: Progress; prizes: readonly Prize[]; dressed: Dressed; skin: Skin }) {
  const has = (id: PrizeId) => all || open.includes(id)
  const next = prizes.findIndex(({ id }) => !has(id))
  const before = prizes[next - 1]?.at ?? 0
  const count = prizes.filter(({ id }) => has(id)).length
  return (
    <section className="card">
      <Mirror {...dressed} {...skin} />
      <div className="far">
        <h2>{next < 0 ? t.prizes.allOpen : t.prizes.open(count, prizes.length)}</h2>
        {next >= 0 && (
          <>
            <p>
              {due
                ? t.prizes.due
                : t.prizes.next(titleOf(prizes[next].id), t.rarities[prizes[next].rarity], long(prizes[next].at - minutes))}
            </p>
            <progress max={prizes[next].at - before} value={Math.max(0, Math.min(minutes, prizes[next].at) - before)} aria-label={t.prizes.bar} />
            <p className="hint">{t.prizes.hint}</p>
          </>
        )}
      </div>
    </section>
  )
}
