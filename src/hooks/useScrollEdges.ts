import { useEffect, useRef, useState } from 'react'

export interface ScrollEdges {
  /** Content is scrolled past on the left. */
  start: boolean
  /** More content waits past the right edge. */
  end: boolean
}

/**
 * Which ends of a horizontal scroller have content past them.
 *
 * A strip that scrolls with its scrollbar hidden gives no sign there is more to
 * see; this reports the clipped ends so the strip can fade them. It re-measures
 * on scroll, on resize, and when the strip's contents change (the model list
 * landing, or a model with a different set of tools).
 */
export function useScrollEdges<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [edges, setEdges] = useState<ScrollEdges>({ start: false, end: false })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const update = () => {
      const start = el.scrollLeft > 1
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
    }

    const resize = new ResizeObserver(update)
    const observeAll = () => {
      resize.disconnect()
      resize.observe(el)
      for (const child of el.children) resize.observe(child)
    }
    const mutation = new MutationObserver(() => {
      observeAll()
      update()
    })

    observeAll()
    mutation.observe(el, { childList: true, subtree: true })
    el.addEventListener('scroll', update, { passive: true })
    update()

    return () => {
      el.removeEventListener('scroll', update)
      resize.disconnect()
      mutation.disconnect()
    }
  }, [])

  return [ref, edges] as const
}
