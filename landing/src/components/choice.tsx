import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "cn"

interface Props {
  label: string
  of: Record<string, string>
  value: string
  onPick: (id: string) => void
  className?: string
}

/** A choice between a few words, never without one. */
export function Choice({ label, of, value, onPick, className }: Props) {
  return (
    <ToggleGroup type="single" variant="outline" spacing={0} aria-label={label} value={value} onValueChange={(next) => next && onPick(next)} className={cn("max-w-full overflow-x-auto", className)}>
      {Object.entries(of).map(([id, name]) => (
        <ToggleGroupItem key={id} value={id}>
          {name}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** The names of files above their code. */
export function Tabs({ label, of, value, onPick }: Props) {
  return (
    <span role="group" aria-label={label} className="flex gap-4 overflow-x-auto">
      {Object.entries(of).map(([id, name]) => (
        <button key={id} type="button" aria-pressed={id === value} onClick={() => onPick(id)} className={cn("h-10 border-b whitespace-nowrap transition-colors hover:text-foreground", id === value ? "border-foreground text-foreground" : "border-transparent")}>
          {name}
        </button>
      ))}
    </span>
  )
}
