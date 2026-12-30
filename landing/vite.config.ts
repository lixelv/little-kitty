import path from "node:path"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

import { LANGS } from "../src/texts/languages"
import { docsPages } from "./docs-pages"

const at = (dir: string) => path.resolve(import.meta.dirname, dir)

export default defineConfig({
  plugins: [react(), tailwindcss(), docsPages()],
  // @app is the app itself: the cat here is drawn by the same code.
  resolve: { alias: { "@app": at("../src"), "@": at("./src") } },
  // `/` and `/docs/` only lead to one of the languages.
  build: { rolldownOptions: { input: ["", ...LANGS.map((lang) => `${lang}/`)].flatMap((lang) => [at(`${lang}index.html`), at(`${lang}docs/index.html`)]) } },
  server: { port: 5180, fs: { allow: [".."] } },
})
