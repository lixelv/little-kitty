/*
 * Shows reel.html frame by frame. node render.mjs score.json mix.wav out.mp4, or with a list of
 * moments instead of the video: node render.mjs score.json mix.wav frames.png 0,1.5,3
 * PLAYWRIGHT is the folder of playwright-core.
 */
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import path from "node:path"

const here = import.meta.dirname
const require = createRequire(import.meta.url)
const ts = require("typescript")
const { chromium } = require(path.resolve(process.env.PLAYWRIGHT))
const [, , score, sound, out, moments] = process.argv
const FPS = 60, WORKERS = 4

const files = {
  "/": ["text/html", readFileSync(path.join(here, "reel.html"))],
  "/score.json": ["application/json", readFileSync(score)],
  // mix.py leaves the loudness of every band beside the sound.
  "/bands.json": ["application/json", readFileSync(sound + ".json")],
  "/cat.js": ["text/javascript", ts.transpileModule(readFileSync(path.join(here, "../../src/cat/cat-art.ts"), "utf8"), { compilerOptions: { module: "ESNext", target: "ES2022" } }).outputText],
}
const server = createServer((req, res) => {
  const file = files[req.url]
  res.writeHead(file ? 200 : 404, { "content-type": file?.[0] ?? "text/plain" }).end(file?.[1])
})
await new Promise((done) => server.listen(0, "127.0.0.1", done))
const browser = await chromium.launch({ channel: "chrome" })
async function open() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
  page.on("pageerror", (e) => { console.error(e); process.exit(1) })
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  await page.waitForFunction("window.ready")
  return page
}
const grab = async (page, t) => Buffer.from(await page.evaluate((at) => { show(at); return document.querySelector("#reel").toDataURL("image/jpeg", 0.97).slice(23) }, t), "base64")
const ffmpeg = (args) => {
  const run = spawn("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["pipe", "inherit", "inherit"] })
  return { run, done: new Promise((ok, no) => run.on("close", (code) => (code ? no(new Error("ffmpeg " + code)) : ok()))) }
}

if (moments) {
  const page = await open()
  const list = moments.split(",").map(Number)
  const columns = Math.min(6, list.length)
  const { run, done } = ffmpeg(["-f", "image2pipe", "-c:v", "mjpeg", "-i", "-", "-vf", `scale=360:-1,tile=${columns}x${Math.ceil(list.length / columns)}:padding=8:color=gray`, "-frames:v", "1", out])
  for (const t of list) run.stdin.write(await grab(page, t))
  run.stdin.end()
  await done
} else {
  const pages = await Promise.all(Array.from({ length: WORKERS }, open))
  const total = Math.round((await pages[0].evaluate("reelLength")) * FPS)
  const { run, done } = ffmpeg(["-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", sound,
    "-vf", "format=gbrp,noise=alls=2:allf=t+u,scale=out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "13", "-profile:v", "high",
    "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-frames:v", String(total), "-t", String(total / FPS), "-movflags", "+faststart", out])
  const frames = new Map()
  let written = 0
  const share = Math.ceil(total / WORKERS)
  await Promise.all(pages.map(async (page, w) => {
    for (let i = w * share; i < Math.min(total, (w + 1) * share); i++) {
      frames.set(i, await grab(page, i / FPS))
      while (frames.has(written)) {
        const frame = frames.get(written)
        frames.delete(written++)
        run.stdin.write(frame)
      }
    }
  }))
  run.stdin.end()
  await done
  console.log(total, "frames")
}
await browser.close()
server.close()
