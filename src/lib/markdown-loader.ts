import type { ComponentType } from 'react'

import type { MarkdownProps } from '@/components/markdown-renderer'

/**
 * On-demand loading for the markdown renderer.
 *
 * Streamdown pulls in KaTeX, parse5, marked and the whole remark/rehype stack:
 * about half the app's JavaScript, none of which the welcome screen uses. It
 * lives in its own chunk, fetched once the page is idle, or straight away when
 * the URL opens a stored conversation.
 *
 * This is a module-level store rather than `React.lazy` because of how the
 * chunk can fail. The CDN build fetches it cross-origin from jsdelivr, and a
 * rejected `lazy` import throws to the nearest error boundary — there is none
 * around the transcript, so a dropped request would unmount the whole app — and
 * then caches the rejection, so it never tries again. Here a failure leaves
 * `Markdown` showing plain text, and the next message to mount retries.
 */

type Renderer = ComponentType<MarkdownProps>

let renderer: Renderer | null = null
let loading: Promise<Renderer> | null = null
const listeners = new Set<() => void>()

/** Fetches the renderer chunk once; rejects if it fails, and a later call tries again. */
export function loadMarkdownRenderer(): Promise<Renderer> {
  if (renderer !== null) return Promise.resolve(renderer)
  loading ??= import('@/components/markdown-renderer').then(
    (module) => {
      renderer = module.MarkdownRenderer
      loading = null
      for (const listener of listeners) listener()
      return module.MarkdownRenderer
    },
    (error: unknown) => {
      loading = null
      console.error('Failed to load the markdown renderer; showing plain text:', error)
      throw error
    },
  )
  return loading
}

export function subscribeToMarkdownRenderer(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getMarkdownRenderer(): Renderer | null {
  return renderer
}

/**
 * Resolves when the renderer is ready, when it fails, or after `timeoutMs`,
 * whichever comes first. Never rejects: whoever waits on this is holding
 * something back to avoid a flash of raw markdown, and should stop holding it
 * if the chunk is slow or broken.
 */
export function markdownRendererReady(timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, timeoutMs)
    const done = () => {
      clearTimeout(timer)
      resolve()
    }
    loadMarkdownRenderer().then(done, done)
  })
}

/**
 * Fetches the renderer once the browser is idle, so the first reply does not
 * wait on it. Returns a cancel function for effect cleanup.
 *
 * `requestIdleCallback` is feature-detected: Safari has historically shipped
 * without it, and calling it there would throw.
 */
export function prefetchMarkdownRendererWhenIdle(): () => void {
  const start = () => {
    loadMarkdownRenderer().catch(() => {
      // Logged by `loadMarkdownRenderer`; the next message to mount retries.
    })
  }
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(start, { timeout: 2000 })
    return () => {
      window.cancelIdleCallback(id)
    }
  }
  const id = window.setTimeout(start, 500)
  return () => {
    window.clearTimeout(id)
  }
}
