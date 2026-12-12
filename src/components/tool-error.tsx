import { ToolSection } from '@/components/tool-section'

/**
 * A failed tool call, shown where it happened.
 *
 * The message reads inline, in the card it belongs to: it is the one thing that
 * explains why the run went the way it did, so it is not worth a click and a
 * context switch to reach.
 */
export function ToolError({ errorText }: { errorText: string }) {
  return (
    // One tint, on the band. A second on the text box stacked to a pink the
    // error text could no longer clear 4.5:1 against.
    <ToolSection label="Error" copyText={errorText} className="border-destructive/20 bg-destructive/5">
      <pre
        tabIndex={0}
        className="text-destructive max-h-64 overflow-auto p-2 pr-9 font-mono text-xs break-words whitespace-pre-wrap focus-visible:-outline-offset-2"
      >
        {errorText}
      </pre>
    </ToolSection>
  )
}
