import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-base font-semibold whitespace-nowrap transition-colors duration-150 select-none disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[#245952]",
        outline:
          "border-control bg-transparent text-foreground hover:bg-stone aria-expanded:bg-stone",
        secondary:
          "bg-stone text-foreground hover:bg-[#e8e2d7] aria-expanded:bg-[#e8e2d7]",
        ghost: "text-ink-2 hover:bg-stone hover:text-foreground aria-expanded:bg-stone",
        destructive:
          "border-[#e9c9c4] bg-transparent text-bad hover:bg-bad-bg",
        link: "text-primary underline underline-offset-4 hover:text-[#1f4e48]",
      },
      // Every size keeps a 44px minimum touch target (DESIGN.md › Space).
      size: {
        default: "h-11 gap-2 px-5",
        xs: "h-11 gap-1.5 px-3 text-meta",
        sm: "h-11 gap-1.5 px-4",
        lg: "h-12 gap-2 px-6 text-[1.0625rem]",
        icon: "size-11",
        "icon-xs": "size-11 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
