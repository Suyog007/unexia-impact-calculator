import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-[88px] w-full rounded-md border-[1.5px] border-input bg-card px-3 py-2 font-sans text-[13px] text-foreground leading-relaxed resize-y outline-none appearance-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground placeholder:font-light focus-visible:border-ring focus-visible:shadow-[0_0_0_3px_rgba(14,165,233,0.12)] disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
