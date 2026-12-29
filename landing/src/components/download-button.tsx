import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"
import { t } from "@/texts"

const SIZE = "h-11 gap-2 px-5 text-base"

/** Grey until there is something to download. */
export function DownloadButton({ system, url }: { system: "Mac" | "Windows"; url: string | null }) {
  const label = (
    <>
      <Download aria-hidden />
      {t.download(system)}
    </>
  )
  if (!url) {
    return (
      <Button disabled variant="secondary" className={`${SIZE} text-muted-foreground disabled:opacity-100`}>
        {label}
      </Button>
    )
  }
  return (
    <Button asChild className={SIZE}>
      <a href={url}>{label}</a>
    </Button>
  )
}
