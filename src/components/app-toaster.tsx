import { useTheme } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'

/**
 * Toasts in the app's own theme.
 *
 * The vendored toaster reads its theme from `next-themes`, which this app never
 * mounts, so it fell back to the OS: a dark app raised light toasts. The prop
 * passed here wins over that read, and Sonner resolves `system` itself.
 */
export function AppToaster() {
  const { theme } = useTheme()
  return <Toaster richColors theme={theme} />
}
