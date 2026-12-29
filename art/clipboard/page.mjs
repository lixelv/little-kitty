// Builds choose.html: every variant alive, with any sprite. node page.mjs
import { writeFileSync } from "node:fs"
import path from "node:path"
import { bundle } from "../bundle.mjs"
const code = await bundle(path.resolve(import.meta.dirname, "choose.mjs"))
writeFileSync(path.join(import.meta.dirname, "choose.html"), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LittleKitty: choosing animations</title>
<style>
:root{--bg:#fff;--ink:#171717;--dim:#666;--line:#e5e5e5;--stage:#e9e9ee}
.dark{--bg:#0a0a0a;--ink:#ededed;--dim:#a1a1a1;--line:#2e2e2e;--stage:#26262b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 -apple-system,"Segoe UI",sans-serif}
main{max-width:1080px;margin:auto;padding:24px 16px 140px}h1{font-size:26px;margin:0 0 4px}h2{font-size:19px;margin:44px 0 2px}p{margin:0;color:var(--dim)}
.event{height:22px;color:var(--ink)}
.row{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:10px}.row.wide{grid-template-columns:repeat(2,1fr)}
@media(max-width:700px){.row{grid-template-columns:repeat(2,1fr)}.row.wide{grid-template-columns:1fr}}
.card{display:flex;flex-direction:column;gap:4px;padding:0 0 10px;border:1px solid var(--line);border-radius:10px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;overflow:hidden}
.card[aria-pressed=true]{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}.card canvas{width:100%;display:block;background:var(--stage);image-rendering:pixelated}
.card b,.card span{padding:0 10px}.card span{font-size:13px;color:var(--dim)}
.sprites{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:8px}.sprites div{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.sprites span{color:var(--dim);font-size:13px}
.chip{padding:4px 10px;border:1px solid var(--line);border-radius:99px;background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer}.chip[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
footer{position:fixed;inset:auto 0 0;background:var(--bg);border-top:1px solid var(--line)}footer div{max-width:1080px;margin:auto;padding:10px 16px;display:flex;gap:12px;align-items:center}footer output{flex:1;max-height:66px;overflow:auto;font-size:13px}
button:focus-visible{outline:2px solid #3291ff;outline-offset:2px}
</style></head><body><main id="main"></main><footer><div><output id="out"></output><button class="chip" id="copy">Copy the choice</button></div></footer>
<script type="module">${code.replaceAll("</script", "<\\/script")}</script></body></html>`)
