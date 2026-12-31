import { useEffect, useState, type ReactNode } from "react"

/** How long it waits for the second press, */
const WAITS_MS = 4000
/** and from when on it counts: whoever clicks twice by habit has not answered yet. */
const AFTER_MS = 400

interface Props {
  /** What it asks after the first press. */
  sure: ReactNode
  children: ReactNode
  label?: string
  title?: string
  disabled?: boolean
  onGo: () => void
}

/** A red button for what cannot be taken back in one step: it asks first. */
export function Danger({ sure, children, label, title, disabled, onGo }: Props) {
  const [asked, setAsked] = useState<number | null>(null)
  useEffect(() => {
    if (asked === null) return
    const timer = setTimeout(() => setAsked(null), WAITS_MS)
    return () => clearTimeout(timer)
  }, [asked])
  return (
    <button
      className={asked === null ? "danger" : "danger asks"}
      aria-label={asked === null ? label : undefined}
      title={title}
      disabled={disabled}
      onBlur={() => setAsked(null)}
      // WebKit takes the focus away from a button that is pressed, and the second press would only make it ask again.
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        // WebKit gives a button no focus with a press, and without it nothing tells that another place was pressed.
        e.currentTarget.focus()
        if (asked === null) return setAsked(e.timeStamp)
        if (e.timeStamp - asked < AFTER_MS) return
        setAsked(null)
        onGo()
      }}
    >
      {asked === null ? children : sure}
    </button>
  )
}
