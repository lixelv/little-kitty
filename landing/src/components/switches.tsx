import { Moon, Sun } from "lucide-react"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"
import { save } from "@/lib/saved"
import { switchTheme, useLight } from "@/lib/theme"
import { lang, t } from "@/texts"
import { cn } from "cn"

/** The language is another page, so it is a link to the same place there; the choice is remembered for `/`. `children` come first. */
export function Switches({ className, children }: { className?: string; children?: ReactNode }) {
  const other = lang === "en" ? "ru" : "en"
  const light = useLight()
  const name = light ? t.toDark : t.toLight
  return (
    <nav className={cn("flex justify-end gap-2", className)}>
      {children}
      <Button asChild variant="outline">
        <a
          href={location.pathname.replace(/^\/(en|ru)\//, `/${other}/`)}
          lang={other}
          hrefLang={other}
          title={t.otherHint}
          onClick={(e) => {
            save("lang", other)
            e.currentTarget.hash = location.hash
          }}
        >
          {t.other}
        </a>
      </Button>
      <Button variant="outline" size="icon" aria-label={name} title={name} onClick={switchTheme}>
        {light ? <Moon aria-hidden /> : <Sun aria-hidden />}
      </Button>
    </nav>
  )
}
