// Drafts of new accessories over the app's own cat. Prints JSON: [{n, name, dark: [[x,y,color]…], light: […]}…]
import path from "node:path"
import { load } from "../bundle.mjs"

const { drawCat, COLS, ROWS } = await load(path.resolve(import.meta.dirname, "../../src/cat/cat-art.ts"))

// The head's upper left corner on the canvas; its middle column is 6.
const [LEFT, TOP] = [2, 10]
/** x outline, on the black cat and on the white one; the colours are the site's. */
const INK = {
  M: ["#ffffff", "#2e2e2e"], C: ["#666666", "#2e2e2e"], x: ["#000000", "#a1a1a1"], w: ["#ededed", "#ffffff"], g: ["#a1a1a1", "#c9c9c9"], G: ["#666666", "#8f8f8f"],
  h: ["#da2f35", "#da2f35"], H: ["#ff6166", "#ff6166"], q: ["#f5d90a", "#f5d90a"], Q: ["#ff990a", "#ff990a"], b: ["#3291ff", "#0070f3"], t: ["#f75f8f", "#f75f8f"], e: ["#62c073", "#297c3b"], E: ["#297c3b", "#62c073"], d: ["#000000", "#171717"], p: ["#454545", "#ffffff"],
}
/** `at` is from the head's corner; `behind` is seen only where there is nothing else. */
const THINGS = [
  { name: "Цилиндр", at: [2, -6], art: ["..xxxxx..", "..xCCCx..", "..xCCCx..", "..xCCCx..", "..xwwwx..", ".xxCCCxx.", "CCCCCCCCC"] },
  { name: "Вязаная шапка", at: [2, -5], art: ["...xwx...", "...www...", "..xbbbx..", ".xbbbbbx.", ".xwwwwwx.", ".xbbbbbx.", "ggggggggg"] },
  { name: "Праздничный колпак", at: [3, -6], art: ["...q...", "..qqq..", "..xtx..", "..xwx..", ".xtttx.", ".xwwwx.", "ttttttt"] },
  { name: "Шляпа ведьмы", at: [1, -7], art: ["......xxx..", ".....xCCx..", "....xCCx...", "....xCCCx..", "...xCCCCx..", "...xQQqQx..", "..xCCCCCx..", "CCCCCCCCCCC"] },
  { name: "Ночной колпак", at: [3, -5], art: ["...xxxx....", "..xbbbbxx..", ".xbwbbbbbx.", ".xbbbwbxbbx", "xbbbbbbxxbx", "wwwwwww.www", "xxxxxxx.www"] },
  { name: "Поварской колпак", at: [2, -6], art: ["..xx.xx..", ".xwwxwwx.", "xwwwwwwgx", "xwwwwwwgx", ".xxwwwxx.", "..xwwgx..", "..wwwgg.."] },
  { name: "Соломенная шляпа", at: [0, -4], art: ["....xxxxx....", "...xqQqQqx...", "...xqqQqqx...", "...xhhhhhx...", ".xqQqQqQqQqx.", "..xxxxxxxxx.."] },
  { name: "Кепка", at: [3, -3], art: [".xxxxx....", "xhhhhhxx..", "xhhwwhhhxx", "hhhhhhhHHH"] },
  { name: "Кепка с пропеллером", at: [2, -5], art: [".www.ggg.", "....x....", "..xxqxx..", ".xhhqbbx.", ".xhhqbbx.", ".hhhqbbb."] },
  { name: "Нимб", at: [3, -4], art: [".qqqqq.", "q.....q", ".QQQQQ."] },
  { name: "Рожки", at: [2, -3], art: ["x.......x", "hx.....xh", "hhx...xhh", ".hh...hh."] },
  { name: "Росток", at: [3, -4], art: ["ee...ee", "eee.eee", ".eexee.", "...e...", "...e..."] },
  { name: "Бантик", at: [6, -2], art: [".xx.xx.", "xttxttx", "xtthttx", "xttxttx", ".xx.xx."] },
  { name: "Цветок за ушком", at: [0, -2], art: [".www.", "wwqww", "wqQqw", "wwqww", ".www."] },
  { name: "Шарф", at: [1, 8], art: ["xhhhhhhhhhx", ".xhhhhhhhx.", "..xxxxhhhx.", ".....xwwwx.", ".....xhhhx.", ".....xwwwx."] },
  { name: "Бабочка", at: [2, 8], art: [".xx...xx.", "xhhx.xhhx", "xhhhHhhhx", "xhhx.xhhx", ".xx...xx."] },
  { name: "Бандана", at: [1, 8], art: ["xhhhhhhhhhx", ".xhhhwhhhx.", "..xhhhhhx..", "...xhwhx...", "....xhx....", ".....x....."] },
  { name: "Колокольчик", at: [2, 8], art: ["xhhhhhhhx", ".xxxqxxx.", "..xqwqx..", "..xqqQx..", ".xqqqQQx.", ".xxxQxxx."] },
  { name: "Скафандр", at: [-2, -3], behind: true, front: ["..xxxxxxxxxxxxx..", ".xwwwwwwwwwwwwwx.", ".xggghgggggbgggx.", "..xxxxxxxxxxxxx.."], art: ["....GGGGGGGGG....", "..GG.........GG..", ".G..ww.........G.", ".G.w...........G.", "G...............G", "G...............G", "G...............G", "G...............G", "G...............G", ".G.............G.", ".G.............G."] },
  { name: "Рыбка в зубах", at: [1, 8], art: ["xx..xxxxx..", "xbxxbbbbbx.", "xbbbbbbbwbx", ".xbbbbbbbbx", "xbxxbbbbbx.", "xx..xxxxx.."] },
  { name: "Берет", at: [1, -4], art: [".....x.....", "..xxxxxxx..", ".xhhhhhhhx.", "xhhhhhhhHHx", "..hhhhhhh.."] },
  { name: "Шлем викинга", at: [-1, -5], art: ["ww...........ww", "www..xxxxx..www", ".wwwxgggggxwww.", "..wxgggwgggxw..", "...xgggwgggx...", "...QqQqQqQqQ..."] },
  { name: "Пиратская шляпа", at: [0, -5], art: ["....xxxxx....", "..xxCCCCCxx..", ".xCCCwwwCCCx.", "xCCCCdwdCCCCx", "xCCCCwwwCCCCx", ".xgggggggggx."] },
  { name: "Плащ героя", at: [-2, 8], behind: true, more: [[3, 8, 'h'], [4, 8, 'h'], [5, 8, 'h'], [6, 8, 'q'], [7, 8, 'h'], [8, 8, 'h'], [9, 8, 'h'], [2, 9, 'h'], [6, 9, 'Q'], [10, 9, 'h']], art: ["...hhhhhhhhhhh...", "..hhhhhhhhhhhhh..", "..hhhhhhhhhhhhh..", ".hhhhhhhhhhhhhhh.", ".hHhhhhhhhhhhhHh.", "hhHhhhhhhhhhhhHhh", "hhHhhhhhhhhhhhHhh", "hhHhhhhhhhhhhhHhh", "hh.hhhhhhhhhhh.hh"] },
  { name: "Шапка выпускника", at: [1, -6], art: [".....x.....", "...xxCxx...", ".xxCCCCCxx.", "xCCCCqCCCCx", ".xxCCCCCxqx", "...CCCCC.q.", "...CCCCC.qq"] },
  { name: "Ушанка", at: [-1, -4], art: ["....xxxxxxx....", "...xCCCCCCCx...", "..xgggghggggx..", ".xgggghhhggggx.", ".xgggghhhggggx.", ".xggxxxxxxxggx.", "xggx.......xggx", "xggx.......xggx", "xggx.......xggx", ".xx.........xx."] },
  { name: "Оленьи рога", at: [0, -5], more: [[6, 7, 'h']], art: ["Q..Q.....Q..Q", "QQ.Q.....Q.QQ", ".QQQ.....QQQ.", "..QQ.....QQ..", "...QQ...QQ...", "...QQ...QQ..."] },
  { name: "Заячьи ушки", at: [2, -7], art: [".xx...xx.", "xwwx.xwwx", "xwtx.xtwx", "xwtx.xtwx", "xwtx.xtwx", "xwtx.xtwx", "xwwx.xwwx", ".ww...ww."] },
  { name: "Антенны пришельца", at: [2, -6], art: ["ee.....ee", "ee.....ee", ".C.....C.", ".C.....C.", "..C...C..", "..C...C..", "...C.C..."] },
  { name: "Лавровый венок", at: [0, -1], art: ["..e.......e..", ".eEe.....eEe.", "eEe.e...e.eEe", ".eeEeeEeeEee."] },
  { name: "Шапка-лягушка", at: [1, -5], art: [".xxx...xxx.", "xwdexxxedwx", "xeeeeeeeeex", "xeeeeeeeeex", "xetedddetex", ".eeeeeeeee."] },
  { name: "Шапка-гриб", at: [0, -5], art: ["....xxxxx....", "..xxhhwhhxx..", ".xhwwhhhhhhx.", "xhhwwhhhwwhhx", "xwhhhhhhwwhhx", ".xxwwwwwwwxx."] },
  { name: "Тыква", at: [1, -6], art: [".....ee....", "..xxxexxx..", ".xQQqQQqQx.", "xQQqQQQqQQx", "xQQqQQQqQQx", ".xQQqQqQQx.", "..QQQQQQQ.."] },
  { name: "Каска", at: [1, -4], art: ["...xxxxx...", "..xqqwqqx..", ".xqqqwqqqx.", ".xqqqwqqqx.", "QQQQQQQQQQQ"] },
  { name: "Уточка", at: [3, -6], art: ["...xxx..", "..xqqqx.", "..xqdqQQ", "xx.xqqx.", "xqxqqqqx", "xqqqqqqx", ".xqqqqx."] },
  { name: "Яичница", at: [1, -2], art: ["....qqq....", "..wwqqqww..", ".wwwwwwwwww", "www.wwww.w.", ".w...w....."] },
  { name: "Тучка", at: [1, -9], art: ["....www....", "..wwwwwww..", ".wwwwwwwwww", ".gggggggggg", "..b..b..b..", ".b..b..b..."] },
  { name: "Лампочка", at: [4, -8], art: [".qqq.", "qqwqq", "qqqqq", ".qqq.", ".ggg.", ".GGG."] },
  { name: "Медаль", at: [2, 8], art: ["bb.....bb", ".bw...wb.", "..bw.wb..", "...xqx...", "..xqwqx..", "..xqqQx.."] },
  { name: "Конус от ветеринара", at: [-2, -2], behind: true, front: ["....GGGGGGGGG...."], art: ["GGGGGGGGGGGGGGGGG", "GpppppppppppppppG", "GpppppppppppppppG", "GpppppppppppppppG", ".GpppppppppppppG.", ".GpppppppppppppG.", ".GpppppppppppppG.", "..GpppppppppppG..", "..GpppppppppppG..", "...GpppppppppG..."] },
  { name: "Суши", at: [1, -4], art: ["..HHHEHHH..", ".HwHHEHHwH.", "HHwHHEHHwHH", "wwwwwEwwwww", ".wwwwEwwww."] },
  { name: "Рамен", at: [1, -6], art: [".......G.G.", ".ww...G.G..", "wqqwqqGqGqq", "xqqqwqqqwqx", "hhhhhhhhhhh", ".hwhwhwhwh.", "..hhhhhhh.."] },
  { name: "Аквариум", at: [1, -7], art: ["...GGGGG...", "..G.....G..", ".GbbbbbbbG.", "GbbQbQQQbbG", "GbbbQQQdQbG", "GbbQbQQQbbG", ".GeebbbbeG.", "..GGGGGGG.."] },
  { name: "НЛО", at: [0, -10], art: ["....xeeex....", "...xeweeex...", "..xxxxxxxxx..", ".ggggggggggg.", "xGGqGGhGGqGGx", "..xxxxxxxxx..", "...q.....q...", "..q.......q.."] },
  { name: "Кристалл", at: [4, -10], art: ["..e..", ".ewe.", "eweEe", "eeEEe", ".eEe.", "..E.."] },
  { name: "Радужный шарик ожидания", at: [3, -10], art: ["..eqq..", ".eeqqQ.", "eeeqQQQ", "bbbwhhh", "bbbthhh", ".bbtth.", "..btt.."] },
  { name: "Мини-котик", at: [3, -7], art: ["xx...xx", "xMxxxMx", "xMMMMMx", "xqMMMqx", "xMMtMMx", ".xMMMx.", "xMMMMMx", "xMxMxMx"] },
  { name: "Мышонок", at: [2, -5], art: [".gg..gg...", "gttggttg..", ".gggggg...", ".gdggdg..t", ".gggtgg..t", "..gggggtt."] },
  { name: "Осьминог", at: [1, -5], art: ["...xxxxx...", "..xtttttx..", ".xttttwttx.", ".xtdtttdtx.", ".xttthtttx.", "xttxtttxttx", "xtx.xtx.xtx"] },
  { name: "Гнездо с птенцом", at: [1, -5], art: ["...qqq.....", "...qdqQ.w..", ".bbqqqqwww.", "GCGGCGGCGGC", "CGGCGGCGGCG", ".GCGGCGGCG."] },
  { name: "Попугай", at: [3, -6], art: ["..hhh..", ".hwdhh.", "QQhhhh.", ".hhhbbh", ".hhbbbb", ".hhhbbe", "..hh.ee"] },
  { name: "Кактус", at: [3, -8], art: ["...t...", "..eEe..", "e.eEe..", "e.eEe.e", "eeeEe.e", "..eEeee", "..eEe..", ".QQQQQ.", "..QQQ.."] },
  { name: "Планета", at: [0, -9], art: ["....QQQQQ....", "...QqQQQqQ.gg", "..QQQQQQQQQgg", "..qqQQqqQgg..", ".gQQQQggQQQ..", "gggggQQQQQ...", "....QQQQQ...."] },
  { name: "Радуга", at: [-1, -7], art: ["....hhhhhhh....", "..hhQQQQQQQhh..", ".hQQqqqqqqqQQh.", ".hQqqeeeeeqqQh.", "hQqeebbbbbeeqQh", "hQqeb.....beqQh", "wwwww.....wwwww", "wwwwww...wwwwww"] },
  { name: "Воздушный шарик", at: [12, -6], art: ["..hhh..", ".hwHhh.", "hwHhhhh", "hHhhhhh", ".hhhhh.", "..hhh..", "...h...", "...G...", "....G..", "....G..", "...G...", "...G...", "..G....", "..G....", "...G..."] },
  { name: "Тостер", at: [1, -8], art: ["..xQQQQQx..", "..QqqqqqQ..", "..QqqqqqQ..", "..QqqqqqQ..", ".xxxxxxxxx.", "xgggggggggx", "xgwggggggCx", "xgwgggggggx", ".GGGGGGGGG."] },
  { name: "Вулкан", at: [1, -8], art: ["...Q...h...", ".h..qQ..Q..", "....hQh....", "...xQqQx...", "..xCQhCCx..", "..CCCQCCC..", ".CCCCQhCCC.", "CCCCCCQCCCC", "CCCCCCCCCCC"] },
  { name: "Зонтик", at: [-1, -10], art: [".......x.......", "....bbbwbbb....", "..bbbbwwwbbbb..", ".bbbbbwwwbbbbb.", "bbbbbbwwwbbbbbb", "b..bb..G..bb..b", ".......G.......", ".......G.......", ".......G.......", ".......G.......", ".......G......."] },
  { name: "Заводной ключик", at: [3, -6], art: [".qq.qq.", "q..q..q", "q..q..q", ".qq.qq.", "...Q...", "...Q...", "..QQQ.."] },
  { name: "Капюшон-акула", at: [0, -4], art: ["......bb.....", ".....bbbb....", "....bbbbb....", "..bbbbbbbbb..", ".bbdbbbbbdbb.", ".hwhwhwhwhwh."] },
]

