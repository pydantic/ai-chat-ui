import { useRef, useState, type PointerEvent } from 'react'

/**
 * Opens a Radix dropdown menu on a tap rather than on touch-down.
 *
 * Radix opens a dropdown on `pointerdown` whatever the pointer. A finger that
 * lands on the trigger to scroll what the trigger sits in (the composer's
 * control strip, the conversation list) therefore opened a modal menu instead,
 * and the open menu then locked the scroll. Touch and pen now open on `click`,
 * which the browser fires only once it has decided the gesture was a tap and
 * not a scroll. A mouse and the keyboard keep Radix's own behaviour.
 *
 * Spread `menuProps` on `DropdownMenu` and `triggerProps` on its trigger.
 */
export function useTapToOpenMenu() {
  const [open, setOpen] = useState(false)
  const tappedRef = useRef(false)

  return {
    menuProps: { open, onOpenChange: setOpen },
    triggerProps: {
      onPointerDown: (event: PointerEvent) => {
        tappedRef.current = event.pointerType !== 'mouse'
        // Radix skips its own handler when the event is already prevented.
        if (tappedRef.current) event.preventDefault()
      },
      onClick: () => {
        if (tappedRef.current) setOpen((value) => !value)
        tappedRef.current = false
      },
    },
  }
}
