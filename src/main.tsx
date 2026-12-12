import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { stripBasePath } from '@/lib/base-path'
import { loadMarkdownRenderer } from '@/lib/markdown-loader'

// A stored conversation paints once the markdown renderer is in (see the load
// effect in `Chat.tsx`), so its fetch starts here, alongside React's first
// render, rather than after it: on a cold cache that is most of the margin
// between the renderer landing and the transcript giving up on it.
if (stripBasePath(window.location.pathname) !== '/') {
  loadMarkdownRenderer().catch(() => {
    // Logged by the loader; the transcript falls back to plain text.
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
