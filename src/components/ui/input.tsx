import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "w-full min-w-0 rounded-md border-[1.5px] border-input bg-card px-3 py-2 font-sans text-[13px] text-foreground outline-none appearance-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground placeholder:font-light focus-visible:border-ring focus-visible:shadow-[0_0_0_3px_rgba(14,165,233,0.12)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export { Input }
