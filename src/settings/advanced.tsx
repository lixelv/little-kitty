import { invoke } from "@tauri-apps/api/core"
import { useEffect, useState } from "react"

import { t } from "../texts"
import { Danger } from "./danger"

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

/** For whoever does not want to earn things. It is pressed once, and then there is nothing left to open. */
export function Everything({ onOpen }: { onOpen: () => void }) {
  return (
    <section>
      <h2>{t.settings.everything}</h2>
      <p className="hint">{t.settings.everythingHint}</p>
      <div className="below">
        <Danger sure={t.settings.openAllSure} onGo={onOpen}>
          {t.settings.openAll}
        </Danger>
      </div>
    </section>
  )
}
