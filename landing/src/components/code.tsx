import { Check, Copy } from "lucide-react"
import { useEffect, useState, type ReactNode } from "react"

import { highlight, type Kind, type Lang } from "@/lib/highlight"
import { t } from "@/texts"
import { cn } from "cn"

const COLORS: Record<Kind, string> = {
  comment: "text-muted-foreground",
  string: "text-success",
  word: "text-destructive",
  number: "text-ring",
  call: "text-ring",
  plain: "",
}

interface Props {
  code: string
  lang: Lang
  /** The name of the file, or a choice of files. */
  title?: ReactNode
  /** Without a border: it is part of something that has one. */
  bare?: boolean
  className?: string
}

export function Code({ code, lang, title, bare, className }: Props) {
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    if (!copied) return
    const later = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(later)
  }, [copied])
  const text = code.trimEnd()
  return (
    <div className={cn("w-full min-w-0 overflow-clip bg-card", !bare && "rounded-lg border")}>
      <div className="flex min-h-10 items-center justify-between gap-2 border-b pr-1 pl-4 font-mono text-xs text-muted-foreground">
        {title ?? lang}
        <button
          type="button"
          aria-label={copied ? t.copied : t.copy}
          title={copied ? t.copied : t.copy}
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => {})}
          className="grid size-8 shrink-0 place-items-center rounded-md transition-colors hover:bg-muted hover:text-foreground"
        >
          {copied ? <Check aria-hidden className="size-4 text-success" /> : <Copy aria-hidden className="size-4" />}
        </button>
      </div>
      {/* It scrolls, so it can be reached from the keyboard. */}
      <pre tabIndex={0} className={cn("overflow-auto p-4 font-mono text-[13px] leading-6", className)}>
        <code>
          {highlight(text, lang).map(([kind, piece], i) => (
            <span key={i} className={COLORS[kind]}>
              {piece}
            </span>
          ))}
        </code>
      </pre>
    </div>
  )
}
