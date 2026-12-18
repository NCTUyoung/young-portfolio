import * as T from '../vendor/three-gallery.js'

// Each room gets one small moving cue. Existing snow, rain and water own their
// respective particle and surface animation; these cues give them a horizon.
function lamp(room, name, color, power, distance, position) {
  const light = new T.PointLight(color, power, distance, 2)
  light.name = name
  light.position.set(...position)
  room.add(light)
  return light
}

function birds(room, name, color, positions, scale) {
  const wing = new T.BoxGeometry(.23, .014, .027)
  const ink = new T.MeshBasicMaterial({ color, depthWrite: false, depthTest: false, fog: false })
  const flock = positions.map(([x, y, z], i) => {
    const bird = new T.Group()
    bird.name = `${name} ${i + 1}`
    bird.position.set(x, y, z)
    bird.scale.setScalar(scale * (i ? .78 : 1))
    for (const side of [-1, 1]) {
      const feather = new T.Mesh(wing, ink)
      feather.position.x = side * .105
      feather.rotation.z = side * .27
      feather.renderOrder = 3
      bird.add(feather)
    }
    bird.raycast = () => {}
    room.add(bird)
    return bird
  })
  return flock
}

export function horizon({ id, room, software }) {
  if (id === '2024-23') {
    // A carriage passes beyond the portrait; its reflected light travels
    // across the damp paving and the warm shopfront, without moving the train.
    const passing = lamp(room, 'Snow street | passing carriage light', 0xb8d9e8, 0, 3.5, [2.7, 1.1, -5.5])
    return { animated: true, update(_camera, timeMs, reduced, light = 0) {
      const phase = reduced ? .35 : (timeMs * .000055) % 1
      passing.position.z = -8.2 + phase * 6.1
      passing.intensity = light * 1.9 + (reduced ? 0 : 1.9 * Math.sin(Math.PI * phase) ** 2)
      return false
    } }
  }

  if (id === '2024-28') {
    // Slow red and blue spill appears on the floor as visitors pass the two
    // luminous columns. No flashing or new coloured architecture is added.
    const rose = lamp(room, 'Concourse | rose floor spill', 0xf58f9d, 0, 2.9, [-1.55, .65, 1.45])
    const blue = lamp(room, 'Concourse | blue floor spill', 0x93c8ec, 0, 2.9, [1.45, .65, .7])
    return { animated: true, update(_camera, timeMs, reduced, light = 0) {
      const t = reduced ? 0 : timeMs * .00027
      rose.position.z = 1.45 + .46 * Math.sin(t)
      blue.position.z = .7 - .48 * Math.sin(t * .89 + .7)
      rose.intensity = light * 2.8 + (reduced ? .62 : .72 + .28 * Math.sin(t + .4))
      blue.intensity = light * 1.4 + (reduced ? .62 : .72 + .28 * Math.sin(t * .89 + 2.2))
      return false
    } }
  }

  if (id === 'solitude') {
    // A single distant car crosses the wet road behind the bus shelter.
    // Two small headlights make the movement legible through the rain.
    const road = new T.Group()
    road.name = 'Rain street | distant passing car'
    const glass = new T.MeshBasicMaterial({ color: 0xdce4dc, transparent: true, opacity: .65, depthWrite: false })
    const shape = new T.SphereGeometry(.038, 6, 4)
    for (const x of [-.19, .19]) {
      const eye = new T.Mesh(shape, glass)
      eye.position.set(x, .27, 0)
      road.add(eye)
    }
    road.position.set(-3.2, 0, -3.65)
    road.raycast = () => {}
    room.add(road)
    const bounce = lamp(room, 'Rain street | passing headlight on wet curb', 0xcbdbe0, 0, 2.15, [-3.2, .35, -3.65])
    return { animated: true, update(_camera, timeMs, reduced, light = 0) {
      const phase = reduced ? .42 : (timeMs * .000038) % 1
      const x = -3.2 + phase * 6.4
      road.position.x = x
      road.visible = phase > .08 && phase < .92
      bounce.position.x = x
      bounce.intensity = light * 1.2 + (reduced ? 0 : .7 * Math.sin(Math.PI * phase) ** 2)
      return false
    } }
  }

  if (id === '2023-51') {
    // One soft reflection follows a departing train beyond the existing
    // carriage. It reads as travel, while the authored platform stays still.
    const carriage = lamp(room, 'Platform | passing train reflection', 0xd7e8f2, 0, 3.4, [-3.8, 1.45, -4.25])
    return { animated: true, update(_camera, timeMs, reduced, light = 0) {
      const phase = reduced ? .4 : (timeMs * .000045) % 1
      carriage.position.x = -4.5 + phase * 9
      carriage.intensity = light * 2.9 + (reduced ? .35 : 1.4 * Math.sin(Math.PI * phase) ** 2)
      return false
    } }
  }

  if (id === '2023-20' || id === 'porsche-356') {
    const coast = id === 'porsche-356'
    const flock = birds(room, coast ? 'Coast | far gull' : 'Bay | far gull',
      coast ? 0x4b5353 : 0x3d5968,
      coast ? [[-1.5, 1.02, -11], [-2.2, .86, -13]] : [[-3.5, 2.34, -5.8], [-4.2, 2.18, -6.4]],
      coast ? 2.5 : 1.2)
    const sun = coast && lamp(room, 'Coast | moving late sun on the shore', 0xffd4a5, .55, 6.5, [-4.7, 3.3, -3.8])
    if (software) flock[1].visible = false
    return { animated: true, update(_camera, timeMs, reduced, light = 0) {
      const t = reduced ? 0 : timeMs * .001
      const span = coast ? 1.6 : 3.2
      flock.forEach((bird, i) => {
        bird.position.x = (coast ? -1.5 : -3.5) + (reduced ? 0 : Math.sin(t * .13 + i * .52) * span) - i * .7
        bird.position.y = (coast ? 2.7 : 2.34) - i * .18 + light * (.48 + i * .21) + (reduced ? 0 : .12 * Math.sin(t * .47 + i))
        bird.children[0].rotation.z = -.27 - (reduced ? 0 : .15 * Math.sin(t * 2.3 + i))
        bird.children[1].rotation.z = .27 + (reduced ? 0 : .15 * Math.sin(t * 2.3 + i))
      })
      if (sun) {
        sun.position.x = -4.7 + (reduced ? 0 : .65 * Math.sin(t * .22))
        sun.intensity = light * 2.5 + (reduced ? .4 : .5 + .12 * Math.sin(t * .63))
      }
      return false
    } }
  }

  return { animated: false, update() { return false } }
}
