/** The canvas, in cells. */
export const COLS = 22
export const ROWS = 31
/** The cat's left edge. */
export const LEFT = 2
/** The row it sits on: the upper edge of the keyboard, which takes the last five. */
export const DESK = ROWS - 5
/** The top of its head when it sits. */
export const TOP = 10

/** What is in each cell, row by row: a letter of a picture or already a colour. */
export type Cells = (string | null)[]
