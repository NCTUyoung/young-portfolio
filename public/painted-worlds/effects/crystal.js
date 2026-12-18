import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

const prismCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.6, 4.6);
    float fold = p.x + .42 * p.y + .14 * sin(p.y * 2.8 + seconds * .14);
    float violet = exp(-.42 * pow(abs(fold + 1.10), 2.));
    float indigo = exp(-.80 * pow(abs(fold - .70), 2.));
    float seam = exp(-28. * pow(abs(fold + .22), 2.)) * .10;
    float mask = smoothstep(.0, 1.0, p.y + 2.1)
               * smoothstep(.0, 1.0, 2.1 - p.y)
               * smoothstep(.0, 1.0, 2.65 - abs(p.x));
    vec3 light = vec3(.29, .12, .48) * violet
               + vec3(.052, .20, .48) * indigo
               + vec3(.32, .28, .54) * seam;
    gl_FragColor = vec4(light * mask, .66 * mask);
  }
`

const iceCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(6.2, 4.6);
    float skew = p.x - .55 * p.y + .10 * sin(p.y * 2.3 + seconds * .11);
    float broad = exp(-.34 * pow(abs(skew + 1.22), 2.));
    float second = exp(-.72 * pow(abs(skew - 1.24), 2.));
    float facet = pow(max(0., sin(skew * 7.3)), 22.) * broad;
    float blade = exp(-19. * pow(abs(skew - .72), 2.));
    float mask = smoothstep(.0, 1.1, p.y + 2.15)
               * smoothstep(.0, 1.0, 2.05 - p.y)
               * smoothstep(.0, 1.0, 2.8 - abs(p.x));
    vec3 light = vec3(.025, .14, .23) * broad
               + vec3(.035, .17, .28) * second
               + vec3(.09, .32, .40) * (facet * .22 + blade * .32);
    gl_FragColor = vec4(light * mask, .60 * mask);
  }
`

const iceFacets = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(7.2, 5.0);
    float a = p.x + .64 * p.y + 1.52;
    float b = p.x - .73 * p.y - 1.37;
    float c = p.x + .21 * p.y - 2.25;
    float crease = exp(-85. * a * a) * smoothstep(-1.8, -.1, p.y);
    crease += exp(-110. * b * b) * smoothstep(-1.8, .5, p.y);
    crease += .50 * exp(-70. * c * c) * smoothstep(-.9, 1.5, p.y);
    float narrow = exp(-7. * a * a) * smoothstep(-1.4, .4, p.y);
    narrow += .7 * exp(-9. * b * b) * smoothstep(-1.3, .7, p.y);
    float mask = smoothstep(.0, .8, 2.35 - abs(p.y))
               * smoothstep(.0, .7, 3.35 - abs(p.x));
    vec3 color = vec3(.07, .36, .53) * crease
               + vec3(.035, .16, .24) * narrow;
    gl_FragColor = vec4(color * mask, .57 * mask);
  }
`

const goldCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.2, 4.3);
    float r = length(vec2(p.x * .93 + .40, p.y * 1.04 + .15));
    float halo = exp(-.52 * r * r);
    float ray = pow(max(0., sin(atan(p.y, p.x + .4) * 9. + seconds * .09)), 20.);
    float gold = halo * (.79 + .21 * ray);
    float mask = smoothstep(0., .85, 2.45 - abs(p.x))
               * smoothstep(0., .85, 1.9 - abs(p.y));
    gl_FragColor = vec4(vec3(.43, .23, .055) * gold * mask, .60 * gold * mask);
  }
`

const goldFacets = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(3.8, 3.5);
    float r = length(p);
    float angular = atan(p.y, p.x);
    float spokes = pow(max(0., sin(angular * 8. + .3)), 32.);
    float cut = pow(max(0., sin(angular * 13. - .9)), 48.);
    float ring = smoothstep(.28, .77, r) * (1. - smoothstep(1.35, 1.77, r));
    float fade = smoothstep(.04, .25, min(min(vUv.x, 1.-vUv.x),
                                          min(vUv.y, 1.-vUv.y)));
    float facets = (spokes + .37 * cut) * ring * fade;
    gl_FragColor = vec4(vec3(.59, .37, .13) * facets, .52 * facets);
  }
