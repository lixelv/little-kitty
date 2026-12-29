import path from "node:path"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

const at = (dir: string) => path.resolve(import.meta.dirname, dir)

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // @app is the app itself: the cat here is drawn by the same code.
  resolve: { alias: { "@app": at("../src"), "@": at("./src") } },
  // `/` only leads to one of the two.
  build: { rolldownOptions: { input: [at("index.html"), at("en/index.html"), at("ru/index.html")] } },
  server: { port: 5180, fs: { allow: [".."] } },
})
