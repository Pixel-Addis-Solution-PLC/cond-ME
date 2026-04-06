import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { ChevronDownIcon, ChevronUpIcon, CheckIcon } from "lucide-react"
import { cn } from "@/lib/utils"

const Select = SelectPrimitive.Root

/* ---------------- GROUP ---------------- */
function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      className={cn("p-1.5 space-y-1", className)}
      {...props}
    />
  )
}

/* ---------------- VALUE ---------------- */
function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      className={cn("flex flex-1 text-left", className)}
      {...props}
    />
  )
}

/* ---------------- TRIGGER ---------------- */
function SelectTrigger({
  className,
  children,
  ...props
}: SelectPrimitive.Trigger.Props) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        "flex w-full items-center justify-between rounded-sm border border-gray-200 bg-white px-4 py-1 text-sm font-medium",
        "outline-none transition-all",
        "focus:ring-2 focus:ring-primary/20 focus:border-primary",
        "data-placeholder:text-gray-400",
        className
      )}
      {...props}
    >
      {children}

      <SelectPrimitive.Icon>
        <ChevronDownIcon className="size-4 text-gray-500" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

/* ---------------- CONTENT ---------------- */
function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<SelectPrimitive.Positioner.Props, "align" | "side" | "sideOffset">) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        className="z-50"
      >
        <SelectPrimitive.Popup
          className={cn(
            "w-(--anchor-width) rounded-sm bg-white border border-gray-100 p-1.5",
            "animate-in fade-in zoom-in-95",
            className
          )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

/* ---------------- ITEM ---------------- */
function SelectItem({
  className,
  children,
  ...props
}: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      className={cn(
        "flex w-full items-center gap-2 px-3 py-1.5 text-sm font-medium cursor-pointer",
        "rounded-lg transition-all",

        // hover (subtle gray)
        "data-[highlighted]:bg-gray-100",

        // selected (teal pill look)
        "data-[selected]:bg-primary/90 data-[selected]:text-white",

        // disabled
        "data-disabled:pointer-events-none data-disabled:opacity-50",

        className
      )}
      {...props}
    >
      {/* check icon */}
      <SelectPrimitive.ItemIndicator>
        <CheckIcon className="size-4 text-white" />
      </SelectPrimitive.ItemIndicator>

      <SelectPrimitive.ItemText className="flex-1">
        {children}
      </SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

/* ---------------- SEPARATOR ---------------- */
function SelectSeparator({
  className,
  ...props
}: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      className={cn("my-1 h-px bg-gray-100", className)}
      {...props}
    />
  )
}

/* ---------------- SCROLL BUTTONS ---------------- */
function SelectScrollUpButton(
  props: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>
) {
  return (
    <SelectPrimitive.ScrollUpArrow className="flex justify-center py-1">
      <ChevronUpIcon className="size-4 text-gray-400" />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton(
  props: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>
) {
  return (
    <SelectPrimitive.ScrollDownArrow className="flex justify-center py-1">
      <ChevronDownIcon className="size-4 text-gray-400" />
    </SelectPrimitive.ScrollDownArrow>
  )
}

/* ---------------- EXPORT ---------------- */
export {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
}