import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const es: Docs = {
  title: "Documentación de LittleKitty",
  home: "LittleKitty",
  menu: "Páginas",
  close: "Cerrar",
  contents: "En esta página",
  before: "Anterior",
  after: "Siguiente",
  copyPage: "Copiar página",
  search: "Buscar",
  searchHint: "Buscar en la documentación",
  nothing: "No se ha encontrado nada",
  showCode: "Ver el código",
  hideCode: "Plegar",
  files: "Archivos del ejemplo",
  heads: { name: "Nombre", type: "Tipo", what: "Qué es" },
  demo: {
    returns: "return",
    days: ["lu", "ma", "mi", "ju", "vi", "sá", "do"],
    charging: "cargando",
    pose: "Postura",
    coat: "Gato",
    black: "Negro",
    white: "Blanco",
    plug: "Conectar una memoria USB",
    online: "Con red",
    offline: "Sin red",
    hour: "Hora",
    time: "Hora",
    day: "Día",
    look: "Aspecto",
  },
  canvas: {
    label: "El gato en una cuadrícula de 22 por 31 casillas",
    from: "Se sujeta a",
    at: (column, row, x, y) => `columna ${column}, fila ${row}: x = ${x}, y = ${y}`,
    point: "Señala una casilla",
  },
  things: { id: "Id", name: "Nombre", looks: "Aspectos" },
  groups: [start, triggers, things, share, reference, api],
}
