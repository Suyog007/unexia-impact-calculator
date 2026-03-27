"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const toggleVariants = cva(
  "group/toggle inline-flex items-center justify-center gap-1.5 rounded-md text-xs font-normal whitespace-nowrap cursor-pointer select-none transition-all duration-150 outline-none hover:border-primary hover:text-foreground focus-visible:border-ring focus-visible:shadow-[0_0_0_3px_rgba(14,165,233,0.12)] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 aria-pressed:bg-secondary aria-pressed:border-primary aria-pressed:text-secondary-foreground aria-pressed:font-medium data-[state=on]:bg-secondary data-[state=on]:border-primary data-[state=on]:text-secondary-foreground data-[state=on]:font-medium [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline: "border-[1.5px] border-input bg-transparent text-mid hover:border-primary hover:text-foreground",
      },
      size: {
        default: "h-auto min-w-0 px-3.5 py-1.5",
        sm: "h-auto min-w-0 px-2.5 py-1",
        lg: "h-auto min-w-0 px-4 py-2",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "default",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
