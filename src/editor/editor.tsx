import { useEffect, useRef, useState, type ReactNode } from "react"

import { COLORS, skinOf, type Color } from "../cat/coats"
import { COLS, ROWS } from "../cat/grid"
import type { Hook, OwnThing } from "../cat/own"
import { POSES, type Pose } from "../cat/poses"
import { isOwn } from "../rules"
import { t } from "../texts"
import { Canvas } from "./canvas"
import * as m from "./model"
import { canon, type Session } from "./session"
import { Stage } from "./stage"
import "./editor.css"

const TOOLS = ["pencil", "eraser", "bucket", "picker", "hand"] as const
type Tool = (typeof TOOLS)[number]
/** By their places on the keyboard: the layout may be another one. */
const TOOL_KEYS: Record<string, Tool> = { KeyB: "pencil", KeyE: "eraser", KeyG: "bucket", KeyI: "picker", KeyV: "hand" }
const letterOf = (tool: Tool) => Object.keys(TOOL_KEYS).find((key) => TOOL_KEYS[key] === tool)!.slice(3)
/** There a step back is one of the text, */
const TYPED = "input:not([type=checkbox], [type=radio], [type=color], [type=range]), textarea"
/** and there letters and arrows choose. */
const CHOSEN = "select, [type=range]"
/** The rest of a stroke may still come. Whatever comes while it saves goes after that. */
const SAVE_MS = 50

/** As large as the window lets the cells be with the tools and the colours still in it, and whether the rest goes beside them. */
function room(taken: number) {
  const { clientWidth: width } = document.documentElement
  const height = document.documentElement.clientHeight - taken
  const wide = width >= 860
  // The tools are 124 wide and 12 away; around it all are 40 points, and over and under the cells 230.
  const across = width - 40 - 136 - (wide ? 370 : 0)
  return { wide, size: Math.max(10, Math.min(20, Math.floor(Math.min(across / COLS, (height - 230) / ROWS)))) }
}
function useRoom(taken: number) {
  const [now, setNow] = useState(() => room(taken))
  useEffect(() => {
    const fit = () => setNow(room(taken))
    fit()
    addEventListener("resize", fit)
    return () => removeEventListener("resize", fit)
  }, [taken])
  return now
}

