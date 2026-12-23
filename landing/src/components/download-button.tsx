import { Download } from "lucide-react"

import { Button } from "@/components/ui/button"

const SIZE = "h-11 gap-2 px-5 text-base"

/** Grey until there is something to download. */
export function DownloadButton({ url }: { url: string | null }) {
  const label = (
    <>
      <Download aria-hidden />
      Скачать для Mac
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
