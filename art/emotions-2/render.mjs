// Other ways to show every emotion, drawn by the app on its own cat: node render.mjs
import { writeFileSync } from "node:fs"
import path from "node:path"
import { load } from "../bundle.mjs"
const here = import.meta.dirname
const { EMOTIONS, VARIANTS, encodeGif, stickerFrames, t: texts } = await load(path.join(here, "all.ts"))
const ids = Object.keys(VARIANTS)
for (const id of ids) VARIANTS[id].forEach((way, i) => { EMOTIONS[`${id}-${i}`] = way })
const LOOKS = {
  black: { wear: [], light: false, coat: null, kind: null },
  dressed: { wear: ["santa-hat", "mittens-red", "scarf"], light: true, coat: "calico", kind: null },
  burning: { wear: ["headphones-mono"], light: false, coat: null, kind: "red" },
}
const [W, H, GAP] = [22, 31, 2]
export function sheet(names, across, look, scale, back = "#8f8f8f") {
  const all = names.map((name) => stickerFrames(LOOKS[look], name))
  const [w, h] = [across * (W + GAP) + GAP, Math.ceil(names.length / across) * (H + GAP) + GAP]
  return encodeGif(all[0].map((_, t) => {
    const out = Array(w * h).fill(back)
    all.forEach((frames, i) => frames[t].forEach((c, at) => { if (c) out[(GAP + Math.floor(i / across) * (H + GAP) + Math.floor(at / W)) * w + GAP + (i % across) * (W + GAP) + (at % W)] = c }))
    return out
  }), w, scale, 100)
}
// In a row: as it is now, then the three.
const rows = ids.flatMap((id) => [id, `${id}-0`, `${id}-1`, `${id}-2`])
for (const [i, part] of [rows.slice(0, 32), rows.slice(32)].entries()) for (const look of Object.keys(LOOKS)) writeFileSync(path.join(here, `${look}-${i + 1}.gif`), sheet(part, 8, look, 5))

// The page to choose on.
const picture = (name, look) => "data:image/gif;base64," + Buffer.from(encodeGif(stickerFrames(LOOKS[look], name), W, 6, 100)).toString("base64")
const cell = (id, n) => `<label><input type="radio" name="${id}" value="${n}">${Object.keys(LOOKS).map((look) => `<img class="${look}" src="${picture(n ? `${id}-${n - 1}` : id, look)}" alt="">`).join("")}<span>${n ? `${n}. ${VARIANTS[id][n - 1].title}` : "Now"}</span></label>`
writeFileSync(path.join(here, "choose.html"), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Stickers to choose from</title>
<style>
:root{color-scheme:light;--bg:#fff;--fg:#171717;--line:#d4d4d4;--dim:#666}
.dark{color-scheme:dark;--bg:#3a3a3a;--fg:#ededed;--line:#666;--dim:#c9c9c9}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.35 system-ui,sans-serif}
header{position:sticky;top:0;z-index:1;background:var(--bg);border-bottom:1px solid var(--line);padding:12px 16px}header>*,main{max-width:860px;margin:auto}
.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}h1{font-size:16px;margin:0 auto 0 0}
button{font:inherit;color:var(--fg);background:none;border:1px solid var(--line);border-radius:8px;padding:6px 12px;cursor:pointer}button[aria-pressed=true]{background:var(--fg);color:var(--bg)}
button:focus-visible,label:has(:focus-visible){outline:2px solid var(--fg);outline-offset:2px}
output{display:block;margin-top:8px;font-size:13px;color:var(--dim);user-select:all;overflow-wrap:anywhere}main{padding:8px 16px 40px}h2{font-size:16px;margin:20px 0 6px}
.row{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}@media(max-width:560px){.row{grid-template-columns:repeat(2,1fr)}}
label{position:relative;border:2px solid transparent;border-radius:12px;padding:8px;cursor:pointer;text-align:center;font-size:13px;color:var(--dim)}label:hover{border-color:var(--line)}label:has(:checked){border-color:var(--fg);color:var(--fg)}
input{position:absolute;opacity:0}img{display:none;width:132px;max-width:100%;margin:0 auto 6px;image-rendering:pixelated}${Object.keys(LOOKS).map((l) => `[data-look=${l}] .${l}`).join(",")}{display:block}
</style><body data-look="black"><header><div class="bar"><h1>Stickers to choose from</h1><button data-l="black" aria-pressed="true">Black</button><button data-l="dressed">With things</button><button data-l="burning">Burning</button><button id="dark">Dark chat</button><button id="copy">Copy the choice</button></div><output id="out">Click the best one in every row</output></header>
<main>${ids.map((id) => `<section><h2>${texts.emotions[id]}</h2><div class="row">${[0, 1, 2, 3].map((n) => cell(id, n)).join("")}</div></section>`).join("")}</main>
<script>
const $=(id)=>document.getElementById(id)
const chosen=()=>[...document.querySelectorAll("section")].flatMap((s)=>{const c=s.querySelector(":checked");return c?[s.querySelector("h2").textContent+": "+(c.value==="0"?"now":c.value)]:[]}).join(", ")
document.addEventListener("change",()=>{$("out").textContent=chosen()})
for(const b of document.querySelectorAll("[data-l]"))b.onclick=()=>{document.body.dataset.look=b.dataset.l;for(const o of document.querySelectorAll("[data-l]"))o.setAttribute("aria-pressed",o===b)}
$("dark").onclick=()=>{$("dark").textContent=document.body.classList.toggle("dark")?"Light chat":"Dark chat"}
$("copy").onclick=async()=>{const text=chosen();if(!text)return;try{await navigator.clipboard.writeText(text);$("copy").textContent="Copied"}catch{getSelection().selectAllChildren($("out"));$("copy").textContent="Press Cmd+C"}setTimeout(()=>{$("copy").textContent="Copy the choice"},1500)}
</script></body></html>`)
export { EMOTIONS, LOOKS, VARIANTS, encodeGif, stickerFrames, ids, W }
