import test from 'node:test'
import assert from 'node:assert/strict'
import { constrainHallPosition, createHallWalk } from '../public/painted-worlds/hall-walk.js'

class Target {
  listeners = new Map()
  addEventListener(name, fn) { this.listeners.set(name, fn) }
  removeEventListener(name) { this.listeners.delete(name) }
}

globalThis.window = new Target()
globalThis.Element = class {}
globalThis.document = Object.assign(new Target(), { hidden: false })

const camera = () => ({
  position: { x: 0, y: 1.66, z: 3, set(x, y, z) { Object.assign(this, { x, y, z }) },
    clone() { return { x: this.x, y: this.y, z: this.z } } },
  lookAt() {},
  getWorldDirection(v) { return Object.assign(v, { x: 0, y: 0, z: -1 }) },
})

test('every decagon wall keeps a visitor-sized circle inside', () => {
  for (let index = 0; index < 10; index++) {
    const angle = index * Math.PI / 5
    const nx = -Math.sin(angle)
    const nz = -Math.cos(angle)
    const p = constrainHallPosition(nx * 20, nz * 20)
    assert.ok(p.x * nx + p.z * nz <= 11.72 + 1e-8)
  }
})

test('sculpture collision preserves clearance including a center start', () => {
  for (const [x, z] of [[0, -.16], [.5, -.16], [0, -1], [1, 0]]) {
    const p = constrainHallPosition(x, z)
    assert.ok(Math.hypot(p.x, p.z + .16) >= 1.46 - 1e-8)
  }
})

test('large frame gaps cannot tunnel through sculpture or hall wall', () => {
  const walk = createHallWalk({ camera: camera(), canvas: new Target(), draw() {} })
  walk.start({ x: 0, z: 3, yaw: 0, pitch: 0 })
  walk.move('forward', true)
  walk.update(0)
  for (let t = 1000; t <= 30000; t += 1000) walk.update(t)
  const p = walk.pose()
  assert.ok(Math.hypot(p.x, p.z + .16) >= 1.46 - 1e-8)
  assert.ok(p.z >= 1.3 - 1e-8)
  walk.stop()
  assert.equal(walk.active, false)
  walk.dispose()
})

test('movement and turns survive presses between slow frames without double-counting', () => {
  const walk = createHallWalk({ camera: camera(), canvas: new Target(), draw() {} })
  const key = (action, code, timeStamp) => window.listeners.get(action)({ code, timeStamp, preventDefault() {} })
  walk.start({ x: 0, z: 3, yaw: 0, pitch: 0 })
  walk.update(0)
  key('keydown', 'KeyW', 200)
  key('keyup', 'KeyW', 240)
  assert.ok(Math.abs(walk.pose().z - 2.9) < 1e-6)
  key('keydown', 'KeyQ', 280)
  walk.update(270)
  key('keyup', 'KeyQ', 320)
  walk.update(600)
  assert.ok(Math.abs(walk.pose().yaw - .068) < 1e-6)
  assert.ok(Math.abs(walk.pose().z - 2.9) < 1e-6)
  walk.dispose()
})

test('wall contact slides along the tangent', () => {
  const walk = createHallWalk({ camera: camera(), canvas: new Target(), draw() {} })
  walk.start({ x: 0, z: -11.7, yaw: 0, pitch: 0 })
  walk.move('forward', true)
  walk.move('right', true)
  walk.update(0)
  for (let t = 50; t <= 3000; t += 50) walk.update(t)
  const p = walk.pose()
  assert.ok(p.x > 1)
  assert.ok(p.z >= -11.72 - 1e-8)
  walk.dispose()
})
test('entrance aisle stays clear while both counters, ropes and seats are solid', () => {
  for (const side of [-1, 1]) {
    for (const z of [3.72, 4.55, 5.48]) {
      const p = constrainHallPosition(side * 2.8, z)
      assert.ok(p.z <= 3.33 || p.z >= 5.85)
    }
    assert.ok(Math.abs(constrainHallPosition(side * 1.71, 6.92).x) < 1.41)
    assert.ok(Math.abs(constrainHallPosition(side * 5.05, -1.8).x - side * 5.05) > .82)
  }
  for (let z = 2; z <= 11.5; z += .05) {
    for (const x of [0, 1.1, -1.1]) assert.deepEqual(constrainHallPosition(x, z), {x, z})
  }
})
