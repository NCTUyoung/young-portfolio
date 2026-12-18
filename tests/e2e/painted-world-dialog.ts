import { expect, type Page } from '@playwright/test'

export async function expectPaintedWorldDialog (page: Page, title: string) {
  const dialog = page.locator('dialog').filter({
    has: page.getByRole('button', { name: '離開畫界', exact: true })
  })
  const close = dialog.getByRole('button', { name: '離開畫界', exact: true })
  await expect(dialog).toBeVisible()
  expect(await dialog.evaluate(element => element.matches(':modal'))).toBe(true)
  const frame = dialog.frameLocator('iframe')
  const heading = frame.locator('#room-title')
  await expect(heading).toHaveText(title, { timeout: 20_000 })
  if (await frame.locator('body').getAttribute('data-guide') === 'open') {
    await expect(heading).toBeVisible()
  } else {
    await expect(heading).toBeHidden()
  }
  await expect(frame.locator('html')).toHaveAttribute('data-embed', '1', { timeout: 20_000 })
  return { dialog, close, frame }
}
