import { EyeIcon, EyeOffIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'

interface HiddenToolsGroupProps {
  toolNames: string[]
  children: ReactNode
}

/**
 * Collapse a run of consecutive filtered tool parts into a single muted line.
 * Collapsed, it shows "N tools hidden" with a show toggle; expanded, it reveals
 * the real tool cards (`children`) inline plus a hide toggle.
 */
export function HiddenToolsGroup({ toolNames, children }: HiddenToolsGroupProps) {
  const [expanded, setExpanded] = useState(false)
  const count = toolNames.length
  const label = `${count} tool${count === 1 ? '' : 's'} hidden`
  // Named on the line itself: as a `title` the names only ever reached a mouse
  // hovering the row, never a keyboard, a touch screen or a screen reader.
  const names = [...new Set(toolNames)].join(', ')

  if (!expanded) {
    return (
      <button
        type="button"
        data-slot="hidden-tools-group"
        onClick={() => {
          setExpanded(true)
        }}
        className="my-2 flex max-w-full min-w-0 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors pointer-coarse:my-0 pointer-coarse:min-h-11"
      >
        <EyeOffIcon className="size-3.5 shrink-0" />
        <span className="shrink-0">{label}</span>
        <span className="min-w-0 truncate font-mono">{names}</span>
        <span className="shrink-0 underline underline-offset-2">show</span>
      </button>
    )
  }

  return (
    <div data-slot="hidden-tools-group" className="my-2 pointer-coarse:my-0">
      <button
        type="button"
        onClick={() => {
          setExpanded(false)
        }}
        className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors pointer-coarse:mb-0 pointer-coarse:min-h-11"
      >
        <EyeIcon className="size-3.5" />
        <span>{label}</span>
        <span className="underline underline-offset-2">hide</span>
      </button>
      {children}
    </div>
  )
}
