import { MoreHorizontalIcon, PencilIcon, PinIcon, PinOffIcon, Trash2Icon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useTapToOpenMenu } from '@/hooks/useTapToOpenMenu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { ConversationEntry } from '@/types'

interface ConversationMenuProps {
  conversation: ConversationEntry
  title: string
  onRename: (conversation: ConversationEntry) => void
  onTogglePin: (conversation: ConversationEntry) => void
  onDelete: (conversation: ConversationEntry) => void
}

/**
 * Per-row actions for a conversation. They live behind one hover-revealed
 * button so the list stays a list of titles, and every action is reachable by
 * keyboard through a menu rather than a row of icons.
 *
 * On a touch screen there is no hover to reveal it, so it stays visible: hidden,
 * it was still there to tap, and a tap on a row's right end opened a menu the
 * reader could not see instead of the conversation.
 */
export function ConversationMenu({ conversation, title, onRename, onTogglePin, onDelete }: ConversationMenuProps) {
  // A swipe that starts on the trigger scrolls the conversation list.
  const menu = useTapToOpenMenu()

  return (
    <DropdownMenu {...menu.menuProps}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Conversation options: ${title}`}
          className="text-muted-foreground hover:text-foreground data-[state=open]:bg-accent absolute top-1.5 right-1 size-7 opacity-0 transition-opacity group-hover/row:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100 group-data-[state=collapsed]:hidden pointer-coarse:top-1/2 pointer-coarse:size-11 pointer-coarse:-translate-y-1/2 pointer-coarse:opacity-100"
          onPointerDown={menu.triggerProps.onPointerDown}
          onClick={(event) => {
            // The row is a link; keep the menu from navigating.
            event.preventDefault()
            event.stopPropagation()
            menu.triggerProps.onClick()
          }}
        >
          <MoreHorizontalIcon className="size-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-44">
        <DropdownMenuItem
          className="pointer-coarse:min-h-11"
          onSelect={() => {
            onRename(conversation)
          }}
        >
          <PencilIcon className="size-3.5" />
          Rename
        </DropdownMenuItem>
        <DropdownMenuItem
          className="pointer-coarse:min-h-11"
          onSelect={() => {
            onTogglePin(conversation)
          }}
        >
          {conversation.pinned ? <PinOffIcon className="size-3.5" /> : <PinIcon className="size-3.5" />}
          {conversation.pinned ? 'Unpin' : 'Pin'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          className="pointer-coarse:min-h-11"
          onSelect={() => {
            onDelete(conversation)
          }}
        >
          <Trash2Icon className="size-3.5" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