`

const iceFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(4.3, 3.4);
    float sword = exp(-.52 * pow(abs(p.x + .90), 2.) - 1.20 * pow(abs(p.y - .36), 2.));
    float shard = pow(max(0., sin(p.x * 12. + p.y * 7.)), 28.);
    float mask = smoothstep(0., .7, 2.0 - abs(p.x))
               * smoothstep(0., .6, 1.45 - abs(p.y));
    vec3 light = vec3(.035, .22, .31) * sword * (.65 + shard * .35);
    gl_FragColor = vec4(light * mask, .64 * sword * mask);
  }
`

function facet(room, name, position, color, size) {
  prism(room, name, position, [size * .8, size * 2.7, size * .55], color, .46, .72)
}

const crystalVertex = `
  attribute vec3 color;
  attribute vec3 barycentric;
  varying vec3 facetColor;
  varying vec3 facetBarycentric;
  varying vec3 facetNormal;
  varying vec3 eyeDirection;
  varying vec3 facetPosition;
  void main() {
    facetColor = color;
    facetBarycentric = barycentric;
    facetNormal = normalize(normalMatrix * normal);
    vec4 eye = modelViewMatrix * vec4(position, 1.0);
    eyeDirection = normalize(-eye.xyz);
    facetPosition = position;
    gl_Position = projectionMatrix * eye;
  }
`

const crystalFragment = `
  precision highp float;
  uniform float density;
  varying vec3 facetColor;
  varying vec3 facetBarycentric;
  varying vec3 facetNormal;
  varying vec3 eyeDirection;
  varying vec3 facetPosition;
  void main() {
    vec3 n = normalize(facetNormal);
    vec3 eye = normalize(eyeDirection);
    float rim = pow(1.0 - abs(dot(n, eye)), 2.5);
    float warm = pow(max(dot(n, normalize(vec3(-.68, .48, .55))), 0.0), 12.0);
    float cold = pow(max(dot(n, normalize(vec3(.74, .82, .26))), 0.0), 16.0);
    float split = .5 + .5 * sin(facetPosition.y * 8.0 + n.x * 5.0);
    float edge = 1.0 - smoothstep(.0, .016, min(min(facetBarycentric.x, facetBarycentric.y), facetBarycentric.z));
    vec3 refraction = mix(vec3(.32, .68, 1.0), vec3(1.0, .52, .73), split);
    vec3 reflected = facetColor * (1.4 + .35 * abs(n.y));
    reflected += refraction * (.24 + .80 * rim + .45 * cold + .11 * edge);
    reflected += vec3(1.0, .73, .45) * (.32 * warm);
    float opacity = density * (.58 + .46 * rim + .08 * edge);
    gl_FragColor = vec4(reflected, clamp(opacity, .12, .86));
  }
`

