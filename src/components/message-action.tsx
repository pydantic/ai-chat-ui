import type { ReactNode } from 'react'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'

/**
 * One of the small helpers under a message — copy, regenerate, edit.
 *
 * They stay visible rather than appearing on hover: hover does not exist on
 * touch, and a permanently quiet icon costs less attention than a row that
 * materialises whenever the pointer drifts past. Quiet, not faint: the glyph is
 * the only thing that says what an icon button does, so it keeps the muted text
 * colour (well past 3:1) rather than a fade of it.
 *
 * 28px under a mouse, 44px under a finger: the row they sit in has the room,
 * and at 28px a phone user aiming for Copy could land on Edit.
 */
export function MessageAction({
  label,
  onClick,
  children,
  className,
}: {
  label: string
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          className={cn(
            'text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:ring-ring flex size-7 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:outline-none pointer-coarse:size-11',
            className,
          )}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}
