import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { getHallOverview, getHallWallView, hallWallForYear, layoutHallArt } from '../../public/painted-worlds/hall-hanging.js'
import { PerspectiveCamera, Vector3 } from '../../public/painted-worlds/vendor/three-gallery.js'

type Work = { id: string, year: number, wall?: string, art: { title: string, thumb: string } }
const worlds = new URL('../../public/painted-worlds/', import.meta.url)
const registry: Work[] = JSON.parse(readFileSync(new URL('work-registry.json', worlds), 'utf8'))
const exhibition = JSON.parse(readFileSync(new URL('exhibition.json', worlds), 'utf8'))
const archive: Work[] = exhibition.archive ?? []
const documentPath = 'painted-worlds/index.html'
const years = [...new Set(registry.map(work => work.year))].sort((a, b) => a - b)
const walls = [...years.map(String), 'archive-a', 'archive-b']

// The atlas tests load every room in WebGL. Distribute the additional physical
// frame → room → hall trips across three viewports instead of decoding every
// room and the entire hall three times on the same software GPU.
// PLAYWRIGHT_FULL_HALL=1 repeats every trip at every size for visual releases.
const fullHall = process.env.PLAYWRIGHT_FULL_HALL === '1'
const viewports = ['desktop', 320, 390] as const
function tripsFor(viewport: typeof viewports[number]) {
  return new Set(registry.filter((_, i) => fullHall || viewports[i % viewports.length] === viewport).map(work => work.id))
}

async function artworkFor() {
  return layoutHallArt(await Promise.all([...registry, ...archive].map(async work => {
    const { width, height } = await sharp(fileURLToPath(new URL(work.art.thumb, worlds))).metadata()
    return { work, width, height }
  })))
}

async function waitForHall(page: Page) {
  await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37', { timeout: 30_000 })
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'webgl')
}

async function expectFullScene(page: Page) {
  const bounds = await page.locator('#scene').boundingBox()
  const size = page.viewportSize()!
  expect(bounds).not.toBeNull()
  expect(Math.abs(bounds!.x)).toBeLessThanOrEqual(2)
  expect(Math.abs(bounds!.y)).toBeLessThanOrEqual(2)
  expect(Math.abs(bounds!.width - size.width)).toBeLessThanOrEqual(2)
  expect(Math.abs(bounds!.height - size.height)).toBeLessThanOrEqual(2)
}

async function openHallIndex(page: Page) {
  if (await page.locator('body').getAttribute('data-guide') === 'open') return
  await page.locator('#walk-toggle').click()
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'hall')
  await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'false')
  await expectFullScene(page)
}

async function previewWall(page: Page, wall: string) {
  await openHallIndex(page)
  await page.locator('#hall-view').selectOption(wall)
  await expect(page.locator('#hall-view')).toHaveValue(wall)
  await page.locator('#wall-preview').click()
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'hall')
  await expect(page.locator('body')).not.toHaveAttribute('data-guide', 'open')
  await expectFullScene(page)
}

async function projection(page: Page, viewName: string) {
  const canvas = page.locator('canvas')
  await canvas.scrollIntoViewIfNeeded()
  const rect = (await canvas.boundingBox())!
  const aspect = rect.width / rect.height
  const view = viewName === 'overview' ? getHallOverview(aspect) : getHallWallView(viewName, aspect)
  const camera = new PerspectiveCamera(view.fov, aspect, .035, 140)
  camera.position.fromArray(view.position)
  camera.lookAt(new Vector3().fromArray(view.target))
  camera.updateMatrixWorld()
  function pointFor(position: number[]) {
    const point = new Vector3().fromArray(position).project(camera)
    expect(Math.abs(point.x)).toBeLessThan(1)
    expect(Math.abs(point.y)).toBeLessThan(1)
    return { x: rect.x + (1 + point.x) * rect.width / 2, y: rect.y + (1 - point.y) * rect.height / 2 }
  }
  return { camera, pointFor }
}