function prism(room, name, position, scale, color, tilt = 0, opacity = .64) {
  const geometry = new T.BufferGeometry()
  const vertices = [], colors = [], barycentric = []
  const tint = new T.Color(color)
  const rings = [[-.5,.40],[-.38,.53],[-.09,.43],[.15,.36],[.39,.23],[.5,.015]]
  const sides = 7
  const point = (angle, y, radius) => {
    const cut = radius * (1 + .10 * Math.sin(angle * 3 + y * 5))
    return [Math.cos(angle) * cut + .09 * (y + .5), y,
      Math.sin(angle) * cut + .045 * Math.sin(y * 4)]
  }
  for (let ring = 0; ring < rings.length - 1; ring++) for (let i = 0; i < sides; i++) {
    const angle = i * Math.PI * 2 / sides + .15
    const next = (i + 1) * Math.PI * 2 / sides + .15
    const [y0,r0] = rings[ring], [y1,r1] = rings[ring + 1]
    const a = point(angle,y0,r0)
    const b = point(next,y0,r0)
    const c = point(next,y1,r1)
    const d = point(angle,y1,r1)
    const shade = .68 + .10 * ring + .08 * Math.cos(i * 2.4)
    for (const [triangle, light] of [[[a,b,d],shade],[[b,c,d],shade*1.18]]) {
      for (const [corner, vertex] of triangle.entries()) {
        vertices.push(...vertex)
        colors.push(tint.r*light,tint.g*light,tint.b*light)
        barycentric.push(corner === 0 ? 1 : 0, corner === 1 ? 1 : 0, corner === 2 ? 1 : 0)
      }
    }
  }
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(colors), 3))
  geometry.setAttribute('barycentric', new T.BufferAttribute(new Float32Array(barycentric), 3))
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    vertexShader: crystalVertex, fragmentShader: crystalFragment,
    uniforms: { density: { value: opacity } },
    transparent: true, depthWrite: false, side: 2
  }))
  mesh.name = name
  mesh.position.set(...position)
  mesh.scale.set(...scale)
  mesh.rotation.set(.15, tilt, tilt * .28)
  mesh.raycast = () => {}
  room.add(mesh)
  const heart = new T.Mesh(geometry, new T.MeshBasicMaterial({
    color, transparent: true, opacity: opacity * .25, depthWrite: false, side: 2
  }))
  heart.name = `${name} | internal refracted core`
  heart.scale.set(.60, .90, .60)
  heart.raycast = () => {}
  mesh.add(heart)
}

function pedestalInlay(room, id) {
  const radius = id === 'diamond' ? 1.77 : .87
  const color = id === 'diamond' ? 0x72649c : 0x397f92
  const inlay = scenery(room, `${id} | cut metal pedestal inlay`, { roughness: .29, metalness: .65 })
  for (let i = 0; i < 48; i++) {
    const angle = i * Math.PI / 24, next = (i + 1) * Math.PI / 24
    const point = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r]
    inlay.rod(point(radius, angle, .075), point(radius, next, .075), .008,
      i % 8 === 0 ? 0xb8bad4 : color, .008, 5)
    if (i % 4 === 0) inlay.rod(point(radius - .10, angle, .078), point(radius + .015, angle, .078),
      .007, id === 'diamond' ? 0x9b8fbf : 0x68b5c6, .007, 5)
  }
  inlay.finish()
}

