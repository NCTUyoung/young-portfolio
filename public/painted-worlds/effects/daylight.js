import { pearlRoses } from './pearl-roses.js'
import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

function physicalCoast(room) {
  const land = scenery(room, 'Coast | layered chalk and graphite shoreline', { roughness: .98, doubleSide: true })
  // A breakwater runs behind the parked car. Its joints give the long shore a believable scale.
  for (let i = -20; i < 20; i++) {
    const x = i * .62
    const y = -.16 + .055 * Math.sin(i * .41)
    land.box([x, y, -6.1], [.59, .19, .33], i % 5 ? 0xb5ae9d : 0x8c887d, [0, i * .012, 0])
  }
  const random = n => {
    const q = Math.sin(n * 78.27 + 12.31) * 43758.5453
    return q - Math.floor(q)
  }
  for (let i = 0; i < 118; i++) {
    const x = (random(i + 1) - .5) * 27
    const z = 3.5 + random(i + 151) * 7.5
    if (Math.abs(x) < 2.3 && z < 7.4) continue
    const size = .025 + random(i + 309) * .10
    land.ellipsoid([x, -.002 + size * .17, z], [size * 1.7, size * .35, size],
      i % 4 ? 0x918a79 : 0xc4b9a4, [0, random(i + 411) * 3, 0], 6)
  }
  land.finish()
  const foliage = scenery(room, 'Coast | hand drawn sea oats', { roughness: .96, doubleSide: true })
  for (let i = 0; i < 90; i++) {
    const x = (random(i + 801) - .5) * 27
    const z = 7.6 + random(i + 981) * 5.8
    if (Math.abs(x) < 3.2) continue
    const h = .22 + random(i + 315) * .30
    foliage.rod([x, -.02, z], [x + h * .21, h, z - h * .16], .008,
      i % 3 ? 0x6c6e5d : 0x9e9a75, .002, 5)
    if (i % 3 === 0) for (let j = 0; j < 3; j++)
      foliage.ellipsoid([x + h * (.21 + .06 * j), h - .035 + j * .025, z - .04],
        [.015, .046, .016], 0xb4a181, [0, 0, .24], 6)
  }
  foliage.finish()
  const sails = scenery(room, 'Coast | small distant sails', { roughness: 1, doubleSide: true })
  for (const [x, z, h] of [[-14, -21, .62], [6.5, -26, .39], [16, -23, .48]]) {
    sails.rod([x, -.21, z], [x, -.21 + h, z], .006, 0x666865, .006, 5)
    sails.triangle([x + .03, -.21 + h * .15, z], [x + .03, -.21 + h * .86, z],
      [x + h * .25, -.21 + h * .15, z], 0xe5dfd0)
  }
  sails.finish()
}

function physicalFlower(room) {
  const stone = scenery(room, 'Opal garden | carved layered floor', { roughness: .75 })
  for (let i = 0; i < 30; i++) {
    const a = i * Math.PI * 2 / 30
    const next = (i + 1) * Math.PI * 2 / 30
    const r = 3.45
    stone.triangle([0, -.035, 0], [r * Math.sin(a), -.035, r * Math.cos(a)],
      [r * Math.sin(next), -.035, r * Math.cos(next)], i % 4 ? 0xd4c3c7 : 0xe4d3d5)
  }
  for (let i = 0; i < 30; i++) {
    const a = i * Math.PI * 2 / 30
    const n = (i + 1) * Math.PI * 2 / 30
    stone.triangle([3.47 * Math.sin(a), .035, 3.47 * Math.cos(a)],
      [3.47 * Math.sin(n), .035, 3.47 * Math.cos(n)],
      [3.47 * Math.sin(a), -.035, 3.47 * Math.cos(a)], 0xb9a0aa)
  }
  stone.finish()
  engraveOpal(room)
}

// Curved gold and enamel engraving on the nacreous discs.
function engraveOpal(room) {
  const line = scenery(room, 'Petal | gilded opal engraving', { metalness:.38, roughness:.26 })
  const glass = new T.SphereGeometry(1,40,24)
  for (const [x,y,z,r,a,c] of [[-3,1.87,-.48,.65,.34,0x9de1d5],
    [-2.51,2.48,-.73,.34,-.4,0xffb6ba],[1.87,2.8,-.55,.5,-.26,0xd0b1f8]]) {
    const lens = new T.Mesh(glass,new T.MeshStandardMaterial({
      color:c, roughness:.14, metalness:.16, transparent:true, opacity:.23, depthWrite:false
    }))
    lens.position.set(x,y,z)
    lens.rotation.y=a
    lens.scale.set(r,r,r*.045)
    room.add(lens)
    const point = (t,s) => [x+Math.cos(t)*r*s*Math.cos(a)+Math.sin(a)*r*.048,
      y+Math.sin(t)*r*s,z-Math.cos(t)*r*s*Math.sin(a)+Math.cos(a)*r*.048]
    for(const [s,start,end] of [[1,0,6.283],[.87,.75,2.12],[.78,3.18,4.82]]) {
      const n = Math.ceil(10*(end-start))
      for(let i=0;i<n;i++) {
        const arc=j=>point(start+(end-start)*j/n,s)
        line.rod(arc(i),arc(i+1),.004,0xe0bd98,.004,5)
      }
    }
  }
  line.finish()
}

