import { CheckIcon } from 'lucide-react'
import { useMemo } from 'react'

import { Markdown } from '@/components/markdown'
import { parseReasoningSteps } from '@/lib/reasoning-steps'
import { cn } from '@/lib/utils'

/**
 * The model's thinking as a timeline of steps rather than a block of text.
 *
 * A long reasoning stream is a sequence of moves, and reading it as one
 * paragraph loses that. Each step gets a marker on a rail, a heading when the
 * model gave one, and muted body text — so the shape of the reasoning is
 * legible before a word of it is read.
 */
export function ReasoningTrace({
  text,
  isStreaming,
  isComplete,
}: {
  text: string
  isStreaming: boolean
  // The stream marked the reasoning part `done`: only then is static mode safe,
  // as it does not repair text cut off mid-token.
  isComplete: boolean
}) {
  const steps = useMemo(() => parseReasoningSteps(text), [text])
  if (steps.length === 0) return null

  return (
    <ol className="mt-1 space-y-3">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1
        const isRunning = isStreaming && isLast

        return (
          <li key={index} className="flex gap-2.5">
            <span className="flex flex-col items-center self-stretch">
              <span
                className={cn(
                  'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full',
                  isRunning ? 'bg-primary/15' : 'bg-muted',
                )}
              >
                {isRunning ? (
                  <span className="bg-primary size-1.5 animate-pulse rounded-full" />
                ) : (
                  <CheckIcon className="text-muted-foreground size-2.5" />
                )}
              </span>
              {!isLast && <span className="bg-border mt-1 w-px flex-1" />}
            </span>

            <div className="min-w-0 flex-1 pb-1">
              {step.title && <p className="text-foreground text-sm font-medium">{step.title}</p>}
              {step.body && (
                <Markdown
                  className="text-muted-foreground mt-1 text-sm leading-6"
                  mode={isRunning || !isComplete ? 'streaming' : 'static'}
                >
                  {step.body}
                </Markdown>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