function crystalArchitecture(room, id) {
  if (id === 'diamond') {
    const stone = scenery(room, 'Diamond | cut sanctuary walls', { roughness: .68, metalness: .08 })
    stone.box([0, 2.15, -3.35], [8.2, 4.5, .24], 0x18162b)
    for (const side of [-1, 1]) {
      stone.box([side * 3.65, 2.0, -1.75], [.18, 4.1, 3.2], 0x27233c)
      for (let n = 0; n < 5; n++) {
        const x = side * (1.7 + n * .43)
        stone.rod([x, .2, -3.05], [x - side * .27, 4.2, -3.05], .035, n % 2 ? 0x504264 : 0x7682a8, .015, 6)
      }
    }
    stone.box([0, 4.28, -3.02], [8.3, .13, .6], 0x59627d)
    stone.finish()
    // Stagger the sanctuary's solid glass ribs behind the seated figure.
    for (const [x, z, h, angle] of [
      [-2.7, -1.75, 2.7, -.45], [-2.1, -2.25, 3.4, .32],
      [1.75, -2.45, 3.2, -.4], [2.5, -1.95, 2.45, .47],
      [-3.2, -.7, 1.2, .28], [3.15, -.8, 1.35, -.25]
    ]) prism(room, 'diamond | cut crystal architecture', [x, h * .37, z],
      [.25, h, .34], x < 0 ? 0x7e80c0 : 0xb5a3e1, angle, .43)
    for (const [x, z, angle] of [[-2.0,.5,.48],[1.88,.36,-.42],[-2.8,-.2,-.3],[2.7,-.3,.3]]) {
      prism(room, 'diamond | low rose quartz', [x,.22,z], [.26,.68,.31], 0x9b82d8, angle, .58)
    }
    pedestalInlay(room, id)
  } else if (id === 'raven') {
    const structure = scenery(room, 'Raven | chamber stone reveals', { roughness: .72, metalness: .12 })
    for (const side of [-1, 1]) {
      structure.box([side * 3.7, 1.65, -2.4], [.21, 3.2, 3.8], 0x152331)
      for (let i = 0; i < 6; i++) {
        structure.box([side * (2.1 + i * .31), 1.8, -3.2], [.065, 3.4, .12], i % 2 ? 0x29445a : 0x456b78)
      }
    }
    structure.box([0, 3.54, -3.2], [7.5, .1, .16], 0x2c4c5a)
    structure.finish()
    for (const [x, z, h, angle] of [
      [-2.8,-1.35,2.2,-.3],[-2.15,-2.1,3.1,.3],
      [2.2,-2.05,3.25,-.35],[2.85,-1.25,2.1,.4],
      [-2.35,.5,.88,.28],[2.15,.35,1.08,-.25]
    ]) prism(room, 'raven | blue ice pillar', [x,h*.38,z],
      [.19,h,.3], 0x68b5d1, angle, .45)
    pedestalInlay(room, id)
  } else if (id === '2024-52') {
    const gallery = scenery(room, '52 | faceted set walls', { roughness: .53, metalness: .14 })
    gallery.box([0, 5.35, -3.5], [7.8, 10.8, .2], 0x212d50)
    for (const side of [-1, 1]) {
      gallery.box([side * 3.8, 5.4, -2.25], [.16, 10.8, 2.6], 0x243955)
      for (let i = 0; i < 5; i++) {
        gallery.box([side * (2.1 + .35 * i), 2.0, -3.35], [.045, 3.5, .06], i % 2 ? 0x406c83 : 0x695b8a)
      }
    }
    gallery.finish()
    // Low cut-glass forms provide scale and parallax behind the hearts.
    for (const [x,z,h,c] of [
      [-2.7,-2.6,.42,0x4fbcca],[-1.5,-3.4,.7,0xe978a9],
      [1.8,-3.3,.58,0xe9ad64],[2.9,-2.5,.95,0x6bc8dc],
      [-3.1,-.9,.34,0xf38bb4],[3.15,-.75,.4,0x65bfd7]
    ]) prism(room, '52 | glass game plinth', [x,h*.5,z],
      [.57,h,.54], c, .14, .38)
  }
}

