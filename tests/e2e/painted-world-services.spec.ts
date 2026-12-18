import { expect, test } from '@playwright/test'
import { getHallOverview } from '../../public/painted-worlds/hall-hanging.js'
import { PerspectiveCamera, Vector3 } from '../../public/painted-worlds/vendor/three-gallery.js'

const documentPath = 'painted-worlds/index.html'

async function ready(page: import('@playwright/test').Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(documentPath)
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'webgl')
}

async function clickDesk(page: import('@playwright/test').Page, x: number) {
  const rect = (await page.locator('canvas').boundingBox())!
  const view = getHallOverview(rect.width / rect.height)
  const camera = new PerspectiveCamera(view.fov, rect.width / rect.height, .035, 140)
  camera.position.fromArray(view.position)
  camera.lookAt(new Vector3().fromArray(view.target))
  camera.updateMatrixWorld()
  const point = new Vector3(x, 1.9, 5.43).project(camera)
  const px = rect.x + (1 + point.x) * rect.width / 2
  const py = rect.y + (1 - point.y) * rect.height / 2
  await page.mouse.move(px, py)
  await expect(page.locator('canvas')).toHaveAttribute('data-hit', 'painting')
  await page.mouse.click(px, py)
}

test('the physical ticket counter gives a downloadable free admission ticket and returns to walking', async ({ page }) => {
  test.setTimeout(90_000)
  await ready(page)
  const before = await page.locator('#scene').getAttribute('data-walk-z')
  await clickDesk(page, -3.28)
  await expect(page.locator('dialog')).toBeVisible()
  await expect(page.locator('dialog')).toHaveAttribute('data-service', 'billetterie')
  await expect(page.locator('#original-title')).toHaveText('售票處・入館紀念票')
  await expect(page.locator('#original-date')).toContainText('免費參觀')
  await expect(page.locator('#save-ticket')).toBeVisible()
  const downloadPromise = page.waitForEvent('download')
  await page.locator('#save-ticket').click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toContain('入館紀念票')
  await page.locator('#close').click()
  await expect(page.locator('dialog')).not.toBeVisible()
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await expect(page.locator('#scene')).toHaveAttribute('data-walk-z', before!)
})

test('the physical service desk opens a route into a room and the visitor returns to the hall', async ({ page }) => {
  test.setTimeout(90_000)
  await ready(page)
  await clickDesk(page, 3.28)
  await expect(page.locator('dialog')).toHaveAttribute('data-service', 'concierge')
  await expect(page.locator('#directions')).toBeVisible()
  await expect(page.locator('#save-ticket')).toBeHidden()
  await page.locator('[data-tour="2021-e39"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', '2021-e39')
  await expect(page.locator('dialog')).not.toBeVisible()
  await page.locator('#back').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
})

test.describe('narrow touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('the guide offers both visitor services and a route to the room index', async ({ page }) => {
    test.setTimeout(90_000)
    await ready(page)
    await page.locator('#walk-toggle').click()
    await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
    await page.locator('#ticket-desk').click()
    await expect(page.locator('#original-title')).toHaveText('售票處・入館紀念票')
    await page.locator('#close').click()
    await page.locator('#service-desk').click()
    await expect(page.locator('#directions')).toBeVisible()
    await page.locator('#show-plan').click()
    await expect(page.locator('dialog')).not.toBeVisible()
    await expect(page.locator('.room-index')).toBeVisible()
    await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  })
})
