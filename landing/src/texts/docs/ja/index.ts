import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const ja: Docs = {
  title: "LittleKittyドキュメント",
  home: "LittleKitty",
  menu: "ページ",
  close: "閉じる",
  contents: "このページの内容",
  before: "前へ",
  after: "次へ",
  copyPage: "ページをコピー",
  search: "検索",
  searchHint: "ドキュメントを検索",
  nothing: "見つかりませんでした",
  showCode: "コードを見る",
  hideCode: "たたむ",
  files: "例のファイル",
  heads: { name: "名前", type: "型", what: "説明" },
  demo: {
    returns: "return",
    days: ["月", "火", "水", "木", "金", "土", "日"],
    charging: "充電中",
    pose: "ポーズ",
    coat: "猫",
    black: "黒",
    white: "白",
    plug: "USBメモリを挿す",
    online: "オンライン",
    offline: "オフライン",
    hour: "時",
    time: "時刻",
    day: "曜日",
    look: "見た目",
  },
  canvas: {
    label: "横22マス、縦31マスの中の猫",
    from: "くっつく場所",
    at: (column, row, x, y) => `${column}列、${row}行：x = ${x}、y = ${y}`,
    point: "マスにポインタを合わせてください",
  },
  things: { id: "id", name: "名前", looks: "見た目" },
  groups: [start, triggers, things, share, reference, api],
}
