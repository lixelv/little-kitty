import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const ru: Docs = {
  title: "Документация LittleKitty",
  home: "LittleKitty",
  menu: "Страницы",
  close: "Закрыть",
  contents: "На этой странице",
  before: "Назад",
  after: "Дальше",
  copyPage: "Скопировать",
  search: "Поиск",
  searchHint: "Искать в документации",
  nothing: "Ничего не нашлось",
  showCode: "Показать код",
  hideCode: "Свернуть",
  files: "Файлы примера",
  heads: { name: "Название", type: "Тип", what: "Что это" },
  demo: {
    returns: "return",
    days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    charging: "на зарядке",
    pose: "Поза",
    coat: "Котик",
    black: "Чёрный",
    white: "Белый",
    plug: "Вставить флешку",
    online: "Сеть есть",
    offline: "Сети нет",
    hour: "Час",
    time: "Время",
    day: "День",
    look: "Вид",
  },
  canvas: {
    label: "Котик на сетке из 22 на 31 клетку",
    from: "Держится за",
    at: (column, row, x, y) => `столбец ${column}, строка ${row}: x = ${x}, y = ${y}`,
    point: "Наведи на клетку",
  },
  things: { id: "Id", name: "Название", looks: "Виды" },
  groups: [start, triggers, things, share, reference, api],
}
