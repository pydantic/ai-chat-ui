import { test, expect, type Locator } from '@playwright/test'
import { sendMessage } from '../conversation'
import { showActivity, toolCard } from '../tools'

// What a finger needs: 44 CSS px on each side, the size iOS and WCAG 2.5.5 use.
const TOUCH = 44

// Retried rather than read once: menus and popovers enter with a zoom from 95%,
// and a box measured mid-entrance is that much short.
async function expectSize(target: Locator, size: { min: number } | { exactly: number }) {
  await expect(target).toBeVisible()
  await expect(async () => {
    const box = await target.boundingBox()
    if (!box) throw new Error('target has no box')
    if ('min' in size) {
      expect(box.width).toBeGreaterThanOrEqual(size.min)
      expect(box.height).toBeGreaterThanOrEqual(size.min)
    } else {
      expect(box.width).toBe(size.exactly)
      expect(box.height).toBe(size.exactly)
    }
  }).toPass({ timeout: 2_000 })
}

test.describe('touch targets', () => {
  test.describe('on a touch screen', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

    test('the header, the composer and every message control are finger-sized', async ({ page }) => {
      await page.goto('/')
      for (const name of ['Toggle Sidebar', 'New chat', 'Toggle theme', 'Hidden tools']) {
        await expectSize(page.getByRole('button', { name }), { min: TOUCH })
      }
      await expectSize(page.getByRole('combobox', { name: 'Model' }), { min: TOUCH })
      await expectSize(page.getByRole('button', { name: /^Thinking effort/ }), { min: TOUCH })

      await sendMessage(page, 'tool', 'What is the weather?')
      for (const name of ['Edit message', 'Copy message', 'Copy response', 'Regenerate response']) {
        await expectSize(page.getByRole('button', { name }), { min: TOUCH })
      }

      await showActivity(page)
      const card = toolCard(page, 'get_weather')
      await expectSize(card.getByRole('button', { name: /^get_weather/ }), { min: TOUCH })
      await expectSize(card.getByRole('button', { name: 'Hide get_weather cards' }), { min: TOUCH })

      // A band's copy action sits beside its label, not over the payload: in the
      // corner at this size it covered the end of a long first line.
      await card.getByRole('button', { name: /^get_weather/ }).tap()
      const args = card.getByRole('group', { name: 'Arguments' })
      const copy = args.getByRole('button', { name: 'Copy arguments' })
      await expectSize(copy, { min: TOUCH })
      const copyBox = await copy.boundingBox()
      const payloadBox = await args.getByText('"San Francisco"').boundingBox()
      if (!copyBox || !payloadBox) throw new Error('copy action or payload has no box')
      expect(copyBox.y + copyBox.height).toBeLessThanOrEqual(payloadBox.y)

      // Disabled at rest, so a probe that skips disabled controls never sized it.
      await page.getByRole('textbox', { name: 'Message' }).fill('Another question')
      await expectSize(page.getByRole('button', { name: 'Send message' }), { min: TOUCH })
    })

    test('the conversation menu and its items are finger-sized', async ({ page }) => {
      await page.goto('/')
      await sendMessage(page, 'text', 'Menu sizes')
      await expect(page.getByText('Hello from the test server')).toBeVisible()

      await page.getByRole('button', { name: 'Toggle Sidebar' }).tap()
      const options = page.getByRole('button', { name: 'Conversation options: Menu sizes' })
      await expectSize(options, { min: TOUCH })
      await options.tap()
      for (const name of ['Rename', 'Pin', 'Delete']) {
        await expectSize(page.getByRole('menuitem', { name }), { min: TOUCH })
      }
    })
  })

  // The touch sizes are scoped to a coarse pointer: under a mouse the rows keep
  // their density.
  test('a mouse keeps the compact sizes', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'text', 'Compact sizes')
    await expectSize(page.getByRole('button', { name: 'Copy response' }), { exactly: 28 })
    await expectSize(page.getByRole('button', { name: 'Toggle Sidebar' }), { exactly: 28 })
  })
})
