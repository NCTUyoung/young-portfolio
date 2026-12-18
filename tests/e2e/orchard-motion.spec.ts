import { expect, test } from '@playwright/test'
import sharp from 'sharp'

test('orchard breeze follows the motion preference and survives a return from the hall', async ({ page }) => {
  test.setTimeout(90_000)
  await page.setViewportSize({ width: 760, height: 760 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const issues: string[] = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('console', message => {
    if (/Room lighting unavailable orchard|THREE.WebGLProgram: Shader Error|WebGL: INVALID_OPERATION/i.test(message.text())) {
      issues.push(message.text())
    }
  })
  await page.goto('painted-worlds/index.html#orchard')
  test.skip(!await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')), 'Requires WebGL2')
  const scene = page.locator('body[data-world="orchard"][data-mode="webgl"] #scene[data-ready="true"]')
  await expect(scene).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await expect(page.locator('#back')).toBeVisible()
  await expect(page.locator('#room-title')).toBeHidden()
  await expect.poll(() => scene.evaluate(element => {
    const bounds = element.getBoundingClientRect()
    return Math.max(...[bounds.left, bounds.top, bounds.right - innerWidth, bounds.bottom - innerHeight].map(Math.abs))
  })).toBeLessThanOrEqual(2)
  const canvas = scene.locator('canvas')
  // Sample the WebGL scene between the two floating controls. A full-viewport
  // canvas also includes the controls in a locator screenshot.
  const image = () => page.screenshot({ clip: { x: 0, y: 80, width: 760, height: 600 } })
  const pixels = async () => sharp(await image()).removeAlpha().raw().toBuffer()
  const still = await pixels()
  const changes = async () => {
    const frame = await pixels()
    expect(frame.length).toBe(still.length)
    let changed = 0, largest = 0
    for (let i = 0; i < still.length; i += 3) {
      const difference = Math.max(Math.abs(frame[i] - still[i]), Math.abs(frame[i + 1] - still[i + 1]), Math.abs(frame[i + 2] - still[i + 2]))
      if (difference) changed++
      largest = Math.max(largest, difference)
    }
    return { changed, largest }
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => (await changes()).changed, { timeout: 25_000 }).toBeGreaterThan(100)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // D3D11 can round a handful of edge samples by a single RGB level.
  await expect.poll(async () => {
    const { changed, largest } = await changes()
    return changed <= 45 && largest <= 1
  }, { timeout: 25_000 }).toBe(true)
  // The restored view must remain completely still.
  const restored = await pixels()
  await page.waitForTimeout(400)
  expect((await pixels()).equals(restored)).toBe(true)

  await page.locator('#back').click()
  await expect(page.locator('body[data-world="hall"] #scene[data-ready="true"]')).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  await page.locator('#walk-toggle').click()
  await expect(page.locator('.room-index')).toBeVisible()
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'false')
  await page.locator('[data-door="orchard"]').click()
  await expect(scene).toBeVisible({ timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await expect(canvas).toHaveCount(1)
  expect(issues).toEqual([])
})
