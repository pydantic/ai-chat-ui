import { useMediaQuery } from '@uidotdev/usehooks'
import { ArrowDownIcon } from 'lucide-react'
import { useStickToBottomContext } from 'use-stick-to-bottom'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Jump back to the newest message once the reader has scrolled up.
 *
 * In place of the vendored `ConversationScrollButton`, for two reasons: that
 * button had no accessible name (an arrow glyph is all a screen reader found),
 * and it always glided down on a spring, reduced motion or not.
 */
export function ScrollToBottomButton({ className }: { className?: string }) {
  const { isAtBottom, scrollToBottom } = useStickToBottomContext()
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)')

  if (isAtBottom) return null

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label="Scroll to latest message"
      className={cn('absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full pointer-coarse:size-11', className)}
      onClick={() => {
        void scrollToBottom(reduceMotion ? 'instant' : undefined)
      }}
    >
      <ArrowDownIcon className="size-4" />
    </Button>
  )
}
