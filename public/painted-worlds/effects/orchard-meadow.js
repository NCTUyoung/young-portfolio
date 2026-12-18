import * as T from '../vendor/three-gallery.js'

// The terrain is an irregular mesh. Index its projected triangles once so that
// every plant can sit on the painted surface without a raycast per stem.
function terrainHeight(room) {
  let ground
  room.traverse(node => {
    if (node.isMesh && [node.material].flat().some(material => /meadow in broken light/i.test(material.name))) ground = node
  })
  if (!ground) return null
  ground.updateWorldMatrix(true, false)
  const position = ground.geometry.getAttribute('position')
  const index = ground.geometry.getIndex()
  const points = Array.from({ length: position.count }, (_, i) =>
    new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(ground.matrixWorld))
  const step = .32
  const cells = new Map()
  const key = (x, z) => `${Math.floor(x / step)},${Math.floor(z / step)}`
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const a = points[index ? index.getX(i) : i]
    const b = points[index ? index.getX(i + 1) : i + 1]
    const c = points[index ? index.getX(i + 2) : i + 2]
    const minX = Math.min(a.x, b.x, c.x)
    const maxX = Math.max(a.x, b.x, c.x)
    const minZ = Math.min(a.z, b.z, c.z)
    const maxZ = Math.max(a.z, b.z, c.z)
    if (maxX < -13 || minX > 13 || maxZ < -16 || minZ > 6) continue
    const denominator = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z)
    if (Math.abs(denominator) < 1e-9) continue
    const triangle = [a, b, c, denominator]
    for (let x = Math.floor(minX / step); x <= Math.floor(maxX / step); x++) {
      for (let z = Math.floor(minZ / step); z <= Math.floor(maxZ / step); z++) {
        const cell = `${x},${z}`
        if (!cells.has(cell)) cells.set(cell, [])
        cells.get(cell).push(triangle)
      }
    }
  }
  return (x, z) => {
    let height = -Infinity
    for (const [a, b, c, denominator] of cells.get(key(x, z)) ?? []) {
      const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / denominator
      const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / denominator
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue
      height = Math.max(height, u * a.y + v * b.y + (1 - u - v) * c.y)
    }
    return Number.isFinite(height) ? height : NaN
  }
}