// Light follows the visible object in each room. The shared effect toolkit
// batches the fine glints and disposes them together with the room.
export function crystal({ room, id, fx }) {
  if (!['diamond', 'raven', '2024-52'].includes(id)) return

  crystalArchitecture(room, id)

  const source = (light, position, target) => {
    light.position.set(...position)
    if (target) {
      light.target.position.set(...target)
      room.add(light, light.target)
    } else room.add(light)
  }

  if (id === 'diamond') {
    // The crown and sword point already motivate the only extra light.
    source(new T.SpotLight(0xddefff, 3.8, 3.2, .48, .92),
      [-.62, 3.44, .54], [-.24, 2.88, -.36])
    source(new T.PointLight(0xb394fb, 1.55, 1.1), [-.55, .77, .45])
    fx.plane({ name: 'diamond | folded violet and indigo refraction',
      position: [-.40, 2.10, -1.78], size: [5.6, 4.4],
      fragment: prismCurtain, additive: true })
    // Three tiny facet reflections. The model already has a star field.
    fx.glow({ name: 'diamond | crown facet', position: [-1.49, 2.48, -.63],
      size: [.054, .16], color: 0xe4f1ff, opacity: .22, sharpness: 11, star: .23 })
    fx.glow({ name: 'diamond | violet facet', position: [1.30, 1.58, -.79],
      size: [.045, .11], color: 0xaaa0f5, opacity: .18, sharpness: 10, star: .14 })
    fx.glow({ name: 'diamond | sword tip', position: [-.59, .68, .42],
      size: [.10, .10], color: 0xcab8ff, opacity: .28, sharpness: 8, star: .3 })
    facet(room, 'diamond | shard beside the sword tip', [-.71, .17, .57], 0xb8a9ed, .075)
    facet(room, 'diamond | small reflected shard', [-.49, .13, .68], 0x7396ce, .045)
  } else if (id === 'raven') {
    // The ice blade is the local source. Mist stays below the slate pedestal.
    source(new T.PointLight(0x6dd8f6, 1.15, 1.5), [-.51, .75, .65])
    fx.plane({ name: 'raven | ice prism curtain',
      position: [-.34, 2.05, -1.50], size: [6.1, 4.35],
      fragment: iceCurtain, additive: true })
    fx.plane({ name: 'raven | angular ice refraction',
      position: [-.34, 2.05, -1.48], size: [7.1, 4.6],
      fragment: iceFacets, additive: true })
    fx.plane({ name: 'raven | blade reflected on slate',
      position: [-.2, -.026, -.35], size: [4.3, 3.0],
      rotation: [-Math.PI / 2, 0, 0], fragment: iceFloor, additive: true })
    fx.plane({
      name: 'raven | low sword mist',
      position: [-.08, .175, -.10],
      size: [2.5, 1.62],
      rotation: [-Math.PI / 2, 0, 0],
      additive: true,
      fragment: `
        precision highp float;
        varying vec2 vUv;
        uniform float seconds;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float w = .10 * sin(p.x * 6.0 + seconds * .25)
                  + .055 * sin(p.y * 8.0 - seconds * .18);
          float r = length(vec2(p.x * .84, p.y * 1.7 + w));
          float veil = pow(max(0.0, 1.0 - r), 1.35);
          float edge = smoothstep(.12, .52, abs(p.x));
          gl_FragColor = vec4(.29, .67, .80, .36 * veil * edge);
        }
      `
    })
    fx.glow({ name: 'raven | ice on slate', position: [-.52, .25, .43],
      size: [.60, .18], color: 0x64cbe8, opacity: .24, sharpness: 6 })
    fx.glow({ name: 'raven | cold spill beside stage', position: [.90, .19, .17],
      size: [.72, .22], color: 0x82dbea, opacity: .17, sharpness: 7 })
    fx.glow({ name: 'raven | steel edge at the guard', position: [.27, 1.69, 1.04],
      size: [.10, .16], color: 0xc8faff, opacity: .34, sharpness: 12, star: .1 })
  } else {
    // The gold heart throws warm light onto the hand. The softer cyan source
    // keeps the green eye and white sleeve legible.
    source(new T.PointLight(0xffc56d, .94, 1.32), [.78, 1.72, -.08])
    source(new T.PointLight(0x8ee5ee, .22, 1.5), [-.8, 2.02, -.33])
    fx.plane({ name: '52 | amber heart refraction behind crystal',
      position: [.53, 1.87, -1.13], size: [4.0, 3.5],
      fragment: goldCurtain, additive: true })
    fx.plane({ name: '52 | cut gold rays from the heart',
      position: [.54, 1.80, -1.11], size: [3.2, 3.0],
      fragment: goldFacets, additive: true })
    fx.glow({ name: '52 | heart refraction', position: [.94, 1.67, .13],
      size: [.12, .12], color: 0xffde94, opacity: .35, sharpness: 9, star: .25 })
    fx.glow({ name: '52 | upper facet', position: [1.16, 2.06, -.31],
      size: [.075, .075], color: 0xffd68b, opacity: .26, sharpness: 10, star: .18 })
    fx.glow({ name: '52 | low facet', position: [-.77, 1.39, .20],
      size: [.09, .09], color: 0xffe1aa, opacity: .22, sharpness: 9, star: .1 })
    fx.motes({ name: '52 | gold crystal dust', center: [.64, 1.82, -.20],
      span: [.94, .72, .50], count: 9, size: .012, color: 0xffd598,
      opacity: .32, drift: [.015, .025, .01], speed: .17, seed: 522, star: .12 })
    facet(room, '52 | hand-scale pink facet', [.95, 1.46, .40], 0xfaa5bc, .065)
  }
}
