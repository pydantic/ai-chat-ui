import { useMemo } from 'react'

import { ToolCodeBlock } from '@/components/tool-code-block'

// Highlighting a payload this size costs more than it shows; it renders as text.
const LARGE_TOOL_OUTPUT_LENGTH = 20_000

/** Tool payloads as text — for the code block below, and for copying. */
export function stringifyToolOutput(output: unknown): string {
  try {
    const stringified: unknown = JSON.stringify(output, null, 2)
    return typeof stringified === 'string' ? stringified : String(output)
  } catch {
    return String(output)
  }
}

export function ToolOutputCode({ output }: { output: unknown }) {
  const code = useMemo(() => stringifyToolOutput(output), [output])

  if (code.length > LARGE_TOOL_OUTPUT_LENGTH) {
    // Focusable because it scrolls: a 24rem window onto a long payload is
    // otherwise only movable with a pointer.
    return (
      <pre
        tabIndex={0}
        className="custom-scrollbar max-h-96 overflow-auto p-4 font-mono text-xs break-words whitespace-pre-wrap focus-visible:-outline-offset-2"
      >
        {code}
      </pre>
    )
  }

  return <ToolCodeBlock code={code} language="json" />
}
