import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

// A second, deliberately sparse layer of set dressing. All moving pieces stay
// behind or beside the subject; nothing is camera-facing or drawn over it.
export function prism({ id, room, software = false }) {
  const supported = ['2024-18-4', '2024-52', 'raven', 'diamond', '2025-36', 'stage']
  if (!supported.includes(id)) return { animated: false, update() { return false } }

  const metal = scenery(room, `Prism | ${id} architectural inlay`, {
    roughness: .34, metalness: .58, receiveShadow: false
  })
  const color = {
    '2024-18-4': 0x9bc9d1, '2024-52': 0xb98c51, raven: 0x4c8a9b,
    diamond: 0x857bac, '2025-36': 0x7b6585, stage: 0x8b5948
  }[id]
  const accents = []
  const moving = []

  function line(a, b, radius = .012, tint = color) {
    metal.rod(a, b, radius, tint, radius, 6)
  }

  function arc(cx, cy, cz, rx, ry, from, to, tint = color, radius = .012) {
    const steps = Math.max(10, Math.ceil((to - from) * 14))
    for (let i = 0; i < steps; i++) {
      const a = from + (to - from) * i / steps
      const b = from + (to - from) * (i + 1) / steps
      line([cx + rx * Math.cos(a), cy + ry * Math.sin(a), cz],
        [cx + rx * Math.cos(b), cy + ry * Math.sin(b), cz], radius, tint)
    }
  }

  function filament(name, points, tint, width = .013, opacity = .62, speed = .12) {
    const path = points.map(p => new T.Vector3(...p))
    const vertices = [], indices = []
    const tangent = new T.Vector3(), normal = new T.Vector3(), binormal = new T.Vector3()
    const guide = new T.Vector3(0, 1, 0)
    for (let i = 0; i < path.length; i++) {
      tangent.subVectors(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]).normalize()
      normal.crossVectors(tangent, Math.abs(tangent.y) > .9 ? new T.Vector3(1, 0, 0) : guide).normalize()
      binormal.crossVectors(tangent, normal).normalize()
      for (const radial of [normal, binormal, normal.clone().negate(), binormal.clone().negate()]) {
        const v = path[i].clone().addScaledVector(radial, width)
        vertices.push(v.x, v.y, v.z)
      }
      if (i) for (let side = 0; side < 4; side++) {
        const a = (i - 1) * 4 + side, b = (i - 1) * 4 + (side + 1) % 4
        const c = i * 4 + side, d = i * 4 + (side + 1) % 4
        indices.push(a, b, c, b, d, c)
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertices), 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    const material = new T.MeshBasicMaterial({ color: tint, transparent: true,
      opacity, depthWrite: false, toneMapped: false, side: 2 })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = `Prism | ${id} ${name}`
    mesh.raycast = () => {}
    mesh.renderOrder = 0
    room.add(mesh)
    accents.push({ material, opacity, speed })
    return mesh
  }

  function jewel(name, position, size, tint, phase = 0) {
    const material = new T.MeshStandardMaterial({ color: tint, metalness: .54,
      roughness: .25, emissive: tint, emissiveIntensity: .15 })
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array([
      0, size, 0, size, 0, 0, 0, 0, size, -size, 0, 0,
      0, 0, -size, 0, -size, 0
    ]), 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4,
      5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1])
    geometry.computeVertexNormals()
    const mesh = new T.Mesh(geometry, material)
    mesh.name = `Prism | ${id} ${name}`
    mesh.position.set(...position)
    mesh.rotation.set(.16, phase, .28)
    mesh.castShadow = false
    mesh.receiveShadow = false
    mesh.raycast = () => {}
    room.add(mesh)
    moving.push({ mesh, material, phase, y: position[1] })
  }

  if (id === '2024-18-4') {
    // Opal clockwork echoes the painted osu circles on the character's right.
    for (const [x, y, r] of [[1.48, 2.18, .57], [2.36, 1.60, .39]]) {
      arc(x, y, -1.86, r, r, 0, Math.PI * 2, 0xb8dadd, .014)
      arc(x, y, -1.84, r * .82, r * .82, .15, Math.PI * 1.82, 0xd7aec5, .008)
    }
    filament('opal current', [[1.04, .14, -1.32], [1.62, .18, -1.46],
      [2.14, .15, -1.18], [2.78, .12, -.88]], 0x87d7df, .011, .52, .20)
    for (const p of [[1.46, 2.74, -1.84], [2.72, 1.63, -1.84]])
      jewel('floating enamel bead', p, .055, 0xcde7e1, p[0])
  } else if (id === '2024-52') {
    // A pair of gilded heart-shaped ribs frame the distant game set.
    for (const side of [-1, 1]) {
      const x = side * 2.96
      for (const z of [-3.19, -2.88]) {
        line([x, .16, z], [x, 3.50, z], .018, 0x896f60)
        arc(side * 2.43, 3.48, z, .53, .52,
          side < 0 ? 0 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI,
          0xd1a467, .015)
      }
      filament('gold pulse in the side rib', [[x, .35, -2.86], [x, 1.4, -2.86],
        [x, 2.6, -2.86], [side * 2.56, 3.76, -2.86]], 0xffc57a, .011, .46, .16)
    }
    for (const p of [[-2.64, 3.69, -2.84], [2.64, 3.69, -2.84]])
      jewel('amber keystone', p, .075, 0xf0b75c, p[0])
  } else if (id === 'raven') {
    // Ice veins run out to the side pillars, leaving the sword and face clear.
    for (const side of [-1, 1]) {
      const x = side * 2.15
      filament('glacial fracture', [[side * 1.28, .03, 1.23],
        [x, .035, .35], [x + side * .22, .04, -1.0],
        [side * 2.64, .38, -2.01]], 0x83d7e7, .012, .56, .12)
      line([side * 2.54, .08, -2.15], [side * 2.54, 2.52, -2.15], .014, 0x5c8da8)
      jewel('ice knot', [side * 2.54, 2.53, -2.16], .09, 0xa3dce8, side)
    }
  } else if (id === 'diamond') {
    // Suspended cut-stone chains add depth without adding a star field.
    for (const side of [-1, 1]) {
      const x = side * 2.52
      line([x, 3.96, -2.67], [x, 1.19, -2.67], .009, 0x777da8)
      jewel('cut pendant', [x, 1.16, -2.67], .19, side < 0 ? 0x90a8d7 : 0xc4a6dd, side)
      filament('amethyst floor seam', [[side * 1.28, .055, .94],
        [side * 1.83, .06, .52], [side * 2.45, .06, -.42],
        [side * 2.78, .065, -1.32]], side < 0 ? 0x89a9d5 : 0xb495db,
      .010, .46, .10)
    }
  } else if (id === '2025-36') {
    // Blue and red enamel currents follow the existing paired circular signs.
    for (const [x, tint] of [[-2.27, 0x398fd2], [2.27, 0xd94e5c]]) {
      arc(x, 2.04, -2.68, .83, .83, .16, Math.PI * 1.84, tint, .018)
      arc(x, 2.04, -2.66, .97, .97, .25, Math.PI * 1.75, 0x6d5966, .010)
      const points = []
      for (let i = 0; i <= 12; i++) {
        const a = .18 + i * Math.PI * 1.64 / 12
        points.push([x + .87 * Math.cos(a), 2.04 + .87 * Math.sin(a), -2.63])
      }
      filament(tint === 0x398fd2 ? 'blue enamel trace' : 'red enamel trace',
        points, tint, .013, .58, .18)
      jewel('sign rivet', [x, 3.01, -2.63], .045, tint, x)
    }
  } else {
    // A theatrical fly rail and warm chase lights sit above the singer.
    line([-3.23, 4.87, -1.62], [3.23, 4.87, -1.62], .026, 0xa4694d)
    for (let i = -6; i <= 6; i++) {
      const x = i * .48
      line([x, 4.87, -1.62], [x, 4.68, -1.62], .008, 0x6a5050)
      jewel('footlight glass', [x, 4.66, -1.62], .052, 0xffbc91, i * .37)
    }
    for (const side of [-1, 1]) {
      filament('proscenium gilt seam', [[side * 3.72, .34, -.74],
        [side * 3.72, 1.65, -.74], [side * 3.72, 3.25, -.74],
        [side * 3.72, 4.48, -.74]], 0xe0a477, .012, .34, .12)
    }
  }

  metal.finish()
  const animated = !software && (accents.length > 0 || moving.length > 0)
  return {
    animated,
    update(_camera, timeMs, reduced, light = 0) {
      const t = reduced || software ? 0 : timeMs * .001
      for (const { material, opacity, speed } of accents)
        material.opacity = Math.min(1, opacity * (.77 + .23 * Math.sin(t * speed * 6) + light * .56))
      for (const { mesh, material, phase, y } of moving) {
        mesh.rotation.y = phase + t * .12 + light * .87
        mesh.position.y = y + light * .09 + (reduced || software ? 0 : (.018 + light * .04) * Math.sin(t * .55 + phase))
        material.emissiveIntensity = .13 + light * .66 + .13 * (1 + Math.sin(t * .7 + phase))
      }
      return false
    }
  }
}
