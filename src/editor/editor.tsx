import { useEffect, useRef, useState, type ReactNode } from "react"

import { COLORS, skinOf, type Color } from "../cat/coats"
import { COLS, ROWS } from "../cat/grid"
import type { Hook, OwnThing } from "../cat/own"
import { POSES, type Pose } from "../cat/poses"
import type { Part } from "../rules"
import { Canvas } from "./canvas"
import * as m from "./model"
import { Stage } from "./stage"
import "./editor.css"

const TOOLS = { pencil: "Карандаш", eraser: "Ластик", bucket: "Заливка", picker: "Пипетка", hand: "Сдвиг" }
type Tool = keyof typeof TOOLS
/** By their places on the keyboard: the layout may be another one. */
const TOOL_KEYS: Record<string, Tool> = { KeyB: "pencil", KeyE: "eraser", KeyG: "bucket", KeyI: "picker", KeyV: "hand" }
const letterOf = (tool: Tool) => Object.keys(TOOL_KEYS).find((key) => TOOL_KEYS[key] === tool)!.slice(3)
/** There letters are letters. */
const TYPED = "input:not([type=checkbox], [type=radio], [type=color]), textarea, select"
const HOOKS: Record<Hook, string> = { head: "Голова", "ear-left": "Левое ухо", "ear-right": "Правое ухо", neck: "Шея", "paw-left": "Левая лапка", "paw-right": "Правая лапка", side: "Рядом с клавиатурой" }
/** Those that a thing of one's own can take. */
const TAKES: Partial<Record<Part, string>> = { top: "Голова", ears: "Уши", face: "Мордочка", neck: "Шея", paws: "Лапки", side: "Рядом с клавиатурой" }
const DESK_COLORS: Record<string, string> = { o: "Контур", k: "Между клавишами", K: "Клавиши", P: "Нажатая клавиша" }
const SAVE_MS = 400
const CELLS = { one: "клетку", few: "клетки", many: "клеток", other: "клетки", zero: "клеток", two: "клетки" }
const plural = new Intl.PluralRules("ru")

/** As large as the window lets the cells be with the tools and the colours still in it, and whether the rest goes beside them. */
function room() {
  const { clientWidth: width, clientHeight: height } = document.documentElement
  const wide = width >= 860
  // The tools are 124 wide and 12 away; around it all are 40 points, and over and under the cells 230.
  const across = width - 40 - 136 - (wide ? 370 : 0)
  return { wide, size: Math.max(10, Math.min(20, Math.floor(Math.min(across / COLS, (height - 230) / ROWS)))) }
}
function useRoom() {
  const [now, setNow] = useState(room)
  useEffect(() => {
    const fit = () => setNow(room())
    fit()
    addEventListener("resize", fit)
    return () => removeEventListener("resize", fit)
  }, [])
  return now
}

/** The same whatever the order of the fields, and without those that say nothing. */
const canon = (value: unknown): string =>
  JSON.stringify(value, (_, part) =>
    part && typeof part === "object" && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).filter(([, v]) => v !== false && v !== undefined && !(v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0)).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  )

/** Text that counts when it is ready. */
function Name({ value, label, onChange }: { value: string; label: string; onChange: (name: string) => void }) {
  const [typed, setTyped] = useState(value)
  useEffect(() => setTyped(value), [value])
  const done = () => {
    const name = m.named(typed)
    if (name) name !== value && onChange(name)
    else setTyped(value)
  }
  return <input type="text" aria-label={label} maxLength={m.MOST.name} value={typed} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
}

interface Props {
  /** As it is kept. */
  thing: OwnThing
  /** It has just been begun: nobody has said yet what it takes. */
  fresh: boolean
  system: boolean
  onSave: (thing: OwnThing) => Promise<unknown>
  /** What goes under the name, */
  children: ReactNode
  /** and more buttons for the end. */
  end: ReactNode
}

