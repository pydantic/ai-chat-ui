import { useId } from 'react'

import type { ToolPart } from '@/components/ai-elements/tool'
import { CopyButton } from '@/components/copy-button'
import { ToolCodeBlock } from '@/components/tool-code-block'
import { Badge } from '@/components/ui/badge'
import { parseRunCodeInput } from '@/lib/run-code-payload'

interface RunCodeInputProps {
  input: ToolPart['input']
}

export function RunCodeInput({ input }: RunCodeInputProps) {
  const { code, restart } = parseRunCodeInput(input)
  const labelId = useId()

  return (
    // A labelled group rather than a heading: these labels name a block inside
    // one card, and as h4s every tool card skipped two levels of the outline.
    <div role="group" aria-labelledby={labelId} className="space-y-2 overflow-hidden p-4">
      <div className="flex items-center justify-between gap-2">
        <p id={labelId} className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
          Code
        </p>
        {restart && (
          <Badge variant="outline" className="text-xs">
            restart
          </Badge>
        )}
      </div>
      <div className="relative">
        <ToolCodeBlock code={code} language="python" showLineNumbers className="pr-12 pointer-coarse:pr-14" />
        <div className="absolute top-2 right-2">
          <CopyButton text={code} label="Copy code" />
        </div>
      </div>
    </div>
  )
}
