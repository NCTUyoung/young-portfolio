import test from 'node:test'
import assert from 'node:assert/strict'
import { ambientContact } from '../public/painted-worlds/effects/contact.js'

test('software motion uses a single-sample buffer and returns to the canvas at rest', () => {
  const scene = {}
  let target = null
  const draws = []
  const pass = ambientContact({
    getDrawingBufferSize: size => size.set(720, 540),
    setRenderTarget: value => { target = value },
    render: source => draws.push({ source, target })
  }, true)
  pass.render(scene, {}, 'hall', false)
  assert.deepEqual(draws, [{ source: scene, target: null }])
  pass.render(scene, {}, 'hall', true)
  const buffer = draws[1].target
  assert.equal(draws[1].source, scene)
  assert.equal(buffer.samples, 0)
  assert.ok(buffer.width < 720 && buffer.height < 540)
  assert.equal(draws[2].source.material.uniforms.artwork.value, buffer.texture)
  assert.equal(draws[2].target, null)
  pass.render(scene, {}, 'hall', false)
  assert.deepEqual(draws[3], { source: scene, target: null })
  let released = false
  buffer.addEventListener('dispose', () => { released = true })
  pass.dispose()
  assert.equal(released, true)
})
