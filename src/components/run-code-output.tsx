import { useId } from 'react'

import { ToolOutputCode } from '@/components/tool-output-code'
import { type RunCodeResult } from '@/lib/run-code-payload'

export { isRunCodeOutput } from '@/lib/run-code-payload'
export type { RunCodeResult } from '@/lib/run-code-payload'

interface RunCodeOutputProps {
  output: RunCodeResult
}

const LABEL = 'text-muted-foreground text-xs font-medium tracking-wide uppercase'

export function RunCodeOutput({ output }: RunCodeOutputProps) {
  const stdout = typeof output.output === 'string' ? output.output : ''
  const hasResult = 'result' in output && output.result !== undefined
  const outputId = useId()
  const resultId = useId()

  return (
    <div className="space-y-4 p-4">
      {stdout && (
        <div role="group" aria-labelledby={outputId} className="space-y-2">
          <p id={outputId} className={LABEL}>
            Output
          </p>
          {/* Focusable because it scrolls: past 24rem the rest of stdout is
              otherwise out of reach from the keyboard. */}
          <pre
            tabIndex={0}
            className="bg-background text-foreground custom-scrollbar max-h-96 overflow-auto rounded-md border p-4 font-mono text-xs break-words whitespace-pre-wrap focus-visible:-outline-offset-2"
          >
            {stdout}
          </pre>
        </div>
      )}
      {hasResult && (
        <div role="group" aria-labelledby={resultId} className="space-y-2">
          <p id={resultId} className={LABEL}>
            Result
          </p>
          <ToolOutputCode output={output.result} />
        </div>
      )}
    </div>
  )
}
