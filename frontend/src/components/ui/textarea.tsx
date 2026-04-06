import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full  border border-gray-500 border-2 bg-transparent px-3 py-2.5 text-sm transition-all outline-none placeholder:text-gray-400/80 placeholder:font-normal focus-visible:border-primary/30 focus-visible:ring-4 focus-visible:ring-primary/5 disabled:cursor-not-allowed disabled:bg-gray-50/50 disabled:opacity-50 shadow-none",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
