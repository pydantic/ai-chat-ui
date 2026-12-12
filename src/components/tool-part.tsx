import { ToolApprovalPrompt } from '@/components/tool-approval-prompt'
import { ToolError } from '@/components/tool-error'
import { stringifyToolOutput, ToolOutputCode } from '@/components/tool-output-code'
import { ToolPartHeader } from '@/components/tool-part-header'
import { ToolSection } from '@/components/tool-section'
import { RunCodeInput } from '@/components/run-code-input'
import { isRunCodeOutput, RunCodeOutput } from '@/components/run-code-output'
import { Collapsible, CollapsibleContent } from '@/components/ui/collapsible'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useToolFilters } from '@/contexts/tool-filters'
import { cn } from '@/lib/utils'
import type { ChatAddToolApproveResponseFunction, DynamicToolUIPart, ToolUIPart } from 'ai'
import { EyeOffIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

// The card's whole border carries the state, so a run of cards can be scanned
// for the one that needs attention without reading a word. The whole border,
// not a bar down the left edge: on a rounded card a one-sided stripe reads as
// decoration, and the header already names the state in words.
const ACCENT: Partial<Record<(ToolUIPart | DynamicToolUIPart)['state'], string>> = {
  'input-available': 'border-primary/40',
  'approval-requested': 'border-warning/60',
  'output-error': 'border-destructive/40',
  'output-denied': 'border-destructive/40',
}

interface ToolPartProps {
  part: ToolUIPart | DynamicToolUIPart
  onApprovalResponse: ChatAddToolApproveResponseFunction
}

export function ToolPart({ part, onApprovalResponse }: ToolPartProps) {
  const approval = 'approval' in part ? part.approval : undefined
  const [open, setOpen] = useState(() => part.state === 'approval-requested' || Boolean(approval))
  const { addFilter, removeFilter } = useToolFilters()

  // Auto-open the card whenever an approval is requested — `defaultOpen` only
  // runs at mount, but the transition into `approval-requested` happens after
  // mount, so the prompt would otherwise stay collapsed.
  useEffect(() => {
    if (part.state === 'approval-requested') setOpen(true)
  }, [part.state])

  const toolName = part.type === 'dynamic-tool' ? part.toolName : part.type.split('-').slice(1).join('-')
  const isRunCode = toolName === 'run_code'
  // Only the copy action inside the open card needs this. Serialising it up
  // front made reopening a conversation walk every tool payload it holds,
  // including the collapsed ones nobody is looking at.
  const inputText = useMemo(() => (open ? stringifyToolOutput(part.input) : ''), [open, part.input])
  const hasOutput = part.state === 'output-available' || part.state === 'output-error'
  // Same reason, and the output is the larger of the two: unmemoized, every open
  // card re-serialized its whole result on every render — which is every
  // streamed chunk of every later reply — for a string only the copy button
  // ever reads.
  const outputText = useMemo(
    () => (open && hasOutput ? stringifyToolOutput(part.output) : ''),
    [open, hasOutput, part.output],
  )

  return (
    <Collapsible
      data-tool-name={toolName}
      open={open}
      onOpenChange={setOpen}
      className={cn(
        'not-prose group/tool-part bg-card relative w-full overflow-hidden rounded-xl border',
        ACCENT[part.state],
      )}
    >
      {/* The hide control sits beside the header, not over it. Laid over the
          row's right end at 22px, it caught taps aimed at the chevron on a
          phone, where it is invisible until hovered: the card vanished and
          the tool was filtered out of every conversation. After the header in
          tab order, so the first key pressed on a card opens it rather than
          hiding it. */}
      <div className="flex items-center">
        <ToolPartHeader toolName={toolName} state={part.state} input={part.input} errorText={part.errorText} />
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Hide ${toolName} cards`}
              onClick={() => {
                addFilter(toolName)
                // Hiding applies to every conversation, so it is one tap to take
                // back rather than a trip to the filters dialog.
                toast(`${toolName} cards hidden`, {
                  action: {
                    label: 'Undo',
                    onClick: () => {
                      removeFilter(toolName)
                    },
                  },
                })
              }}
              className="text-muted-foreground hover:text-foreground hover:bg-accent mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-md opacity-0 transition-opacity group-hover/tool-part:opacity-100 focus-visible:-outline-offset-2 focus-visible:opacity-100 pointer-coarse:mr-0 pointer-coarse:size-11 pointer-coarse:opacity-100"
            >
              <EyeOffIcon className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Hide {toolName} cards everywhere</TooltipContent>
        </Tooltip>
      </div>

      <CollapsibleContent>
        {open && (
          <>
            {/* A call still streaming its input has none yet, and
                `JSON.stringify(undefined)` is not a string — the band rendered
                empty with a Copy button that put the word "undefined" on the
                clipboard. */}
            {part.input !== undefined &&
              (isRunCode ? (
                <RunCodeInput input={part.input} />
              ) : (
                <ToolSection label="Arguments" copyText={inputText} contentClassName="bg-muted/40">
                  <ToolOutputCode output={part.input} />
                </ToolSection>
              ))}

            {approval && (
              <ToolApprovalPrompt
                approval={approval}
                toolName={toolName}
                state={part.state}
                onApprovalResponse={onApprovalResponse}
              />
            )}

            {part.errorText && <ToolError errorText={part.errorText} />}

            {hasOutput &&
              !part.errorText &&
              (isRunCode && isRunCodeOutput(part.output) ? (
                <RunCodeOutput output={part.output} />
              ) : (
                part.output !== undefined && (
                  <ToolSection
                    label="Result"
                    copyText={outputText}
                    contentClassName="bg-muted/40 overflow-x-auto [&_table]:w-full"
                  >
                    <ToolOutputCode output={part.output} />
                  </ToolSection>
                )
              ))}
          </>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}
