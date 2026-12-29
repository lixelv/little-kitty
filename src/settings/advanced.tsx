import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import { t } from "../texts"

/** Claude Code draws things and writes triggers, if the user lets it. */
export function ClaudeCode({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  const [command, setCommand] = useState("")
  useEffect(() => void invoke<string>("mcp_command").then((command) => setCommand(command ?? ""), () => {}), [])
  return (
    <section>
      <h2>Claude Code</h2>
      <label className="line">
        <input type="checkbox" checked={on} onChange={() => onChange(!on)} />
        {t.settings.claude}
      </label>
      <p className="hint under">{t.settings.claudeHint}</p>
      {on && (
        <>
          <p className="below">{t.settings.claudeCommand}</p>
          <pre className="said">{command}</pre>
        </>
      )}
    </section>
  )
}

/** For whoever does not want to earn things: everything at once, and back to boxes. */
export function Everything({ all, onOpen }: { all: boolean; onOpen: (all: boolean) => void }) {
  return (
    <section>
      <h2>{all ? t.settings.allOpen : t.settings.everything}</h2>
      <p className="hint">{all ? t.settings.allOpenHint : t.settings.everythingHint}</p>
      <button className="below" onClick={() => onOpen(!all)}>
        {all ? t.settings.boxes : t.settings.openAll}
      </button>
    </section>
  )
}
