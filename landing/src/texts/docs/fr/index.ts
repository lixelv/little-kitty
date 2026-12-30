import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const fr: Docs = {
  title: "Documentation de LittleKitty",
  home: "LittleKitty",
  menu: "Pages",
  close: "Fermer",
  contents: "Sur cette page",
  before: "Précédent",
  after: "Suivant",
  copyPage: "Copier la page",
  search: "Rechercher",
  searchHint: "Rechercher dans la documentation",
  nothing: "Aucun résultat",
  showCode: "Voir le code",
  hideCode: "Replier",
  files: "Fichiers de l’exemple",
  heads: { name: "Nom", type: "Type", what: "Ce que c’est" },
  demo: {
    returns: "return",
    days: ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"],
    charging: "en charge",
    pose: "Pose",
    coat: "Chat",
    black: "Noir",
    white: "Blanc",
    plug: "Brancher une clé USB",
    online: "En ligne",
    offline: "Hors ligne",
    hour: "Heure",
    time: "Heure",
    day: "Jour",
    look: "Apparence",
  },
  canvas: {
    label: "Le chat sur une grille de 22 cases sur 31",
    from: "Attaché à",
    at: (column, row, x, y) => `colonne ${column}, ligne ${row} : x = ${x}, y = ${y}`,
    point: "Pointe une case",
  },
  things: { id: "Id", name: "Nom", looks: "Apparences" },
  groups: [start, triggers, things, share, reference, api],
}
