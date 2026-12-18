import { expect, test } from '@playwright/test'
import { getHallWallView } from '../../public/painted-worlds/hall-hanging.js'

const documentPath = 'painted-worlds/index.html'

async function walkState(page: import('@playwright/test').Page) {
  return page.locator('#scene').evaluate(scene => ({
    x: Number((scene as HTMLElement).dataset.walkX),
    z: Number((scene as HTMLElement).dataset.walkZ),
    yaw: Number((scene as HTMLElement).dataset.walkYaw)
  }))
}

test('walking starts immediately, WASD and drag move, Escape toggles the full-screen index', async ({ page }) => {
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(documentPath)
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  const start = await walkState(page)
  expect(Object.values(start).every(Number.isFinite)).toBe(true)

  await page.locator('canvas').focus()
  await page.keyboard.down('w')
  await page.waitForTimeout(450)
  await page.keyboard.up('w')
  const moved = await walkState(page)
  expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(.05)

  const rect = (await page.locator('canvas').boundingBox())!
  await page.mouse.move(rect.x + rect.width * .5, rect.y + rect.height * .5)
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * .65, rect.y + rect.height * .5, { steps: 8 })
  await page.mouse.up()
  const turned = await walkState(page)
  expect(Math.abs(turned.yaw - moved.yaw)).toBeGreaterThan(.02)

  await page.keyboard.press('Escape')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'false')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'hall')
  await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  const bounds = (await page.locator('#scene').boundingBox())!
  const size = page.viewportSize()!
  expect(bounds.x).toBe(0)
  expect(bounds.y).toBe(0)
  expect(bounds.width).toBe(size.width)
  expect(bounds.height).toBe(size.height)
  await page.keyboard.press('Escape')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
})

test('returning from a room restores the hall walking position', async ({ page }) => {
  test.setTimeout(60_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(documentPath)
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await page.locator('canvas').focus()
  await page.keyboard.down('w')
  await page.waitForTimeout(350)
  await page.keyboard.up('w')
  const before = await walkState(page)
  await page.locator('#walk-toggle').click()
  await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  await page.locator('[data-year="2021"]').click()
  await expect(page.locator('#hall-view')).toHaveValue('2021')
  await page.locator('[data-door="2021-13"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', '2021-13')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await expect(page.locator('#back')).toBeVisible()
  await page.locator('#quiet').click()
  await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  await page.locator('#back').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  const after = await walkState(page)
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(.05)
  expect(Math.abs(after.yaw - before.yaw)).toBeLessThan(.02)
})

test('entering a painting from the walk reticle returns to the same pose', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(documentPath)
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await page.locator('canvas').focus()
  await page.keyboard.down('w')
  await page.waitForTimeout(250)
  await page.keyboard.up('w')

  // A short key press may fall entirely between two software-rendered frames.
  // Turn with Q, then aim at the central painting with a real pointer drag.
  await page.keyboard.down('q')
  try {
    await expect.poll(async () => (await walkState(page)).yaw, { timeout: 12_000 }).toBeGreaterThan(.1)
  } finally {
    await page.keyboard.up('q')
  }
  const pose = await walkState(page)
  const rect = (await page.locator('canvas').boundingBox())!
  const [x, , z] = getHallWallView('2021', rect.width / rect.height).target
  const yaw = Math.atan2(pose.x - x, pose.z - z)
  const px = rect.x + rect.width * .75, py = rect.y + rect.height / 2
  await page.mouse.move(px, py)
  await page.mouse.down()
  await page.mouse.move(px - (yaw - pose.yaw) / .0032, py)
  await page.mouse.up()
  await expect(page.locator('#walk-enter')).toBeVisible()
  await expect(page.locator('#walk-enter')).toHaveText(/^進入《.+》$/)
  const before = await walkState(page)
  await page.locator('#walk-enter').click()
  await expect(page.locator('body')).not.toHaveAttribute('data-world', 'hall')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await page.locator('#back').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  const after = await walkState(page)
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(.05)
  expect(Math.abs(after.yaw - before.yaw)).toBeLessThan(.02)
})

test.describe('touch movement', () => {
  test.use({ hasTouch: true, isMobile: true })

  test('the on-screen stick moves the visitor', async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(documentPath)
    await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
    await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
    await expect(page.locator('#walk-stick')).toBeVisible()
    const start = await walkState(page)
    const rect = (await page.locator('#walk-stick').boundingBox())!
    const x = rect.x + rect.width / 2
    const y = rect.y + rect.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 34, { steps: 6 })
    await page.waitForTimeout(450)
    await page.mouse.up()
    const moved = await walkState(page)
    expect(Math.hypot(moved.x - start.x, moved.z - start.z)).toBeGreaterThan(.05)
  })
})
