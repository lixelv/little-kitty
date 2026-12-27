import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

import app from "./package.json" with { type: "json" }

export default defineConfig({
  plugins: [react()],
  define: { __VERSION__: JSON.stringify(app.version) },
  clearScreen: false,
  server: { port: 1420, strictPort: true, watch: { ignored: ["**/src-tauri/**", "**/crates/**", "**/target/**"] } },
  // WebKit of macOS 14.
  build: { target: "safari17", rolldownOptions: { input: ["cat.html", "settings.html", "palette.html", "bubble.html"] } },
})
