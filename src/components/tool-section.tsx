import { useId, type ReactNode } from 'react'

import { CopyButton } from '@/components/copy-button'
import { cn } from '@/lib/utils'

interface ToolSectionProps {
  label: string
  /** Raw text behind the section, offered as a copy action when present. */
  copyText?: string
  children: ReactNode
  className?: string
  /** Extra classes for the content box the copy action sits in. */
  contentClassName?: string
}

/**
 * One labelled band inside an expanded tool card — Arguments, Result, Error.
 *
 * The label is what lets a reader skim a long agent run without parsing JSON,
 * and each band carries its own copy action because the thing people do with a
 * tool payload is take it somewhere else. The action sits in the corner of the
 * content it copies, the way a code block's does, rather than floating above
 * next to the label where it is ambiguous which block it belongs to.
 *
 * The band is a labelled group, not a headed section: as an h4 under the page's
 * h1 every card skipped two outline levels, and a long run filled the heading
 * list with "Arguments, Result, Arguments…".
 *
 * Under a finger the action moves up to the end of the label's row instead. With
 * no hover to hide it, a 44px button in the content's corner covered the end of
 * any long first line; beside its own band's label it is still unambiguous.
 */
export function ToolSection({ label, copyText, children, className, contentClassName }: ToolSectionProps) {
  const labelId = useId()
  const copy = copyText && <CopyButton text={copyText} label={`Copy ${label.toLowerCase()}`} />

  return (
    <div role="group" aria-labelledby={labelId} className={cn('border-t px-3 py-2.5', className)}>
      <div className="mb-1.5 flex items-center justify-between gap-2 pointer-coarse:mb-0">
        <p id={labelId} className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          {label}
        </p>
        {copy && <div className="hidden pointer-coarse:block">{copy}</div>}
      </div>
      <div className={cn('group/content relative overflow-hidden rounded-md', contentClassName)}>
        {copy && (
          <div className="absolute top-1 right-1 z-10 opacity-0 transition-opacity group-hover/content:opacity-100 focus-within:opacity-100 pointer-coarse:hidden">
            {copy}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
