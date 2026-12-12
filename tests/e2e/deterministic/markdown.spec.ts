import { test, expect } from '@playwright/test'
import { chat, sendMessage, waitForPersisted } from '../conversation'

declare global {
  interface Window {
    rawMarkdownSeen?: boolean
  }
}

test.describe('markdown rendering', () => {
  test('a reopened conversation never shows its replies as raw markdown', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'markdown', 'Show me some markdown')
    await expect(page.getByRole('link', { name: 'link to the docs' })).toBeVisible()
    await waitForPersisted(page)

    // The renderer is loaded on demand, and a reopened conversation waits for it
    // instead of painting its replies as source first. Watch every node the page
    // ever attaches: the link's markdown source must not be among them, not even
    // for the frame between the history loading and the renderer arriving.
    await page.addInitScript(() => {
      window.rawMarkdownSeen = false
      const source = '[link to the docs]('
      new MutationObserver((records) => {
        for (const record of records) {
          const nodes = record.type === 'characterData' ? [record.target] : [...record.addedNodes]
          if (nodes.some((node) => node.textContent?.includes(source))) window.rawMarkdownSeen = true
        }
      }).observe(document, { childList: true, subtree: true, characterData: true })
    })
    await page.reload()

    await expect(page.getByRole('link', { name: 'link to the docs' })).toBeVisible()
    await expect(page.getByRole('math').first()).toBeVisible()
    expect(await page.evaluate(() => window.rawMarkdownSeen)).toBe(false)
  })

  test('a reply stopped mid-way through a bold span still renders it when reopened', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'cut-markdown', 'Answer, then stop')

    // The run pauses on `**cut off`, inside a bold span it has not closed.
    await expect(page.getByText('cut off')).toBeVisible()
    await page.getByRole('button', { name: 'Stop generating' }).click()
    await waitForPersisted(page)
    await page.reload()

    // A finished reply reopens in Streamdown's static mode, which renders
    // faster but skips the repair that closes a span cut off mid-way; this one
    // never finished, and printed its raw `**` when it got static mode too.
    await expect(chat(page).getByText('The answer is cut off', { exact: true })).toBeVisible()
    await expect(chat(page).getByText('**cut off')).toBeHidden()
  })

  test('typesets math instead of printing its source next to it', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'markdown', 'Show me some markdown')

    // Typeset as MathML, which the browser lays out natively.
    // The fixture renders several equations; the first is `E = mc^2`.
    const math = page.locator('math').first()
    await expect(math).toBeVisible()
    await expect(math).toHaveAttribute('display', 'block')

    // The regression this guards: KaTeX also emits the LaTeX source and, before
    // the elements carrying it were allowed through sanitisation, both it and a
    // second unstyled rendering showed up as text — `$$E = mc^2$$` read as
    // "E=mc2E = mc^2E=mc2".
    // The source is still in the document — MathML keeps it for assistive tech
    // and copy-paste — but it must not be laid out.
    await expect(page.getByText('mc^2')).toBeHidden()
    await expect(page.getByText('E=mc2', { exact: true }).first()).toBeVisible()
  })

  test('keeps the layout attributes matrices and aligned equations need', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'markdown', 'Show me some markdown')

    // Sanitisation runs over the typeset output, and anything it drops the
    // browser lays out with defaults instead — columns of a matrix collapse to
    // even spacing. Every attribute KaTeX emits has to survive.
    const table = page.locator('mtable').first()
    await expect(table).toHaveAttribute('columnalign', /\w/)
    await expect(table).toHaveAttribute('columnspacing', /\w/)
    await expect(table).toHaveAttribute('rowspacing', /\w/)
  })

  test('keeps links and inline code intact', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'markdown', 'Show me some markdown')

    // Sanitisation runs over model output; these are the attributes it has to
    // let through for a reply to be readable at all.
    await expect(page.getByRole('link', { name: 'link to the docs' })).toHaveAttribute(
      'href',
      'https://ai.pydantic.dev/',
    )
    await expect(page.getByText('inline code')).toBeVisible()
  })
})
