import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

// A quiet, room-specific final layer. Coordinates follow the authored room
// cameras; every object belongs to a table, wall, or piece of equipment.
const rooms = new Set(['2021-e39', '2022-07-12', '2021-01-14',
  '2023-31', '2024-55', 'mirror', 'cosplayer'])

function steam(room, origin, color, name) {
  const wisps = []
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * .043
    const path = [[x, 0], [x + .025, .10], [x - .018, .22], [x + .04, .34]]
    const positions = []
    for (let j = 0; j < path.length; j++) {
      const [px, py] = path[j]
      const width = [.005, .014, .019, .003][j]
      positions.push(px - width, py, -.012 * j, px + width, py, -.012 * j)
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(positions), 3))
    geometry.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6, 5, 7, 6])
    geometry.computeVertexNormals()
    const material = new T.MeshBasicMaterial({ color, transparent: true,
      opacity: .12 - i * .018, depthWrite: false, side: 2 })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = `Lamplight | ${name} steam ${i + 1}`
    mesh.position.set(...origin)
    mesh.raycast = () => {}
    room.add(mesh)
    wisps.push({ mesh, material, base: material.opacity, phase: i * 1.7 })
  }
  return wisps
}

export function lamplight({ id, room, fx, software = false }) {
  if (!rooms.has(id) || !room) return { animated: false, update() { return false } }
  const wood = scenery(room, `Lamplight | ${id} furnishings`, {
    roughness: .8, receiveShadow: true, doubleSide: true
  })
  const glints = scenery(room, `Lamplight | ${id} metal and glass details`, {
    roughness: .34, metalness: .48, receiveShadow: false, doubleSide: true
  })
  const moving = []
  const lights = []

  function glow(name, position, size, color, opacity) {
    if (!fx || software) return
    fx.glow({ name: `Lamplight | ${name}`, position, size, color,
      opacity, sharpness: 6 })
  }
  function lamp(position, color, intensity, distance) {
    if (software) return
    const light = new T.PointLight(color, intensity, distance)
    light.position.set(...position)
    room.add(light)
    lights.push({ light, intensity })
  }

  if (id === '2021-e39') {
    // Orange glass and a folded napkin on the café table, below the sitter.
    wood.box([-.67, .699, .38], [.19, .006, .16], 0xf6e4bb, [0, .18, 0])
    glints.rod([-.82, .706, .39], [-.72, .706, .39], .006, 0xb79a66)
    glints.ellipsoid([-.81, .711, .39], [.032, .008, .025], 0xc7aa76)
    glow('orange glass caught by the window', [-.69, .91, .24], [.30, .36], 0xffc174, .13)
    moving.push(...steam(room, [-.67, .97, .34], 0xffebcf, 'orange infusion'))
  } else if (id === '2022-07-12') {
    // The tea service already exists. A recipe card and silver spoon make its
    // tabletop feel used without placing another large prop before the face.
    wood.box([.52, .745, .36], [.17, .003, .11], 0xf8e9ce, [0, -.12, 0])
    for (let i = 0; i < 3; i++) wood.box([.52, .749, .33 + i * .025], [.10, .001, .002], 0x9b816f)
    glints.rod([-.63, .754, .35], [-.47, .754, .32], .006, 0xcab58d)
    glints.ellipsoid([-.65, .754, .355], [.027, .005, .016], 0xd5c5a5)
    glow('tea reflected in porcelain', [-.37, .89, .12], [.35, .25], 0xffe1bb, .12)
    moving.push(...steam(room, [-.48, .90, .27], 0xfff1e4, 'afternoon tea'))
  } else if (id === '2021-01-14') {
    // A little storybook rests at the edge of the playroom, outside the rug.
    wood.box([1.69, .035, .57], [.33, .022, .25], 0xa05f72, [0, -.31, 0])
    wood.box([1.69, .049, .57], [.29, .003, .21], 0xf4dfbb, [0, -.31, 0])
    glints.rod([1.51, .052, .57], [1.85, .052, .57], .004, 0xccaa67)
    glints.ellipsoid([1.57, .057, .50], [.028, .003, .025], 0xd2a567)
    glow('storybook in the warm corner', [1.70, .64, -1.18], [.50, .72], 0xffc690, .10)
    lamp([1.70, .64, -1.12], 0xffca9c, .20, 1.15)
  } else if (id === '2023-31') {
    // Contact prints dry on a side line; the photographer's existing camera,
    // suitcase and backdrop retain the visual center.
    glints.rod([1.53, 1.49, -1.20], [2.06, 1.49, -1.20], .004, 0x7c6558)
    for (let i = 0; i < 3; i++) {
      const x = 1.62 + i * .16
      wood.box([x, 1.34, -1.19], [.11, .23, .005], i === 1 ? 0x8c7967 : 0xb2a38e)
      wood.box([x, 1.35, -1.184], [.083, .16, .002], i === 1 ? 0x48433e : 0x5d564e)
      glints.box([x, 1.47, -1.18], [.018, .035, .018], 0x9d8365)
    }
    glow('softbox edge through the proof line', [1.94, 1.75, -1.24], [.27, .51], 0xffead0, .11)
    lamp([1.96, 1.72, -1.08], 0xffead0, .26, 1.05)
  } else if (id === '2024-55') {
    // A narrow paper catch tray and marked sheets beside the copier.
    glints.box([1.38, .77, .67], [.72, .022, .42], 0x647f8b)
    wood.box([1.34, .787, .66], [.52, .005, .32], 0xe9e5d9, [0, -.08, 0])
    for (let i = 0; i < 3; i++) wood.box([1.23, .791, .57 + i * .063], [.21, .001, .004], 0x6e8582)
    glow('blue copier status light', [.67, 1.96, .59], [.16, .12], 0x8bdcef, .17)
    lamp([.67, 1.96, .55], 0x80ccdf, .35, .7)
  } else if (id === 'mirror') {
    // Small toiletries sit to the side of the hand and its reflection.
    wood.box([-1.35, 1.02, .51], [.36, .018, .24], 0x718e91)
    for (const [x, y, tint] of [[-1.45, 1.15, 0xb3d2cb], [-1.28, 1.12, 0xd5c4ac]]) {
      glints.box([x, y, .47], [.075, .22, .073], tint)
      glints.box([x, y + .12, .47], [.044, .024, .044], 0xb9a881)
    }
    glow('bottle edge beside the mirror', [-1.34, 1.23, .48], [.34, .35], 0xc4eff0, .11)
    lamp([-1.34, 1.23, .48], 0xc4eff0, .24, .85)
  } else if (id === 'cosplayer') {
    // Tape marks and a low equipment case complete the working photo set.
    for (const x of [-1.38, 1.45]) {
      glints.box([x, .012, .53], [.19, .003, .027], 0xe1b0bd, [0, .38, 0])
      glints.box([x, .013, .53], [.027, .003, .19], 0xe1b0bd, [0, .38, 0])
    }
    wood.box([-2.78, .26, -.87], [.52, .44, .38], 0x594b58)
    glints.box([-2.78, .28, -.668], [.46, .018, .012], 0xb19aa5)
    glints.rod([-2.91, .49, -.87], [-2.65, .49, -.87], .013, 0xb8a4af)
    glow('pink softbox pilot light', [2.57, 2.67, -1.70], [.40, .35], 0xffb8d1, .10)
    lamp([2.57, 2.67, -1.70], 0xffb8d1, .25, .95)
  }

  wood.finish()
  glints.finish()
  return {
    animated: !software && (moving.length > 0 || lights.length > 0),
    update(camera, timeMs, reduced, lightLevel = 0) {
      const t = reduced || software ? 0 : timeMs * .001
      for (const { mesh, material, base, phase } of moving) {
        mesh.rotation.y = reduced ? 0 : .08 * Math.sin(t * .75 + phase)
        mesh.scale.y = 1 + .2 * lightLevel + (reduced ? 0 : .08 * Math.sin(t * .61 + phase))
        material.opacity = base * (1 + lightLevel + (reduced ? 0 : .22 * Math.sin(t * .9 + phase)))
      }
      for (const { light, intensity } of lights)
        light.intensity = intensity * (1 + 2 * lightLevel + (reduced ? 0 : .05 * Math.sin(t * 1.2)))
      return false
    }
  }
}
