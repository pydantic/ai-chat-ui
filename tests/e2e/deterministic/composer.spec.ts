import { test, expect } from '@playwright/test'
import { sendMessage } from '../conversation'

test.describe('composer', () => {
  test('reports that the agent is working before the first token', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'slow', 'Take your time')

    await expect(page.getByRole('status')).toContainText('Thinking')
    await expect(page.getByText('Taking my time here.')).toBeVisible({ timeout: 15_000 })
  })

  test('offers a stop control while a run is in flight', async ({ page }) => {
    await page.goto('/')
    await sendMessage(page, 'slow', 'Take your time')

    const stop = page.getByRole('button', { name: 'Stop generating' })
    await expect(stop).toBeVisible()
    await stop.click()

    // Back to a sendable composer, with whatever streamed so far left in place.
    await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible()
    await expect(stop).toBeHidden()
  })

  test('send is disabled until there is a message to send', async ({ page }) => {
    await page.goto('/')

    const send = page.getByRole('button', { name: 'Send message' })
    await expect(send).toBeDisabled()

    await page.getByPlaceholder('What would you like to know?').fill('Hello')
    await expect(send).toBeEnabled()
  })

  test('names the message box and the model picker', async ({ page }) => {
    await page.goto('/')

    // The placeholder vanishes with the first keystroke, and a combobox does not
    // take its name from the value it shows: both need a name of their own.
    await expect(page.getByRole('textbox', { name: 'Message' })).toBeVisible()
    await expect(page.getByRole('combobox', { name: 'Model' })).toBeVisible()
  })

  test('still shows a run is live under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await sendMessage(page, 'slow', 'Take your time')
    await expect(page.getByRole('status')).toContainText('Thinking')

    // The reduced path trades movement for a fade. Cutting every animation to
    // nothing also froze the one sign that the agent was still working.
    const running = await page
      .getByRole('status')
      .evaluate(
        (status) =>
          status.getAnimations({ subtree: true }).filter((animation) => animation.playState === 'running').length,
      )
    expect(running).toBeGreaterThan(0)
  })
})
