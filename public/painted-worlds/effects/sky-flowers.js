import * as T from '../vendor/three-gallery.js'

const TAU = Math.PI * 2
const color = value => new T.Color(value)
const shade = (a, b, t) => color(a).lerp(color(b), Math.max(0, Math.min(1, t)))

class Batch {
  constructor() { this.position = []; this.color = []; this.index = [] }
  point(p, c) {
    this.position.push(...p)
    const pigment = color(c)
    this.color.push(pigment.r, pigment.g, pigment.b)
    return this.position.length / 3 - 1
  }
  quad(a, b, c, d, ca, cb = ca, cc = cb, cd = ca) {
    const i = this.point(a, ca), j = this.point(b, cb), k = this.point(c, cc), l = this.point(d, cd)
    this.index.push(i, j, k, i, k, l)
  }
  tube(path, radii, tint, sides = 6) {
    for (let i = 0; i < path.length - 1; i++) {
      const a = new T.Vector3(...path[i]), b = new T.Vector3(...path[i + 1])
      const axis = b.clone().sub(a).normalize()
      const u = new T.Vector3(Math.abs(axis.y) > .9 ? 1 : 0, Math.abs(axis.y) > .9 ? 0 : 1, 0).cross(axis).normalize()
      const v = axis.clone().cross(u)
      const p = (o, r, t) => o.clone().addScaledVector(u, r * Math.cos(t)).addScaledVector(v, r * Math.sin(t)).toArray()
      for (let j = 0; j < sides; j++) {
        const t = TAU * j / sides, s = TAU * (j + 1) / sides
        this.quad(p(a, radii[i], t), p(a, radii[i], s), p(b, radii[i + 1], s), p(b, radii[i + 1], t), tint)
      }
    }
  }
  mesh(room, name, seconds) {
    if (!this.index.length) return
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(this.position), 3))
    geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(this.color), 3))
    geometry.setIndex(this.index)
    geometry.computeVertexNormals()
    const p = geometry.getAttribute('position'), n = geometry.getAttribute('normal'), linked = new Map()
    for (let i = 0; i < p.count; i++) {
      const key = `${Math.round(p.getX(i) * 100000)},${Math.round(p.getY(i) * 100000)},${Math.round(p.getZ(i) * 100000)}`
      const indices = linked.get(key) || []
      indices.push(i); linked.set(key, indices)
    }
    for (const indices of linked.values()) {
      if (indices.length < 2) continue
      const average = new T.Vector3()
      for (const i of indices) average.add(new T.Vector3(n.getX(i), n.getY(i), n.getZ(i)))
      average.normalize()
      for (const i of indices) n.setXYZ(i, average.x, average.y, average.z)
    }
    n.needsUpdate = true
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: 0, side: 2 })
    if (seconds) {
      material.onBeforeCompile = shader => {
        shader.uniforms.skyFlowersSeconds = seconds
        shader.fragmentShader = 'varying float mist;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
          outgoingLight = mix(vec3(.79,.89,.92),outgoingLight,mist);
          #include <opaque_fragment>
        `)
        shader.vertexShader = 'uniform float skyFlowersSeconds; varying float mist;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
          #include <begin_vertex>
          mist = smoothstep(-.045,.14,position.y);
          float petalWind = smoothstep(0.02, 0.52, position.y);
          transformed.x += petalWind * .006 * sin(skyFlowersSeconds * 1.6 + position.x * 3.3 + position.z * 2.1);
          transformed.z += petalWind * .004 * cos(skyFlowersSeconds * 1.3 + position.x * 2.7);
        `)
      }
      material.customProgramCacheKey = () => 'painted-sky-flowers-wind-v1'
    }
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.castShadow = true
    mesh.receiveShadow = true
    mesh.raycast = () => {}
    room.add(mesh)
    return mesh
  }
}

function refinePeonies(primary) {
  const flowers = []
  primary.traverse(node => {
    if (node.isMesh && /^peony(?:[._]\d+)?$/.test(node.name)) flowers.push(node)
  })
  flowers.sort((a, b) => a.position.x - b.position.x)
  // These authored, textured petals retain the painting's soft edge. Vary
  // their profile and pose individually so the banks no longer mirror.
  const sizes = [.84, .92, .81, .94, .85, .78]
  const yaw = [-.22, .13, -.31, .25, -.10, .29]
  flowers.forEach((node, i) => {
    node.scale.multiplyScalar(sizes[i % sizes.length])
    node.scale.y *= [.74, .82, .77, .85, .72, .79][i % 6]
    node.scale.x *= [1.02, .91, 1.12, .93, 1.09, .96][i % 6]
    node.scale.z *= [.95, 1.11, .89, 1.08, .92, 1.06][i % 6]
    node.rotation.y += yaw[i % 6]
    node.rotation.z += [.055, -.025, .07, -.045, .035, -.065][i % 6]
    node.material = node.material.clone()
    node.material.roughness = .98
    node.material.metalness = 0
    node.material.color.setHex([0xffede8, 0xffffff, 0xffe7d8, 0xfff1e6, 0xffe5eb, 0xf8e4ec][i % 6])
    node.castShadow = true
  })
}

