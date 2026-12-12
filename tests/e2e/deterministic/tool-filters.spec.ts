import { test, expect } from '@playwright/test'
import { sendMessage } from '../conversation'
import { showActivity, toolCard } from '../tools'

test.describe('tool filters', () => {
  test('hides a tool by name and reveals it inline', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'tool', 'What is the weather?')
    await showActivity(page)

    const card = toolCard(page, 'get_weather')
    await expect(card).toBeVisible()

    // Open the filter dialog and add a filter for get_weather.
    await page.getByRole('button', { name: 'Hidden tools' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('Tool name or glob (e.g. set_*)').fill('get_weather')
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()

    // Close the dialog (Escape) and assert the card collapsed into the hidden line.
    await page.keyboard.press('Escape')
    await expect(card).toBeHidden()
    const hiddenLine = page.getByText('1 tool hidden')
    await expect(hiddenLine).toBeVisible()

    // Reveal inline.
    await page.getByRole('button', { name: /1 tool hidden/ }).click()
    await expect(card).toBeVisible()
  })

  test('a hidden tool leaves the activity summary too', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'multi-tool', 'Do both')
    await expect(page.getByText('All tools completed successfully.')).toBeVisible()

    const summary = page.getByRole('button', { name: /^(Show|Hide) activity: / })
    await expect(summary).toContainText('get_weather, calculate')
    await showActivity(page)

    await page.getByRole('button', { name: 'Hidden tools' }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByPlaceholder('Tool name or glob (e.g. set_*)').fill('get_weather')
    await dialog.getByRole('button', { name: 'Add', exact: true }).click()
    await page.keyboard.press('Escape')

    // The card folds into the hidden line, and the line above the block stops
    // naming it: a summary that still reads "get_weather" hands straight back
    // what the filter was asked to take away.
    await expect(page.getByText('1 tool hidden')).toBeVisible()
    await expect(summary).toContainText('calculate')
    await expect(summary).not.toContainText('get_weather')
  })
})

test.describe('hiding a tool from its card', () => {
  test('can be undone from the toast it raises', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'tool', 'What is the weather?')
    await showActivity(page)

    const card = toolCard(page, 'get_weather')
    await card.hover()
    await card.getByRole('button', { name: 'Hide get_weather cards' }).click()
    await expect(card).toBeHidden()
    await expect(page.getByText('1 tool hidden')).toBeVisible()

    // Hiding reaches every conversation, so taking it back is one click rather
    // than a trip to the filters dialog.
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(card).toBeVisible()
    await expect(page.getByText('1 tool hidden')).toBeHidden()
  })

  test('the toast shows where keyboard focus is on its Undo', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'tool', 'What is the weather?')
    await showActivity(page)

    const card = toolCard(page, 'get_weather')
    await card.hover()
    await card.getByRole('button', { name: 'Hide get_weather cards' }).click()
    const undo = page.getByRole('button', { name: 'Undo' })
    await expect(undo).toBeVisible()

    // Sonner's hotkey moves focus to the toasts; Tab then walks into them.
    await page.keyboard.press('Alt+t')
    for (let step = 0; step < 5 && !(await undo.evaluate((el) => el === document.activeElement)); step++) {
      await page.keyboard.press('Tab')
    }
    await expect(undo).toBeFocused()
    // Sonner drew focus as a faint black shadow over `outline: 0`, which a dark
    // toast swallowed whole.
    await expect(undo).toHaveCSS('outline-style', 'solid')
    await expect(undo).toHaveCSS('outline-width', '2px')
  })

  test.describe('on a touch screen', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

    test('a tap at the end of the row opens the card instead of hiding the tool', async ({ page }) => {
      await page.goto('/')
      await sendMessage(page, 'tool', 'What is the weather?')
      await showActivity(page)

      const card = toolCard(page, 'get_weather')
      // There is no hover to reveal the control on a phone, so it is shown.
      await expect(card.getByRole('button', { name: 'Hide get_weather cards' })).toHaveCSS('opacity', '1')

      // The chevron's spot. The hide control used to lie on top of it, invisible
      // and 22px wide, so this tap filtered the tool out of every conversation.
      const header = card.getByRole('button', { name: /^get_weather/ })
      const box = await header.boundingBox()
      if (!box) throw new Error('tool card header has no box')
      await page.touchscreen.tap(box.x + box.width - 10, box.y + box.height / 2)

      await expect(card.getByRole('group', { name: 'Arguments' })).toBeVisible()
      await expect(page.getByText('1 tool hidden')).toBeHidden()
    })
  })
})
