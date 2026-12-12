import type { ChatStatus } from 'ai'
import { FilterIcon, SquareIcon } from 'lucide-react'
import type { ReactNode, RefObject, SyntheticEvent } from 'react'

import {
  PromptInput,
  PromptInputButton,
  PromptInputModelSelect,
  PromptInputModelSelectContent,
  PromptInputModelSelectItem,
  PromptInputModelSelectTrigger,
  PromptInputModelSelectValue,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from '@/components/ai-elements/prompt-input'
import { EffortMeter } from '@/components/effort-meter'
import { ToolToggleBar } from '@/components/tool-toggle-bar'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useScrollEdges } from '@/hooks/useScrollEdges'
import type { ThinkingEffort } from '@/lib/generated/thinking-effort.gen'
import type { BuiltinTool, ModelConfig } from '@/types'

interface ChatComposerProps {
  input: string
  onInputChange: (value: string) => void
  onSubmit: (event: SyntheticEvent) => void
  onStop: () => void
  status: ChatStatus
  textareaRef: RefObject<HTMLTextAreaElement | null>
  models: ModelConfig[]
  model: string
  onModelChange: (value: string) => void
  effort: ThinkingEffort
  onEffortChange: (value: ThinkingEffort) => void
  availableTools: BuiltinTool[]
  enabledTools: string[]
  onToggleTool: (id: string) => void
  onOpenFilters: () => void
  hiddenToolCount: number
  /** True while /api/configure is in flight; false once it lands or fails. */
  isLoadingModels: boolean
  /** Token usage for the conversation, shown alongside the keyboard hint. */
  usage?: ReactNode
  /** Hidden on the welcome screen, where the suggestion chips sit in this spot. */
  showHint?: boolean
  /**
   * False while the conversation's history has not arrived. Sending then would
   * go out without it, and the reply would be saved over what failed to load.
   */
  canSend?: boolean
}

/**
 * The composer: message box plus the run settings that apply to the next
 * message (model, thinking effort, builtin tools) and the filter escape hatch.
 */