function lilyBloom(petals, core, x, y, z, size, angle, variation) {
  const center = new T.Vector3(x, y, z)
  const U = new T.Vector3(Math.cos(angle), 0, -Math.sin(angle))
  const V = new T.Vector3(0, .84, -.54)
  const N = new T.Vector3(Math.sin(angle) * .82, .54, Math.cos(angle) * .82)
  const at = (u, v, depth) => center.clone().addScaledVector(U, u).addScaledVector(V, v).addScaledVector(N, depth).toArray()
  for (let j = 0; j < 6; j++) {
    const a = TAU * j / 6 + variation * .17
    const point = (t, w) => {
      const r = .009 + size * t
      const width = .34 * Math.sin(Math.PI * (.025 + .90 * t)) ** .72 * w
      const theta = a + width
      return at(r * Math.cos(theta), r * Math.sin(theta), .012 * Math.sin(Math.PI * t) - .022 * w * w * t)
    }
    for (let k = 0; k < 7; k++) {
      const t = k / 7, next = (k + 1) / 7
      for (const [a0, b0] of [[-1, -.5], [-.5, 0], [0, .5], [.5, 1]]) {
        const c0 = shade(0x9b7328, 0xf6d962, t)
        const c1 = shade(0x9b7328, 0xfff1b0, next)
        petals.quad(point(t, a0), point(t, b0), point(next, b0), point(next, a0), c0, c0, c1, c1)
      }
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = TAU * k / 6
    core.tube([at(.009 * Math.cos(a), .009 * Math.sin(a), .015), at(.028 * Math.cos(a), .028 * Math.sin(a), .035)],
      [.0018, .0007], k % 2 ? 0x8a6025 : 0xb1822b, 4)
  }
}

function lilyPlant(petals, foliage, core, x, z, height, spread, variation) {
  const base = [x, -.14, z]
  const top = [x + .035 * Math.sin(variation), height, z - .025]
  foliage.tube([base, [x + .01, height * .4, z], top], [.010, .008, .004], 0x55732d, 6)
  for (let j = 0; j < 3; j++) {
    const side = j % 2 ? -1 : 1
    const by = .04 + .11 * j
    const start = [x, by, z]
    const tip = [x + side * (.10 + j * .018) * spread, by + .09, z - .035]
    foliage.quad(start, [x + side * .07 * spread, by + .035, z + .025], tip,
      [x + side * .04 * spread, by + .04, z - .03], 0x42652e, 0x77904a, 0x99aa5c, 0x496d33)
  }
  for (let j = 0; j < 5; j++) {
    const a = variation + TAU * j / 5
    const cx = top[0] + spread * (.055 + .027 * (j % 2)) * Math.cos(a)
    const cy = top[1] - .025 * (j % 2) - .018 * Math.sin(j * 2.3)
    const cz = top[2] + spread * (.045 + .018 * (j % 3)) * Math.sin(a)
    foliage.tube([top, [cx, cy, cz]], [.0038, .0018], 0x6e7f2f, 5)
    lilyBloom(petals, core, cx, cy, cz, (.067 + .014 * (j % 2)) * spread, a * .12, variation + j)
  }
}

export function skyFlowers({ room, id, primary, fx }) {
  if (id !== '2022-23' && id !== '2022-08-13') return
  if (id === '2022-23') {
    refinePeonies(primary)
    return
  }
  primary.traverse(node => {
    if (node.isMesh && /^lily(?:[._]\d+)?$/.test(node.name)) node.visible = false
  })
  const petals = new Batch(), foliage = new Batch(), core = new Batch()
  const plants = [
    [-.71, -.17, .37, 1], [.635, -.16, .45, 1.08], [-.41, .34, .23, .68],
    [-.92, -.25, .30, .82], [-.21, -.18, .27, .78], [.19, .12, .24, .69],
    [.49, .18, .31, .81], [.86, -.25, .30, .76],
    [-.47, -.17, .40, .88], [-.32, .04, .31, .67], [.36, .14, .32, .81], [.26, .48, .21, .77]
  ]
  plants.forEach(([x, z, h, s], i) => lilyPlant(petals, foliage, core, x, z, h, s, i * 2.4))
  petals.mesh(room, `Sky | ${id} soft layered flower petals`, fx?.seconds)
  foliage.mesh(room, `Sky | ${id} botanical leaves and stems`, fx?.seconds)
  core.mesh(room, `Sky | ${id} floral stamens`, fx?.seconds)
}
