import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/painted-worlds/vendor/three-gallery.js'
import { park } from '../public/painted-worlds/effects/park.js'

const gardens = ['2021-e39', '2022-07-12', '2021-13', '2022-01-16', '2022-02-26']

function buildGarden(id) {
  const room = new T.Group()
  const primary = new T.Group()
  const seconds = { value: 0 }
  park({
    id, room, primary, fx: { seconds }, artwork: {},
    key: { intensity: 1 }, fill: { intensity: 1 }, hemi: { intensity: 1 }
  })
  return { room, seconds }
}

test('all five gardens contain grounded terrain and three-dimensional trees', () => {
  for (const id of gardens) {
    const { room } = buildGarden(id)
    const trunk = room.getObjectByName('Grove | bark, roots and branch forks')
    const leaves = room.getObjectByName('Grove | folded deciduous leaves')
    const terrain = room.getObjectByName('Meadow | dappled turf and footpath')
    assert.ok(trunk?.isMesh && leaves?.isMesh && terrain?.isMesh, `${id} missing garden geometry`)
    assert.equal(leaves.material.map, null, `${id} leaf atlas returned`)
    assert.ok(leaves.geometry.getAttribute('position').count > 1000, `${id} leaf canopy too sparse`)
    assert.ok(trunk.geometry.getAttribute('normal').count > 1000, `${id} lacks rounded branches`)
    assert.ok(terrain.geometry.getAttribute('boughShade'), `${id} roots lack contact shading`)
    for (const mesh of [trunk, leaves, terrain]) {
      const count = mesh.geometry.getAttribute('position').count
      const index = mesh.geometry.index.array
      assert.ok(index.length > 0 && index.length < 1_500_000, `${id} invalid triangle budget`)
      assert.ok(index.every(vertex => vertex >= 0 && vertex < count), `${id} broken mesh index`)
    }
  }
})

test('garden leaves and grass receive the shared animation time', () => {
  const { room, seconds } = buildGarden('2021-13')
  for (const [name, uniform] of [
    ['Grove | folded deciduous leaves', 'gardenTime'],
    ['Meadow | bent grass ribbons', 'seconds']
  ]) {
    const mesh = room.getObjectByName(name)
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>' }
    mesh.material.onBeforeCompile(shader)
    assert.equal(shader.uniforms[uniform], seconds, `${name} is not animated by room time`)
  }
})