export function Editor({ thing: kept, fresh, system, onSave, children, end }: Props) {
  const [history, setHistory] = useState(() => m.begin(kept))
  /** The same, for what happens faster than it is drawn. */
  const newest = useRef(history)
  const put = (next: m.History) => {
    newest.current = next
    setHistory(next)
  }
  /** What the last step was: more of the same goes into it. */
  const step = useRef("")
  const [opened] = useState(kept)
  const [place, setPlace] = useState<m.Place>({ kind: "looks", index: 0 })
  const [pieceNo, setPiece] = useState(0)
  const [frameNo, setFrame] = useState<m.FrameNo>(0)
  const [letterWas, setLetter] = useState<string | null>(null)
  const [tool, setTool] = useState<Tool>("pencil")
  const [mirror, setMirror] = useState(false)
  const [oneLook, setOneLook] = useState(false)
  const [color, setColor] = useState<Color>("system")
  const [pose, setPose] = useState<Pose>("sits")
  const [amount, setAmount] = useState(1)
  const [adding, setAdding] = useState(false)
  const [allFrames, setAllFrames] = useState(false)
  const { wide, size } = useRoom()

  const thing = history.now
  // One step back what was chosen may be gone.
  const at: m.Place = thing[place.kind][place.index] ? place : { kind: "looks", index: 0 }
  const pieces = m.piecesOf(thing, at)
  const piece = Math.min(pieceNo, Math.max(0, pieces.length - 1))
  const frames = m.framesOf(pieces)
  const frame = frameNo === m.LYING ? (pieces[piece]?.lying ? m.LYING : 0) : Math.min(frameNo, frames - 1)
  const desk = thing.parts.includes("desk")
  const look = at.kind === "looks" ? at.index : Math.max(0, thing.looks.findIndex(({ id }) => id === thing.moves[at.index].to))
  const move = at.kind === "moves" ? thing.moves[at.index] : null
  const colors = m.colorsAt(thing, look)
  const letter = letterWas && letterWas in colors ? letterWas : (Object.keys(colors)[0] ?? null)
  const { light, coat } = skinOf(color, system)
  /** Looks, movements, frames and pieces: out of the way until there are any. */
  const uses = m.usesMore(thing)
  const [more, setMore] = useState(uses)
  useEffect(() => void (uses && setMore(true)), [uses])

  /* It keeps itself: soon after a change, and at once when the page goes. */
  const saved = useRef(canon(kept))
  /** What was sent and may still come back, the oldest first. */
  const sent = useRef<string[]>([])
  const last = useRef(thing)
  last.current = thing
  const save = useRef(onSave)
  save.current = onSave
  const keep = useRef(() => {
    const now = canon(last.current)
    if (now === saved.current) return
    saved.current = now
    sent.current.push(now)
    void save.current(last.current)
  })
  useEffect(() => {
    const timer = setTimeout(keep.current, SAVE_MS)
    return () => clearTimeout(timer)
  }, [thing])
  useEffect(() => () => keep.current(), [])
  // Somebody else has changed the file.
  useEffect(() => {
    const now = canon(kept)
    const mine = sent.current.lastIndexOf(now)
    if (mine >= 0) return void sent.current.splice(0, mine)
    if (now === saved.current || canon(last.current) !== saved.current) return
    saved.current = now
    sent.current = []
    step.current = ""
    put(m.did(newest.current, kept))
  }, [kept])

  /**
   * The parts that were taken by themselves, for a piece. The file does not tell them from those that the user chose, so
   * of a thing that was opened again all are the user's own, and stay.
   */
  const auto = useRef(new Set(fresh ? m.heldBy(kept) : []))
  const change = (made: OwnThing, what = "") => {
    const before = newest.current.now
    if (made === before) return
    const next = m.letGo(before, made, auto.current)
    for (const part of next.parts) if (!before.parts.includes(part)) auto.current.add(part)
    put(m.did(newest.current, next, what !== "" && what === step.current))
    step.current = what
  }
  const travel = (to: (history: m.History) => m.History) => {
    step.current = ""
    put(to(newest.current))
  }
  const go = (to: m.Place) => {
    setPlace(to)
    setFrame(0)
    if (to.kind !== at.kind || to.index !== at.index) setPiece(0)
  }

  const grabbed = useRef<m.Cell>([0, 0])
  /** One stroke is one step back. */
  const strokes = useRef(0)
  /** The piece that the eraser came upon first: until the stroke ends it wipes only that one. */
  const wiped = useRef<number | null>(null)
  const several = frames > 1 || pieces.some(({ lying }) => lying)
  const shiftOf = several && allFrames ? null : frame
  const stroke = (cells: m.Cell[], began: boolean, wipes: boolean) => {
    if (!pieces[piece]) return
    const now = newest.current.now
    const end = cells.at(-1)!
    if (began) strokes.current++
    const what = `stroke ${strokes.current}`
    const all = mirror ? [...cells, ...cells.map(m.mirrored)] : cells
    const under = (cell: m.Cell) => m.pieceUnder(now, at, piece, frame, cell)
    if (wipes || tool === "eraser") {
      if (began) wiped.current = null
      wiped.current ??= all.map(under).find((found) => found !== null) ?? null
      if (wiped.current === null) return
      setPiece(wiped.current)
      return change(m.paint(now, at, wiped.current, frame, all, null), what)
    }
    if (tool === "picker") {
      const found = under(end)
      if (found === null) return
      setPiece(found)
      setLetter(m.letterAt(now, at, found, frame, end))
    } else if (tool === "hand") {
      const [dx, dy] = began ? [0, 0] : [end[0] - grabbed.current[0], end[1] - grabbed.current[1]]
      grabbed.current = end
      if (dx || dy) change(m.shift(now, at, piece, shiftOf, dx, dy), what)
    } else if (!letter) return
    else if (tool === "pencil") change(m.paint(now, at, piece, frame, all, letter), what)
    else if (began) change(all.reduce((now, cell) => m.fill(now, at, piece, frame, cell, letter), now), what)
  }

  const keys = (e: KeyboardEvent) => {
    if (e.defaultPrevented || (e.target as Element).closest(TYPED)) return
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey
    if ((e.metaKey || e.ctrlKey) && e.code === "KeyZ") {
      e.preventDefault()
      travel(e.shiftKey ? m.redo : m.undo)
    } else if (plain && e.shiftKey && e.key.startsWith("Arrow") && pieces[piece]) {
      e.preventDefault()
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]!
      change(m.shift(thing, at, piece, shiftOf, dx, dy))
    } else if (plain && TOOL_KEYS[e.code]) setTool(TOOL_KEYS[e.code])
  }
  const hears = useRef(keys)
  hears.current = keys
  // Wherever the focus is: a press on a button or beside everything takes it from the picture.
  useEffect(() => {
    const down = (e: KeyboardEvent) => hears.current(e)
    addEventListener("keydown", down)
    return () => removeEventListener("keydown", down)
  }, [])

  const nameOf = (id?: string) => thing.looks.find((look) => look.id === id)?.name ?? id
  const titleOf = ({ from, to, id }: OwnThing["moves"][number]) => (from ? `${nameOf(from)} → ${nameOf(to)}` : `Движение ${id.split("-").at(-1)}`)
  const tab = (to: m.Place, title: string): ReactNode => (
    <button key={`${to.kind}${to.index}`} role="tab" aria-selected={at.kind === to.kind && at.index === to.index} className="tab" onClick={() => go(to)}>
      {title}
    </button>
  )
  const looks = thing.looks
  const free = looks.flatMap((a) => looks.flatMap((b) => (a.id !== b.id && !thing.moves.some(({ from, to }) => from === a.id && to === b.id) ? [[a.id, b.id] as const] : [])))
  const pick = (pair: readonly [string, string]) => letter && change(m.setColor(thing, letter, pair, oneLook ? look : null), `color ${letter} ${oneLook ? look : ""}`)

  const painted = letter ? m.cellsOf(thing, letter) : 0
  const strip = !desk && pieces[piece] && (
    <div className="tabs" role="group" aria-label="Кадры">
      <span className="hint">Кадры</span>
      {Array.from({ length: frames }, (_, i) => (
        <button key={i} className="tab" aria-pressed={frame === i} onClick={() => setFrame(i)}>
          {i + 1}
        </button>
      ))}
      <button disabled={frames >= m.MOST.frames || frame === m.LYING} onClick={() => (change(m.addFrame(thing, at, frame)), setFrame(frame + 1))}>
        + Кадр
      </button>
      {frames > 1 && frame !== m.LYING && (
        <>
          <button aria-label="Раньше" disabled={frame === 0} onClick={() => (change(m.moveFrame(thing, at, frame, frame - 1)), setFrame(frame - 1))}>
            ←
          </button>
          <button aria-label="Позже" disabled={frame === frames - 1} onClick={() => (change(m.moveFrame(thing, at, frame, frame + 1)), setFrame(frame + 1))}>
            →
          </button>
          <button onClick={() => (change(m.dropFrame(thing, at, frame)), setFrame(Math.max(0, frame - 1)))}>Убрать кадр</button>
        </>
      )}
      {pieces[piece].on === "neck" && (
        <button className="tab" aria-pressed={frame === m.LYING} onClick={() => (pieces[piece].lying || change(m.setLying(thing, at, piece, true)), setFrame(m.LYING))}>
          Лёжа
        </button>
      )}
    </div>
  )

  return (
    <div className={wide ? "editor wide" : "editor"}>
      <div className="board" style={wide ? { width: COLS * size + 136 } : undefined}>
        <div className="easel">
          {desk ? (
            <p className="hint">У своей клавиатуры меняются только цвета: клавиши остаются на своих местах.</p>
          ) : pieces[piece] ? (
            <Canvas thing={thing} place={at} look={look} piece={piece} frame={frame} light={light} size={size} onStroke={stroke} />
          ) : (
            <div>
              <p className="hint">Здесь пока ничего нет.</p>
              <button className="below" onClick={() => (change(m.addPiece(thing, at, "head")), setPiece(0))}>
                + Кусок
              </button>
            </div>
          )}
          <div className="beside">
            <Stage thing={thing} look={looks[look].id} move={move} fill={amount} pose={pose} light={light} coat={coat} small={size < 13} />
            {!desk && pieces[piece] && (
              <div className="tools" role="toolbar" aria-label="Инструменты">
                {(Object.keys(TOOLS) as Tool[]).map((id) => (
                  <button key={id} className="tab" aria-pressed={tool === id} aria-keyshortcuts={letterOf(id)} onClick={() => setTool(id)}>
                    {TOOLS[id]}
                    <kbd aria-hidden>{letterOf(id)}</kbd>
                  </button>
                ))}
                {several && (
                  <button className="tab" aria-pressed={allFrames} title="Сдвиг двигает рисунок сразу во всех кадрах" onClick={() => setAllFrames(!allFrames)}>
                    Все кадры
                  </button>
                )}
                <button className="tab" aria-pressed={mirror} onClick={() => setMirror(!mirror)}>
                  Зеркально
                </button>
              </div>
            )}
            <div className="steps">
              <button aria-label="Отменить" title="Отменить: Cmd+Z или Ctrl+Z" disabled={!history.past.length} onClick={() => travel(m.undo)}>
                <Arrow />
              </button>
              <button aria-label="Повторить" title="Повторить: то же с Shift" disabled={!history.future.length} onClick={() => travel(m.redo)}>
                <Arrow forth />
              </button>
            </div>
          </div>
        </div>
        {several && strip}
        <section>
          <div className="title">
            <h2>Цвета</h2>
            <span className="hint">слева для чёрного котика, справа для белого</span>
          </div>
          <div className="tabs" role="radiogroup" aria-label="Цвет">
            {Object.entries(colors).map(([id, [dark, pale]]) => (
              <button key={id} role="radio" aria-checked={letter === id} aria-label={DESK_COLORS[id] ?? `Цвет ${id}: ${dark} и ${pale}`} title={DESK_COLORS[id]} className="ink" style={{ background: `linear-gradient(90deg, ${dark} 50%, ${pale} 50%)` }} onClick={() => setLetter(id)} />
            ))}
            {!desk && (
              <button
                disabled={Object.keys(thing.colors).length >= m.MOST.colors}
                onClick={() => {
                  const added = m.addColor(thing, letter ? colors[letter] : ["#ffffff", "#ffffff"])
                  if (added) (change(added[0]), setLetter(added[1]))
                }}
              >
                + Цвет
              </button>
            )}
          </div>
          {letter && (
            <div className="tabs">
              {DESK_COLORS[letter] && desk && <span className="hint">{DESK_COLORS[letter]}</span>}
              {([0, 1] as const).map((side) => {
                const value = colors[letter][side]
                const pair = (color: string): [string, string] => (side ? [colors[letter][0], color] : [color, colors[letter][1]])
                return <Shade key={side} label={side ? "Цвет для белого котика" : "Цвет для чёрного котика"} value={value} onChange={(color) => pick(pair(color))} />
              })}
              {looks.length > 1 && (
                <label>
                  <input type="checkbox" checked={oneLook} onChange={() => setOneLook(!oneLook)} />
                  Только для вида «{looks[look].name}»
                </label>
              )}
              {!desk && Object.keys(colors).length > 1 && <button onClick={() => change(m.dropColor(thing, letter))}>Убрать цвет{painted > 0 && ` и ${painted} ${CELLS[plural.select(painted)]}`}</button>}
            </div>
          )}
        </section>
        <div className="tabs">
          <span className="hint">Котик</span>
          <select aria-label="Что делает котик" value={pose} onChange={(e) => setPose(e.target.value as Pose)}>
            {Object.entries(POSES).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
          <select aria-label="Какой котик" value={color} onChange={(e) => setColor(e.target.value as Color)}>
            {Object.entries(COLORS).map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>
          {looks[look].by === "fill" && !move && <input type="range" aria-label="Насколько полная" min={0} max={1} step={0.01} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />}
        </div>
      </div>

      <div className="rest">
        <label className="column">
          Название
          <Name label="Название вещи" value={thing.name} onChange={(name) => change({ ...thing, name })} />
        </label>
        {children}
        <details open={more}>
          <summary onClick={(e) => (e.preventDefault(), setMore(!more))}>{desk ? "Виды" : "Виды, движения, кадры и куски"}</summary>
          <div className="more">
            <section>
              <h2>Виды</h2>
              <div className="tabs" role="tablist" aria-label="Виды">
                {looks.map((look, index) => tab({ kind: "looks", index }, look.name))}
                <button
                  disabled={looks.length >= m.MOST.looks}
                  onClick={() => {
                    change(m.addLook(thing, look))
                    go({ kind: "looks", index: looks.length })
                  }}
                >
                  + Вид
                </button>
              </div>
              {!desk && (looks.length > 1 || thing.moves.length > 0) && (
                <div className="tabs" role="tablist" aria-label="Переходы">
                  {thing.moves.map((move, index) => tab({ kind: "moves", index }, titleOf(move)))}
                </div>
              )}
              {!desk && (
                <div className="tabs">
                  {adding ? (
                    <select
                      autoFocus
                      aria-label="Какое движение"
                      defaultValue=""
                      onBlur={() => setAdding(false)}
                      onChange={(e) => {
                        const between = free[Number(e.target.value)]
                        change(m.addMove(thing, between))
                        go({ kind: "moves", index: thing.moves.length })
                        setAdding(false)
                      }}
                    >
                      <option value="" disabled>
                        Что показать?
                      </option>
                      {free.map(([from, to], i) => (
                        <option key={`${from} ${to}`} value={i}>
                          Переход: {nameOf(from)} → {nameOf(to)}
                        </option>
                      ))}
                      <option value={-1}>Движение, которое запускает триггер</option>
                    </select>
                  ) : (
                    <button disabled={thing.moves.length >= m.MOST.moves} onClick={() => setAdding(true)}>
                      + Переход или движение
                    </button>
                  )}
                </div>
              )}
            </section>
            {!several && strip}
            {!desk && (
              <section>
                <h2>Куски рисунка</h2>
                <p className="hint">Каждый держится за свою часть котика и двигается вместе с ней.</p>
                <div className="tabs">
                  {pieces.map(({ on }, i) => (
                    <button key={i} className="tab" aria-pressed={i === piece} onClick={() => setPiece(i)}>
                      {i + 1}. {HOOKS[on]}
                    </button>
                  ))}
                  <button disabled={pieces.length >= m.MOST.pieces} onClick={() => (change(m.addPiece(thing, at, "head")), setPiece(pieces.length))}>
                    + Кусок
                  </button>
                </div>
                {pieces[piece] && (
                  <div className="tabs">
                    <select aria-label="За что держится" value={pieces[piece].on} onChange={(e) => change(m.hangPiece(thing, at, piece, e.target.value as Hook))}>
                      {Object.entries(HOOKS).map(([id, title]) => (
                        <option key={id} value={id}>
                          {title}
                        </option>
                      ))}
                    </select>
                    <label>
                      <input type="checkbox" checked={!!pieces[piece].behind} onChange={(e) => change(m.putBehind(thing, at, piece, e.target.checked))} />
                      За котиком
                    </label>
                    {pieces[piece].lying && <button onClick={() => change(m.setLying(thing, at, piece, false))}>Лёжа как сидя</button>}
                    <button onClick={() => change(m.dropPiece(thing, at, piece))}>Убрать кусок</button>
                  </div>
                )}
              </section>
            )}
            <section>
              <h2>{move ? "Движение" : "Вид"}</h2>
              {move ? (
                <p className="hint">{move.from ? "Проигрывается сам, когда вид меняется." : `Запускает триггер: cat.thing(…):play("${move.id}")`}</p>
              ) : (
                <>
                  <Name label="Название вида" value={looks[at.index].name} onChange={(name) => change(m.renameLook(thing, at.index, name))} />
                  <p className="hint">В триггере: cat.thing(…):look("{looks[at.index].id}")</p>
                  {!desk && (
                    <label className="line">
                      <input type="checkbox" checked={looks[at.index].by === "fill"} onChange={(e) => change(m.fillUp(thing, at.index, e.target.checked))} />
                      Кадры показывают, сколько заполнено: первый пустой, последний полный
                    </label>
                  )}
                </>
              )}
              {(move || looks.length > 1) && (
                <button className="below" onClick={() => (change(move ? m.dropMove(thing, at.index) : m.dropLook(thing, at.index)), go({ kind: "looks", index: 0 }))}>
                  {move ? "Удалить движение" : "Удалить вид"}
                </button>
              )}
            </section>
          </div>
        </details>
        {!desk && (
          <section>
            <h2>Что занимает</h2>
            <div className="events">
              {(Object.keys(TAKES) as Part[]).map((part) => (
                <label key={part}>
                  <input type="checkbox" checked={thing.parts.includes(part)} onChange={() => (change(m.togglePart(thing, part)), auto.current.delete(part))} />
                  {TAKES[part]}
                </label>
              ))}
            </div>
            <p className="hint">Две вещи на одну часть котик не надевает.</p>
          </section>
        )}
        <div className="tabs">
          <button disabled={canon(thing) === canon(opened)} onClick={() => travel((history) => m.did(history, opened))}>
            Вернуть как было
          </button>
          {end}
        </div>
      </div>
    </div>
  )
}

const Arrow = ({ forth }: { forth?: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" transform={forth ? "scale(-1 1)" : undefined} aria-hidden>
    <path d="M5.5 3 2.5 6l3 3M2.5 6h7a4 4 0 0 1 0 8H6" />
  </svg>
)

/** A colour by the system's own window or by its number. */
function Shade({ label, value, onChange }: { label: string; value: string; onChange: (color: string) => void }) {
  const [typed, setTyped] = useState(value)
  useEffect(() => setTyped(value), [value])
  return (
    <span className="shade">
      <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />
      <input
        type="text"
        aria-label={`${label}, номер`}
        spellCheck={false}
        maxLength={7}
        value={typed}
        onChange={(e) => {
          setTyped(e.target.value)
          if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange(e.target.value.toLowerCase())
        }}
        onBlur={() => setTyped(value)}
      />
    </span>
  )
}
