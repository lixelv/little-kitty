import { COLS, drawCat, ROWS } from "./cat-art"

const canvas = document.querySelector<HTMLCanvasElement>("#cat")!
canvas.width = COLS
canvas.height = ROWS
drawCat(canvas.getContext("2d")!, { state: "idle", tick: 5, since: 100, look: [0, 0], typing: false, press: null, mood: null, ears: [false, false], wear: [], lift: 0, light: false, fire: null })
