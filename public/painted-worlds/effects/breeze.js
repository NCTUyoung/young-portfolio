import * as T from '../vendor/three-gallery.js'

// Small, placed garden details. Every motif has a fixed home in the scene;
// motion is a slow response to wind, never a screen-space particle shower.
const gardens = {
  orchard: { z: -7.1, scale: 1.25, leaf: 0x779743, flower: 0xfff2ce,
    stems: [[-2.7, .1, -1.0], [2.4, .1, -.5], [-2.1, .1, 1.15], [2.15, .1, 1.4]],
    flights: [[-2.0, 1.5, -1.5], [2.1, 1.9, -.7]], kind: 'citrus' },
  '2021-13': { z: 0, scale: .75, leaf: 0x74965f, flower: 0xffe6ed,
    stems: [[-1.2, 0, .55], [-.85, 0, 1.0], [1.15, 0, .7], [1.5, 0, -.18]],
    flights: [[-1.4, 1.13, -.5], [1.5, 1.3, -.85]], kind: 'meadow' },
  '2022-01-16': { z: 0, scale: .72, leaf: 0x527c56, flower: 0xf37955,
    stems: [[-1.35, 0, .55], [-.95, 0, .95], [1.3, 0, .65], [1.6, 0, -.3]],
    flights: [[-1.15, 1.24, -.5], [1.45, 1.48, -.55]], kind: 'poppy' },
  '2022-02-26': { z: 0, scale: .82, leaf: 0x5a8543, flower: 0xf5c343,
    stems: [[-1.55, 0, .45], [-1.25, 0, -.25], [1.22, 0, .55], [1.58, 0, -.2]],
    flights: [[-1.25, 1.32, -.05], [1.42, 1.54, -.22]], kind: 'sunflower' },
  '2022-15': { z: 0, scale: .73, leaf: 0x44734d, flower: 0xf2a2b8,
    stems: [[-1.35, 0, .33], [-1.13, 0, -.75], [1.15, 0, .3], [1.4, 0, -.6]],
    flights: [[-1.32, 1.55, -.65], [1.35, 1.35, -.85]], kind: 'jungle' },
  '2023-22': { z: 0, scale: .69, leaf: 0x6b9a90, flower: 0xe9a6bb,
    stems: [[-1.6, 0, .15], [-1.3, 0, -.65], [1.35, 0, .2], [1.58, 0, -.75]],
    flights: [[-1.5, .63, -.75], [1.45, .78, -.8]], kind: 'water' },
  '2022-23': { z: 0, scale: .62, leaf: 0x738953, flower: 0xf5b2ba,
    stems: [[-1.25, 0, .2], [-1.05, 0, -.55], [1.08, 0, .2], [1.28, 0, -.6]],
    flights: [[-1.2, 1.38, -.42], [1.18, 1.48, -.4]], kind: 'rose' },
  '2022-08-13': { z: 0, scale: .67, leaf: 0x799d69, flower: 0xf5c6d8,
    stems: [[-1.32, 0, .2], [-1.02, 0, -.5], [1.08, 0, .2], [1.38, 0, -.55]],
    flights: [[-1.45, 1.02, -.55], [1.42, 1.15, -.8]], kind: 'sky' }
}

// The coloured lobes share a fold down the midrib. A thin dark edge and
// translucent scales keep the silhouette legible against foliage and sky.
function foldedSurface(outline, center, border, inner) {
  const positions = [], colors = [], indices = []
  const v = (p, color) => {
    positions.push(...p)
    colors.push(...new T.Color(color).toArray())
  }
  v(center, inner)
  outline.forEach(([x, y, z = 0], i) => {
    const k = i * 2 + 1, next = ((i + 1) % outline.length) * 2 + 1
    v([x * .88 + center[0] * .12, y * .88 + center[1] * .12, z + .004], i % 3 === 0 ? 0xf6dbbd : 0xffffff)
    v([x, y, z], border)
    indices.push(0, k, next, k, k + 1, next, next, k + 1, next + 1)
  })
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.BufferAttribute(new Float32Array(positions), 3))
  mesh.setAttribute('color', new T.BufferAttribute(new Float32Array(colors), 3))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  return mesh
}
const leafGeometry = foldedSurface([[0,0],[-.03,.04],[-.04,.104],[-.03,.17],[0,.24,-.01],
  [.03,.17],[.04,.095],[.025,.046]], [0,.126,.022], 0xbed197, 0xf4fab3)
const petalGeometry = foldedSurface([[0,0],[-.031,.05],[-.034,.085],[-.02,.11],[0,.117],
  [.02,.11],[.034,.085],[.031,.05]], [0,.055,-.02],0xfff7ec,0xf5b879)
const wingGeometry = foldedSurface([[0,0],[.022,.051],[.067,.103],[.135,.127],[.156,.11],
  [.148,.064],[.13,.031],[.087,.003],[.115,-.019],[.119,-.052],[.098,-.084],
  [.073,-.096],[.064,-.089],[.045,-.088],[.027,-.067]], [.046,.011,.013],0x684639,0x9e5a38)

