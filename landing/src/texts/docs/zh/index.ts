import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const zh: Docs = {
  title: "LittleKitty 文档",
  home: "LittleKitty",
  menu: "页面",
  close: "关闭",
  contents: "本页内容",
  before: "上一页",
  after: "下一页",
  copyPage: "复制页面",
  search: "搜索",
  searchHint: "搜索文档",
  nothing: "没有找到",
  showCode: "查看代码",
  hideCode: "收起",
  files: "示例的文件",
  heads: { name: "名称", type: "类型", what: "说明" },
  demo: {
    returns: "return",
    days: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
    charging: "充电中",
    pose: "姿势",
    coat: "小猫",
    black: "黑色",
    white: "白色",
    plug: "插入 U 盘",
    online: "在线",
    offline: "离线",
    hour: "小时",
    time: "时间",
    day: "日期",
    look: "外观",
  },
  canvas: {
    label: "小猫在宽 22 格、高 31 格的网格上",
    from: "附着在",
    at: (column, row, x, y) => `第 ${column} 列，第 ${row} 行：x = ${x}，y = ${y}`,
    point: "指向一格",
  },
  things: { id: "id", name: "名称", looks: "外观" },
  groups: [start, triggers, things, share, reference, api],
}
