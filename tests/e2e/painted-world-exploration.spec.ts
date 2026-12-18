import { expect, test } from '@playwright/test'

test('walk a miniature, light a detail, make a print and recover the selected viewpoint', async ({ page }) => {
  test.setTimeout(75_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (/Room (lighting|scenery) unavailable|Shader Error/.test(message.text())) errors.push(message.text())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('painted-worlds/index.html#2021-13')
  const scene = page.locator('#scene')
  const explore = page.locator('#explore')
  await expect(explore).toBeVisible({ timeout: 30_000 })
  await page.locator('#quiet').click()
  await page.locator('.stations button').nth(1).click()
  await page.locator('#quiet').click()
  await explore.click()
  const start = await scene.getAttribute('data-walk-z')
  expect(start).toBeTruthy()
  await page.keyboard.down('w')
  try {
    await expect(scene).not.toHaveAttribute('data-walk-z', start!)
  } finally {
    await page.keyboard.up('w')
  }
  await page.locator('#recenter').click()
  await expect(scene).toHaveAttribute('data-walk-z', start!)
  await page.locator('#find-light').click()
  await expect(page.locator('#light-switch')).toHaveAttribute('aria-pressed', 'true')
  const print = page.waitForEvent('download')
  await page.locator('#postcard').click()
  const download = await print
  expect(download.suggestedFilename()).toBe('畫界明信片－四月的鬱金香.png')
  expect(await download.failure()).toBeNull()
  await page.keyboard.press('Escape')
  await expect(page.locator('body')).toHaveAttribute('data-stop', '1')
  await expect(scene).toHaveAttribute('data-walking', 'false')
  await expect(page.locator('#field')).toBeHidden()
  await explore.click()
  await expect(page.locator('#light-switch')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('#back').click()
  await expect(scene).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await page.locator('#walk-toggle').click()
  await expect(page.locator('.index-header__mark')).toContainText('1 / 27')
  expect(errors).toEqual([])
})

test('a touch visitor can explore, turn and reset on a narrow screen', async ({ browser }) => {
  test.setTimeout(90_000)
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce'
  })
  try {
    await page.goto('painted-worlds/index.html#2024-28')
    await page.locator('#explore').tap()
    const scene = page.locator('#scene')
    const before = await scene.getAttribute('data-walk-yaw')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 210, y: 180 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 150, y: 180 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(scene).not.toHaveAttribute('data-walk-yaw', before!)
    await page.locator('#recenter').tap()
    await expect(scene).toHaveAttribute('data-walk-yaw', before!)
    await page.locator('#light-switch').tap()
    await expect(page.locator('#find-light')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('#explore').tap()
    await expect(page.locator('#quiet')).toBeVisible()
  } finally {
    await page.close()
  }
})