test('all 27 rooms and 10 archive originals occupy distinct places on eight walls', async () => {
  expect(registry).toHaveLength(27)
  expect(archive).toHaveLength(10)
  expect(archive.every(work => work.year === 2018)).toBe(true)
  expect(archive.every(work => !registry.some(room => room.id === work.id))).toBe(true)
  expect(years).toEqual([2021, 2022, 2023, 2024, 2025, 2026])
  const all = await artworkFor()
  expect(all).toHaveLength(37)
  expect(new Set(all.map(item => item.work.id)).size).toBe(37)
  const trips = viewports.map(tripsFor)
  for (const { id } of registry) {
    expect(trips.filter(ids => ids.has(id)), id).toHaveLength(fullHall ? viewports.length : 1)
  }
  for (const year of years) expect(hallWallForYear(year)).toBe(String(year))
  for (const painting of all) {
    expect(painting.wall).toBe(painting.work.year === 2018 ? painting.work.wall : String(painting.work.year))
    expect(walls).toContain(painting.wall)
    expect(painting.width).toBeGreaterThan(0)
    expect(painting.height).toBeGreaterThan(0)
  }
  for (const wall of walls) {
    const paintings = all.filter(item => item.wall === wall)
    expect(paintings.length, wall).toBeGreaterThan(0)
    for (const [index, painting] of paintings.entries()) for (const other of paintings.slice(index + 1)) {
      const verticalGap = Math.abs(painting.position[1] - other.position[1])
      if (verticalGap >= (painting.height + other.height) / 2 + .19) continue
      const dx = painting.position[0] - other.position[0]
      const dz = painting.position[2] - other.position[2]
      const horizontalGap = Math.abs(dx * Math.cos(painting.yaw) - dz * Math.sin(painting.yaw))
      expect(horizontalGap, `${painting.work.id} and ${other.work.id} overlap`).toBeGreaterThanOrEqual((painting.width + other.width) / 2 + .18)
    }
  }
})

test('year controls focus their walls without changing the 37 mounted works', async ({ page }) => {
  // The CI browser renders in software while other room tests run. Each
  // gallery load still uses waitForYear's own readiness deadline.
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    document.addEventListener('webglcontextrestored', () => {
      const status = document.documentElement.dataset
      status.hallRestorations = String(Number(status.hallRestorations ?? 0) + 1)
    }, true)
  })
  const models: string[] = []
  const artworks = new Set<string>()
  page.on('request', request => {
    if (request.url().endsWith('.glb')) models.push(request.url().split('/').at(-1)!)
    if (request.url().includes('/_thumbs/')) artworks.add(request.url())
  })
  // A slow hall download must not serialize the 37 print requests behind it.
  let release!: () => void
  const gate = new Promise<void>(resolve => { release = resolve })
  await page.route('**/painted-worlds/media/hall.glb', async route => {
    await gate
    await route.continue()
  })
  const firstPrint = page.waitForRequest(request =>
    request.resourceType() === 'fetch' && request.url().includes('/_thumbs/'))
  try {
    await page.goto(documentPath, { waitUntil: 'domcontentloaded' })
    await firstPrint
    await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'false')
  } finally {
    release()
  }
  await waitForHall(page)
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
  await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
  await expectFullScene(page)
  await openHallIndex(page)
  await expect(page.locator('#hall-view')).toHaveValue('overview')
  await expect(page.locator('#hall-view option')).toHaveCount(9)
  await expect(page.locator('[data-year]')).toHaveCount(6)
  for (const year of years) {
    await page.locator(`[data-year="${year}"]`).click()
    await expect(page.locator('#hall-view')).toHaveValue(String(year))
    await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
    await expect(page.locator('[data-door]')).toHaveCount(registry.filter(work => work.year === year).length)
    await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37')
  }
  for (const wall of ['archive-a', 'archive-b']) {
    await page.locator('#hall-view').selectOption(wall)
    await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
    await expect(page.locator('#scene')).toHaveAttribute('data-hanging-count', '37')
  }
  await page.locator('#sculpture').click()
  await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
  expect([...new Set(models)].sort()).toEqual([
    'billetterie.glb', 'bouquet.glb', 'concierge.glb', 'hall.glb', 'palais.glb', 'salons.glb', 'statue.glb'
  ])
  expect(artworks).toEqual(new Set([
    ...[...registry, ...archive].map(work => new URL(work.art.thumb, page.url()).href),
    ...archive.map(work => new URL(work.art.src.replace('/1600w/', '/800w/'), page.url()).href)
  ]))
})

