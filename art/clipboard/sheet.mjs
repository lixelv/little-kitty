import { load } from "../bundle.mjs"
import path from "node:path"
const { animations, render, FILES, STACKS, NOTES, CORN } = await load(path.resolve(import.meta.dirname, "all.mjs"))
const still = (id, n, pick, at) => { const a = { ...animations.find((a) => a.id === id) }; return Object.fromEntries([["dark", false], ["light", true]].map(([k, l]) => [k, render(a, n, pick, l)[at / 50]])) }
const one = (n) => ({ file: n, note: n, stack: n, corn: n })
console.log(JSON.stringify([
  { title: "Файл", list: FILES.map(({ title }, n) => ({ title, ...still("copy-file", 0, one(n), 3300) })) },
  { title: "Несколько файлов", list: STACKS.map(({ title }, n) => ({ title, ...still("copy-stack", 0, { ...one(n), file: 0 }, 4000) })) },
  { title: "Текст", list: NOTES.map(({ title }, n) => ({ title, ...still("copy-text", 0, one(n), 3900) })) },
  { title: "Попкорн", list: CORN.map(({ title }, n) => ({ title, ...still("film", 0, one(n), 1500) })) },
]))
