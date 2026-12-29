import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const en: Docs = {
  title: "LittleKitty Docs",
  home: "LittleKitty",
  menu: "Pages",
  close: "Close",
  contents: "On this page",
  before: "Previous",
  after: "Next",
  copyPage: "Copy page",
  search: "Search",
  searchHint: "Search the docs",
  nothing: "Nothing found",
  showCode: "View code",
  hideCode: "Fold",
  files: "Files of the example",
  heads: { name: "Name", type: "Type", what: "What it is" },
  demo: {
    returns: "return",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    charging: "charging",
    pose: "Pose",
    coat: "Cat",
    black: "Black",
    white: "White",
    plug: "Plug in a USB stick",
    online: "Online",
    offline: "Offline",
    hour: "Hour",
    time: "Time",
    day: "Day",
    look: "Look",
  },
  canvas: {
    label: "The cat on a grid of 22 by 31 cells",
    from: "Holds on to",
    at: (column, row, x, y) => `column ${column}, row ${row}: x = ${x}, y = ${y}`,
    point: "Point at a cell",
  },
  things: { id: "Id", name: "Name", looks: "Looks" },
  groups: [start, triggers, things, share, reference, api],
}
