import { test, expect, type Page } from '@playwright/test'
import { sendMessage } from '../conversation'
import { showActivity, toolCard } from '../tools'

// What the reader sees: the colour of the page behind the conversation.
function pageBackground(page: Page) {
  return page.getByRole('main').evaluate((element) => getComputedStyle(element).backgroundColor)
}

test.describe('theme', () => {
  test('the system theme follows the OS while the app is open', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'How can I help?' })).toBeVisible()
    const light = await pageBackground(page)

    // Read once at load, an OS that switched to dark left the app light until
    // the next reload.
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => pageBackground(page)).not.toBe(light)
  })

  test('toasts take the app theme, not the OS one', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const light = await pageBackground(page)

    // System, then light, then dark.
    const toggle = page.getByRole('button', { name: 'Toggle theme' })
    await toggle.click()
    await toggle.click()
    await expect.poll(() => pageBackground(page)).not.toBe(light)

    await sendMessage(page, 'tool', 'What is the weather?')
    await showActivity(page)
    const card = toolCard(page, 'get_weather')
    await card.hover()
    await card.getByRole('button', { name: 'Hide get_weather cards' }).click()
    await expect(page.getByText('get_weather cards hidden')).toBeVisible()

    // The vendored toaster read `next-themes`, which is never mounted, so it
    // followed the OS: a dark app raised light toasts.
    const toasterTheme = await page
      .getByRole('region', { name: /Notifications/ })
      .evaluate((region) => region.querySelector('[data-sonner-theme]')?.getAttribute('data-sonner-theme'))
    expect(toasterTheme).toBe('dark')
  })
})
