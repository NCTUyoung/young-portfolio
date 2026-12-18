import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../public/painted-worlds/vendor/three-gallery.js'
import { tidalWater } from '../public/painted-worlds/effects/water.js'

test('moving water reuses its mirror between captures and settles on the final camera', () => {
  const scene = new T.Scene()
  const seconds = { value: 0 }
  const tide = tidalWater({ id: '2023-20', room: scene, primary: new T.Group(), fx: { seconds } }, false)
  const water = scene.children[0]
  const camera = new T.PerspectiveCamera()
  let draws = 0
  let target = null
  const renderer = {
    getRenderTarget: () => target,
    setRenderTarget: value => { target = value },
    render() {
      assert.equal(water.visible, false)
      draws++
    }
  }
  function frame(time, x, immediate = false) {
    camera.position.x = x
    camera.updateMatrixWorld()
    seconds.value = time / 1000
    tide.reflect(renderer, scene, camera, time, immediate)
    assert.equal(water.material.uniforms.seconds.value, time / 1000)
    assert.equal(water.visible, true)
    assert.equal(target, null)
  }
  frame(0, 0)
  const matrix = water.material.uniforms.reflectedView.value
  const initial = matrix.clone()
  frame(16, .1)
  assert.equal(draws, 1)
  assert.ok(matrix.equals(initial))
  frame(33, .1)
  assert.equal(draws, 2)
  assert.ok(!matrix.equals(initial))
  frame(70, .1)
  assert.equal(draws, 2)
  frame(90, .2)
  frame(95, .3, true)
  assert.equal(draws, 4)
  water.geometry.dispose()
  water.material.dispose()
})
