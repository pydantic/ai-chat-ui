import { test, expect, type Page } from '@playwright/test'
import { sendMessage } from '../conversation'
import { showActivity, toolCard } from '../tools'

function isDark(page: Page) {
  return page.evaluate(() => document.documentElement.classList.contains('dark'))
}

test.describe('theme', () => {
  test('the system theme follows the OS while the app is open', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    await expect.poll(() => isDark(page)).toBe(false)

    // Read once at load, an OS that switched to dark left the app light until
    // the next reload.
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => isDark(page)).toBe(true)
  })

  test('toasts take the app theme, not the OS one', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')

    // System, then light, then dark.
    const toggle = page.getByRole('button', { name: 'Toggle theme' })
    await toggle.click()
    await toggle.click()
    await expect.poll(() => isDark(page)).toBe(true)

    await sendMessage(page, 'tool', 'What is the weather?')
    await showActivity(page)
    const card = toolCard(page, 'get_weather')
    await card.hover()
    await card.getByRole('button', { name: 'Hide get_weather cards' }).click()
    await expect(page.getByText('get_weather cards hidden')).toBeVisible()

    // The vendored toaster read `next-themes`, which is never mounted, so it
    // followed the OS: a dark app raised light toasts.
    const toasterTheme = await page.evaluate(() =>
      document.querySelector('[data-sonner-toaster]')?.getAttribute('data-sonner-theme'),
    )
    expect(toasterTheme).toBe('dark')
  })
})