/** Counts as it is typed. Whoever leaves it empty gets back what was there. */
function Name({ value, label, fixed, onChange }: { value: string; label: string; fixed?: boolean; onChange: (name: string) => void }) {
  const [typed, setTyped] = useState(value)
  const before = useRef(value)
  const type = (text: string) => {
    setTyped(text)
    const name = m.named(text)
    if (name && name !== value) onChange(name)
  }
  // Not while there is only a space more.
  useEffect(() => setTyped((typed) => (m.named(typed) === value ? typed : value)), [value])
  return <input type="text" aria-label={label} readOnly={fixed} maxLength={m.MOST.name} value={typed} onFocus={() => (before.current = value)} onChange={(e) => type(e.target.value)} onBlur={() => type(m.named(typed) ?? before.current)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
}

/** The place of the keyboard among the pieces. */
const DESK = -1

/** As useState, but it is found again after the way to the triggers and back. */
function useWork<T>(session: Session, name: string, first: () => T) {
  const [value, set] = useState<T>(() => (name in session.work ? (session.work[name] as T) : first()))
  session.work[name] = value
  return [value, set] as const
}

interface Props {
  /** It saves what is made here. */
  session: Session
  /** As it is kept. */
  thing: OwnThing
  system: boolean
  /** What goes under the name, */
  children: ReactNode
  /** and more buttons for the end. */
  end: ReactNode
}

export function Editor({ session, thing: kept, system, children, end }: Props) {
  const [history, setHistory] = useWork(session, "history", () => m.begin(session.now))
  /** The same, for what happens faster than it is drawn. */
  const newest = useRef(history)
  const put = (next: m.History) => {
    newest.current = next
    session.now = next.now
    setHistory(next)
  }
  /** What the last step was: more of the same goes into it. */
  const step = useRef("")
  const [place, setPlace] = useWork<m.Place>(session, "place", () => ({ kind: "looks", index: 0 }))
  const [pieceNo, setPiece] = useWork(session, "piece", () => 0)
  const [frameNo, setFrame] = useWork<m.FrameNo>(session, "frame", () => 0)
  const [letterWas, setLetter] = useWork<string | null>(session, "letter", () => null)
  const [tool, setTool] = useWork<Tool>(session, "tool", () => "pencil")
  const [mirror, setMirror] = useWork(session, "mirror", () => false)
  const [color, setColor] = useWork<Color>(session, "color", () => "system")
  const [pose, setPose] = useWork<Pose>(session, "pose", () => "sits")
  const [amount, setAmount] = useState(1)
  /** What is being added: it asks where to. */
  const [adding, setAdding] = useState<"move" | "piece" | null>(null)
  const [saved, setSaved] = useState(true)
  const [allFrames, setAllFrames] = useState(false)

  const thing = history.now
  // One step back what was chosen may be gone.
  const at: m.Place = thing[place.kind][place.index] ? place : { kind: "looks", index: 0 }
  const pieces = m.piecesOf(thing, at)
  const piece = Math.max(0, Math.min(pieceNo, pieces.length - 1))
  const frames = m.framesOf(pieces)
  const frame = frameNo === m.LYING ? (pieces[piece]?.lying ? m.LYING : 0) : Math.min(frameNo, frames - 1)
  /** There is no picture, only the colours of the keyboard. */
  const flat = m.isFlat(thing)
  const desk = m.hasDesk(thing)
  /** The colours of the keyboard are worked on, and not a piece. */
  const onDesk = desk && (pieceNo === DESK || !pieces.length)
  const picture = onDesk ? undefined : pieces[piece]
  /** There is something to choose from: it stands over the canvas. */
  const chooser = desk || pieces.length > 1
  const { wide, size } = useRoom(chooser ? 36 : 0)
  /** One of the app's keeps its names. */
  const theirs = session.id !== null && !isOwn(session.id)
  const look = at.kind === "looks" ? at.index : Math.max(0, thing.looks.findIndex(({ id }) => id === thing.moves[at.index].to))
  const move = at.kind === "moves" ? thing.moves[at.index] : null
  const colors = m.colorsAt(thing, look)
  /** Those of the keyboard and those of the picture are never offered together. */
  const inks = Object.entries(colors).filter(([id]) => (m.isDeskColor(thing, id) ? onDesk || m.cellsOf(thing, id) > 0 : !onDesk))
  const letter = inks.some(([id]) => id === letterWas) ? letterWas : (inks[0]?.[0] ?? null)
  const { light, coat } = skinOf(color, system)
  /** Looks, movements, frames and pieces: out of the way until there are any. */
  const uses = m.usesMore(thing)
  const [more, setMore] = useState(uses)
  useEffect(() => void (uses && setMore(true)), [uses])

  /* It keeps itself: soon after a change, and at once when the page goes. */
  useEffect(() => {
    let there = true
    const timer = setTimeout(() => void session.flush().then((over) => there && setSaved(over && session.id !== null)), SAVE_MS)
    return () => {
      there = false
      clearTimeout(timer)
    }
  }, [session, thing])
  useEffect(() => () => void session.flush(), [session])
  // Somebody else has changed the file.
  useEffect(() => {
    if (!session.heard(kept)) return
    step.current = ""
    put(m.did(newest.current, kept))
  }, [kept])

  const change = (made: OwnThing, what = "") => {
    const before = newest.current.now
    if (made === before) return
    put(m.did(newest.current, m.letGo(before, made), what !== "" && what === step.current))
    step.current = what
  }
  const travel = (to: (history: m.History) => m.History) => {
    step.current = ""
    put(to(newest.current))
  }
  const go = (to: m.Place) => {
    setPlace(to)
    setFrame(0)
    if (to.kind !== at.kind || to.index !== at.index) setPiece(onDesk ? DESK : 0)
  }

  const root = useRef<HTMLDivElement>(null)
  /** While config.json is broken nothing here can be changed. */
  const isOff = () => !!root.current?.closest(":disabled")
  const grabbed = useRef<m.Cell>([0, 0])
  /** One stroke is one step back. */
  const strokes = useRef(0)
  /** The piece that the eraser came upon first: until the stroke ends it wipes only that one. */
  const wiped = useRef<number | null>(null)
  const several = frames > 1 || pieces.some(({ lying }) => lying)
  const shiftOf = several && allFrames ? null : frame
  /** The piece that the stroke began on. */
  const held = useRef(0)
  const stroke = (cells: m.Cell[], began: boolean, wipes: boolean) => {
    if (!picture || isOff()) return
    let now = newest.current.now
    const end = cells.at(-1)!
    if (began) strokes.current++
    const what = `stroke ${strokes.current}`
    const under = (cell: m.Cell) => m.pieceUnder(now, at, piece, frame, cell)
    /** On both sides, if it is to be so: the other ear has a piece of its own. */
    const sides = (to: number, paint: (now: OwnThing, to: number, cells: m.Cell[]) => OwnThing) => {
      const one = paint(now, to, cells)
      const across = cells.map(m.mirrored)
      return mirror ? paint(one, m.pieceAt(one, at, to, across.at(-1)!), across) : one
    }
    if (wipes || tool === "eraser") {
      if (began) wiped.current = null
      wiped.current ??= cells.map(under).find((found) => found !== null) ?? null
      if (wiped.current === null) return
      setPiece(wiped.current)
      return change(sides(wiped.current, (now, to, cells) => m.paint(now, at, to, frame, cells, null)), what)
    }
    if (began) {
      held.current = tool === "hand" ? (under(end) ?? piece) : m.letterAt(now, at, piece, frame, end) ? piece : m.pieceAt(now, at, piece, end)
      if (tool !== "picker") setPiece(held.current)
    }
    if (tool === "picker") {
      const found = under(end)
      if (found === null) return
      setPiece(found)
      setLetter(m.letterAt(now, at, found, frame, end))
    } else if (tool === "hand") {
      const [dx, dy] = began ? [0, 0] : [end[0] - grabbed.current[0], end[1] - grabbed.current[1]]
      grabbed.current = end
      if (dx || dy) change(m.shift(now, at, held.current, shiftOf, dx, dy), what)
    } else {
      let ink = letter
      // There is no colour yet, or none is left: it paints all the same.
      if (!ink) {
        const added = m.addColor(now, ["#f5d90a", "#f5d90a"])
        if (!added) return
        ;[now, ink] = added
        setLetter(ink)
      }
      if (tool === "pencil") change(sides(held.current, (now, to, cells) => m.paint(now, at, to, frame, cells, ink)), what)
      else if (began) change(sides(held.current, (now, to, [cell]) => m.fill(now, at, to, frame, cell, ink)), what)
    }
  }

  const keys = (e: KeyboardEvent) => {
    if (e.defaultPrevented || isOff() || (e.target as Element).closest(TYPED)) return
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !(e.target as Element).closest(CHOSEN)
    if ((e.metaKey || e.ctrlKey) && e.code === "KeyZ") {
      e.preventDefault()
      travel(e.shiftKey ? m.redo : m.undo)
    } else if (plain && e.shiftKey && e.key.startsWith("Arrow") && picture) {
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
  const titleOf = ({ from, to, id }: OwnThing["moves"][number]) => (from ? `${nameOf(from)} → ${nameOf(to)}` : t.editor.moveNo(id.split("-").at(-1)))
  const tab = (to: m.Place, title: string): ReactNode => (
    <button key={`${to.kind}${to.index}`} role="tab" aria-selected={at.kind === to.kind && at.index === to.index} className="tab" onClick={() => go(to)}>
      {title}
    </button>
  )
  const looks = thing.looks
  session.look = looks[look].id
  /** Frames and these come out of the fold when there is something to choose. */
  const tabs = (
    <>
      <div className="tabs" role="tablist" aria-label={t.editor.looks}>
        {looks.map((look, index) => tab({ kind: "looks", index }, look.name))}
      </div>
      {thing.moves.length > 0 && (
        <div className="tabs" role="tablist" aria-label={t.editor.moves}>
          {thing.moves.map((move, index) => tab({ kind: "moves", index }, titleOf(move)))}
        </div>
      )}
    </>
  )
  const chooses = looks.length + thing.moves.length > 1
  const free = looks.flatMap((a) => looks.flatMap((b) => (a.id !== b.id && !thing.moves.some(({ from, to }) => from === a.id && to === b.id) ? [[a.id, b.id] as const] : [])))
  const ownColor = letter !== null && m.hasOwnColor(thing, letter, look)
  const pick = (pair: readonly [string, string]) => letter && change(m.setColor(thing, letter, pair, ownColor ? look : null), `color ${letter} ${ownColor ? look : ""}`)

  const addPiece =
    adding === "piece" ? (
      <select
        autoFocus
        aria-label={t.own.where}
        defaultValue=""
        onBlur={() => setAdding(null)}
        onChange={(e) => {
          change(m.addPiece(thing, at, e.target.value as Hook))
          setPiece(pieces.length)
          setAdding(null)
        }}
      >
        <option value="" disabled>
          {t.own.where}
        </option>
        {Object.entries(t.editor.hooks).map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
    ) : (
      <button disabled={pieces.length >= m.MOST.pieces} onClick={() => setAdding("piece")}>
        {t.editor.addPiece}
      </button>
    )
  const pieceTabs = (
    <div className="tabs" role="group" aria-label={t.editor.pieces}>
      {desk && (
        <button className="tab" aria-pressed={onDesk} onClick={() => setPiece(DESK)}>
          {t.parts.desk}
        </button>
      )}
      {pieces.map(({ on }, i) => (
        <button key={i} className="tab" aria-pressed={!onDesk && i === piece} onClick={() => setPiece(i)}>
          {i + 1}. {t.editor.hooks[on]}
        </button>
      ))}
      {addPiece}
    </div>
  )

  const painted = letter ? m.cellsOf(thing, letter) : 0
  const strip = picture && (
    <div className="tabs" role="group" aria-label={t.editor.frames}>
      <span className="hint">{t.editor.frames}</span>
      {Array.from({ length: frames }, (_, i) => (
        <button key={i} className="tab" aria-pressed={frame === i} onClick={() => setFrame(i)}>
          {i + 1}
        </button>
      ))}
      <button disabled={frames >= m.MOST.frames || frame === m.LYING} onClick={() => (change(m.addFrame(thing, at, frame)), setFrame(frame + 1))}>
        {t.editor.addFrame}
      </button>
      {frames > 1 && frame !== m.LYING && (
        <>
          <button aria-label={t.editor.earlier} disabled={frame === 0} onClick={() => (change(m.moveFrame(thing, at, frame, frame - 1)), setFrame(frame - 1))}>
            ←
          </button>
          <button aria-label={t.editor.later} disabled={frame === frames - 1} onClick={() => (change(m.moveFrame(thing, at, frame, frame + 1)), setFrame(frame + 1))}>
            →
          </button>
          <button className="drop" onClick={() => (change(m.dropFrame(thing, at, frame)), setFrame(Math.max(0, frame - 1)))}>{t.editor.dropFrame}</button>
        </>
      )}
      {(picture.on === "neck" || picture.lying) && (
        <button className="tab" aria-pressed={frame === m.LYING} onClick={() => (picture.lying || change(m.setLying(thing, at, piece, true)), setFrame(m.LYING))}>
          {t.editor.lying}
        </button>
      )}
    </div>
  )

  return (
    <div ref={root} className={wide ? "editor wide" : "editor"}>
      <div className="board" style={wide ? { width: COLS * size + 136 } : undefined}>
        {chooser && pieceTabs}
        <div className="easel">
          {onDesk ? (
            <p className="hint grow">{t.editor.deskHint}</p>
          ) : picture ? (
            <Canvas thing={thing} place={at} look={look} piece={piece} frame={frame} light={light} size={size} onStroke={stroke} />
          ) : (
            <div className="grow">
              <p className="hint">{t.editor.empty}</p>
              <div className="below">{addPiece}</div>
            </div>
          )}
          <div className="beside">
            <Stage thing={thing} look={looks[look].id} move={move} fill={amount} pose={pose} light={light} coat={coat} small={size < 13} />
            {picture && (
              <div className="tools" role="toolbar" aria-label={t.editor.toolbar}>
                {TOOLS.map((id) => (
                  <button key={id} className="tab" aria-pressed={tool === id} aria-keyshortcuts={letterOf(id)} onClick={() => setTool(id)}>
                    {t.editor.tools[id]}
                    <kbd aria-hidden>{letterOf(id)}</kbd>
                  </button>
                ))}
                {several && (
                  <button className="tab" aria-pressed={allFrames} title={t.editor.allFramesHint} onClick={() => setAllFrames(!allFrames)}>
                    {t.editor.allFrames}
                  </button>
                )}
                <button className="tab" aria-pressed={mirror} onClick={() => setMirror(!mirror)}>
                  {t.editor.mirror}
                </button>
              </div>
            )}
            <div className="steps">
              <button aria-label={t.editor.undo} title={t.editor.undoKeys} disabled={!history.past.length} onClick={() => travel(m.undo)}>
                <Arrow />
              </button>
              <button aria-label={t.editor.redo} title={t.editor.redoKeys} disabled={!history.future.length} onClick={() => travel(m.redo)}>
                <Arrow forth />
              </button>
            </div>
          </div>
        </div>
        {chooses && <div className="choice-of">{tabs}</div>}
        {several && strip}
        <section>
          <div className="title">
            <h2>{t.editor.colors}</h2>
            <span className="hint">{t.editor.colorsHint}</span>
          </div>
          <div className="tabs" role="radiogroup" aria-label={t.editor.color}>
            {inks.map(([id, [dark, pale]]) => (
              <button key={id} role="radio" aria-checked={letter === id} aria-label={(m.isDeskColor(thing, id) && t.editor.deskColors[id]) || t.editor.colorOf(id, dark, pale)} title={m.isDeskColor(thing, id) ? t.editor.deskColors[id] : undefined} className="ink" style={{ background: `linear-gradient(90deg, ${dark} 50%, ${pale} 50%)` }} onClick={() => setLetter(id)} />
            ))}
            {!onDesk && (
              <button
                disabled={Object.keys(thing.colors).length >= m.MOST.colors}
                onClick={() => {
                  const added = m.addColor(thing, letter ? colors[letter] : ["#ffffff", "#ffffff"])
                  if (added) (change(added[0]), setLetter(added[1]))
                }}
              >
                {t.editor.addColor}
              </button>
            )}
          </div>
          {letter && (
            <div className="tabs">
              {m.isDeskColor(thing, letter) && <span className="hint">{t.editor.deskColors[letter]}</span>}
              {([0, 1] as const).map((side) => {
                const value = colors[letter][side]
                const pair = (color: string): [string, string] => (side ? [colors[letter][0], color] : [color, colors[letter][1]])
                return <Shade key={side} label={side ? t.editor.forWhite : t.editor.forBlack} value={value} onChange={(color) => pick(pair(color))} />
              })}
              {looks.length > 1 && (
                <label>
                  <input type="checkbox" checked={ownColor} onChange={() => change(ownColor ? m.shareColor(thing, letter, look) : m.setColor(thing, letter, colors[letter], look))} />
                  {t.editor.onlyLook(looks[look].name)}
                </label>
              )}
              {!m.isDeskColor(thing, letter) && inks.length > 1 && <button className="drop" onClick={() => change(m.dropColor(thing, letter))}>{t.editor.dropColor(painted)}</button>}
            </div>
          )}
        </section>
        <div className="tabs">
          <span className="hint">{t.editor.cat}</span>
          <select aria-label={t.editor.pose} value={pose} onChange={(e) => setPose(e.target.value as Pose)}>
            {POSES.map((id) => (
              <option key={id} value={id}>
                {t.poses[id]}
              </option>
            ))}
          </select>
          <select aria-label={t.editor.coat} value={color} onChange={(e) => setColor(e.target.value as Color)}>
            {COLORS.map((id) => (
              <option key={id} value={id}>
                {t.colors[id]}
              </option>
            ))}
          </select>
          {looks[look].by === "fill" && !move && <input type="range" aria-label={t.editor.fill} min={0} max={1} step={0.01} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />}
        </div>
      </div>

      <div className="rest">
        <label className="column">
          <span className="title">
            {t.editor.name}
            <span className={saved && session.id !== null ? "hint kept" : "hint kept off"} role="status">
              {t.editor.saved}
            </span>
          </span>
          <Name label={t.editor.thingName} value={thing.name} fixed={theirs} onChange={(name) => change({ ...thing, name }, "name")} />
        </label>
        {children}
        <details open={more}>
          <summary onClick={(e) => (e.preventDefault(), setMore(!more))}>{flat ? t.editor.looks : t.editor.more}</summary>
          <div className="more">
            <section>
              <h2>{t.editor.looks}</h2>
              {!chooses && tabs}
              <div className="tabs">
                <button
                  disabled={looks.length >= m.MOST.looks}
                  onClick={() => {
                    change(m.addLook(thing, look))
                    go({ kind: "looks", index: looks.length })
                  }}
                >
                  {t.editor.addLook}
                </button>
                {!flat &&
                  (adding === "move" ? (
                    <select
                      autoFocus
                      aria-label={t.editor.whichMove}
                      defaultValue=""
                      onBlur={() => setAdding(null)}
                      onChange={(e) => {
                        const between = free[Number(e.target.value)]
                        change(m.addMove(thing, between))
                        go({ kind: "moves", index: thing.moves.length })
                        setAdding(null)
                      }}
                    >
                      <option value="" disabled>
                        {t.editor.show}
                      </option>
                      {free.map(([from, to], i) => (
                        <option key={`${from} ${to}`} value={i}>
                          {t.editor.between(nameOf(from), nameOf(to))}
                        </option>
                      ))}
                      <option value={-1}>{t.editor.ownMove}</option>
                    </select>
                  ) : (
                    <button disabled={thing.moves.length >= m.MOST.moves} onClick={() => setAdding("move")}>
                      {t.editor.addMove}
                    </button>
                  ))}
              </div>
            </section>
            {!several && strip}
            {picture && (
              <section>
                <h2>{t.editor.pieces}</h2>
                <p className="hint">{t.editor.piecesHint}</p>
                {!chooser && pieceTabs}
                <div className="tabs">
                  <select aria-label={t.editor.holds} value={picture.on} onChange={(e) => change(m.hangPiece(thing, at, piece, e.target.value as Hook))}>
                    {Object.entries(t.editor.hooks).map(([id, title]) => (
                      <option key={id} value={id}>
                        {title}
                      </option>
                    ))}
                  </select>
                  <label>
                    <input type="checkbox" checked={!!picture.behind} onChange={(e) => change(m.putBehind(thing, at, piece, e.target.checked))} />
                    {t.editor.behind}
                  </label>
                  {picture.lying && <button className="drop" onClick={() => change(m.setLying(thing, at, piece, false))}>{t.editor.sameLying}</button>}
                  <button className="drop" onClick={() => change(m.dropPiece(thing, at, piece))}>{t.editor.dropPiece}</button>
                </div>
              </section>
            )}
            <section>
              <h2>{move ? t.editor.move : t.editor.look}</h2>
              {move ? (
                <p className="hint">{move.from ? t.editor.playsItself : `${t.editor.playedBy} cat.thing(…):play("${move.id}")`}</p>
              ) : (
                <>
                  <Name label={t.editor.lookName} value={looks[at.index].name} fixed={theirs && m.isTheirs(session.id!, looks[at.index].id)} onChange={(name) => change(m.renameLook(thing, at.index, name), `look ${at.index}`)} />
                  <p className="hint">{t.editor.lookedBy} cat.thing(…):look("{looks[at.index].id}")</p>
                  {!flat && (
                    <label className="line">
                      <input type="checkbox" checked={looks[at.index].by === "fill"} onChange={(e) => change(m.fillUp(thing, at.index, e.target.checked))} />
                      {t.editor.fills}
                    </label>
                  )}
                </>
              )}
              {(move || looks.length > 1) && (
                <button className="below drop" onClick={() => (change(move ? m.dropMove(thing, at.index) : m.dropLook(thing, at.index)), go({ kind: "looks", index: 0 }))}>
                  {move ? t.editor.dropMove : t.editor.dropLook}
                </button>
              )}
            </section>
          </div>
        </details>
        <section>
          <h2>{t.editor.takes}</h2>
          <div className="events">
            {m.TAKES.map((part) => (
              <label key={part}>
                <input type="checkbox" disabled={!m.canToggle(thing, part)} checked={thing.parts.includes(part)} onChange={() => change(m.togglePart(thing, part))} />
                {t.parts[part]}
              </label>
            ))}
          </div>
          <p className="hint">{desk || m.canToggle(thing, "desk") ? t.editor.takesHint : t.editor.deskRoom}</p>
        </section>
        <div className="tabs">
          <button disabled={canon(thing) === canon(session.opened)} onClick={() => travel((history) => m.did(history, session.opened))}>
            {t.editor.asItWas}
          </button>
          {end}
        </div>
      </div>
    </div>
  )
}

const Arrow = ({ forth }: { forth?: boolean }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={forth ? "forth" : undefined} aria-hidden>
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
        aria-label={t.editor.numberOf(label)}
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