const cat = (light, extra = {}) => {
  const cells = new Map()
  drawCat({ fillStyle: "", clearRect() {}, fillRect(x, y) { cells.set(y * COLS + x, this.fillStyle) } }, { state: "idle", tick: 5, since: 100, look: [0, 0], press: null, ears: [false, false], wear: [], light, fire: null, ...extra })
  return cells
}
const out = THINGS.map(({ name, at: [ax, ay], behind, front, more = [], art }, i) => {
  const [dark, light] = [false, true].map((light) => {
    const cells = cat(light)
    // The rule of all accessories: nothing right beside an eye.
    const eyes = [4, 8].flatMap((c) => [[0, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [0, 2]].map(([dx, dy]) => (TOP + 5 + dy) * COLS + LEFT + c + dx))
    const draw = (art, top, behind) => art.forEach((line, r) => [...line].forEach((c, k) => {
      const [x, y] = [LEFT + ax + k, top + r]
      if (c === "." || x < 0 || x >= COLS || y < 0 || y >= ROWS || eyes.includes(y * COLS + x) || (behind && cells.has(y * COLS + x))) return
      cells.set(y * COLS + x, INK[c][Number(light)])
    }))
    draw(art, TOP + ay, behind)
    if (front) draw(front, TOP + ay + art.length, false)
    for (const [x, y, c] of more) cells.set((TOP + y) * COLS + LEFT + x, INK[c][Number(light)])
    // The paws lie over everything.
    const bare = cat(light)
    for (const x of [5, 8]) [".oo.", "offo", "osso"].forEach((line, r) => [...line].forEach((c, k) => {
      const at = (TOP + 13 + r) * COLS + x + k
      if (c !== ".") cells.set(at, bare.get(at))
    }))
    return [...cells].map(([at, c]) => [at % COLS, Math.floor(at / COLS), c])
  })
  return { n: i + 1, name, dark, light }
})
console.log(JSON.stringify(out))
