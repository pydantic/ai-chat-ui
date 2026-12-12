import { memo, type CSSProperties } from 'react'
import SyntaxHighlighter from 'react-syntax-highlighter/dist/esm/prism-light'
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json'
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python'

import { cn } from '@/lib/utils'

// The light build with only the two grammars tool payloads use. The full
// `Prism` export bundles every grammar refractor ships (~300 of them), which
// made it the largest thing in the entry chunk.
SyntaxHighlighter.registerLanguage('json', json)
SyntaxHighlighter.registerLanguage('python', python)

const token = (name: string): CSSProperties => ({ color: `var(--code-${name})` })

/**
 * Prism token colours as CSS variables (`--code-*` in index.css), so one
 * highlighter follows the theme instead of rendering a light and a dark copy of
 * every block and hiding one. The values are AA-checked per theme there.
 */
const THEME: Record<string, CSSProperties> = {
  'code[class*="language-"]': { color: 'var(--code-text)', background: 'none', fontFamily: 'inherit' },
  // No background here: inline styles would beat the panel's `bg-background`.
  'pre[class*="language-"]': { color: 'var(--code-text)', margin: 0, overflow: 'auto' },
  comment: token('comment'),
  prolog: token('comment'),
  cdata: token('comment'),
  punctuation: token('text'),
  property: token('property'),
  tag: token('property'),
  symbol: token('property'),
  deleted: token('property'),
  important: token('property'),
  number: token('number'),
  boolean: token('number'),
  constant: token('number'),
  'class-name': token('number'),
  'attr-name': token('number'),
  atrule: token('number'),
  string: token('string'),
  char: token('string'),
  builtin: token('string'),
  inserted: token('string'),
  regex: token('string'),
  selector: token('string'),
  'attr-value': token('string'),
  keyword: token('keyword'),
  function: token('function'),
  variable: token('function'),
  operator: token('function'),
  decorator: token('function'),
  url: token('url'),
}

const LINE_NUMBERS: CSSProperties = {
  color: 'var(--muted-foreground)',
  minWidth: '2.5em',
  paddingRight: '1em',
}

interface ToolCodeBlockProps {
  code: string
  language: 'json' | 'python'
  showLineNumbers?: boolean
  className?: string
}

/**
 * A highlighted tool payload: arguments, results, `run_code` source.
 *
 * The block scrolls on its own when the code is wider or taller than its box,
 * so it takes keyboard focus: a region only a mouse wheel can move hides the
 * end of every long line from keyboard users.
 */
export const ToolCodeBlock = memo(function ToolCodeBlock({
  code,
  language,
  showLineNumbers = false,
  className,
}: ToolCodeBlockProps) {
  return (
    <SyntaxHighlighter
      language={language}
      style={THEME}
      showLineNumbers={showLineNumbers}
      lineNumberStyle={LINE_NUMBERS}
      tabIndex={0}
      // The outline is drawn inside the box: the sections these sit in clip
      // their overflow, which would cut an outside ring off.
      className={cn(
        'bg-background custom-scrollbar rounded-md border p-4 font-mono text-sm focus-visible:-outline-offset-2',
        className,
      )}
      codeTagProps={{ className: 'font-mono' }}
    >
      {code}
    </SyntaxHighlighter>
  )
})
