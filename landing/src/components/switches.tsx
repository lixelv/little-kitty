import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"
import { save } from "@/lib/saved"
import { switchTheme, useLight } from "@/lib/theme"
import { lang, t } from "@/texts"
import { cn } from "cn"

/** The language is another page, so it is a link; the choice is remembered for `/`. */
export function Switches({ className }: { className?: string }) {
  const other = lang === "en" ? "ru" : "en"
  const light = useLight()
  const name = light ? t.toDark : t.toLight
  return (
    <nav className={cn("flex justify-end gap-2", className)}>
      <Button asChild variant="outline">
        <a href={`/${other}/`} lang={other} hrefLang={other} title={t.otherHint} onClick={() => save("lang", other)}>
          {t.other}
        </a>
      </Button>
      <Button variant="outline" size="icon" aria-label={name} title={name} onClick={switchTheme}>
        {light ? <Moon aria-hidden /> : <Sun aria-hidden />}
      </Button>
    </nav>
  )
}
