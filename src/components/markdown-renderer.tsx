import { type ComponentProps } from 'react'

import { Response } from '@/components/ai-elements/response'
import { rehypePlugins } from '@/lib/markdown-plugins'

/**
 * `rehypePlugins` is off the prop list on purpose: Streamdown replaces the list
 * wholesale, so a call site passing its own would drop sanitisation from a
 * component that renders untrusted model output. Rejecting it at the type level
 * keeps that from being a thing anyone can do by accident.
 */
export type MarkdownProps = Omit<ComponentProps<typeof Response>, 'rehypePlugins'>

/**
 * Model-authored markdown, rendered the way this app renders it.
 *
 * A thin wrapper over the vendored `Response` so the corrected rehype pipeline
 * (see `lib/markdown-plugins.ts`) is not something each call site has to
 * remember — a message rendered through the bare primitive would silently go
 * back to garbled math.
 *
 * Import `Markdown` from `markdown.tsx`, not this: this module is the only one
 * that reaches Streamdown, KaTeX and the remark/rehype stack, and it is loaded
 * on demand so none of that is in the bundle the welcome screen waits for.
 *
 * `mode` defaults to `static` here, where Streamdown's own default is
 * `streaming`. Streaming mode paints nothing on its first render and fills the
 * blocks in from an effect, inside a transition: right for text arriving token
 * by token, but every stored message then mounts empty and grows a frame later,
 * which shifted a reopened conversation by most of a screen. Static mode also
 * skips the repair streaming mode applies to markdown cut off mid-token, so it
 * is only for text the stream marked finished: a part still arriving, or one a
 * stopped run left short of `done`, keeps streaming mode.
 */
export function MarkdownRenderer({ mode = 'static', ...props }: MarkdownProps) {
  return <Response {...props} mode={mode} rehypePlugins={rehypePlugins} />
}
