import type { Docs } from ".."
import { api } from "./api"
import { reference } from "./reference"
import { share } from "./share"
import { start } from "./start"
import { things } from "./things"
import { triggers } from "./triggers"

export const ko: Docs = {
  title: "LittleKitty 문서",
  home: "LittleKitty",
  menu: "페이지",
  close: "닫기",
  contents: "이 페이지의 내용",
  before: "이전",
  after: "다음",
  copyPage: "페이지 복사",
  search: "검색",
  searchHint: "문서 검색",
  nothing: "찾지 못했어요",
  showCode: "코드 보기",
  hideCode: "접기",
  files: "예시의 파일",
  heads: { name: "이름", type: "타입", what: "설명" },
  demo: {
    returns: "return",
    days: ["월", "화", "수", "목", "금", "토", "일"],
    charging: "충전 중",
    pose: "자세",
    coat: "고양이",
    black: "검은색",
    white: "흰색",
    plug: "USB 메모리 꽂기",
    online: "온라인",
    offline: "오프라인",
    hour: "시",
    time: "시간",
    day: "요일",
    look: "모양",
  },
  canvas: {
    label: "가로 22칸, 세로 31칸 위의 고양이",
    from: "붙는 곳",
    at: (column, row, x, y) => `${column}열, ${row}행: x = ${x}, y = ${y}`,
    point: "칸을 가리켜 보세요",
  },
  things: { id: "id", name: "이름", looks: "모양" },
  groups: [start, triggers, things, share, reference, api],
}
