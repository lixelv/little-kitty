import { createBrain } from "./brain"
import { COLS, drawCat, ROWS } from "./cat-art"

const canvas = document.querySelector<HTMLCanvasElement>("#cat")!
canvas.width = COLS
canvas.height = ROWS
drawCat(canvas.getContext("2d")!, createBrain(0).view(0, [], false))
