import * as React from 'react'
import { createContext, useContext, useEffect, useState } from 'react'
import { z } from 'zod'

const themeSchema = z.enum(['dark', 'light', 'system'])
type Theme = z.infer<typeof themeSchema>

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
  storageKey?: string
}

interface ThemeProviderState {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const initialState: ThemeProviderState = {
  theme: 'system',
  setTheme: () => null,
}

const ThemeProviderContext = createContext<ThemeProviderState>(initialState)

export function resolveStoredTheme(stored: string | null, defaultTheme: Theme): Theme {
  const result = themeSchema.safeParse(stored)
  return result.success ? result.data : defaultTheme
}

export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'vite-ui-theme',
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(() =>
    resolveStoredTheme(window.localStorage.getItem(storageKey), defaultTheme),
  )

  useEffect(() => {
    const root = window.document.documentElement
    const apply = (resolved: 'light' | 'dark') => {
      root.classList.remove('light', 'dark')
      root.classList.add(resolved)
    }

    if (theme !== 'system') {
      apply(theme)
      return
    }

    // "System" follows the OS while the app is open, not just at load: read
    // once, an OS that switched to dark at sunset left the app light until the
    // next reload.
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const sync = () => {
      apply(query.matches ? 'dark' : 'light')
    }
    sync()
    query.addEventListener('change', sync)
    return () => {
      query.removeEventListener('change', sync)
    }
  }, [theme])

  const value = {
    theme,
    setTheme: (theme: Theme) => {
      window.localStorage.setItem(storageKey, theme)
      setTheme(theme)
    },
  }

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext)

  return context
}