function material(color, opacity = 1) {
  return new T.MeshStandardMaterial({ color, side: 2, roughness: .82, vertexColors: true,
    transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
}

function decorativeStem(room, spec, point, index, shared) {
  const root = new T.Group()
  root.name = `Breeze | ${spec.kind} branch ${index + 1}`
  root.position.set(point[0], point[1], point[2] + spec.z)
  const height = spec.scale * (.55 + .11 * (index % 3))
  const stem = new T.Mesh(new T.BoxGeometry(.007, height, .007), shared.stem)
  stem.position.y = height / 2
  root.add(stem)
  for (const side of [-1, 1]) {
    const blade = new T.Mesh(leafGeometry, shared.leaf)
    blade.position.set(-side * .002, height * (side === 1 ? .53 : .72), 0)
    blade.rotation.z = side * (spec.kind === 'jungle' ? 1.05 : .8)
    blade.scale.setScalar(spec.kind === 'jungle' ? .88 : .63)
    root.add(blade)
  }
  if (spec.kind !== 'water') {
    for (let i = 0; i < (spec.kind === 'sunflower' ? 8 : 5); i++) {
      const petal = new T.Mesh(petalGeometry, shared.flower)
      petal.position.y = height
      petal.rotation.set(.4, i * Math.PI * 2 / (spec.kind === 'sunflower' ? 8 : 5), Math.PI / 2)
      petal.scale.setScalar(spec.kind === 'sunflower' ? 1.1 : .56)
      root.add(petal)
    }
    const heart = new T.Mesh(new T.SphereGeometry(spec.kind === 'sunflower' ? .045 : .018, 7, 5), shared.heart)
    heart.position.y = height
    root.add(heart)
  }
  root.traverse(node => { if (node.isMesh) { node.castShadow = false; node.receiveShadow = false; node.raycast = () => {} } })
  room.add(root)
  return { root, point, index }
}

function butterfly(room, spec, point, index, shared) {
  const body = new T.Group()
  body.name = `Breeze | ${spec.kind} visitor ${index + 1}`
  body.position.set(point[0], point[1], point[2] + spec.z)
  const abdomen = new T.Mesh(new T.SphereGeometry(.024, 6, 5), shared.body)
  abdomen.scale.set(.65, 1.6, .65)
  body.add(abdomen)
  const wings = []
  for (const side of [-1, 1]) {
    const hinge = new T.Group()
    hinge.rotation.y = side * .25
    const wing = new T.Mesh(wingGeometry, shared.wing)
    wing.scale.x = side
    hinge.add(wing)
    body.add(hinge)
    wings.push(hinge)
  }
  body.scale.setScalar(spec.kind === 'water' ? .38 : .44)
  body.traverse(node => { if (node.isMesh) { node.castShadow = false; node.receiveShadow = false; node.raycast = () => {} } })
  room.add(body)
  return { body, wings, point, index }
}

export function breeze(context) {
  const { id, room, primary } = context
  const spec = gardens[id]
  if (!spec || !room || !primary) return { animated: false, update() {} }

  const shared = {
    stem: material(spec.leaf), leaf: material(spec.leaf), flower: material(spec.flower),
    heart: material(spec.kind === 'sunflower' ? 0x6b4c2e : 0xf1c775),
    body: material(spec.kind === 'sunflower' ? 0x4c3a24 : 0x584c47),
    wing: material(spec.kind === 'water' ? 0x9ed8d1 : spec.kind === 'rose' ? 0xf7dc96 :
      spec.kind === 'sky' ? 0xf4d4ea : 0xffefcb, .93)
  }
  shared.body.vertexColors = shared.stem.vertexColors = shared.heart.vertexColors = false
  const stems = spec.stems.map((point, index) => decorativeStem(room, spec, point, index, shared))
  const flyers = spec.flights.map((point, index) => butterfly(room, spec, point, index, shared))

  return {
    animated: true,
    update(camera, timeMs, reduced, light = 0) {
      const t = reduced ? 0 : timeMs * .001
      for (const { root, index } of stems) {
        const wave = Math.sin(t * .72 + index * 1.71)
        root.rotation.z = reduced ? 0 : (.045 + light * .07) * wave
        root.rotation.x = reduced ? 0 : .026 * Math.sin(t * .57 + index * 2.11)
      }
      for (const { body, wings, point, index } of flyers) {
        body.position.set(point[0] + (reduced ? 0 : .13 * Math.sin(t * .43 + index * 2.4)),
          point[1] + (reduced ? 0 : .065 * Math.sin(t * 1.2 + index * 1.7)),
          point[2] + spec.z + (reduced ? 0 : .09 * Math.cos(t * .38 + index * 2.4)))
        if (light > 0) body.position.lerp(context.beacon, light * (.48 + index * .17))
        body.rotation.y = reduced ? 0 : .27 * Math.sin(t * .54 + index)
        // Face into the scene while keeping the wings readable from the authored view.
        if (camera) body.rotation.y += Math.atan2(camera.position.x - body.position.x,
          camera.position.z - body.position.z) * .16
        for (let side = 0; side < 2; side++)
          wings[side].rotation.y = (side ? -1 : 1) * (reduced ? .35 : .35 + .46 * Math.sin(t * 8 + index * 2.3))
      }
      return false
    }
  }
}