test('each painting is framed and interactive from its own wall camera', async ({ page }) => {
  test.setTimeout(180_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(documentPath)
  await waitForHall(page)
  const paintings = await artworkFor()
  const trips = tripsFor('desktop')
  for (const wall of walls) {
    await previewWall(page, wall)
    const { camera, pointFor } = await projection(page, wall)
    for (const painting of paintings.filter(item => item.wall === wall)) {
      const halfWidth = painting.width / 2 + .11
      const halfHeight = painting.height / 2 + .11
      for (const dx of [-halfWidth, halfWidth]) for (const dy of [-halfHeight, halfHeight]) {
        const point = new Vector3(
          painting.position[0] + Math.cos(painting.yaw) * dx,
          painting.position[1] + dy,
          painting.position[2] - Math.sin(painting.yaw) * dx
        ).project(camera)
        expect.soft(Math.abs(point.x), `${painting.work.id} horizontal frame edge`).toBeLessThan(1)
        expect.soft(Math.abs(point.y), `${painting.work.id} vertical frame edge`).toBeLessThan(1)
      }
      const point = pointFor(painting.position)
      await page.mouse.move(point.x, point.y)
      await expect(page.locator('canvas')).toHaveAttribute('data-hit', 'painting')
      if (painting.work.year === 2018) {
        await page.mouse.click(point.x, point.y)
        await expect(page.locator('dialog')).toBeVisible()
        await expect(page.locator('#original-title')).toHaveText(painting.work.art.title)
        await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
        await page.locator('#close').click()
      } else if (trips.has(painting.work.id)) {
        await page.mouse.click(point.x, point.y)
        await expect(page.locator('body')).toHaveAttribute('data-world', painting.work.id)
        await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
        await expectFullScene(page)
        await expect(page.locator('#back')).toBeVisible()
        await page.locator('#back').click()
        await waitForHall(page)
        await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
        await expect(page.locator('#scene')).toHaveAttribute('data-walking', 'true')
        await previewWall(page, wall)
      }
    }
  }
})

test.describe('phone hall', () => {
  test.use({ hasTouch: true, isMobile: true })

  for (const [width, height] of [[320, 568], [390, 844]] as const) {
    test(`${width}px shows the scene and reaches all six year walls`, async ({ page }) => {
      test.setTimeout(120_000)
      await page.setViewportSize({ width, height })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(documentPath)
      await waitForHall(page)
      await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
      await expectFullScene(page)
      await openHallIndex(page)
      const panel = (await page.locator('.room-index').boundingBox())!
      expect(panel.x).toBeGreaterThanOrEqual(0)
      expect(panel.y).toBeGreaterThanOrEqual(0)
      expect(panel.x + panel.width).toBeLessThanOrEqual(width)
      expect(panel.y + panel.height).toBeLessThanOrEqual(height)
      expect(await page.locator('html').evaluate(element => element.scrollWidth)).toBe(width)

      const paintings = await artworkFor()
      const trips = tripsFor(width)
      for (const year of years) {
        const wall = String(year)
        await openHallIndex(page)
        await page.locator(`[data-year="${year}"]`).click()
        await waitForHall(page)
        await expect(page.locator('#hall-view')).toHaveValue(wall)
        await expect(page.locator('body')).toHaveAttribute('data-guide', 'open')
        await previewWall(page, wall)
        const { pointFor } = await projection(page, wall)
        for (const painting of paintings.filter(item => item.work.year === year)) {
          const point = pointFor(painting.position)
          if (!trips.has(painting.work.id)) continue
          await page.touchscreen.tap(point.x, point.y)
          await expect(page.locator('body')).toHaveAttribute('data-world', painting.work.id)
          await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
          await expect(page.locator('#back')).toBeVisible()
          await page.locator('#back').click()
          await waitForHall(page)
          await expect(page.locator('body')).toHaveAttribute('data-immersive', 'walk')
          await previewWall(page, wall)
        }
      }
    })
  }
})

test('without WebGL, the selected year still links to its room and mobile views', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null
      return getContext.call(this, type, ...args)
    } as typeof getContext
  })
  const models: string[] = []
  page.on('request', request => { if (request.url().endsWith('.glb')) models.push(request.url()) })
  await page.goto(documentPath)
  await expect(page.locator('#scene')).toHaveAttribute('data-ready', 'true')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'hall')
  await expect(page.locator('body')).not.toHaveAttribute('data-guide', 'open')
  await expectFullScene(page)
  await openHallIndex(page)
  await expect(page.locator('#hall-view')).toHaveValue('overview')
  await page.locator('[data-year="2025"]').click()
  await expect(page.locator('[data-door]')).toHaveCount(5)
  await expect.poll(() => page.locator('.still img').evaluate((image: HTMLImageElement) =>
    image.complete && image.naturalWidth > 0 ? image.currentSrc : '')).toMatch(/hall-2025-mobile\.webp$/)
  await page.locator('[data-door="cosplayer"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'cosplayer')
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'stills')
  await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
  await expect(page.locator('#back')).toBeVisible()
  await expect.poll(() => page.locator('.still img').evaluate((image: HTMLImageElement) =>
    image.complete && image.naturalWidth > 0 ? image.currentSrc : '')).toMatch(/cosplayer\/.*mobile\.webp$/)
  await page.locator('#back').click()
  await openHallIndex(page)
  await page.locator('#archive-toggle').click()
  await expect(page.locator('[data-print]')).toHaveCount(10)
  await page.locator('[data-print]').first().click()
  await expect(page.locator('dialog')).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-world', 'hall')
  await page.locator('#close').click()
  expect(models).toEqual([])
})

