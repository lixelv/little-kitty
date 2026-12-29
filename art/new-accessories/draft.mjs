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
  { name: "Top hat", at: [2, -6], art: ["..xxxxx..", "..xCCCx..", "..xCCCx..", "..xCCCx..", "..xwwwx..", ".xxCCCxx.", "CCCCCCCCC"] },
  { name: "Knitted hat", at: [2, -5], art: ["...xwx...", "...www...", "..xbbbx..", ".xbbbbbx.", ".xwwwwwx.", ".xbbbbbx.", "ggggggggg"] },
  { name: "Party hat", at: [3, -6], art: ["...q...", "..qqq..", "..xtx..", "..xwx..", ".xtttx.", ".xwwwx.", "ttttttt"] },
  { name: "Witch hat", at: [1, -7], art: ["......xxx..", ".....xCCx..", "....xCCx...", "....xCCCx..", "...xCCCCx..", "...xQQqQx..", "..xCCCCCx..", "CCCCCCCCCCC"] },
  { name: "Nightcap", at: [3, -5], art: ["...xxxx....", "..xbbbbxx..", ".xbwbbbbbx.", ".xbbbwbxbbx", "xbbbbbbxxbx", "wwwwwww.www", "xxxxxxx.www"] },
  { name: "Chef's hat", at: [2, -6], art: ["..xx.xx..", ".xwwxwwx.", "xwwwwwwgx", "xwwwwwwgx", ".xxwwwxx.", "..xwwgx..", "..wwwgg.."] },
  { name: "Straw hat", at: [0, -4], art: ["....xxxxx....", "...xqQqQqx...", "...xqqQqqx...", "...xhhhhhx...", ".xqQqQqQqQqx.", "..xxxxxxxxx.."] },
  { name: "Cap", at: [3, -3], art: [".xxxxx....", "xhhhhhxx..", "xhhwwhhhxx", "hhhhhhhHHH"] },
  { name: "Propeller cap", at: [2, -5], art: [".www.ggg.", "....x....", "..xxqxx..", ".xhhqbbx.", ".xhhqbbx.", ".hhhqbbb."] },
  { name: "Halo", at: [3, -4], art: [".qqqqq.", "q.....q", ".QQQQQ."] },
  { name: "Horns", at: [2, -3], art: ["x.......x", "hx.....xh", "hhx...xhh", ".hh...hh."] },
  { name: "Sprout", at: [3, -4], art: ["ee...ee", "eee.eee", ".eexee.", "...e...", "...e..."] },
  { name: "Bow", at: [6, -2], art: [".xx.xx.", "xttxttx", "xtthttx", "xttxttx", ".xx.xx."] },
  { name: "Flower behind the ear", at: [0, -2], art: [".www.", "wwqww", "wqQqw", "wwqww", ".www."] },
  { name: "Scarf", at: [1, 8], art: ["xhhhhhhhhhx", ".xhhhhhhhx.", "..xxxxhhhx.", ".....xwwwx.", ".....xhhhx.", ".....xwwwx."] },
  { name: "Bow tie", at: [2, 8], art: [".xx...xx.", "xhhx.xhhx", "xhhhHhhhx", "xhhx.xhhx", ".xx...xx."] },
  { name: "Bandana", at: [1, 8], art: ["xhhhhhhhhhx", ".xhhhwhhhx.", "..xhhhhhx..", "...xhwhx...", "....xhx....", ".....x....."] },
  { name: "Bell", at: [2, 8], art: ["xhhhhhhhx", ".xxxqxxx.", "..xqwqx..", "..xqqQx..", ".xqqqQQx.", ".xxxQxxx."] },
  { name: "Space suit", at: [-2, -3], behind: true, front: ["..xxxxxxxxxxxxx..", ".xwwwwwwwwwwwwwx.", ".xggghgggggbgggx.", "..xxxxxxxxxxxxx.."], art: ["....GGGGGGGGG....", "..GG.........GG..", ".G..ww.........G.", ".G.w...........G.", "G...............G", "G...............G", "G...............G", "G...............G", "G...............G", ".G.............G.", ".G.............G."] },
  { name: "Fish in the teeth", at: [1, 8], art: ["xx..xxxxx..", "xbxxbbbbbx.", "xbbbbbbbwbx", ".xbbbbbbbbx", "xbxxbbbbbx.", "xx..xxxxx.."] },
  { name: "Beret", at: [1, -4], art: [".....x.....", "..xxxxxxx..", ".xhhhhhhhx.", "xhhhhhhhHHx", "..hhhhhhh.."] },
  { name: "Viking helmet", at: [-1, -5], art: ["ww...........ww", "www..xxxxx..www", ".wwwxgggggxwww.", "..wxgggwgggxw..", "...xgggwgggx...", "...QqQqQqQqQ..."] },
  { name: "Pirate hat", at: [0, -5], art: ["....xxxxx....", "..xxCCCCCxx..", ".xCCCwwwCCCx.", "xCCCCdwdCCCCx", "xCCCCwwwCCCCx", ".xgggggggggx."] },
  { name: "Hero's cape", at: [-2, 8], behind: true, more: [[3, 8, 'h'], [4, 8, 'h'], [5, 8, 'h'], [6, 8, 'q'], [7, 8, 'h'], [8, 8, 'h'], [9, 8, 'h'], [2, 9, 'h'], [6, 9, 'Q'], [10, 9, 'h']], art: ["...hhhhhhhhhhh...", "..hhhhhhhhhhhhh..", "..hhhhhhhhhhhhh..", ".hhhhhhhhhhhhhhh.", ".hHhhhhhhhhhhhHh.", "hhHhhhhhhhhhhhHhh", "hhHhhhhhhhhhhhHhh", "hhHhhhhhhhhhhhHhh", "hh.hhhhhhhhhhh.hh"] },
  { name: "Graduation cap", at: [1, -6], art: [".....x.....", "...xxCxx...", ".xxCCCCCxx.", "xCCCCqCCCCx", ".xxCCCCCxqx", "...CCCCC.q.", "...CCCCC.qq"] },
  { name: "Ushanka", at: [-1, -4], art: ["....xxxxxxx....", "...xCCCCCCCx...", "..xgggghggggx..", ".xgggghhhggggx.", ".xgggghhhggggx.", ".xggxxxxxxxggx.", "xggx.......xggx", "xggx.......xggx", "xggx.......xggx", ".xx.........xx."] },
  { name: "Antlers", at: [0, -5], more: [[6, 7, 'h']], art: ["Q..Q.....Q..Q", "QQ.Q.....Q.QQ", ".QQQ.....QQQ.", "..QQ.....QQ..", "...QQ...QQ...", "...QQ...QQ..."] },
  { name: "Bunny ears", at: [2, -7], art: [".xx...xx.", "xwwx.xwwx", "xwtx.xtwx", "xwtx.xtwx", "xwtx.xtwx", "xwtx.xtwx", "xwwx.xwwx", ".ww...ww."] },
  { name: "Alien antennae", at: [2, -6], art: ["ee.....ee", "ee.....ee", ".C.....C.", ".C.....C.", "..C...C..", "..C...C..", "...C.C..."] },
  { name: "Laurel wreath", at: [0, -1], art: ["..e.......e..", ".eEe.....eEe.", "eEe.e...e.eEe", ".eeEeeEeeEee."] },
  { name: "Frog hat", at: [1, -5], art: [".xxx...xxx.", "xwdexxxedwx", "xeeeeeeeeex", "xeeeeeeeeex", "xetedddetex", ".eeeeeeeee."] },
  { name: "Mushroom hat", at: [0, -5], art: ["....xxxxx....", "..xxhhwhhxx..", ".xhwwhhhhhhx.", "xhhwwhhhwwhhx", "xwhhhhhhwwhhx", ".xxwwwwwwwxx."] },
  { name: "Pumpkin", at: [1, -6], art: [".....ee....", "..xxxexxx..", ".xQQqQQqQx.", "xQQqQQQqQQx", "xQQqQQQqQQx", ".xQQqQqQQx.", "..QQQQQQQ.."] },
  { name: "Hard hat", at: [1, -4], art: ["...xxxxx...", "..xqqwqqx..", ".xqqqwqqqx.", ".xqqqwqqqx.", "QQQQQQQQQQQ"] },
  { name: "Duck", at: [3, -6], art: ["...xxx..", "..xqqqx.", "..xqdqQQ", "xx.xqqx.", "xqxqqqqx", "xqqqqqqx", ".xqqqqx."] },
  { name: "Fried egg", at: [1, -2], art: ["....qqq....", "..wwqqqww..", ".wwwwwwwwww", "www.wwww.w.", ".w...w....."] },
  { name: "Cloud", at: [1, -9], art: ["....www....", "..wwwwwww..", ".wwwwwwwwww", ".gggggggggg", "..b..b..b..", ".b..b..b..."] },
  { name: "Light bulb", at: [4, -8], art: [".qqq.", "qqwqq", "qqqqq", ".qqq.", ".ggg.", ".GGG."] },
  { name: "Medal", at: [2, 8], art: ["bb.....bb", ".bw...wb.", "..bw.wb..", "...xqx...", "..xqwqx..", "..xqqQx.."] },
  { name: "Cone from the vet", at: [-2, -2], behind: true, front: ["....GGGGGGGGG...."], art: ["GGGGGGGGGGGGGGGGG", "GpppppppppppppppG", "GpppppppppppppppG", "GpppppppppppppppG", ".GpppppppppppppG.", ".GpppppppppppppG.", ".GpppppppppppppG.", "..GpppppppppppG..", "..GpppppppppppG..", "...GpppppppppG..."] },
  { name: "Sushi", at: [1, -4], art: ["..HHHEHHH..", ".HwHHEHHwH.", "HHwHHEHHwHH", "wwwwwEwwwww", ".wwwwEwwww."] },
  { name: "Ramen", at: [1, -6], art: [".......G.G.", ".ww...G.G..", "wqqwqqGqGqq", "xqqqwqqqwqx", "hhhhhhhhhhh", ".hwhwhwhwh.", "..hhhhhhh.."] },
  { name: "Fishbowl", at: [1, -7], art: ["...GGGGG...", "..G.....G..", ".GbbbbbbbG.", "GbbQbQQQbbG", "GbbbQQQdQbG", "GbbQbQQQbbG", ".GeebbbbeG.", "..GGGGGGG.."] },
  { name: "UFO", at: [0, -10], art: ["....xeeex....", "...xeweeex...", "..xxxxxxxxx..", ".ggggggggggg.", "xGGqGGhGGqGGx", "..xxxxxxxxx..", "...q.....q...", "..q.......q.."] },
  { name: "Crystal", at: [4, -10], art: ["..e..", ".ewe.", "eweEe", "eeEEe", ".eEe.", "..E.."] },
  { name: "Rainbow wait cursor", at: [3, -10], art: ["..eqq..", ".eeqqQ.", "eeeqQQQ", "bbbwhhh", "bbbthhh", ".bbtth.", "..btt.."] },
  { name: "Mini kitty", at: [3, -7], art: ["xx...xx", "xMxxxMx", "xMMMMMx", "xqMMMqx", "xMMtMMx", ".xMMMx.", "xMMMMMx", "xMxMxMx"] },
  { name: "Mouse", at: [2, -5], art: [".gg..gg...", "gttggttg..", ".gggggg...", ".gdggdg..t", ".gggtgg..t", "..gggggtt."] },
  { name: "Octopus", at: [1, -5], art: ["...xxxxx...", "..xtttttx..", ".xttttwttx.", ".xtdtttdtx.", ".xttthtttx.", "xttxtttxttx", "xtx.xtx.xtx"] },
  { name: "Nest with a chick", at: [1, -5], art: ["...qqq.....", "...qdqQ.w..", ".bbqqqqwww.", "GCGGCGGCGGC", "CGGCGGCGGCG", ".GCGGCGGCG."] },
  { name: "Parrot", at: [3, -6], art: ["..hhh..", ".hwdhh.", "QQhhhh.", ".hhhbbh", ".hhbbbb", ".hhhbbe", "..hh.ee"] },
  { name: "Cactus", at: [3, -8], art: ["...t...", "..eEe..", "e.eEe..", "e.eEe.e", "eeeEe.e", "..eEeee", "..eEe..", ".QQQQQ.", "..QQQ.."] },
  { name: "Planet", at: [0, -9], art: ["....QQQQQ....", "...QqQQQqQ.gg", "..QQQQQQQQQgg", "..qqQQqqQgg..", ".gQQQQggQQQ..", "gggggQQQQQ...", "....QQQQQ...."] },
  { name: "Rainbow", at: [-1, -7], art: ["....hhhhhhh....", "..hhQQQQQQQhh..", ".hQQqqqqqqqQQh.", ".hQqqeeeeeqqQh.", "hQqeebbbbbeeqQh", "hQqeb.....beqQh", "wwwww.....wwwww", "wwwwww...wwwwww"] },
  { name: "Balloon", at: [12, -6], art: ["..hhh..", ".hwHhh.", "hwHhhhh", "hHhhhhh", ".hhhhh.", "..hhh..", "...h...", "...G...", "....G..", "....G..", "...G...", "...G...", "..G....", "..G....", "...G..."] },
  { name: "Toaster", at: [1, -8], art: ["..xQQQQQx..", "..QqqqqqQ..", "..QqqqqqQ..", "..QqqqqqQ..", ".xxxxxxxxx.", "xgggggggggx", "xgwggggggCx", "xgwgggggggx", ".GGGGGGGGG."] },
  { name: "Volcano", at: [1, -8], art: ["...Q...h...", ".h..qQ..Q..", "....hQh....", "...xQqQx...", "..xCQhCCx..", "..CCCQCCC..", ".CCCCQhCCC.", "CCCCCCQCCCC", "CCCCCCCCCCC"] },
  { name: "Umbrella", at: [-1, -10], art: [".......x.......", "....bbbwbbb....", "..bbbbwwwbbbb..", ".bbbbbwwwbbbbb.", "bbbbbbwwwbbbbbb", "b..bb..G..bb..b", ".......G.......", ".......G.......", ".......G.......", ".......G.......", ".......G......."] },
  { name: "Wind-up key", at: [3, -6], art: [".qq.qq.", "q..q..q", "q..q..q", ".qq.qq.", "...Q...", "...Q...", "..QQQ.."] },
  { name: "Shark hood", at: [0, -4], art: ["......bb.....", ".....bbbb....", "....bbbbb....", "..bbbbbbbbb..", ".bbdbbbbbdbb.", ".hwhwhwhwhwh."] },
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
