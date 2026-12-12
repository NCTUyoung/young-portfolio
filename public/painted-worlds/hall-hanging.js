// Metres in hall.glb. Both wings meet the back wall 5.32 m from the centreline.
const angle = .85
const halfWing = 3.3
const wingX = 5.32 + halfWing * Math.cos(angle)
const wingZ = -5 + halfWing * Math.sin(angle)
const walls = {
  west: { origin: [-wingX, 2.42, wingZ], yaw: angle },
  rear: { origin: [0, 2.42, -5], yaw: 0 },
  east: { origin: [wingX, 2.42, wingZ], yaw: -angle }
}
const matWidth = .059
const railWidth = .037
const margin = 2 * (matWidth + railWidth)

export function hallWallForYear(year) {
  if (year === 2024) return 'west'
  if (year === 2025) return 'east'
  return 'rear'
}

function fitView(position, target, halfWidth, halfHeight, aspect) {
  const distance = Math.hypot(...position.map((v, i) => v - target[i]))
  const extent = Math.max(halfHeight, halfWidth / Math.max(.1, aspect))
  return { position, target, fov: 360 / Math.PI * Math.atan(extent / distance) }
}

export function getHallOverview(aspect) {
  return fitView([0, 2.28, 10.4], [0, 2.42, 0], 10.23, 4.06, aspect)
}

export function getHallWallView(name, aspect) {
  if (name === 'overview') return getHallOverview(aspect)
  if (name === 'rear') return fitView([0, 2.69, 4.6], [0, 2.69, -5], 5.39, 2.91, aspect)
  const { origin: [x, , z], yaw } = walls[name]
  return fitView([x + 6.6 * Math.sin(yaw), 2.53, z + 6.6 * Math.cos(yaw)], [x, 2.53, z], 3.19, 2.56, aspect)
}

function row(works, name, center, height, span, maxHeight) {
  if (!works.length) return []
  const { origin, yaw } = walls[name]
  const gap = .24
  const ratios = works.map(({ width, height }) => width / height)
  const available = span - works.length * margin - (works.length - 1) * gap
  const ratioSum = ratios.reduce((a, b) => a + b, 0)
  const artHeight = Math.min(maxHeight, available / ratioSum)
  const total = ratioSum * artHeight + works.length * margin + (works.length - 1) * gap
  let edge = center - total / 2
  return works.map((item, i) => {
    const width = ratios[i] * artHeight
    const offset = edge + (width + margin) / 2
    edge += width + margin + gap
    const x = origin[0] + offset * Math.cos(yaw)
    const z = origin[2] - offset * Math.sin(yaw)
    return { ...item, width, height: artHeight, position: [x, height, z], yaw, wall: name }
  })
}

export function layoutHallArt(entries) {
  const group = name => entries.filter(({ work }) => hallWallForYear(work.year) === name)
  const items = []
  for (const side of ['west', 'east']) {
    // Pair the wider works in the upper register so the portraits can keep their height.
    const byRatio = group(side).sort((a, b) => b.width / b.height - a.width / a.height)
    const split = Math.floor(byRatio.length / 2)
    items.push(...row(byRatio.slice(0, split), side, 0, 3.47, 5.76, 1.57))
    items.push(...row(byRatio.slice(split), side, 0, 1.57, 5.76, 1.53))
  }
  // Leave a clear sight line through the sculpture to the garden in the central arch.
  const back = group('rear').sort((a, b) => b.width / b.height - a.width / a.height)
  const left = back.filter((_, i) => i % 2 === 0)
  const right = back.filter((_, i) => i % 2 !== 0)
  items.push(...row(left, 'rear', -3.27, 2.44, 3.54, 2.10))
  items.push(...row(right.reverse(), 'rear', 3.27, 2.44, 3.54, 2.10))
  return items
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
    const image = new Mesh(face, new MeshBasicMaterial({ map: texture, toneMapped: false }))
    image.position.z = .044
    image.scale.set(width, height, 1)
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
  return hanging
}
