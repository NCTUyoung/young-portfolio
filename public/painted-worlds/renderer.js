import * as T from './vendor/three-gallery.js'
import { createHallArt, getHallOverview, getHallWallView } from './hall-hanging.js'
import { createHallWalk } from './hall-walk.js'
import { contourLight } from './effects/contour.js'
import { ambientContact } from './effects/contact.js'
import { finishMuseum, textureList } from './effects/museum.js'
import { tidalWater } from './effects/water.js'
import { roomLight } from './effects/light.js'
import { discoveries, walkArea } from './effects/exploration.js'

function loadScenery(id) {
  if (id === 'hall') return
  if (['orchard','2021-13','2022-01-16','2022-02-26','2022-15','2023-22','2022-23','2022-08-13'].includes(id))
    return import('./effects/breeze.js').then(m => m.breeze)
  if (['2024-23','2024-28','solitude','2023-51','2023-20','porsche-356'].includes(id))
    return import('./effects/horizon.js').then(m => m.horizon)
  if (['2024-18-4','2024-52','raven','diamond','2025-36','stage'].includes(id))
    return import('./effects/prism.js').then(m => m.prism)
  return import('./effects/lamplight.js').then(m => m.lamplight)
}

function loadLighting(id) {
  if (/^202[123]-/.test(id)) return import('./effects/atelier.js').then(m => m.atelier)
  if (id === '2025-36') return import('./rooms/2025-36/light.js').then(m => m.lightTwins)
  if (id === 'hall') return import('./effects/hall.js').then(m => m.hall)
  if (id === 'orchard') return import('./effects/orchard.js').then(m => m.orchard)
  if (['2024-18-4', 'porsche-356'].includes(id)) return import('./effects/daylight.js').then(m => m.daylight)
  if (['2024-23', '2024-28', 'solitude'].includes(id)) return import('./effects/city.js').then(m => m.city)
  if (['2024-52', 'raven', 'diamond'].includes(id)) return import('./effects/crystal.js').then(m => m.crystal)
  if (['mirror', 'cosplayer', 'stage', '2024-55'].includes(id)) return import('./effects/studio.js').then(m => m.studio)
}

const palettes = {
  hall: { sky: 0xd9d5c9, hemisphere: 1.12, ground: 0xb9a184, key: 0xffeed6, power: 2.83, fill: 0xdce6ef, bounce: .64, sun: [-5.1, 10.6, 3.8], shadow: .44 },
  orchard: { sky: 0xf7e8c6, hemisphere: 1.02, ground: 0x758c73, key: 0xffe7ac, power: 2.75, fill: 0xd5e6ca, bounce: .64, sun: [5.6, 8.1, -9.5] },
  stage: { sky: 0x2a0714, hemisphere: .52, ground: 0x79354a, key: 0xffddd1, power: 1.15, fill: 0xbacbde, bounce: .56, sun: [-3, 6, 3] }
}
const sculptureLighting = { hemisphere: 1.12, ground: 0xa59a89, power: 2.15, bounce: .40, sun: [-4.5, 7, 3], shadow: .77 }
const roomDefaults = { sky: 0xd9d5c9, ground: 0xa59a89, key: 0xffeed6, fill: 0xdce6ef, keyIntensity: 2.15, fillIntensity: .55, skyIntensity: 1.05 }
// Authored paths let the visitor pass the opal globe and rain shelter.
const indoorBounds = {
  '2021-e39': [2.48,2.30,4.6],
  '2022-07-12': [1.97,2.69,4.6],
  '2021-01-14': [1.99,2.7,4.8],
  '2023-31': [1.97,2.39,5.3]
}
const sceneryPaths = {
  '2024-18-4': { approach: .06, lift: 3.48, depth: .52, from: 1.7, to: 3.7 },
  '2024-52': { approach: .24, lift: 2.2, depth: .48, from: 1.5, to: 3.5 },
  solitude: { approach: .41, lift: .29, depth: 0, from: 1.25, to: 3.1 }
}
const solidSurfaces = {
  hall: /limewash|sawn oak|honed fossil limestone/i,
  orchard: /bark|trunk/i,
  '2021-e39': /Citrus plaster mint|Citrus honey wood/i,
  '2022-07-12': /Rose cafe ivory plaster|Rose cafe mahogany/i,
  stage: /garnet inks|wine ink|dyed reverse|carbon at overlaps|carmine glaze/i,
  '2024-28': /tower stone|vitreous enamel|fluted concourse concrete|backlit plaster/i,
  '2024-55': /pale gray plaster|window joinery|newsprint seen|copier indigo|scanner blue|printed paper|ivory rag/i
}

function omitOpaqueShadowMaps(_renderer, _object, _camera, _shadowCamera, _geometry, depthMaterial) {
  // The shared depth material can otherwise retain a disposed room's color map in its uniforms.
  if (depthMaterial.alphaTest > 0) return
  depthMaterial.map = null
  depthMaterial.alphaMap = null
}

function disposeAssets(objects, extraTextures = []) {
  const geometry = new Set()
  const materials = new Set()
  const skeletons = new Set()
  for (const object of objects) object?.traverse(node => {
    if (node.geometry) geometry.add(node.geometry)
    if (node.material) for (const material of [node.material].flat()) materials.add(material)
    if (node.skeleton) skeletons.add(node.skeleton)
  })
  const textures = new Set([...extraTextures,...objects.flatMap(object => object?.userData.surfaces ?? [])].filter(Boolean))
  for (const material of materials) {
    for (const value of Object.values(material)) if (value?.isTexture) textures.add(value)
    material.dispose()
  }
  for (const object of [...geometry, ...skeletons]) object.dispose()
  const bitmaps = new Set()
  for (const texture of textures) {
    if (texture.image?.close) bitmaps.add(texture.image)
    texture.dispose()
  }
  for (const bitmap of bitmaps) bitmap.close()
}

