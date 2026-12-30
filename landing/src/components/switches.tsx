import { ChevronDown, Moon, Sun } from "lucide-react"
import type { ReactNode } from "react"

import { t as app } from "@app/texts"
import { FLAG, flagOf } from "@app/texts/flags"
import { LANGS, langOf, type Lang } from "@app/texts/languages"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { save } from "@/lib/saved"
import { switchTheme, useLight } from "@/lib/theme"
import { lang, t } from "@/texts"
import { cn } from "cn"

const Flag = ({ of }: { of: Lang }) => (
  <svg viewBox={`0 0 ${FLAG.width} ${FLAG.height}`} style={FLAG} shapeRendering="crispEdges" className="text-foreground" aria-hidden>
    {flagOf(of).map(({ color, path }) => (
      <path key={color} fill={color} d={path} />
    ))}
  </svg>
)

/** A language is another page, so each is a link to the same place there. `children` come first. */
export function Switches({ className, children }: { className?: string; children?: ReactNode }) {
  const light = useLight()
  const name = light ? t.toDark : t.toLight
  return (
    <nav className={cn("flex justify-end gap-2", className)}>
      {children}
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" aria-label={`${t.language}: ${app.languages[lang]}`} title={t.language}>
            <Flag of={lang} />
            <span className="max-[400px]:hidden">{app.languages[lang]}</span>
            <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {LANGS.map((id) => (
            <DropdownMenuItem key={id} asChild className={cn("gap-2.5 py-1.5 pr-6", id === lang && "font-semibold")}>
              <a
                href={location.pathname.replace(/^\/[a-z]{2}\//, `/${id}/`)}
                hrefLang={id}
                aria-current={id === lang ? "page" : undefined}
                onClick={(e) => {
                  // The language of the browser is not a choice: `/` goes on following it.
                  save("lang", id === langOf(navigator.language) ? null : id)
                  e.currentTarget.hash = location.hash
                }}
              >
                <Flag of={id} />
                {app.languages[id]}
              </a>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="outline" size="icon" aria-label={name} title={name} onClick={switchTheme}>
        {light ? <Moon aria-hidden /> : <Sun aria-hidden />}
      </Button>
    </nav>
  )
}
