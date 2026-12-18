import * as T from '../vendor/three-gallery.js'

// World-space flowers for the two portrait gardens. Positions leave the
// central portrait and the camera's approach open.
const TAU = Math.PI * 2
const palettes = {
  tulip: [[0xa89982, 0xf1e7d2, 0xfff8e8], [0x553358, 0xae80a5, 0xe3bdd7], [0x855322, 0xe9ad55, 0xffdf8f]],
  poppy: [[0x69251c, 0xdf683a, 0xffb574], [0x632119, 0xcd5231, 0xf99b67], [0x7c2c1b, 0xe47a40, 0xffc187]]
}
function gradient(palette, t) {
  const [base, middle, edge] = palette
  return t < .5
    ? new T.Color(base).lerp(new T.Color(middle), t * 2)
    : new T.Color(middle).lerp(new T.Color(edge), (t - .5) * 2)
}

class MeshBatch {
  constructor() { this.p = []; this.c = []; this.i = [] }
  vertex(p, color) {
    this.p.push(...p)
    const c = new T.Color(color)
    this.c.push(c.r, c.g, c.b)
    return this.p.length / 3 - 1
  }
  quad(a, b, c, d, ca, cb, cc, cd) {
    const i = this.vertex(a, ca), j = this.vertex(b, cb), k = this.vertex(c, cc), l = this.vertex(d, cd)
    this.i.push(i, j, k, i, k, l)
  }
  tri(a, b, c, ca, cb = ca, cc = ca) {
    const i = this.vertex(a, ca), j = this.vertex(b, cb), k = this.vertex(c, cc)
    this.i.push(i, j, k)
  }
  rod(points, radii, color, sides = 6) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = new T.Vector3(...points[i]), b = new T.Vector3(...points[i + 1])
      const axis = b.clone().sub(a).normalize()
      const u = new T.Vector3(Math.abs(axis.y) > .9 ? 1 : 0, Math.abs(axis.y) > .9 ? 0 : 1, 0).cross(axis).normalize()
      const v = axis.clone().cross(u)
      for (let j = 0; j < sides; j++) {
        const q = j * TAU / sides, r = (j + 1) * TAU / sides
        const point = (origin, radius, angle) => origin.clone().addScaledVector(u, radius * Math.cos(angle)).addScaledVector(v, radius * Math.sin(angle)).toArray()
        this.quad(point(a, radii[i], q), point(a, radii[i], r), point(b, radii[i + 1], r), point(b, radii[i + 1], q), color, color, color, color)
      }
    }
  }
  finish(room, name, seconds, wind = true) {
    if (!this.i.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3))
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(this.c), 3))
    g.setIndex(this.i)
    g.computeVertexNormals()
    // Vertices are duplicated to allow local colour variation. Average their
    // normals at shared positions so curved petals shade continuously.
    const normals = g.getAttribute('normal')
    const position = g.getAttribute('position')
    const groups = new Map()
    for (let i = 0; i < position.count; i++) {
      const key = `${Math.round(position.getX(i) * 100000)},${Math.round(position.getY(i) * 100000)},${Math.round(position.getZ(i) * 100000)}`
      const values = groups.get(key) || []
      values.push(i)
      groups.set(key, values)
    }
    for (const values of groups.values()) {
      if (values.length < 2) continue
      const n = new T.Vector3()
      for (const i of values) n.add(new T.Vector3(normals.getX(i), normals.getY(i), normals.getZ(i)))
      n.normalize()
      for (const i of values) normals.setXYZ(i, n.x, n.y, n.z)
    }
    normals.needsUpdate = true
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, metalness: 0, side: 2 })
    if (wind && seconds) {
      m.onBeforeCompile = shader => {
        shader.uniforms.bulbSeconds = seconds
        shader.vertexShader = 'uniform float bulbSeconds;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          float flowerWind = smoothstep(0.04, 0.75, position.y);
          transformed.x += flowerWind * (0.009 * sin(bulbSeconds * 1.5 + position.z * 2.7 + position.x * 3.4));
          transformed.z += flowerWind * (0.006 * cos(bulbSeconds * 1.2 + position.x * 2.1));
        `)
      }
      m.customProgramCacheKey = () => 'painted-bulbs-wind-v1'
    }
    const mesh = new T.Mesh(g, m)
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.raycast = () => {}
    room.add(mesh)
    return mesh
  }
}

function leaf(batch, x, y, z, side, length, width, phase, tint) {
  const a = [x, y, z]
  const at = (t, w) => {
    const broad = width * Math.sin(Math.PI * t) ** .75 * (1 + .11 * Math.sin(15 * t + phase))
    return [x + side * length * t, y + length * (.62 * t - .23 * t * t) - Math.abs(w) * .012, z - .035 * t + w * broad + .025 * Math.sin(Math.PI * t)]
  }
  const cuts = [0, .12, .24, .36, .48, .6, .72, .84, .94, 1]
  for (let i = 0; i < cuts.length - 1; i++) {
    const t = cuts[i], n = cuts[i + 1]
    for (const [w, q] of [[-1, 0], [0, 1]]) {
      const shade = i % 3 === 0 ? 0x456536 : tint
      batch.quad(at(t, w), at(t, q), at(n, q), at(n, w), shade, tint, tint, shade)
    }
  }
  const vein = [a, at(.36, 0), at(.7, 0), at(1, 0)]
  batch.rod(vein, [.003, .0024, .0015, .0003], 0x819558, 4)
}

function tulipHead(batch, x, y, z, size, phase, palette, open) {
  for (let layer = 0; layer < 2; layer++) {
    const count = 3
    for (let p = 0; p < count; p++) {
      const angle = TAU * (p + layer * .48) / count + phase
      const swirl = Math.sin(phase*.76 + p*4.2 + layer*2.9)
      const grid = (t, w) => {
        const flare = .005 + size * (.364 * Math.sin(Math.PI * t * .74) + (open + .18 * swirl) * t * t * .38 + layer*.047)
        const breadth = (.74 - .06 * layer) * Math.sin(Math.PI * (.09 + t * .85)) ** .57 * w
        const theta = angle + breadth + .24*t + .04 * Math.sin(w*4.1+phase)*t
        const curl = size * (.035 * Math.sin(Math.PI * t) + .045 * t * t * (w * w))
        const rim = t*t*t * (.106*w*w + .017*Math.sin(8*w+phase) + .072*swirl)
        const lean = t*size*.24*Math.cos(phase+.72)
        return [x + lean + flare * Math.cos(theta), y + size * (t - rim), z + flare * Math.sin(theta) + curl]
      }
      for (let i = 0; i < 14; i++) {
        const t = i / 14, n = (i + 1) / 14
        for (const [w, q] of [[-1, -.67], [-.67, -.33], [-.33, 0], [0, .33], [.33, .67], [.67, 1]]) {
          const paint = (u,v) => gradient(palette,u).multiplyScalar(
            1.03 + .12*swirl + .145*v*v + .095*Math.sin(v*14 + 1.8*u + p*.85))
          batch.quad(grid(t, w), grid(t, q), grid(n, q), grid(n, w), paint(t,w), paint(t,q), paint(n,q), paint(n,w))
        }
      }
    }
  }
}

function tulip(blooms, foliage, x, z, h, s, phase, index) {
  const lean = .084 * Math.sin(index * 2.2 + .24)
  const head = [x + lean, h-.072*s, z - .015]
  foliage.rod([[x, .008, z], [x + lean * .4, h * .5, z], head], [.007, .005, .003], 0x587a3c, 7)
  for (const [j, side] of [-1, 1].entries()) leaf(foliage, x, .035 + j * .035, z + .02 * j, side, h * (.43 + j * .09), .038 * s, phase + j, j ? 0x627e44 : 0x708c4b)
  tulipHead(blooms, head[0], h - .093 * s, head[2], .19 * s, phase, palettes.tulip[index % 3], index % 4 === 0 ? .42 : .14)
}

function poppyHead(batch, core, x, y, z, radius, phase, palette, tilt) {
  const center = [x, y, z]
  const yaw = Math.sin(phase+.36)*.65, pitch = .17+.46*Math.sin(phase*.6+.44)
  const onFlower = (r, angle, depth = 0) => {
    const u = r*Math.cos(angle), v = r*Math.sin(angle)
    const dz = depth*Math.cos(pitch)-v*Math.sin(pitch)
    return [x+u*Math.cos(yaw)+dz*Math.sin(yaw),y+v*Math.cos(pitch)+depth*Math.sin(pitch),
      z+dz*Math.cos(yaw)-u*Math.sin(yaw)]
  }
  for (let p = 0; p < 6; p++) {
    const angle = TAU * p / 6 + phase
    const petal = (t, w) => {
      const r = .026 + radius * t
      const theta = angle + w * (.62 * Math.sin(Math.PI * (.05 + t * .86)) ** .57)
      const flutter = .014 * Math.sin(t * 21 + p * 2.1 + w * 4) * Math.abs(w) * t
      return onFlower(r, theta, .025 * Math.sin(Math.PI * t) - .023 * w * w * t + tilt * t + flutter)
    }
    for (let i = 0; i < 13; i++) {
      const t = i / 13, n = (i + 1) / 13
      for (const [w, q] of [[-1, -.67], [-.67, -.33], [-.33, 0], [0, .33], [.33, .67], [.67, 1]]) {
        const a = gradient(palette, t)
        const b = gradient(palette, n)
        batch.quad(petal(t, w), petal(t, q), petal(n, q), petal(n, w), a, a, b, b)
      }
    }
  }
  core.rod([onFlower(0, 0, -.015), onFlower(0, 0, .018)], [.035, .031], 0x311d18, 12)
  for (let j = 0; j < 24; j++) {
    const a = TAU * j / 24
    const from = onFlower(.026, a, .012)
    const tip = onFlower(.052, a, .03 + .004 * Math.sin(j * 2.7))
    core.rod([from, tip], [.0023, .001], j % 4 ? 0x2e1816 : 0x573022, 4)
  }
  return center
}

function poppy(blooms, foliage, core, x, z, h, size, phase, index) {
  const lean = .05 * Math.sin(index * 1.7 + .5)
  const head = [x + lean, h, z - .018]
  foliage.rod([[x, .01, z], [x + lean * .15, h * .32, z + .02], [x + lean * .8, h * .75, z], head],
    [.010, .008, .006, .003], 0x577b44, 7)
  for (const [j, side] of [-1, 1].entries()) leaf(foliage, x, .14 + .12 * j, z, side, h * (.25 + j * .06), .021 * size, phase + j, 0x567b43)
  poppyHead(blooms, core, ...head, .175 * size, phase, palettes.poppy[index % 3], -.025 + .012 * (index % 3))
}

export function bulbs({ room, id, fx }) {
  if (id !== '2021-13' && id !== '2022-01-16') return
  const blooms = new MeshBatch(), foliage = new MeshBatch(), core = new MeshBatch()
  if (id === '2021-13') {
    const layout = [
      [-1.12, .18, .653, .88], [-1.42, -.28, .74, .84], [-1.73, -.83, .66, .73],
      [-1.04, -.73, .55, .76], [-1.92, .26, .58, .72], [1.14, .13, .69, .94],
      [1.49, -.34, .75, .85], [1.76, -.84, .67, .77], [1.03, -.67, .51, .71], [1.91, .37, .60, .72],
      [-.81, -.61, .42, .61], [.84, -.87, .37, .56], [.95, -1.28, .59, .76],
      [-1.52, -1.35, .89, .83], [1.93, -.93, .84, .72]
    ]
    layout.forEach(([x, z, h, s], i) => tulip(blooms, foliage, x, z, h, s, i * 2.39, i))
  } else {
    const layout = [
      [-.97, -.17, .65, .88], [-1.51, -.62, .78, .72], [-1.74, -.42, .52, .65],
      [-1.47, .34, .46, .61], [1.12, -.47, .85, 1.02], [1.49, -1.14, .52, .65],
      [1.94, -.38, .63, .89], [1.69, .45, .40, .72], [.87, -.76, .39, .54], [-1.18, -.94, .34, .61]
    ]
    layout.forEach(([x, z, h, s], i) => poppy(blooms, foliage, core, x, z, h, s, i * 2.27, i))
  }
  const flowerHeads = blooms.finish(room, `Garden | ${id} sculpted translucent petals`, fx?.seconds)
  const wind = flowerHeads.material.onBeforeCompile
  flowerHeads.material.onBeforeCompile = shader => {
    wind(shader)
    // Thin petal tissue transmits light through the unlit side.
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * (.27 + .12 * (1.-abs(normal.z)));
    `)
  }
  flowerHeads.material.customProgramCacheKey = () => 'painted-bulbs-petals-v2'
  foliage.finish(room, `Garden | ${id} veined leaves and stems`, fx?.seconds)
  core.finish(room, `Garden | ${id} poppy anthers`, fx?.seconds, false)
}
