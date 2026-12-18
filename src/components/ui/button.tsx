import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

// Botão do shadcn/ui ajustado à identidade da Brasa & Fumaça (DT-21):
// formato de pílula e alturas de no mínimo 44 px para o toque.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent font-semibold whitespace-nowrap transition-[background-color,color,transform,box-shadow] duration-200 ease-brasa select-none active:not-aria-disabled:translate-y-px disabled:pointer-events-none disabled:opacity-45 aria-disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-brasa text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] hover:bg-[#ff7d45] aria-disabled:bg-carvao-3 aria-disabled:text-fumaca aria-disabled:shadow-none",
        outline:
          "border-creme/25 bg-transparent text-creme hover:border-creme/50 hover:bg-creme/5",
        secondary: "bg-carvao-3 text-creme hover:bg-[#362c25]",
        ghost: "text-creme hover:bg-creme/8",
        link: "text-ambar underline underline-offset-4 decoration-ambar/40 hover:decoration-ambar",
      },
      size: {
        default: "min-h-11 px-5 text-base",
        sm: "min-h-9 px-4 text-sm",
        lg: "min-h-14 px-7 text-lg",
        icon: "size-11",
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
