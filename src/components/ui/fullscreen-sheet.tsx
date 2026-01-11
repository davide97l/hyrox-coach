import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CloseButton } from "@/components/ui/action-button";

interface FullScreenSheetProps {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export function FullScreenSheet({ open, title, onClose, children, footer, className }: FullScreenSheetProps) {
  // Prevent background scroll when open
  React.useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] bg-background/95 backdrop-blur-lg">
      <div className="flex h-full flex-col" aria-modal="true" role="dialog">
        <header className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top,20px)] pb-3 border-b border-border">
          <h2 className="text-xl font-heading uppercase tracking-tight leading-none text-foreground">{title}</h2>
          <CloseButton onClick={onClose} aria-label="Close" />
        </header>
        <div className={cn("flex-1 overflow-auto px-4 pb-[calc(env(safe-area-inset-bottom,16px)+16px)] pt-4", className)}>
          {children}
        </div>
        {footer ? (
          <div className="border-t border-border px-4 pb-[calc(env(safe-area-inset-bottom,16px)+12px)] pt-3 bg-background/80 backdrop-blur-sm">
            {footer}
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