export function createExhibition(canvas, data, enterPainting, navigation = {}) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // Rasterizing the multisample depth and AO passes on a CPU can stall input
  // for seconds. Keep the actual 3D scene and lighting on that path.
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = !!info && /SwiftShader|llvmpipe|Software Rasterizer|Microsoft Basic Render/i.test(
    gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const textureAnisotropy = software ? 1 : Math.max(1, Math.min(4, renderer.capabilities.getMaxAnisotropy()))
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, software ? .6 : 1.6))
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const contact = software ? null : ambientContact(renderer)
  const camera = new T.PerspectiveCamera(52, 1, .035, 140)
  // Keep orbit input at its requested radius while the displayed lens clears scenery.
  const displayCamera = camera.clone()
  const obstructionRay = new T.Raycaster()
  const sightline = new T.Vector3()
  const blockers = []
  const foliage = []
  const orbit = new T.OrbitControls(camera, canvas)
  orbit.enablePan = false
  orbit.enableDamping = false
  orbit.minDistance = .45
  orbit.maxDistance = 18
  orbit.minPolarAngle = .15
  orbit.maxPolarAngle = Math.PI * .81
  const hemi = new T.HemisphereLight(0xffffff, 0xb0a18e, 1.5)
  const key = new T.DirectionalLight()
  const fill = new T.DirectionalLight()
  fill.position.set(2.5, 3, 4)
  key.castShadow = true
  const shadowSize = software ? 768 : Math.min(renderer.capabilities.maxTextureSize, matchMedia('(max-width: 650px)').matches ? 1536 : 2048)
  key.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: .2, far: 32 })
  key.shadow.bias = -.00015
  key.shadow.normalBias = .012
  const exhibitLight = new T.SpotLight(0xfff3df, 19, 3.6, .47, .68)
  const stageLight = new T.SpotLight(0xffd6cb, 34, 12, .49, .82)
  stageLight.position.set(-.72, 4.12, 2.39)
  stageLight.target.position.set(.10, 1.12, .80)
  stageLight.castShadow = true
  stageLight.shadow.mapSize.set(1024, 1024)
  stageLight.shadow.camera.near = .3
  stageLight.shadow.camera.far = 9
  stageLight.shadow.bias = -.00012
  stageLight.shadow.normalBias = .002
  const curtainLight = new T.PointLight(0xff625b, 27, 9)
  curtainLight.position.set(-2.3, 3.4, .65)
  const skirtFill = new T.PointLight(0xa5e0e8, 2.9, 3.4)
  skirtFill.position.set(-.93, .80, 1.64)
  const portraitFill = new T.PointLight()
  const canopySun = new T.SpotLight(0xffe7ac, 151, 5, .122, .58)
  canopySun.position.set(.56, 2.36, -10.63)
  canopySun.target.position.set(-.07, 1.483, -7.881)
  // A fixed light projection follows the folds and hand throughout the orbit.
  scene.add(canopySun, canopySun.target)
  const roseKey = new T.SpotLight(0xffadad, 13, 7, .32, .84)
  roseKey.position.set(-.33, 2.7, 3.35)
  roseKey.target.position.set(.10, 1.71, .82)
  const denimBounce = new T.PointLight(0xf1daea, 1.35, 3)
  denimBounce.position.set(.24, .71, 2.1)
  scene.add(roseKey, roseKey.target, denimBounce)
  const hairLight = new T.PointLight(0xafedff, 10.5, 5)
  hairLight.position.set(1.64, 3.12, -.73)
  scene.add(hemi, key, key.target, fill, exhibitLight, exhibitLight.target, stageLight, stageLight.target, curtainLight, skirtFill, portraitFill, hairLight)
  const loader = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder)
  const ray = new T.Raycaster()
  const pointer = new T.Vector2()
  const deskHit = new T.Vector3()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  // Portrait layouts already have hand-composed targets and fields of view.
  // Leave more horizontal room for the exhibits with two focal subjects.
  const widePortrait = new Set(['2021-e39','2022-02-26','2024-18-4','2024-52','mirror','2025-36','2024-28','2024-23','2023-20','orchard'])
  let preparing = false
  let compiling
  let savedHall
  let pending = null
  let pendingHangings = null
  let stagedImages = null
  let hallHangings = null
  let visitorHands = null
  let visitorFacing = 0
  let handsLowered = 0
  let effects = null
  let lightTimer = 0
  let frame = 0
  let submitted = null
  let hoverFrame = 0
  let hoverPoint
  let refineTimer = 0
  let movingUntil = 0
  const lastView = camera.matrixWorld.clone()
  let hasView = false
  const checkedPosition = new T.Vector3()
  const checkedTarget = new T.Vector3()
  let checkedDistance = 0, clearance = null
  let room = null
  let world = ''
  let closeupLighting = false
  let travel = null
  let start = null
  let lost = false
  let disposed = false
  const contacts = new Set()

  let aimDirty = false
  let focusedArt
  let area
  let discovery
  let snapshot
  const marker = new T.Vector3()
  let detailTask
  let detailTimer
  const walker = createHallWalk({
    camera, canvas, stick: navigation.stick, draw,
    onChange(pose) {
      aimDirty = world === 'hall'
      navigation.onPose?.(pose)
    }
  })

  function walk(pose) {
    if (!world) return
    interruptTravel()
    orbit.enabled = false
    area = world === 'hall' ? null : walkArea(world, data.rooms[world].views[0])
    if (visitorHands) handsLowered = 1
    camera.fov = walkFov()
    camera.updateProjectionMatrix()
    walker.start(pose ?? area?.origin, area)
  }

  function walkFov() {
    if (!area) return camera.aspect < 1 ? 86 : 74
    return area.fov + (camera.aspect < 1 ? (world === '2021-e39' ? 8 : 17) : 0)
  }

  function illuminate(active) {
    if (!discovery) return
    discovery.active = active
    draw()
  }

  function stopWalk() {
    if (!walker.active) return
    walker.stop()
    area = null
    orbit.enabled = true
    aimDirty = false
    focusArt()
  }

  // Upgrade only the print under the reticle. Keep the small texture for the rest of the hall.
  function focusArt(id) {
    if (focusedArt === id) return
    clearTimeout(detailTimer)
    detailTask?.abort()
    detailTask = undefined
    const old = focusedArt && hallHangings?.getObjectByName(focusedArt)
    if (old?.userData.thumbnail) {
      old.material.map.dispose()
      old.material.map = old.userData.thumbnail
      delete old.userData.thumbnail
    }
    focusedArt = id
    navigation.onAim?.(id)
    if (!id) return
    detailTimer = setTimeout(async () => {
      const painting = hallHangings?.getObjectByName(id)
      const src = navigation.source(id)
      if (!painting || !src) return
      const task = new AbortController()
      detailTask = task
      const texture = await loadTexture(src, task.signal, 'art')
      if (!texture) return
      if (task.signal.aborted || id !== focusedArt) {
        texture.dispose()
        return
      }
      texture.anisotropy = textureAnisotropy
      painting.userData.thumbnail = painting.material.map
      painting.material.map = texture
      draw()
    }, 310)
  }

  function draw() {
    if (room && !preparing && !frame && !lost && !document.hidden) frame = requestAnimationFrame(render)
  }
  function render(time) {
    frame = 0
    clearTimeout(lightTimer)
    if (walker.active) walker.update(time)
    // CPU WebGL can take longer than a display refresh to rasterize a scene.
    // Coalesce input while it finishes instead of queuing stale camera views.
    if (submitted) {
      if (gl.clientWaitSync(submitted, 0, 0) === gl.TIMEOUT_EXPIRED) {
        draw()
        return
      }
      gl.deleteSync(submitted)
      submitted = null
    }
    if (travel) {
      const t = Math.min(1, (time - travel.time) / 680)
      const ease = t * t * (3 - 2 * t)
      camera.position.lerpVectors(travel.from, travel.to, ease)
      orbit.target.lerpVectors(travel.fromTarget, travel.target, ease)
      if (visitorHands) handsLowered = T.MathUtils.lerp(travel.fromHands, travel.toHands, ease)
      camera.fov = travel.fromFov + (travel.fov - travel.fromFov) * ease
      camera.updateProjectionMatrix()
      if (t === 1) {
        orbit.maxDistance = travel.limit
        travel = null
      }
      orbit.update()
    }
    displayCamera.position.copy(camera.position)
    displayCamera.quaternion.copy(camera.quaternion)
    displayCamera.fov = camera.fov
    displayCamera.aspect = camera.aspect
    const portraitRoomAspect = widePortrait.has(world) ? .75 : world === '2022-01-16' ? .65 : .58
    if (world !== 'hall' && camera.aspect < portraitRoomAspect) {
      // Keep some of the authored horizontal framing when a full-height canvas gets narrow.
      const halfFov = T.MathUtils.degToRad(camera.fov / 2)
      const halfFittedFov = Math.atan(Math.tan(halfFov) * portraitRoomAspect / camera.aspect)
      displayCamera.fov = Math.min(105, T.MathUtils.radToDeg(2 * halfFittedFov))
      displayCamera.updateProjectionMatrix()
    } else {
      displayCamera.projectionMatrix.copy(camera.projectionMatrix)
      displayCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    }
    sightline.subVectors(camera.position, orbit.target)
    const distance = sightline.length()
    if (distance > 0) sightline.divideScalar(distance)
    if (!walker.active && distance > orbit.minDistance && (blockers.length || foliage.length)) {
      if (checkedDistance !== distance || !checkedPosition.equals(camera.position) || !checkedTarget.equals(orbit.target)) {
        checkedPosition.copy(camera.position)
        checkedTarget.copy(orbit.target)
        checkedDistance = distance
        obstructionRay.set(orbit.target, sightline)
        obstructionRay.near = .12
        obstructionRay.far = distance + .12
        let obstruction = obstructionRay.intersectObjects(blockers, false)[0]
        // Retain near-foliage parallax until a leaf reaches the viewing lens.
        if (foliage.length) {
          obstructionRay.near = Math.max(.35, distance - .82)
          const leaf = obstructionRay.intersectObjects(foliage, false)[0]
          if (leaf && (!obstruction || leaf.distance < obstruction.distance)) obstruction = leaf
        }
        clearance = obstruction ? Math.max(.18, Math.min(distance, obstruction.distance - .14)) : null
      }
      if (clearance !== null) displayCamera.position.copy(orbit.target).addScaledVector(sightline, clearance)
    }
    if (!walker.active && world === '2023-51' && displayCamera.position.y < 1.42) {
      // The station portrait is viewed over a waist-high parapet.
      displayCamera.position.y = 1.42
      displayCamera.lookAt(orbit.target)
    }
    if (!walker.active && world === '2024-55') {
      // Walk around the front edge of the copier to keep the artist's hands in sight.
      const eastAisle = T.MathUtils.smoothstep(sightline.x, .50, .96)
      displayCamera.position.copy(camera.position).lerp(orbit.target, .64 * eastAisle)
      displayCamera.position.z += 4.1 * eastAisle
      displayCamera.position.y += 1.22 * eastAisle
      displayCamera.lookAt(orbit.target)
    }
    if (!walker.active && ['2021-13','2022-01-16','2022-02-26'].includes(world)) {
      // Follow the flower border above the tulips on the side approaches.
      const border = T.MathUtils.smoothstep(Math.abs(sightline.x), .42, .93)
      const rise = Math.max(0, 1.57-displayCamera.position.y)
      displayCamera.position.y += rise * border * T.MathUtils.smoothstep(distance,.8,1.9)
      displayCamera.lookAt(orbit.target)
    }
    const path = sceneryPaths[world]
    if (path && !walker.active) {
      const side = T.MathUtils.smoothstep(sightline.x, .15, .80)
      const clearance = side * T.MathUtils.smoothstep(distance, path.from, path.to)
      displayCamera.position.lerp(orbit.target, path.approach * clearance)
      displayCamera.position.y += path.lift * clearance
      displayCamera.position.z += path.depth * clearance
      displayCamera.lookAt(orbit.target)
    }
    // Keep the lens within the interior of the four small, enclosed sets.
    const span = indoorBounds[world]
    if (span && !walker.active) {
      const p = displayCamera.position
      const delta = p.clone().sub(orbit.target)
      let fit = 1
      for (const [axis, limit] of [['x',span[0]], ['y',span[1]], ['z',span[2]]]) {
        if (Math.abs(p[axis]) > limit && Math.abs(delta[axis]) > .001) {
          fit = Math.min(fit,(Math.sign(p[axis])*limit-orbit.target[axis])/delta[axis])
        }
      }
      if (fit < 1) {
        p.copy(orbit.target).addScaledVector(delta, Math.max(.1,fit))
        // Widen gently as a wall forces the camera towards its subject.
        displayCamera.fov = Math.min(105,displayCamera.fov * Math.min(1.35, Math.pow(fit,-.7)))
        displayCamera.updateProjectionMatrix()
      }
    }
    if (world === 'hall' && !walker.active) {
      // Keep the orbiting lens on the visitor side of each wall, even when zoomed out.
      const p = displayCamera.position
      for (let i = 0; i < 10; i++) {
        const angle = i * Math.PI / 5
        const nx = -Math.sin(angle), nz = -Math.cos(angle)
        const outside = p.x * nx + p.z * nz - 11.76
        if (outside > 0) {
          const depth = 11.89 - orbit.target.x * nx - orbit.target.z * nz
          if (depth > 0) p.lerp(orbit.target, outside / (depth + outside))
          else { p.x -= nx * outside; p.z -= nz * outside }
        }
      }
      p.y = Math.min(5.2, p.y)
    }
    if (world === 'hall') {
      for (const station of room.userData.stations ?? []) station.visible = walker.active || displayCamera.position.z > 5.82
    }
    displayCamera.updateMatrixWorld()
    if (area && discovery) {
      marker.copy(discovery.anchor).project(displayCamera)
      navigation.onMarker?.(marker)
    }
    if (world === 'hall' && walker.active && aimDirty) {
      aimDirty = false
      focusArt(paintingAt())
    }
    if (visitorHands) {
      visitorHands.visible = !area
      const yaw = Math.atan2(sightline.x, sightline.z)
      const turn = Math.min(1, 1 - Math.cos(yaw - visitorFacing))
      visitorHands.position.copy(displayCamera.position)
      visitorHands.quaternion.copy(displayCamera.quaternion)
      visitorHands.translateX(.14 * turn)
      visitorHands.translateY(-2.4 * handsLowered - .28 * turn)
    }
    effects?.fx.update(displayCamera, time, reduced.matches)
    if (effects?.rig?.update?.(displayCamera, time, reduced.matches)) renderer.shadowMap.needsUpdate = true
    let fading = false
    if (discovery) {
      const d = discovery
      const goal = Number(d.active)
      const delta = Math.min(.1, Math.max(0, time - d.time) / 1000)
      d.time = time
      d.amount = reduced.matches || software ? goal : T.MathUtils.lerp(d.amount, goal, 1 - Math.exp(-delta * 6))
      fading = Math.abs(d.amount - goal) > .003
      if (!fading) d.amount = goal
      d.lamp.intensity = d.power * d.amount
      fill.color.copy(d.baseColor).lerp(d.lamp.color, .57 * d.amount)
      hemi.intensity = d.sky * (1 - .35 * d.amount)
    }
    if (effects?.detail?.update?.(displayCamera, time, reduced.matches, discovery?.amount ?? 0)) renderer.shadowMap.needsUpdate = true
    effects?.tide?.reflect?.(renderer, scene, displayCamera, time, reduced.matches || !!snapshot)
    if (contact) {
      if (hasView && !lastView.equals(displayCamera.matrixWorld)) {
        movingUntil = time + 85
        clearTimeout(refineTimer)
        refineTimer = setTimeout(draw, 120)
      }
      lastView.copy(displayCamera.matrixWorld)
      hasView = true
      contact.render(scene, displayCamera, world, !snapshot && time < movingUntil)
    } else renderer.render(scene, displayCamera)
    // Read the freshly rendered buffer before the browser releases it.
    if (snapshot) {
      const capture = snapshot
      snapshot = null
      capture(canvas)
    }
    if (software) {
      submitted = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    if (travel || fading) draw()
    // Keep the software-rendered hall responsive to walking, focus and fullscreen.
    // Its skylight still updates with the camera, without redrawing an idle hall.
    else if (effects?.animated && !reduced.matches && !document.hidden && !(software && world === 'hall')) {
      if ((effects.tide || effects.garden || world === '2022-08-13') && !software) draw()
      else lightTimer = setTimeout(draw, software ? 160 : 40)
    }
  }
  function resize() {
    const { width, height } = canvas.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    if (walker.active) camera.fov = walkFov()
    camera.updateProjectionMatrix()
    draw()
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  orbit.addEventListener('change', () => {
    // All gallery rooms use Y=0 as their floor. Keep the orbit lens above it,
    // including the individual illustrated rooms outside the legacy palettes.
    if (world && !walker.active && camera.position.y < .32) {
      camera.position.y = .32
      camera.lookAt(orbit.target)
    }
    draw()
  })
  function interruptTravel() {
    if (travel && visitorHands) handsLowered = travel.toHands
    travel = null
  }
  orbit.addEventListener('start', interruptTravel)
  document.addEventListener('visibilitychange', draw)
  reduced.addEventListener('change', draw)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    lost = true
    clear()
    canvas.dispatchEvent(new Event('exhibit-lost'))
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    canvas.dispatchEvent(new Event('exhibit-restored'))
  })

  async function model(id, signal, path = data.models[id]) {
    const url = new URL(path, location.href)
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`Unable to load room ${id}: ${response.status}`)
    const bytes = await response.arrayBuffer()
    signal.throwIfAborted()
    const { scene: group } = await loader.parseAsync(bytes, new URL('.', url).href)
    group.traverse(node => {
      if (!node.isMesh) return
      const materials = [node.material].flat()
      for (const material of materials) {
        if (material.map) material.map.anisotropy = textureAnisotropy
        contourLight(id, material)
      }
      const soft = materials.some(material => material.transparent)
      node.castShadow = !soft && (id === 'hall' ? /beam|rafter|bench|lintel/i.test(node.name) : !/floor|terrain|road|dais|platform|ground/i.test(node.name))
      node.receiveShadow = !soft && id !== 'statue'
      if (node.castShadow) node.onBeforeShadow = omitOpaqueShadowMaps
      if (id === 'stage') for (const material of materials) {
        if (!material.transparent) continue
        material.depthWrite = false
        if (/tapered followspot|light pool/i.test(material.name)) {
          material.blending = T.AdditiveBlending
          material.opacity = /followspot/i.test(material.name) ? 2.8 : 1.15
          material.emissiveIntensity = 1.7
          material.toneMapped = false
        }
      }
    })
    if (id === 'statue') {
      group.position.fromArray(data.sculpture.foot)
      group.rotation.y = data.sculpture.yaw * Math.PI / 180
      group.scale.setScalar(data.sculpture.scale)
    }
    return group
  }
  function skyDome(texture, country) {
    const dome = new T.SphereGeometry(84, 48, 32)
    // The painted skyline sits three quarters of the way down the panorama.
    const uv = dome.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const v = uv.getY(i)
      uv.setY(i, v < .5 ? .5 * v : .25 + 1.5 * (v - .5))
    }
    const sky = new T.Mesh(dome, new T.MeshBasicMaterial({
      map: texture, side: T.BackSide, depthWrite: false, toneMapped: false, fog: false
    }))
    sky.renderOrder = -2
    if (country) sky.rotation.y = -.45
    return sky
  }
  async function loadTexture(url, signal, kind) {
    if (!url) return null
    try {
      const response = await fetch(url, { signal, priority: kind === 'art' ? 'low' : 'auto' })
      if (!response.ok) return null
      const blob = await response.blob()
      signal.throwIfAborted()
      const objectURL = URL.createObjectURL(blob)
      try {
        const texture = await new T.TextureLoader().loadAsync(objectURL)
        if (signal.aborted) {
          texture.dispose()
          return null
        }
        if (kind || url === data.sky) texture.colorSpace = T.SRGBColorSpace
        if (kind === 'environment') texture.mapping = T.EquirectangularReflectionMapping
        return texture
      } finally {
        URL.revokeObjectURL(objectURL)
      }
    } catch {
      return null
    }
  }

  // Fetch all prints alongside the room, without requesting anything for a
  // direct room link or a restored hall. The same task owns cancellation.
  function loadPrints(works, signal) {
    // Keep 2018 vector edges crisp with the 800 px originals on the archive walls.
    return Promise.all(works.map(({ art, year }) => loadTexture(
      year === 2018 ? (art.wall ?? art.src.replace('/1600w/', '/800w/')) : art.thumb, signal, 'art'
    )))
  }

  async function hangPaintings(works) {
    if (world !== 'hall') return
    if (hallHangings?.userData.count === works.length) return works.length
    pendingHangings?.abort()
    const task = new AbortController()
    pendingHangings = task
    delete canvas.dataset.hit
    const images = stagedImages ?? await loadPrints(works, task.signal)
    stagedImages = null
    if (task.signal.aborted) {
      disposeAssets([], images)
      return
    }
    const entries = works.flatMap((work, i) => {
      const texture = images[i]
      if (!texture) return []
      texture.anisotropy = textureAnisotropy
      const { naturalWidth: width, naturalHeight: height } = texture.image
      return [{ work, texture, width, height }]
    })
    const nextHangings = entries.length ? createHallArt(entries, omitOpaqueShadowMaps, T) : null
    if (nextHangings?.userData.ready) await nextHangings.userData.ready
    if (task.signal.aborted || world !== 'hall') {
      if (nextHangings) disposeAssets([nextHangings])
      else disposeAssets([], images)
      return
    }
    pendingHangings = null
    if (hallHangings) {
      room.remove(hallHangings)
      disposeAssets([hallHangings])
      renderer.renderLists.dispose()
    }
    hallHangings = nextHangings
    if (hallHangings) {
      hallHangings.userData.count = entries.length
      room.add(hallHangings)
    }
    aimDirty = true
    room.updateMatrixWorld(true)
    renderer.shadowMap.needsUpdate = true
    draw()
    return entries.length
  }

  function clear(keepHall = false) {
    stopWalk()
    clearTimeout(lightTimer)
    // Keep just the furnished hall for a quick return. Never retain another room.
    if (!keepHall && savedHall) {
      disposeAssets([savedHall.room], [savedHall.environment])
      savedHall = undefined
    }
    const retain = keepHall && world === 'hall' && hallHangings && !preparing &&
      (navigator.deviceMemory ?? 4) >= 4
    if (retain) savedHall = { room, effects, hallHangings, environment: scene.environment }
    effects = null
    discovery = null
    snapshot = null
    preparing = false
    pending?.abort()
    pending = null
    pendingHangings?.abort()
    pendingHangings = null
    if (stagedImages) disposeAssets([], stagedImages)
    stagedImages = null
    hallHangings = null
    delete canvas.dataset.hit
    travel = null
    cancelAnimationFrame(frame)
    clearTimeout(refineTimer)
    cancelAnimationFrame(hoverFrame)
    hoverFrame = 0
    hoverPoint = null
    checkedDistance = movingUntil = 0
    hasView = false
    frame = 0
    if (submitted) gl.deleteSync(submitted)
    submitted = null
    contacts.clear()
    start = null
    if (!room) return
    scene.remove(room)
    if (!retain) {
      const old = room
      const maps = [scene.environment, canopySun.map]
      // Three.js polls programs while compiling. Keep their materials valid until it finishes.
      const release = () => disposeAssets([old], maps)
      if (compiling) void compiling.then(release, release)
      else release()
    }
    compiling = undefined
    room = null
    visitorHands = null
    handsLowered = 0
    world = ''
    scene.environment = null
    canopySun.map = null
    blockers.length = 0
    foliage.length = 0
    // Release the render list references and the stage-only shadow target.
    renderer.renderLists.dispose()
    stageLight.shadow.dispose()
    stageLight.shadow.map = null
  }
  function aimLights(rig) {
    hemi.intensity = rig.hemisphere
    key.intensity = rig.power
    key.position.fromArray(rig.sun)
    fill.intensity = rig.bounce
    renderer.shadowMap.needsUpdate = true
  }
  function aimSculptureLight(close) {
    if (close) {
      exhibitLight.position.set(1.16, 2.06, 1.35)
      exhibitLight.target.position.set(0, 1.45, -.16)
      exhibitLight.color.setHex(0xfff5e9)
      exhibitLight.intensity = 8.5
    } else {
      exhibitLight.position.set(-1.45, 2.76, .65)
      exhibitLight.target.position.set(0, 1.10, -.16)
      exhibitLight.color.setHex(0xfff3df)
      exhibitLight.intensity = 19
    }
  }
  function setView(view, animated = false) {
    if (walker.active) return
    if (world === 'hall' && closeupLighting !== (view === data.figureView)) {
      closeupLighting = view === data.figureView
      const rig = closeupLighting ? sculptureLighting : palettes.hall
      aimLights(rig)
      hemi.groundColor.setHex(rig.ground)
      key.shadow.intensity = rig.shadow
      aimSculptureLight(closeupLighting)
      scene.environmentIntensity = closeupLighting ? .045 : .35
    }
    const to = new T.Vector3(...view.position)
    const target = new T.Vector3(...view.target)
    // An authored view may frame distant architecture while orbiting a nearer subject.
    if (view.orbitDistance > 0) target.sub(to).setLength(view.orbitDistance).add(to)
    const distance = to.distanceTo(target)
    const toHands = visitorHands && view.label !== data.rooms[world].views[0].label ? 1 : 0
    const legacy = Object.hasOwn(palettes, world)
    const limit = legacy ? Math.min(18, distance * 1.4) : distance * 1.65
    orbit.minDistance = legacy ? .45 : Math.min(.45, distance * .45)
    camera.near = Math.min(.035, distance / 10)
    camera.far = Math.max(140, distance * 8, scene.fog?.far ?? 0)
    const fov = view.fov ?? view.fovDegrees ?? 52
    if (animated && !reduced.matches && !(world === 'hall' && camera.position.distanceTo(to) > 6)) {
      orbit.maxDistance = Math.max(limit, camera.position.distanceTo(orbit.target))
      travel = { from: camera.position.clone(), fromTarget: orbit.target.clone(), fromFov: camera.fov,
        to, target, fov, limit, fromHands: handsLowered, toHands, time: performance.now() }
    } else {
      travel = null
      handsLowered = toHands
      orbit.maxDistance = limit
      camera.position.copy(to)
      orbit.target.copy(target)
      camera.fov = fov
      camera.updateProjectionMatrix()
      orbit.update()
    }
    draw()
  }
  async function show(id, view, paintings) {
    clear(true)
    if (lost || disposed) return false
    const task = new AbortController()
    pending = task
    const { signal } = task
    const hall = id === 'hall'
    const orchard = id === 'orchard'
    const stage = id === 'stage'
    const country = ['2021-e39', '2022-07-12', '2021-13', '2022-01-16', '2022-02-26'].includes(id)
    const reflection = data.reflections?.[id]
    const restored = hall && savedHall
    const furniture = Object.entries(data.installation?.[id] ?? {})
    const surfaces = textureList(id).filter(name => data.scenography?.[name])
    const loaded = restored ? [] : await Promise.allSettled([
      model(id, signal), hall ? model('statue', signal) : null,
      loadTexture(reflection, signal, 'environment'), orchard ? loadTexture(data.canopyLight, signal) : null,
      (orchard || country) && data.sky !== reflection ? loadTexture(data.sky, signal) : null,
      Promise.all([loadLighting(id), loadScenery(id)?.catch(error => {
        console.warn('Room scenery unavailable', id, error)
      })]),
      ...furniture.map(([name, path]) => model(name, signal, path)),
      ...surfaces.map(name => loadTexture(data.scenography[name], signal, 'surface')),
      hall && paintings ? loadPrints(paintings, signal) : null
    ])
    const prints = loaded.at(-1)?.value
    const [primary, statue, environment, sunflecks, sky, lighting] = restored
      ? [restored.room.children[0], restored.room.userData.sculpture, restored.environment]
      : loaded.map(result => result.value)
    const additions = loaded.slice(6, 6 + furniture.length).map(result => result.value)
    const artwork = Object.fromEntries(surfaces.map((name, i) => [name, loaded[6 + furniture.length + i]?.value]))
    if (signal.aborted || !primary || (hall && !statue)) {
      disposeAssets([primary, statue, ...additions], [environment, sunflecks, sky, ...Object.values(artwork), ...(prints ?? [])])
      if (signal.aborted) return false
      pending = null
      throw loaded.find(result => result.status === 'rejected').reason
    }
    pending = null
    stagedImages = prints
    preparing = true
    if (restored) {
      room = restored.room
      effects = restored.effects
      hallHangings = restored.hallHangings
      savedHall = undefined
    } else {
      room = new T.Group()
      room.add(primary)
      room.userData.surfaces = Object.values(artwork)
      for (const [i, group] of additions.entries()) {
        if (!group) { console.warn('Missing museum fitting', furniture[i][0]); continue }
        group.name = furniture[i][0]
        room.add(group)
      }
      if (statue) {
        room.add(statue)
        room.userData.sculpture = statue
      }
    }
    const panorama = sky ?? environment
    if ((orchard || country) && panorama) room.add(skyDome(panorama, country))
    scene.add(room)
    room.updateMatrixWorld(true)
    if (id === 'cosplayer') {
      const phone = primary.children.find(node => node.userData.foregroundRole === 'cosplayer-first-person-phone'
        || node.userData.name === 'Tripo Studio | phone')
      if (phone) {
        // The foreground hands belong to the visitor holding the phone.
        const first = data.rooms[id].views[0]
        const restCamera = camera.clone()
        restCamera.position.fromArray(first.position)
        restCamera.lookAt(new T.Vector3(...first.target))
        visitorFacing = Math.atan2(first.position[0] - first.target[0], first.position[2] - first.target[2])
        visitorHands = new T.Group()
        visitorHands.position.copy(restCamera.position)
        visitorHands.quaternion.copy(restCamera.quaternion)
        room.add(visitorHands)
        visitorHands.attach(phone)
        // The ink pass for hand mesh 15 is a separate root in the GLB.
        // Move it with the phone so lowering it leaves no floating silhouette.
        const outline = primary.children.find(node => node.userData.name === 'Original ink contour 15'
          || node.name === 'Original_ink_contour_15')
        if (outline) visitorHands.attach(outline)
        visitorHands.traverse(node => { node.castShadow = false })
      }
    }
    const legacy = Object.hasOwn(palettes, id)
    const solid = solidSurfaces[id]
    if (solid) primary.traverse(node => {
      if (!node.isMesh) return
      const surface = [node.material].flat().map(material => material.name).join(' ')
      if (solid.test(surface)) blockers.push(node)
      if (orchard && /citron green|leaf blades|waxy citrus lamina/i.test(surface)) foliage.push(node)
    })
    world = id
    // These are open-front stage sets. Keep the orbit facing into the set
    // so that the missing fourth wall never enters the picture.
    const enclosed = Boolean(indoorBounds[id])
    orbit.minAzimuthAngle = enclosed ? -1.12 : -Infinity
    orbit.maxAzimuthAngle = enclosed ? 1.12 : Infinity
    orbit.maxPolarAngle = enclosed ? Math.PI * .49 : Math.PI * .81
    if (id === '2024-28') orbit.maxPolarAngle = 1.85
    closeupLighting = false
    scene.environment = environment
    scene.environmentIntensity = stage ? 1.04 : orchard ? .61 : .35
    hemi.color.setHex(0xffffff)
    let radius
    let shadowFar
    if (legacy) {
      const p = palettes[id]
      scene.background = new T.Color(p.sky)
      scene.fog = orchard ? new T.Fog(0xffeac2, 9.2, 36) : null
      key.target.position.set(0, 0, orchard ? -7.7 : 0)
      aimLights(p)
      hemi.groundColor.setHex(p.ground)
      key.color.setHex(p.key)
      fill.color.setHex(p.fill)
      fill.position.set(2.5, 3, 4)
      key.shadow.intensity = hall ? p.shadow : 1
      radius = hall ? 14 : orchard ? 11 : 6
      shadowFar = 32
    } else {
      const look = { ...roomDefaults, ...data.rooms[id].look }
      const { fog } = look
      scene.background = new T.Color(look.sky)
      scene.fog = fog ? new T.Fog(fog.color, fog.near, fog.far) : null
      hemi.intensity = look.skyIntensity
      hemi.groundColor.set(look.ground)
      key.color.set(look.key)
      key.intensity = look.keyIntensity
      fill.color.set(look.fill)
      fill.intensity = look.fillIntensity
      // Keep the rig centered on the authored view even in off-origin rooms.
      const firstView = data.rooms[id].views[0]
      key.target.position.fromArray(firstView.target)
      const distance = new T.Vector3(...firstView.position).distanceTo(key.target.position)
      radius = Math.max(2, distance * 1.6)
      shadowFar = radius * 5
      key.position.set(-.65, 1.25, .72).multiplyScalar(radius).add(key.target.position)
      fill.position.set(.5, .65, .8).multiplyScalar(radius).add(key.target.position)
      key.shadow.intensity = look.shadowIntensity ?? 1
      renderer.shadowMap.needsUpdate = true
    }
    Object.assign(key.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, far: shadowFar })
    key.shadow.camera.updateProjectionMatrix()
    canopySun.map = sunflecks
    canopySun.visible = !!sunflecks
    if (hall) aimSculptureLight(false)
    exhibitLight.visible = hall
    roseKey.visible = denimBounce.visible = stageLight.visible = stage
    curtainLight.visible = skirtFill.visible = hairLight.visible = stage
    portraitFill.visible = orchard || stage || id === 'raven' || id === '2024-52'
    if (stage) {
      portraitFill.position.set(1.6, 3.2, 3.9)
      portraitFill.color.setHex(0xffc3ba)
      portraitFill.intensity = 12.5
      portraitFill.distance = 7
    } else if (orchard) {
      portraitFill.position.set(.15, 2.75, -10)
      portraitFill.color.setHex(0xffefcb)
      portraitFill.intensity = 2.6
      portraitFill.distance = 5
    } else if (id === '2024-52') {
      scene.environmentIntensity = .17
      portraitFill.position.set(-.66, 2.43, .66)
      portraitFill.color.setHex(0xffe5cc)
      portraitFill.intensity = 3.3
      portraitFill.distance = 2.1
    } else if (id === 'raven') {
      portraitFill.position.set(-.36, 3.12, 1.16)
      portraitFill.color.setHex(0xffe4db)
      portraitFill.intensity = 1.55
      portraitFill.distance = 1.75
    }
    if (lighting) {
      const fx = roomLight(room)
      const beacon = hall ? null : new T.Vector3(...discoveries[id][1])
      const context = { id, room, primary, key, fill, hemi, fx, artwork, software, beacon }
      const [light, scenery] = lighting
      const rig = light(context)
      if (id === '2024-18-4') {
        // Keep the pale dress distinct from the high-key opalescent backdrop.
        key.intensity *= .86
        hemi.intensity *= .84
      }
      let detail
      try { detail = scenery?.(context) }
      catch (error) { console.warn('Room scenery unavailable', id, error) }
      finishMuseum(context, software)
      const tide = tidalWater(context, software)
      effects = { fx, rig, detail, tide, garden: country,
        animated: country || fx.animated || rig?.animated || detail?.animated || tide?.animated }
      if (!hall) {
        const [, , color] = discoveries[id]
        const anchor = beacon
        const scale = Math.max(1, anchor.distanceTo(new T.Vector3(...data.rooms[id].views[0].position)) / 3)
        const lamp = new T.PointLight(color, 0, scale * 4, 1.6)
        lamp.position.copy(anchor).lerp(new T.Vector3(...data.rooms[id].views[0].position), .13)
        lamp.position.y += .34 * scale
        room.add(lamp)
        discovery = { anchor, lamp, active: false, amount: 0, time: 0, power: 2.9 * scale,
          baseColor: fill.color.clone(), sky: hemi.intensity }
      }
    } else if (!restored) {
      console.warn('Room lighting unavailable', id, loaded[5].reason)
    }
    resize()
    setView(view)
    return true
  }
  async function prepare() {
    if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
    const job = renderer.compileAsync(scene, camera)
    compiling = job
    try {
      await job
    } finally {
      if (compiling === job) compiling = undefined
    }
  }

  function present() {
    preparing = false
    render(performance.now())
  }

  function move(direction) {
    interruptTravel()
    const offset = camera.position.clone().sub(orbit.target)
    if (direction === 'left' || direction === 'right') {
      offset.applyAxisAngle(new T.Vector3(0,1,0), direction === 'left' ? -.18 : .18)
    } else {
      offset.setLength(T.MathUtils.clamp(offset.length() * (direction === 'near' ? .84 : 1.18), orbit.minDistance, orbit.maxDistance))
    }
    camera.position.copy(orbit.target).add(offset)
    orbit.update()
    draw()
  }

  function paintingAt(event) {
    if (!hallHangings || pendingHangings) return
    if (event) {
      const b = canvas.getBoundingClientRect()
      pointer.set(2 * (event.clientX - b.left) / b.width - 1, 1 - 2 * (event.clientY - b.top) / b.height)
    } else pointer.set(0, 0)
    ray.setFromCamera(pointer, displayCamera)
    const hit = ray.intersectObject(hallHangings, true)[0]
    for (const station of room.userData.stations ?? []) {
      if (!station.visible) continue
      if (!ray.ray.intersectBox(station.userData.bounds, deskHit)) continue
      if (hit && deskHit.distanceToSquared(ray.ray.origin) > hit.distance ** 2) continue
      const service = ray.intersectObject(station, true)[0]
      if (service && (!hit || service.distance < hit.distance)) return station.userData.desk
    }
    if (!hit) return
    const figure = room.userData.sculpture
    if (figure && ray.ray.distanceSqToPoint(figure.position) < 8) {
      const near = ray.intersectObject(figure, true)[0]
      if (near && near.distance < hit.distance) return
    }
    for (let node = hit?.object; node && node !== room; node = node.parent) {
      if (node.userData.paintingId) return node.userData.paintingId
    }
  }
  function updateHover() {
    hoverFrame = 0
    if (hoverPoint && paintingAt(hoverPoint)) canvas.dataset.hit = 'painting'
    else delete canvas.dataset.hit
    hoverPoint = null
  }
  canvas.addEventListener('pointermove', event => {
    if (world !== 'hall' || event.pointerType !== 'mouse' || event.buttons) return
    hoverPoint = event
    if (!hoverFrame) hoverFrame = requestAnimationFrame(updateHover)
  })
  canvas.addEventListener('pointerleave', () => {
    hoverPoint = null
    delete canvas.dataset.hit
  })
  let pendingPainting
  canvas.addEventListener('pointerdown', event => {
    pendingPainting = undefined
    contacts.add(event.pointerId)
    start = contacts.size === 1 ? [event.clientX, event.clientY] : null
  })
  canvas.addEventListener('pointercancel', event => { contacts.delete(event.pointerId); start = null })
  canvas.addEventListener('pointerup', event => {
    contacts.delete(event.pointerId)
    const origin = start
    start = null
    if (!origin || event.button !== 0 || world !== 'hall' || Math.hypot(event.clientX - origin[0], event.clientY - origin[1]) > 7) return
    pendingPainting = paintingAt(event)
  })
  // Finish the tap before replacing the hall. On touchscreens a compatibility
  // click can otherwise land on the newly mounted back button.
  canvas.addEventListener('click', () => {
    const id = pendingPainting
    pendingPainting = undefined
    if (id && world === 'hall') enterPainting(id)
  })
  window.addEventListener('pagehide', event => {
    if (event.persisted) return
    disposed = true
    clear()
    observer.disconnect()
    walker.dispose()
    orbit.dispose()
    document.removeEventListener('visibilitychange', draw)
    reduced.removeEventListener('change', draw)
    key.shadow.dispose()
    contact?.dispose()
    renderer.dispose()
  })
  resize()
  return { show, prepare, present, setView, move, clear, hangPaintings, walk, stopWalk, illuminate, pose: walker.pose,
    capture(callback) { snapshot = callback; draw() },
    currentView: () => ({ position: camera.position.toArray(), target: orbit.target.toArray(), fov: camera.fov }),
    hallView: wall => getHallWallView(wall, canvas.clientWidth / Math.max(1, canvas.clientHeight)),
    hallOverview: () => getHallOverview(canvas.clientWidth / Math.max(1, canvas.clientHeight)) }
}
