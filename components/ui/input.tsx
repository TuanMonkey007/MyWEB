import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 py-1.5 rounded-lg border border-input bg-card px-3 text-sm text-foreground shadow-xs transition-[color,border-color,box-shadow] duration-200 outline-none placeholder:text-muted-foreground hover:border-primary/50 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-semibold file:text-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Input }