const coastSky = `
  varying vec2 vUv;
  void main() {
    vec3 blue = vec3(0.54, 0.72, 0.78);
    vec3 peach = vec3(0.94, 0.74, 0.59);
    float horizon = smoothstep(0.25, 0.66, vUv.y);
    vec3 color = mix(peach, blue, horizon);
    float horizontal = smoothstep(0.0, 0.035, vUv.x) * smoothstep(0.0, 0.035, 1.0 - vUv.x);
    float veil = (1.0 - smoothstep(0.73, 1.0, vUv.y)) * 0.54 * horizontal;
    gl_FragColor = vec4(color, veil);
  }
`

const irisLight = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.0, 1.08);
    float r = length(p);
    float ring = (r - 0.35) * 38.0;
    float halo = exp(-ring * ring);
    float glint = pow(max(0.0, sin(atan(p.y, p.x) * 3.0 + seconds * 0.19)), 12.0);
    float fade = smoothstep(0.0, 0.11, p.x);
    vec3 rose = vec3(0.93, 0.47, 0.60);
    vec3 aqua = vec3(0.23, 0.72, 0.79);
    vec3 color = mix(rose, aqua, smoothstep(-0.33, 0.33, p.y));
    gl_FragColor = vec4(color, halo * (0.30 + glint * 0.13) * fade);
  }
`

const sandInk = `
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * vec2(110., 25.);
    float grain = sin(p.x * 7.1 + p.y * 5.6) * sin(p.x * 4.3 - p.y * 9.2);
    float contour = pow(max(0., sin(p.y * 2.9 + .55 * sin(p.x * .32))), 16.);
    float dune = smoothstep(.14,.78,vUv.y) * (1.-smoothstep(.83,1.,vUv.y));
    vec3 cream = mix(vec3(.56,.47,.36),vec3(.83,.72,.55),.5+.5*grain);
    gl_FragColor = vec4(cream + vec3(.16,.11,.06)*contour, .28*dune);
  }
`

const flowerFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv-.5)*vec2(8.,6.);
    float ring = exp(-19.*pow(length(p)-2.1,2.));
    float inner = exp(-27.*pow(length(p)-1.43,2.));
    float petals = pow(max(0.,sin(atan(p.y,p.x)*11.)),18.);
    float fade = smoothstep(.0,.35,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
    gl_FragColor = vec4(vec3(.68,.39,.58)*(ring+.5*inner)+vec3(.26,.65,.68)*petals*inner,
      .36*(ring+inner)*fade);
  }
`

function glassFin(room, name, x, y, z, h, color, tilt) {
  const vertices = []
  const at = (u, v, side) => {
    const spread = .055 + .37 * Math.pow(Math.sin(Math.PI * v), .8)
    return [side * (.045 + .10 * Math.sin(Math.PI * v)) + .045 * Math.sin(v * Math.PI * 2),
      (v - .5) * h, (u * 2 - 1) * spread + .075 * Math.sin(v * Math.PI)]
  }
  for (const side of [-1, 1]) for (let row = 0; row < 12; row++) for (let col = 0; col < 5; col++) {
    const u = col / 5, un = (col + 1) / 5, v = row / 12, vn = (row + 1) / 12
    const quad = [at(u,v,side),at(un,v,side),at(un,vn,side),at(u,vn,side)]
    for (const index of [0,1,2,0,2,3]) vertices.push(...quad[index])
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertices), 3))
  geometry.computeVertexNormals()
  const fin = new T.Mesh(geometry, new T.MeshStandardMaterial({
    color, metalness: .08, roughness: .2, transparent: true,
    opacity: .36, depthWrite: false, side: 2
  }))
  fin.name = name
  fin.position.set(x,y,z)
  fin.rotation.z = tilt
  fin.raycast = () => {}
  room.add(fin)
}

