import { horizon, meadow, orchardFloor } from './landscape.js'
import { wildflowers } from './wildflowers.js'
import { sunflowerLeaves } from './sunflower-leaves.js'
import { seating } from './seating.js'
import { grove } from './garden-foliage.js'

// The same distant painted hills are seen through the café, the orange grove
// and the two garden rooms. The trees, understory and windblown grass have
// independent depth so the view between them opens up as the camera moves.
const gardens = {
  '2021-e39': { seed: 8, terrace: true, height: 2.3, depth: -4.8 },
  '2022-07-12': { seed: 41, cafe: true, height: 2.7, depth: -4.1 },
  '2021-13': { seed: 23, height: 1.85, depth: -3.8 },
  '2022-01-16': { seed: 73, height: 2.5, depth: -4.5 },
  '2022-02-26': { seed: 36, height: 1.25, depth: -5.9 }
}

export function park({ id, room, primary, key, fill, hemi, artwork, fx }) {
  const spec = gardens[id]
  if (!spec) return
  let state = spec.seed
  const rand = () => (state = state * 16807 % 2147483647) / 2147483647
  const inside = spec.terrace || spec.cafe
  seating({id, room, primary})
  primary.traverse(node => {
    if (/^(watercolour_horizon|orchard_far_hills|orchard_sky_card|rose_street_)/.test(node.name)) node.visible = false
    if (node.name.startsWith('limestone_colonnade')) node.visible = false
    if (spec.cafe && node.isMesh && node.material.name === 'Rose cafe brick') node.material.color.setHex(0xd2aa99)
    if (spec.cafe && node.isMesh && node.material.name === 'Rose cafe warm tile') node.material.color.setHex(0xeadccc)
    if (spec.terrace && node.isMesh && node.material.name === 'Citrus plaster mint') node.material.color.setHex(0xc0d7c2)
    if (spec.terrace && /^orangeTree_[56]$/.test(node.name)) {
      node.rotation.y += node.name.endsWith('5') ? .46 : -.37
      if (node.isMesh) node.material.emissive.setHex(0x141c0f)
    }
    if (spec.terrace && /^orangeTree(_[1-4])?$/.test(node.name)) node.visible = false
  })
  if (!inside) primary.traverse(node => {
    if (node.name === 'ground') node.visible = false
  })
  if (id === '2022-02-26') {
    primary.traverse(node => { if (/^lawn(?:_\d+)?$/.test(node.name)) node.visible = false })
    wildflowers({room,id,fx})
  }
  const field = id === '2022-02-26'
  const topography = orchardFloor(field)
  // Let the room's real tiles run all the way to the plaster walls.
  const soil = inside ? (x,z) => z > -3.4 ? -.032 : topography(x,z) : topography
  horizon(room,artwork?.provence,{radius:14,width:43,height:18,y:1.62,sky:0xc1dff1,tint:0xf5f7fc})
  const roots = grove(room,spec,rand,soil,fx.seconds)
  meadow(room,rand,inside,field,soil,fx.seconds,roots)
  if (id === '2022-02-26' && room.getObjectByName('helianthus')) {
    primary.traverse(node => { if (/^sunflower(?:_\d+)?$/.test(node.name)) node.visible = false })
    sunflowerLeaves(room,room.getObjectByName('helianthus'),fx.seconds)
    room.getObjectByName('helianthus').traverse(node => {
      if (!node.isMesh || !/^petal_/.test(node.material.name)) return
      const petal = node.material
      petal.emissive.copy(petal.color).multiplyScalar(.21)
      petal.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec2 petalUv;\n' + shader.vertexShader.replace('#include <uv_vertex>',
          '#include <uv_vertex>\npetalUv=uv;')
        shader.fragmentShader = 'varying vec2 petalUv;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          float grooves=.92+.08*sin(48.*petalUv.x+2.*petalUv.y);
          diffuseColor.rgb*=mix(vec3(.72,.42,.13),vec3(1.47,1.68,1.),smoothstep(.06,.96,petalUv.y))*grooves;
        `)
      }
    })
  }
  key.intensity *= 1.32
  fill.intensity *= .78
  hemi.intensity *= .76
}
