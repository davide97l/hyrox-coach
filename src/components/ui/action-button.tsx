import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { X, ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button, ButtonProps } from "@/components/ui/button"

export interface ActionButtonProps extends ButtonProps {
  icon?: React.ReactNode
}

const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ className, variant = "glass", size = "icon", ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn(
          "rounded-full w-9 h-9 min-w-[2.25rem] min-h-[2.25rem] p-0 shadow-sm backdrop-blur-md active:scale-95 transition-all z-10",
          className
        )}
        {...props}
      />
    )
  }
)
ActionButton.displayName = "ActionButton"

const CloseButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ className, children, ...props }, ref) => (
    <ActionButton
      ref={ref}
      variant="glass"
      className={cn(
        "border-foreground/10 text-foreground/80 hover:text-foreground hover:bg-foreground/10",
        className
      )}
      {...props}
    >
      <X className="w-5 h-5" />
      <span className="sr-only">Close</span>
    </ActionButton>
  )
)
CloseButton.displayName = "CloseButton"

const BackButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  ({ className, children, ...props }, ref) => (
    <ActionButton
      ref={ref}
      variant="secondary"
      className={cn(
        "bg-secondary/80 hover:bg-secondary text-foreground",
        className
      )}
      {...props}
    >
      <ArrowLeft className="w-5 h-5" />
      <span className="sr-only">Back</span>
    </ActionButton>
  )
)
BackButton.displayName = "BackButton"

export { ActionButton, CloseButton, BackButton }
