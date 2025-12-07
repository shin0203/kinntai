import * as React from "react"
import { cn } from "@/lib/utils"

export interface ToastProps {
  message: string
  variant?: "default" | "success" | "error"
  onClose?: () => void
}

export function Toast({ message, variant = "default", onClose }: ToastProps) {
  return (
    <div
      className={cn(
        "fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-md px-4 py-3 shadow-lg transition-all",
        variant === "success" && "bg-green-500 text-white",
        variant === "error" && "bg-destructive text-destructive-foreground",
        variant === "default" && "bg-primary text-primary-foreground"
      )}
    >
      <div className="flex items-center gap-2">
        <span>{message}</span>
        {onClose && (
          <button
            onClick={onClose}
            className="ml-2 text-sm font-semibold hover:opacity-80"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}

