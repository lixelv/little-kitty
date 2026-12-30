import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const de: Docs = {
  title: "LittleKitty-Doku",
  home: "LittleKitty",
  menu: "Seiten",
  close: "Schließen",
  contents: "Auf dieser Seite",
  before: "Zurück",
  after: "Weiter",
  copyPage: "Seite kopieren",
  search: "Suchen",
  searchHint: "Doku durchsuchen",
  nothing: "Nichts gefunden",
  showCode: "Code zeigen",
  hideCode: "Einklappen",
  files: "Dateien des Beispiels",
  heads: { name: "Name", type: "Typ", what: "Was es ist" },
  demo: {
    returns: "return",
    days: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    charging: "lädt",
    pose: "Haltung",
    coat: "Katze",
    black: "Schwarz",
    white: "Weiß",
    plug: "USB-Stick einstecken",
    online: "Online",
    offline: "Offline",
    hour: "Stunde",
    time: "Uhrzeit",
    day: "Tag",
    look: "Aussehen",
  },
  canvas: {
    label: "Die Katze auf einem Raster von 22 mal 31 Feldern",
    from: "Hängt an",
    at: (column, row, x, y) => `Spalte ${column}, Zeile ${row}: x = ${x}, y = ${y}`,
    point: "Zeig auf ein Feld",
  },
  things: { id: "Id", name: "Name", looks: "Aussehen" },
  groups: [start, triggers, things, share, reference, api],
}