function featherPicnicCloth(primary) {
  primary.traverse(node => {
    if (!node.isMesh || !node.geometry || !node.material) return
    if (!/^(Cloud stock|Fine sepia ink|Shore slate)$/.test(node.material.name)) return
    node.geometry.computeBoundingBox()
    const box = node.geometry.boundingBox
    if (box.min.x < -1 || box.max.x > 2 || box.min.z < 3 || box.max.z > 6) return
    const material = node.material.clone()
    material.transparent = true
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 clothPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nclothPosition = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 clothPosition;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float border = min(min(clothPosition.x + .64, 1.26 - clothPosition.x),
                             min(clothPosition.z - 3.78, 5.08 - clothPosition.z));
          float lowCloth = 1.0 - smoothstep(.035, .13, clothPosition.y);
          float soften = (1.0 - smoothstep(.005, .22, border)) * lowCloth;
          diffuseColor.a *= 1.0 - .96 * soften;
        `)
    }
    material.customProgramCacheKey = () => 'picnic-cloth-feather-1'
    node.material = material
  })
}

export function daylight({ room, id, fx, primary }) {
  if (id === 'porsche-356') {
    featherPicnicCloth(primary)
    physicalCoast(room)
    fx.plane({
      name: 'Coast | sand grain and wave-cut dune contours',
      position: [0,.013,11], size: [100,14],
      rotation: [-Math.PI/2,0,0], fragment: sandInk, additive: false
    })
    // Irregular limestone strata read as a distant headland rather than a wall.
    for (const [x,z,w,h] of [[-21,-27,9,.9],[-13,-29,8,.57],[18,-30,12,.72],[29,-32,10,.38]]) {
      const geometry = new T.SphereGeometry(1, 11, 6)
      const points = geometry.getAttribute('position')
      for (let i = 0; i < points.count; i++) {
        const px = points.getX(i), py = points.getY(i), pz = points.getZ(i)
        points.setXYZ(i, px*w*.55, py*h*.56 + .08*Math.sin(px*7+pz*3), pz*1.2)
      }
      geometry.computeVertexNormals()
      const rock = new T.Mesh(geometry,
        new T.MeshStandardMaterial({color:0xb7b5a3,roughness:1,metalness:0,flatShading:true}))
      rock.name = 'Coast | distant limestone headland'
      rock.position.set(x,-.22+h*.33,z)
      rock.rotation.y = x < 0 ? -.14 : .14
      rock.raycast = () => {}
      room.add(rock)
    }
    fx.plane({
      name: 'Coast | Mediterranean sky above the graphite shore',
      position: [0, 3.0, -33], size: [280, 15],
      fragment: coastSky, additive: false
    })
    const coastSun = new T.PointLight(0xffc78d, 11, 16, 2)
    coastSun.name = 'Coast | late sun on the 356'
    coastSun.position.set(-3.1, 4.1, 2.4)
    room.add(coastSun)
    fx.glow({
      name: 'Coast | sun dissolved in haze',
      position: [-10.5, 4.4, -26], size: [7, 3.6],
      color: 0xffd7a0, opacity: 0.38, sharpness: 3.4
    })
    fx.motes({
      name: 'Coast | salt in the backlight',
      center: [-3.7, 1.4, 0.6], span: [2.4, 2.3, 1.5],
      color: 0xffe7bc, count: 14, size: 0.018, opacity: 0.29,
      drift: [0.04, 0.015, 0.025], speed: 0.16, seed: 356
    })
    // A low warm bounce distinguishes the open door's upholstered reverse.
    const doorBounce = new T.PointLight(0xffd5ae, 1.45, 2.1, 2)
    doorBounce.name = 'Coast | light inside the open door'
    doorBounce.position.set(-.52, 1.09, .96)
    room.add(doorBounce)
  } else if (id === '2024-18-4') {
    pearlRoses(primary)
    physicalFlower(room)
    fx.plane({name:'Flower | enamel circles reflected beneath the sculpture',
      position:[.45,.012,.1],size:[4.8,3.8],rotation:[-Math.PI/2,0,0],
      fragment:flowerFloor,additive:true})
    for (const [x,y,z,h,color,tilt] of [
      [2.3,1.43,-.93,2.3,0x88d7da,-.25],[1.67,1.12,-1.27,1.65,0xf0abc6,.32],
      [2.74,.74,-.12,1.22,0x97b6e4,.37],[.55,.51,-1.35,.83,0xe8bdd0,-.31]
    ]) glassFin(room,'Flower | opal glass fin',x,y,z,h,color,tilt)
    // Keep the iris on the sculpture's right; the face sits left of x = -0.4.
    fx.plane({
      name: 'Flower | quiet iridescent rim',
      position: [0.96, 2.02, 1.32], size: [2.65, 2.65],
      fragment: irisLight, additive: false
    })
    fx.glow({
      name: 'Flower | opal on the glass',
      position: [1.03, 1.18, 0.8], size: [0.72, 0.72],
      color: 0x7cf8ff, opacity: 0.38, sharpness: 7, star: 0.32
    })
    fx.motes({
      name: 'Flower | a little pollen and light',
      center: [0.86, 2.1, 0.25], span: [1.2, 2.5, 1.1],
      color: 0xffc9da, count: 24, size: 0.03, opacity: 0.42,
      drift: [0.018, 0.031, 0.016], speed: 0.18, seed: 184
    })
    const petalBounce = new T.PointLight(0xffb6d5, 1.1, 1.35, 2)
    petalBounce.name = 'Flower | pink petals behind the glass'
    petalBounce.position.set(.97, 1.98, -.07)
    room.add(petalBounce)
  }
}