test('early paintings remain reachable from the narrow stills index', async ({ page }) => {
  test.skip(!years.includes(2021), 'Early rooms have not been assembled yet')
  await page.setViewportSize({ width: 320, height: 568 })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null
      return getContext.call(this, type, ...args)
    } as typeof getContext
  })
  await page.goto(documentPath)
  for (const year of years.filter(value => value <= 2023)) {
    await openHallIndex(page)
    await page.locator(`[data-year="${year}"]`).click()
    await expect(page.locator('[data-door]')).toHaveCount(registry.filter(work => work.year === year).length)
    await expect.poll(() => page.locator('.still img').evaluate((image: HTMLImageElement) =>
      image.complete && image.naturalWidth > 0 ? image.currentSrc : '')).toMatch(new RegExp(`hall-${year}-mobile\\.webp$`))
    await expect(page.locator('html')).toHaveJSProperty('scrollWidth', 320)
    const first = registry.find(work => work.year === year)!
    await page.locator(`[data-door="${first.id}"]`).click()
    await expect(page.locator('body')).toHaveAttribute('data-world', first.id)
    await expect(page.locator('body')).toHaveAttribute('data-immersive', 'art')
    await page.locator('#back').click()
  }
})

test('the corridor follows the year of the room restored by browser history', async ({ page }) => {
  await page.route('**/painted-worlds/renderer.js', route => route.abort())
  await page.goto(documentPath + '#2024-23')
  await expect(page.locator('body')).toHaveAttribute('data-world', '2024-23')
  await page.locator('#back').click()
  await openHallIndex(page)
  await page.locator('[data-year="2025"]').click()
  await expect(page.locator('[data-year="2025"]')).toHaveAttribute('aria-pressed', 'true')

  await page.goBack()
  await expect(page.locator('body')).toHaveAttribute('data-world', '2024-23')
  await page.locator('#back').click()
  await openHallIndex(page)
  await expect(page.locator('[data-year="2024"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-door="2024-23"]')).toBeVisible()
  await expect(page.locator('[data-door="cosplayer"]')).toHaveCount(0)
})
