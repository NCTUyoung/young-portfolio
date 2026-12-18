import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { discoveries, walkArea } from '../public/painted-worlds/effects/exploration.js'
import { PerspectiveCamera, Vector3, Group } from '../public/painted-worlds/vendor/three-gallery.js'
import { breeze } from '../public/painted-worlds/effects/breeze.js'
import { horizon } from '../public/painted-worlds/effects/horizon.js'
import { prism } from '../public/painted-worlds/effects/prism.js'
import { lamplight } from '../public/painted-worlds/effects/lamplight.js'

const read = name => JSON.parse(readFileSync(new URL('../public/painted-worlds/' + name, import.meta.url)))
const works = read('work-registry.json')
const { rooms } = read('exhibition.json')

test('each 3D room has a walkable area and a reachable discovery', () => {
  assert.deepEqual(Object.keys(discoveries).sort(), works.map(work => work.id).sort())
  for (const { id } of works) {
    const { origin, height, constrain, fov } = walkArea(id, rooms[id].views[0])
    const { x, z, yaw, pitch } = origin
    assert.deepEqual(constrain(x, z), { x, z }, id)
    const left = constrain(-100, -100)
    const right = constrain(100, 100)
    assert.ok(right.x - left.x > 1 && right.z - left.z > 1, id)
    assert.deepEqual(constrain(left.x, right.z), { x: left.x, z: right.z })
    const [name, point, color, hint] = discoveries[id]
    assert.ok(name && hint && Number.isInteger(color), id)
    for (const aspect of [1280 / 760, 390 / 844]) {
      const portrait = aspect < 1
      const camera = new PerspectiveCamera(fov + (portrait ? 17 : 0), Math.max(aspect, .58), .035, 140)
      camera.position.set(x, height, z)
      camera.lookAt(x - Math.sin(yaw) * Math.cos(pitch), height + Math.sin(pitch), z - Math.cos(yaw) * Math.cos(pitch))
      camera.updateMatrixWorld()
      const p = new Vector3(...point).project(camera)
      assert.ok(p.z < 1 && p.z > -1 && Math.abs(p.x) < 1.15 && Math.abs(p.y) < .72, id)
    }
  }
})

test('the bundled Three.js subset builds and animates each room detail', () => {
  for (const { id } of works) {
    const room = new Group()
    const context = { id, room, primary: new Group(), software: true, beacon: new Vector3(...discoveries[id][1]) }
    const camera = new PerspectiveCamera()
    for (const build of [breeze, horizon, prism, lamplight]) {
      const detail = build(context)
      detail?.update?.(camera, 2300, false, 1)
      detail?.update?.(camera, 3200, true, 0)
    }
    assert.ok(room.children.length > 0, id)
    room.updateMatrixWorld()
    room.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite), id + ' ' + node.name))
  }
})