export function ChatComposer({
  input,
  onInputChange,
  onSubmit,
  onStop,
  status,
  textareaRef,
  models,
  model,
  onModelChange,
  effort,
  onEffortChange,
  availableTools,
  enabledTools,
  onToggleTool,
  onOpenFilters,
  hiddenToolCount,
  isLoadingModels,
  usage,
  showHint = true,
  canSend = true,
}: ChatComposerProps) {
  const isBusy = status === 'submitted' || status === 'streaming'
  const [toolsRef, edges] = useScrollEdges<HTMLDivElement>()

  return (
    // `px-4` matches `ConversationContent`, so the composer's border sits on the
    // same left and right edges as the messages above it. Without it the
    // composer was 16px wider on each side — a visible step between the box you
    // type into and the column it lands in.
    <div className="mx-auto w-full max-w-3xl px-4">
      {/* Focus on the message field reads as the border turning the ring colour
          plus a 1px ring: 2px in all, opaque. The faded halo it replaces
          measured 1.2:1, on the one field that holds focus almost all the time.
          Only the field lights the box: a focused toolbar control draws its own
          ring, and lighting both read as two rings at once. */}
      <PromptInput
        onSubmit={onSubmit}
        className="ring-ring rounded-2xl shadow-sm transition-[border-color,box-shadow] duration-150 has-focus-visible:ring-0 has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-1"
      >
        <PromptInputTextarea
          // The vendored Textarea floors at min-h-16, which left a band of dead
          // space under a one-line draft; grow from a single line instead.
          className="min-h-11 px-3.5 py-3"
          ref={textareaRef}
          onChange={(e) => {
            onInputChange(e.target.value)
          }}
          value={input}
          // The placeholder is a prompt, not a name: it disappears with the
          // first keystroke.
          aria-label="Message"
          autoFocus={true}
        />
        {/* 6px of padding rather than 4px: the controls' focus ring and its
            gap reach 5px, and the box above clips anything past its edge. */}
        <PromptInputToolbar className="gap-2 p-1.5">
          <PromptInputTools className="min-w-0 flex-1">
            {/* The run controls scroll sideways on a narrow screen instead of
                pushing the send button off the edge, and fade at whichever end
                hides more: with the scrollbar hidden, the model picker and
                effort sat off-screen on a phone with nothing to say so. The
                scroller clips on both axes, so it carries padding (cancelled by
                the negative margin) for its children's focus rings to draw
                into. */}
            <div
              ref={toolsRef}
              data-overflow-start={edges.start || undefined}
              data-overflow-end={edges.end || undefined}
              className="edge-fade-x no-scrollbar -m-1.5 flex min-w-0 flex-1 items-center gap-1 overflow-x-auto p-1.5 [&>*]:shrink-0"
            >
              <Tooltip>
                <TooltipTrigger asChild>
                  <PromptInputButton
                    variant="ghost"
                    aria-label="Hidden tools"
                    onClick={onOpenFilters}
                    className="pointer-coarse:h-11 pointer-coarse:min-w-11"
                  >
                    <FilterIcon className="size-4" />
                    {hiddenToolCount > 0 && <span className="text-xs tabular-nums">{hiddenToolCount}</span>}
                  </PromptInputButton>
                </TooltipTrigger>
                <TooltipContent>Hidden tools</TooltipContent>
              </Tooltip>

              <ToolToggleBar tools={availableTools} enabled={enabledTools} onToggle={onToggleTool} />

              {/* Hold the model select's footprint while /api/configure is in
                  flight, so the toolbar does not jump once it lands. */}
              {isLoadingModels && <Skeleton className="h-8 w-24 rounded-lg pointer-coarse:h-11" />}

              {models.length > 0 && model && (
                <PromptInputModelSelect onValueChange={onModelChange} value={model}>
                  {/* A combobox does not take its name from the value it
                      shows, so without a label it was announced as nothing at
                      all. The chevron is the only cue this borderless trigger
                      is a picker, so it keeps full strength. */}
                  {/* The vendored trigger sets its height from `data-size`,
                      which outranks a bare height class: the touch size has
                      to name the same attribute to apply. */}
                  <PromptInputModelSelectTrigger
                    aria-label="Model"
                    className="pointer-coarse:data-[size=default]:h-11 [&_svg]:opacity-100"
                  >
                    <PromptInputModelSelectValue />
                  </PromptInputModelSelectTrigger>
                  <PromptInputModelSelectContent>
                    {models.map((entry) => (
                      <PromptInputModelSelectItem key={entry.id} value={entry.id} className="pointer-coarse:min-h-11">
                        {entry.name}
                      </PromptInputModelSelectItem>
                    ))}
                  </PromptInputModelSelectContent>
                </PromptInputModelSelect>
              )}

              <EffortMeter value={effort} onValueChange={onEffortChange} />
            </div>
          </PromptInputTools>

          {/* While a run is in flight the submit button is disabled (there is no
              draft to send), which used to leave no way to stop it. Swap it for
              a real stop control instead. */}
          {isBusy ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <PromptInputSubmit
                  type="button"
                  aria-label="Stop generating"
                  onClick={onStop}
                  className="shrink-0 pointer-coarse:size-11"
                >
                  <SquareIcon className="size-4 fill-current" />
                </PromptInputSubmit>
              </TooltipTrigger>
              <TooltipContent>Stop generating</TooltipContent>
            </Tooltip>
          ) : (
            // `status` is deliberately not forwarded: the busy states are handled
            // above, and the only one left that the button reacts to is `error`,
            // which swaps the paper plane for an X. The failure already has a card
            // of its own with Retry and Continue on it — a red X on the send
            // button reads as "cancel", on a control that still sends.
            <PromptInputSubmit
              disabled={!input.trim() || !model || !canSend}
              aria-label="Send message"
              className="shrink-0 pointer-coarse:size-11"
            />
          )}
        </PromptInputToolbar>
      </PromptInput>

      {/* Hint centred, usage pinned right: a three-column grid keeps the hint
          centred on the composer even when the usage chip is present. */}
      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <span />
        {showHint ? (
          <p className="text-muted-foreground hidden text-center text-xs sm:block">
            <kbd className="font-sans">Enter</kbd> to send &middot; <kbd className="font-sans">Shift</kbd> +{' '}
            <kbd className="font-sans">Enter</kbd> for a new line
          </p>
        ) : (
          <span />
        )}
        <div className="justify-self-end">{usage}</div>
      </div>
    </div>
  )
}
