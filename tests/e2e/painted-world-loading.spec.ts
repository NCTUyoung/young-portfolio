import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

declare global {
  interface Window {
    __paintedDraws?: number
    __paintedReadyDraws?: number
  }
}

const room = 'painted-worlds/index.html#2024-52'
const model = '**/painted-worlds/rooms/2024-52/scene.glb'

async function expectFullScene(page: Page) {
  await expect.poll(() => page.locator('#scene').evaluate(scene => {
    const bounds = scene.getBoundingClientRect()
    return Math.max(...[bounds.left, bounds.top, bounds.right - innerWidth, bounds.bottom - innerHeight].map(Math.abs))
  })).toBeLessThanOrEqual(2)
}

async function expectStillLoaded(page: Page) {
  await expect.poll(() => page.locator('.still img').evaluate((image: HTMLImageElement) =>
    image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
  )).toMatch(/2024-52\/view-0(?:-mobile)?\.webp$/)
}

async function expectLoading(page: Page) {
  await expect(page.locator('body')).toHaveAttribute('data-world', '2024-52')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'false')
  await expect(page.locator('#scene')).toHaveAttribute('aria-busy', 'true')
  await expect(page.locator('#arrival')).toBeVisible()
  await expect(page.locator('#arrival')).toContainText('52-1')
  await expect(page.locator('#arrival')).toContainText(/載入|準備/)
  await expectStillLoaded(page)
  await expectFullScene(page)
}

async function expectSettledStill(page: Page) {
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'true', { timeout: 25_000 })
  await expect(page.locator('#scene')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#arrival')).toBeHidden()
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'stills')
  await expectStillLoaded(page)
  await expectFullScene(page)
}

test('arrival stays visible until the room model has drawn a WebGL frame', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    window.__paintedDraws = 0
    function countDraws(prototype: WebGLRenderingContext) {
      const original = prototype.drawElements
      prototype.drawElements = function (mode, count, type, offset) {
        window.__paintedDraws = (window.__paintedDraws ?? 0) + 1
        return original.call(this, mode, count, type, offset)
      }
    }
    countDraws(WebGLRenderingContext.prototype)
    if (typeof WebGL2RenderingContext !== 'undefined') countDraws(WebGL2RenderingContext.prototype)
    document.addEventListener('DOMContentLoaded', () => {
      const scene = document.querySelector('#scene')
      if (!scene) return
      const observer = new MutationObserver(() => {
        if (scene.getAttribute('data-ready') !== 'true' || window.__paintedReadyDraws !== undefined) return
        window.__paintedReadyDraws = window.__paintedDraws ?? 0
        observer.disconnect()
      })
      observer.observe(scene, { attributes: true, attributeFilter: ['data-ready'] })
    })
  })
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route(model, async route => {
    await gate
    await route.continue()
  })
  const requested = page.waitForRequest(model)
  await page.goto(room, { waitUntil: 'domcontentloaded' })
  await requested
  await expectLoading(page)
  expect(await page.evaluate(() => window.__paintedDraws)).toBe(0)
  release()
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 })
  await expect(page.locator('#scene')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#arrival')).toBeHidden()
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'webgl')
  const readyDraws = await page.evaluate(() => window.__paintedReadyDraws)
  expect(readyDraws).toBeGreaterThanOrEqual(1)
  await expectFullScene(page)
})

test('leaving a loading room ignores the late room model result', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route(model, async route => {
    await gate
    await route.continue().catch(() => {})
  })
  const requested = page.waitForRequest(model)
  await page.goto(room, { waitUntil: 'domcontentloaded' })
  await requested
  await expectLoading(page)
  await page.locator('#back').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
  release()
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'true')
  await expect(page.locator('#scene')).toHaveAttribute('aria-busy', 'false')
  await expect(page.locator('#arrival')).toBeHidden()
  await expectFullScene(page)
})

test('a failed room model settles into its still image', async ({ page }) => {
  await page.route(model, route => route.abort('failed'))
  await page.goto(room, { waitUntil: 'domcontentloaded' })
  await expectSettledStill(page)
})

test('without WebGL the room settles into its still image', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null
      return original.call(this, type, ...args)
    } as typeof original
  })
  await page.goto(room, { waitUntil: 'domcontentloaded' })
  await expectSettledStill(page)
})
