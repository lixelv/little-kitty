import { load } from "../bundle.mjs"
import path from "node:path"
const { animations } = await load(path.resolve(import.meta.dirname, "all.mjs"))
console.log(JSON.stringify(animations.map(({ id, title }) => ({ id, title }))))
