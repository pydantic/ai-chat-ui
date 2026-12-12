import { useEffect, useState, useSyncExternalStore } from 'react'

import type { MarkdownProps } from '@/components/markdown-renderer'
import { getMarkdownRenderer, loadMarkdownRenderer, subscribeToMarkdownRenderer } from '@/lib/markdown-loader'
import { cn } from '@/lib/utils'

/**
 * Model-authored markdown, rendered the way this app renders it.
 *
 * The renderer itself (`markdown-renderer.tsx`) is loaded on demand: see
 * `lib/markdown-loader.ts`. Until it arrives, and if its chunk fails to load,
 * the text shows as plain text in the same type, so a reply is readable either
 * way. Each instance swaps on its own; a shared Suspense boundary above the
 * transcript would blank every message whenever a new one mounted first.
 */
export function Markdown({ mode, ...props }: MarkdownProps) {
  const Renderer = useSyncExternalStore(subscribeToMarkdownRenderer, getMarkdownRenderer)
  // Fixed when the instance mounts. Streamdown renders a streaming and a static
  // document as different trees, so a reply that switched mode as its stream
  // ended would remount, code blocks and all. A reply that arrived here keeps
  // streaming mode; the switch to static happens the next time it mounts.
  const [initialMode] = useState(mode)

  useEffect(() => {
    if (Renderer !== null) return
    loadMarkdownRenderer().catch(() => {
      // Logged by `loadMarkdownRenderer`; this instance stays plain text.
    })
  }, [Renderer])

  if (Renderer !== null) return <Renderer {...props} mode={initialMode} />

  // No `size-full`: the renderer's root carries it, and call sites that need it
  // gone override it with `h-auto` (see `Part.tsx`).
  return <div className={cn('break-words whitespace-pre-wrap', props.className)}>{props.children}</div>
}