export function meadow(room, seconds) {
  const heightAt = terrainHeight(room)
  if (!heightAt) return null
  let seed = 40613
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const positions = []
  const colors = []
  const sway = []
  const palette = [
    new T.Color(0x29472f), new T.Color(0x3b6139),
    new T.Color(0x5d7848), new T.Color(0x769257),
    new T.Color(0xf3ebd5), new T.Color(0xe8b74f),
    new T.Color(0xd7a34c), new T.Color(0xd1cfac),
    new T.Color(0xb78b43)
  ]
  const vertex = (x, y, z, color, weight = 0) => {
    positions.push(x, y, z)
    colors.push(...palette[color].toArray())
    sway.push(weight)
  }
  const triangle = (a, b, c, color, weights = [0, 0, 0]) => {
    vertex(...a, Array.isArray(color) ? color[0] : color, weights[0])
    vertex(...b, Array.isArray(color) ? color[1] : color, weights[1])
    vertex(...c, Array.isArray(color) ? color[2] : color, weights[2])
  }
  const blade = (x, y, z, angle, tall, width, color) => {
    const dx = Math.cos(angle), dz = Math.sin(angle)
    const ox = -dz, oz = dx
    const bend = tall * (.38 + random() * .27)
    const strip = [
      { h: 0, shift: 0, w: width },
      { h: .34, shift: .09, w: width * .95 },
      { h: .70, shift: .44, w: width * .65 },
      { h: 1, shift: 1, w: 0 }
    ]
    const edge = (level, side) => {
      const v = strip[level]
      return [x + dx * bend * v.shift + ox * v.w * side,
        y + .002 + tall * v.h,
        z + dz * bend * v.shift + oz * v.w * side]
    }
    const tint = [color, Math.min(3, color + 1), Math.min(3, color + 1), Math.min(3, color + 2)]
    for (let level = 0; level < 3; level++) {
      triangle(edge(level, 1), edge(level, -1), edge(level + 1, 1),
        [tint[level], tint[level], tint[level + 1]],
        [strip[level].h, strip[level].h, strip[level + 1].h])
      if (level < 2) triangle(edge(level, -1), edge(level + 1, -1), edge(level + 1, 1),
        [tint[level], tint[level + 1], tint[level + 1]],
        [strip[level].h, strip[level + 1].h, strip[level + 1].h])
    }
  }
  const flower = (x, y, z, size, color) => {
    const stalk = .07 + random() * .11
    const head = y + stalk
    const green = random() < .55 ? 0 : 1
    triangle([x, y, z], [x + .003, head, z], [x - .003, head, z], green)
    const center = [x, head, z]
    // Each blossom faces a slightly different direction, including the rear view.
    const facing = random() * Math.PI * 2
    const right = [Math.cos(facing), 0, Math.sin(facing)]
    const up = [-Math.sin(facing) * .32, .94, Math.cos(facing) * .32]
    const point = (u, v) => [x + right[0] * u + up[0] * v,
      head + up[1] * v, z + right[2] * u + up[2] * v]
    const bloom = random() * .6
    for (let petal = 0; petal < 5; petal++) {
      const angle = petal * Math.PI * 2 / 5 + bloom
      const dx = Math.cos(angle), dy = Math.sin(angle)
      const radius = size * (.90 + random() * .2)
      const petalPoint = (length, side) => point(
        dx * radius * length - dy * size * side,
        dy * radius * length + dx * size * side)
      const rim = [
        petalPoint(.33, -.18), petalPoint(.65, -.42),
        petalPoint(.90, -.29), petalPoint(1, 0),
        petalPoint(.90, .29), petalPoint(.65, .42),
        petalPoint(.33, .18)
      ]
      for (let edge = 0; edge < rim.length - 1; edge++) {
        triangle(center, rim[edge], rim[edge + 1],
          [color === 4 ? 7 : 8, color, color])
      }
    }
    const eye = [x, head, z]
    for (let side = 0; side < 5; side++) {
      const a = side * Math.PI * 2 / 5
      const b = (side + 1) * Math.PI * 2 / 5
      triangle(eye, point(.009 * Math.cos(a), .009 * Math.sin(a)),
        point(.009 * Math.cos(b), .009 * Math.sin(b)), 6)
    }
  }
  const margin = (x, z) => {
    const clearing = Math.hypot((x - .12) * 1.15, (z + 7.72) * 1.30)
    return clearing > .79 && (Math.abs(x) > .50 || z > -7.05 || z < -8.45)
  }
  // Banks of plants wrap around the clearing and continue up the far slope.
  const patches = Array.from({ length: 42 }, () => [
    (random() - .5) * 7.4, -11.25 + random() * 7.6
  ]).filter(([x, z]) => margin(x, z))
  for (let attempt = 0; attempt < 2100; attempt++) {
    const [px, pz] = patches[Math.floor(random() * patches.length)]
    const x = px + (random() + random() + random() - 1.5) * .92
    const z = pz + (random() + random() + random() - 1.5) * .88
    if (!margin(x, z)) continue
    const bank = Math.min(1, Math.abs(x) / 2.8 + Math.max(0, z + 7.3) * .17)
    if (random() > .54 + bank * .20) continue
    const y = heightAt(x, z)
    if (!Number.isFinite(y)) continue
    const clump = 3 + Math.floor(random() * 3)
    const swirl = random() * Math.PI * 2
    for (let bladeIndex = 0; bladeIndex < clump; bladeIndex++) {
      const spoke = bladeIndex * Math.PI * 2 / clump + swirl
      const bx = x + Math.cos(spoke) * (.016 + random() * .018)
      const bz = z + Math.sin(spoke) * (.016 + random() * .018)
      blade(bx, y, bz, spoke + (random() - .5) * .55,
        .075 + random() * (.07 + bank * .045), .008 + random() * .006,
        Math.floor(random() * 2))
    }
    if (random() < .078 + bank * .025) {
      const flowerCount = 2 + Math.floor(random() * 3)
      const hue = random() < .63 ? 4 : 5
      for (let j = 0; j < flowerCount; j++) {
        const fx = x + (random() - .5) * .24
        const fz = z + (random() - .5) * .24
        const fy = heightAt(fx, fz)
        if (Number.isFinite(fy)) flower(fx, fy, fz, .038 + random() * .023, hue)
      }
    }
  }
  for (let i = 0; i < 95; i++) {
    const x = (random() - .5) * 7.1
    const z = -6.4 + random() * 2.9
    if (!margin(x, z)) continue
    const y = heightAt(x, z)
    if (Number.isFinite(y)) flower(x, y, z, .017 + random() * .013, random() < .72 ? 4 : 5)
  }
  // Loose petals interrupt the repeated grass rhythm near the path.
  for (let i = 0; i < 145; i++) {
    const x = (random() - .5) * 5.4
    const z = -10.15 + random() * 5.0
    const y = heightAt(x, z)
    if (!Number.isFinite(y) || !margin(x, z)) continue
    const angle = random() * Math.PI * 2
    const dx = Math.cos(angle) * .019
    const dz = Math.sin(angle) * .019
    triangle([x - dx, y + .004, z - dz],
      [x + dx, y + .004, z + dz],
      [x - dz * .42, y + .008, z + dx * .42], random() < .55 ? 4 : 6)
  }
  const geometry = new T.PlaneGeometry(1, 1)
  const Attribute = geometry.getAttribute('position').constructor
  geometry.setIndex(null)
  geometry.deleteAttribute('uv')
  geometry.deleteAttribute('normal')
  geometry.setAttribute('position', new Attribute(new Float32Array(positions), 3))
  geometry.setAttribute('color', new Attribute(new Float32Array(colors), 3))
  geometry.setAttribute('sway', new Attribute(new Float32Array(sway), 1))
  geometry.computeBoundingSphere()
  geometry.boundingSphere.radius += .04
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: 2, toneMapped: true })
  material.onBeforeCompile = shader => {
    shader.uniforms.meadowSeconds = seconds
    // Let the flowers fall into cool shade on the back bank.
    shader.vertexShader = shader.vertexShader
      .replace('#include <color_vertex>', `#include <color_vertex>
        float pool = sin(position.x*3.6+sin(position.z*5.3)) * sin(position.z*4.2);
        float sun = smoothstep(-.65, .86, pool+.39*(position.z+7.4));
        vColor.rgb *= mix(vec3(.32,.46,.45), vec3(1.,.97,.78), sun);`)
      .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float meadowSeconds;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed.x += sway * .009 * sin(meadowSeconds * .55 + position.x * 7.0 + position.z * 3.0);
        transformed.z += sway * .007 * cos(meadowSeconds * .47 + position.z * 6.0);`)
  }
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Citrus | meadow grasses and wildflowers'
  room.add(mesh)
  return heightAt
}
