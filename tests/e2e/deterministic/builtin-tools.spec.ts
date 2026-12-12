import { test, expect } from '@playwright/test'
import { requestBody } from '../conversation'

// The default model (`text`, first in the registry) is the one the test server
// advertises a builtin tool for, so no model selection is needed here.
test.describe('builtin tools', () => {
  test('a tool toggles on from the composer and is sent with the message', async ({ page }) => {
    await page.goto('/')

    const webSearch = page.getByRole('button', { name: 'Web search' })
    await expect(webSearch).toHaveAttribute('aria-pressed', 'false')

    await webSearch.click()
    await expect(webSearch).toHaveAttribute('aria-pressed', 'true')

    const requestPromise = page.waitForRequest('**/api/chat')
    const input = page.getByPlaceholder('What would you like to know?')
    await input.fill('Look something up')
    await input.press('Enter')

    const body = requestBody(await requestPromise)
    expect(body.builtinTools).toEqual(['web_search'])
  })

  test('clicking the chip again turns the tool back off', async ({ page }) => {
    await page.goto('/')

    const webSearch = page.getByRole('button', { name: 'Web search' })
    await webSearch.click()
    await expect(webSearch).toHaveAttribute('aria-pressed', 'true')

    await webSearch.click()
    await expect(webSearch).toHaveAttribute('aria-pressed', 'false')

    const requestPromise = page.waitForRequest('**/api/chat')
    const input = page.getByPlaceholder('What would you like to know?')
    await input.fill('Never mind')
    await input.press('Enter')

    const body = requestBody(await requestPromise)
    expect(body.builtinTools).toEqual([])
  })

  test.describe('on a touch screen', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

    test('a swipe that starts on the overflow trigger scrolls the strip instead of opening it', async ({ page }) => {
      await page.goto('/')
      await page.getByRole('combobox', { name: 'Model' }).tap()
      await page.getByRole('option', { name: 'markdown', exact: true }).tap()
      await expect(page.getByRole('listbox')).toBeHidden()

      // At 390px the run controls overflow their strip, which scrolls sideways.
      // Radix opens a dropdown on touch-down, so a swipe that landed on this
      // trigger opened its menu, and the open menu then locked the scroll.
      const more = page.getByRole('button', { name: '1 more tool', exact: true })
      const before = await more.boundingBox()
      if (!before) throw new Error('overflow trigger has no box')
      const x = before.x + before.width / 2
      const y = before.y + before.height / 2
      const cdp = await page.context().newCDPSession(page)
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let step = 1; step <= 10; step++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - step * 12, y }] })
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

      await expect(page.getByRole('menu')).toBeHidden()
      await expect.poll(async () => (await more.boundingBox())?.x ?? before.x).toBeLessThan(before.x - 40)

      // A tap still opens it.
      await more.tap()
      await expect(page.getByRole('menuitemcheckbox', { name: 'URL context' })).toBeVisible()
    })
  })

  test('overflow tools carry their on/off state, not just a check icon', async ({ page }) => {
    await page.goto('/')

    // `markdown` advertises four tools; three fit the bar and the rest move into
    // the overflow menu.
    await page
      .getByRole('combobox')
      .filter({ hasNotText: /^Effort:/ })
      .click()
    await page.getByRole('option', { name: 'markdown', exact: true }).click()

    // Named by the count it shows ("+1" reads "1 more tool").
    await page.getByRole('button', { name: '1 more tool', exact: true }).click()

    // These rows were plain menu items whose state lived in an unlabelled check
    // icon, so a screen reader read an enabled tool exactly like a disabled one.
    const urlContext = page.getByRole('menuitemcheckbox', { name: 'URL context' })
    await expect(urlContext).toHaveAttribute('aria-checked', 'false')

    await urlContext.click()
    await expect(urlContext).toHaveAttribute('aria-checked', 'true')

    // The menu stays open so several can be flipped in one visit.
    await expect(urlContext).toBeVisible()
    await page.keyboard.press('Escape')

    const requestPromise = page.waitForRequest('**/api/chat')
    const input = page.getByPlaceholder('What would you like to know?')
    await input.fill('Read that page')
    await input.press('Enter')

    const body = requestBody(await requestPromise)
    expect(body.builtinTools).toEqual(['url_context'])
  })
})
