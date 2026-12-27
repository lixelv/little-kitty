import type { ComponentProps, ReactNode } from "react"

import { cn } from "cn"

/** The cat on one side, sitting on the line, and what can be done with it on the other. */
export function Panel({ cat, children, className, ...rest }: ComponentProps<"div"> & { cat: ReactNode }) {
  return (
    <div className={cn("grid grid-cols-1 overflow-clip rounded-xl border sm:grid-cols-[minmax(15rem,22rem)_1fr]", className)} {...rest}>
      <div className="flex items-end justify-center border-b bg-card px-6 pt-8 sm:border-r sm:border-b-0">{cat}</div>
      <div className="flex min-w-0 flex-col items-start justify-center gap-5 p-5 sm:p-8">{children}</div>
    </div>
  )
}
