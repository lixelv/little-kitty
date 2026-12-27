import { animations, CORN, FILES, GLASSES, NOTES, render, STACKS, STEP } from "./all.mjs"
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const LISTS = {
  file: ["Файл", FILES], stack: ["Стопка", STACKS], note: ["Заметка", NOTES], corn: ["Попкорн", CORN],
  glasses: ["Очки", GLASSES.slice(0, 3)], kind: ["Что в лапках", [{ title: "Файл", id: "file" }, { title: "Стопка", id: "stack" }, { title: "Заметка", id: "note" }]],
}
const NEEDS = { file: ["file"], stack: ["stack", "file"], note: ["note"], item: ["kind", "file", "stack", "note"], corn: ["corn", "glasses"] }
let light = matchMedia("(prefers-color-scheme: light)").matches
const chosen = {}
const main = document.querySelector("#main"), out = document.querySelector("#out")
const seen = new Set()
const tell = () => {
  const lines = animations.filter((a) => chosen[a.id]?.size).map((a) => `${a.title}: ` + [...chosen[a.id]].sort().map((n) => { const pick = a.pick; const s = NEEDS[a.sprites].filter((k) => pick[k] !== undefined).map((k) => LISTS[k][1].find((x, i) => (k === "kind" ? x.id : i) === pick[k])?.title.toLowerCase()); return `${n + 1} «${a.variants[n].title}»${s.length ? ` (${s.join(", ")})` : ""}` }).join(", "))
  out.textContent = lines.length ? lines.join("; ") : "Нажимай на то, что нравится: выбор соберётся здесь."
  return lines.join("\n")
}
const theme = el("button", { className: "chip" })
const paint = () => { document.documentElement.className = light ? "" : "dark"; theme.textContent = light ? "Показать чёрного" : "Показать белого" }
theme.onclick = () => { light = !light; paint(); for (const a of animations) a.cards.forEach((c) => (c.frames = null)) }
main.append(el("h1", { textContent: "Что оставить" }), el("p", { textContent: "По умолчанию у каждого варианта свой спрайт. Кнопками можно поставить один на все четыре." }), el("p", {}, theme))
theme.style.marginTop = "10px"
paint()
for (const a of animations) {
  a.pick = {}
  chosen[a.id] = new Set()
  a.event = el("p", { className: "event" })
  const sprites = el("div", { className: "sprites" })
  for (const key of NEEDS[a.sprites]) {
    const box = el("div", {}, el("span", { textContent: LISTS[key][0] }))
    const chips = [{ title: "разные" }, ...LISTS[key][1]].map((x, i) => {
      const value = i === 0 ? undefined : key === "kind" ? x.id : i - 1
      const chip = el("button", { className: "chip", textContent: x.title })
      chip.setAttribute("aria-pressed", i === 0)
      chip.onclick = () => { a.pick[key] = value; for (const c of chips) c.setAttribute("aria-pressed", c === chip); a.cards.forEach((c) => (c.frames = null)); tell() }
      return chip
    })
    box.append(...chips)
    sprites.append(box)
  }
  const row = el("div", { className: a.wide ? "row wide" : "row" })
  a.cards = a.variants.map((v, n) => {
    const canvas = el("canvas", { width: a.stage[2] - a.stage[0] + 1, height: a.stage[3] - a.stage[1] + 1 })
    const card = el("button", { className: "card" }, canvas, el("b", { textContent: `${n + 1}. ${v.title}` }), el("span", { textContent: v.note }))
    card.setAttribute("aria-pressed", false)
    card.onclick = () => { const set = chosen[a.id]; set.has(n) ? set.delete(n) : set.add(n); card.setAttribute("aria-pressed", set.has(n)); tell() }
    row.append(card)
    return { n, ctx: canvas.getContext("2d"), canvas, frames: null, drawn: null }
  })
  const section = el("section", {}, el("h2", { textContent: a.title }), a.event, sprites, row)
  a.section = section
  main.append(section)
  new IntersectionObserver(([e]) => (e.isIntersecting ? seen.add(a) : seen.delete(a)), { rootMargin: "100px" }).observe(section)
}
tell()
document.querySelector("#copy").onclick = async (e) => { await navigator.clipboard.writeText(tell() || "Ничего не выбрано"); e.target.textContent = "Скопировано"; setTimeout(() => (e.target.textContent = "Скопировать выбор"), 1500) }
const DEFAULT = (n) => ({ file: n, stack: n, note: n, corn: n })
const start = performance.now()
function frame() {
  for (const a of seen) {
    const t = (performance.now() - start) % a.length
    const i = Math.floor(t / STEP)
    const said = a.events.findLast(([at]) => t >= at)[1]
    if (a.event.textContent !== said) a.event.textContent = said
    for (const c of a.cards) {
      c.frames ??= render(a, c.n, { ...DEFAULT(c.n), ...Object.fromEntries(Object.entries(a.pick).filter(([, v]) => v !== undefined)) }, light)
      const now = c.frames[i]
      if (c.drawn === now) continue
      c.drawn = now
      c.ctx.clearRect(0, 0, c.canvas.width, c.canvas.height)
      for (const [x, y, colour] of now) { c.ctx.fillStyle = colour; c.ctx.fillRect(x, y, 1, 1) }
    }
  }
  requestAnimationFrame(frame)
}
frame()
