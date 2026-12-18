// The ten-sided gallery has two garden openings and eight permanent picture walls.
// Yaw is the inward-facing normal of the wall. The visitor starts at the south door.
export const wallAngles = {
  'archive-a': 144, '2021': 108, '2022': 72, '2023': 36,
  '2024': -36, '2025': -72, '2026': -108, 'archive-b': -144
}
const radius = 12
const matWidth = .052
const railWidth = .031
const margin = 2 * (matWidth + railWidth)

export function hallWallForYear(year) {
  return year === 2018 ? 'archive-a' : String(year)
}

function wall(name) {
  const yaw = wallAngles[name] * Math.PI / 180
  return { yaw, x: -radius * Math.sin(yaw), z: -radius * Math.cos(yaw) }
}

export function getHallOverview(aspect) {
  const fov = Math.max(53, Math.min(84, 2 * Math.atan(1.06 / aspect) * 180 / Math.PI))
  return { position: [0, 1.73, 11.46], target: [0, 2.46, -.16], fov: Math.max(70, fov) }
}

export function getHallWallView(name, aspect) {
  if (!Object.hasOwn(wallAngles, name)) return getHallOverview(aspect)
  const { x, z, yaw } = wall(name)
  const distance = Math.min(9.6, Math.max(5.1, 5 / aspect))
  const extent = Math.max(2.46, 3.87 / Math.max(.1, aspect))
  return {
    position: [x + distance * Math.sin(yaw), 2.57, z + distance * Math.cos(yaw)],
    target: [x, 2.57, z], fov: 2 * Math.atan(extent / distance) * 180 / Math.PI
  }
}

function row(items, name, y, maxHeight) {
  if (!items.length) return []
  const { x, z, yaw } = wall(name)
  const gap = .23
  const ratios = items.map(item => item.width / item.height)
  const sum = ratios.reduce((a, b) => a + b, 0)
  const space = margin * items.length + gap * (items.length - 1)
  const height = Math.min(maxHeight, (6.78 - space) / sum)
  let edge = -(height * sum + space) / 2
  return items.map((item, i) => {
    const width = height * ratios[i]
    const offset = edge + (width + margin) / 2
    edge += width + margin + gap
    return { ...item, width, height, yaw, wall: name,
      position: [x + offset * Math.cos(yaw), y, z - offset * Math.sin(yaw)] }
  })
}

export function layoutHallArt(entries) {
  return Object.keys(wallAngles).flatMap(name => {
    const items = entries.filter(({ work }) => (work.wall ?? hallWallForYear(work.year)) === name)
    if (items.length <= 3) return row(items, name, 2.38, 2.48)
    // Pair landscape formats in the top row. Keep all mats and borders inside the pilasters.
    items.sort((a, b) => b.width / b.height - a.width / a.height)
    const split = Math.floor(items.length / 2)
    return [...row(items.slice(0, split), name, 3.35, 1.48), ...row(items.slice(split), name, 1.5, 1.48)]
  })
}

function yearLabels(group, three) {
  const { Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } = three
  const plane = new PlaneGeometry(2.95, .56)
  const loader = new TextureLoader()
  return Promise.all(Object.keys(wallAngles).map(async name => {
    const { x, z, yaw } = wall(name)
    const paper = document.createElement('canvas')
    paper.width = 1024
    paper.height = 192
    const ctx = paper.getContext('2d')
    ctx.fillStyle = '#432d20'
    ctx.font = '128px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name.startsWith('archive') ? '2018' : name, 512, 94)
    ctx.fillStyle = '#9b753c'
    ctx.fillRect(45, 93, 254, 4)
    ctx.fillRect(725, 93, 254, 4)
    const map = await loader.loadAsync(paper.toDataURL())
    map.colorSpace = SRGBColorSpace
    const title = new Mesh(plane, new MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }))
    title.position.set(x + .04 * Math.sin(yaw), 4.58, z + .04 * Math.cos(yaw))
    title.rotation.y = yaw
    title.raycast = () => {}
    group.add(title)
  }))
}

export function createHallArt(entries, beforeShadow, three) {
  const { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry } = three
  const hanging = new Group()
  const face = new PlaneGeometry()
  const block = new BoxGeometry()
  const wood = new MeshStandardMaterial({ color: 0x432d23, roughness: .71 })
  const board = new MeshBasicMaterial({ color: 0xf3efdf, toneMapped: false })

  for (const item of layoutHallArt(entries)) {
    const { work, texture, width, height, position, yaw } = item
    const painting = new Group()
    painting.userData.paintingId = work.id
    painting.position.fromArray(position)
    painting.rotation.y = yaw
    const mountWidth = width + 2 * matWidth
    const mountHeight = height + 2 * matWidth

    const mount = new Mesh(face, board)
    mount.position.z = .039
    mount.scale.set(mountWidth, mountHeight, 1)
    const image = new Mesh(face, new MeshBasicMaterial({
      map: texture, toneMapped: false, transparent: work.year === 2018,
      depthWrite: work.year !== 2018
    }))
    image.position.z = .044
    image.scale.set(width, height, 1)
    image.name = work.id
    painting.add(mount, image)

    function rail(x, y, w, h) {
      const beam = new Mesh(block, wood)
      beam.position.set(x, y, .045)
      beam.scale.set(w, h, .064)
      beam.castShadow = true
      beam.receiveShadow = true
      beam.onBeforeShadow = beforeShadow
      painting.add(beam)
    }
    const side = (mountWidth + railWidth) / 2
    const top = (mountHeight + railWidth) / 2
    rail(-side, 0, railWidth, mountHeight)
    rail(side, 0, railWidth, mountHeight)
    rail(0, top, mountWidth + 2 * railWidth, railWidth)
    rail(0, -top, mountWidth + 2 * railWidth, railWidth)
    hanging.add(painting)
  }
  hanging.userData.ready = yearLabels(hanging, three)
  return hanging
}
