import * as T from '../vendor/three-gallery.js'

const surface = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

const bloom = `
  varying vec2 vUv;
  uniform vec3 tint;
  uniform float power, falloff, star;
  void main() {
    vec2 p = 2. * abs(vUv - .5);
    float r = length(p);
    float rays = exp(-52.*min(p.x,p.y)-5.*r);
    float value = (exp(-falloff*r) + star*rays) * (1.-smoothstep(.76,1.,r));
    gl_FragColor = vec4(tint*power*value,1.);
  }
`

// One indexed draw for a whole volume. Corners are expanded in camera space.
const motesVertex = `
  uniform vec3 drift;
  uniform float seconds, speed, diameter;
  varying vec2 vUv;
  varying float brightness, phase;
  void main() {
    phase = fract(dot(position,vec3(17.13,25.41,13.06)));
    float t = seconds * speed * (.65+.7*phase) + phase*73.;
    vec3 p = position + drift * vec3(sin(t),cos(.79*t),sin(.57*t));
    vec4 mv = modelViewMatrix * vec4(p,1.);
    vUv = uv-.5;
    brightness = (.68+.32*sin(1.7*t)) * smoothstep(.20,1.0,-mv.z);
    mv.xy += vUv * diameter * (.36+.64*phase);
    gl_Position = projectionMatrix * mv;
  }
`
const motesFragment = `
  uniform vec3 tint;
  uniform float power, star;
  varying vec2 vUv;
  varying float brightness, phase;
  void main() {
    float r = length(vUv);
    float light = .83*(1.-smoothstep(.035,.138,r)) + .34*exp(-8.*r);
    if (phase>.77) light += star*exp(-40.*min(abs(vUv.x),abs(vUv.y))-6.*r);
    gl_FragColor = vec4(tint*power*light*brightness*(1.-smoothstep(.36,.5,r)),1.);
  }
`

export function roomLight(room) {
  const seconds = { value: 0 }
  const billboards = []
  let animated = false

  function plane({ name, position, size, rotation, fragment, uniforms = {}, vertex = surface, additive = true, geometry }) {
    const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false })
    if (additive) material.blending = T.AdditiveBlending
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms, { seconds })
      shader.vertexShader = vertex
      shader.fragmentShader = fragment
    }
    material.customProgramCacheKey = () => vertex + fragment
    const mesh = new T.Mesh(geometry ?? new T.PlaneGeometry(...size), material)
    mesh.raycast = () => {}
    mesh.name = name
    mesh.position.fromArray(position)
    if (rotation) mesh.rotation.set(...rotation)
    if (/\bseconds\b/.test(vertex + fragment)) animated = true
    room.add(mesh)
    return mesh
  }

  function glow({ name, position, size, color, opacity = .35, sharpness = 5, star = 0 }) {
    const mesh = plane({ name, position, size, fragment: bloom, uniforms: {
      tint: { value: new T.Color(color) }, power: { value: opacity },
      falloff: { value: sharpness }, star: { value: star }
    } })
    billboards.push(mesh)
    return mesh
  }

  function motes({ name, center, span, color, count = 42, size = .035, opacity = .7,
    drift = [.05,.09,.03], speed = .32, seed = 555, star = 0 }) {
    const geometry = new T.PlaneGeometry(1, 1, 2 * count - 1, 1)
    const { position, uv } = geometry.attributes
    const indices = []
    let state = seed
    const random = () => (state = state * 16807 % 2147483647) / 2147483647
    for (let i = 0; i < count; i++) {
      const a = i * 2, b = a + 2 * count
      const p = span.map(length => (random() - .5) * length)
      for (const v of [a, a+1, b, b+1]) {
        position.setXYZ(v, ...p)
        uv.setXY(v, v % 2, Number(v < b))
      }
      indices.push(a, b, a+1, b, b+1, a+1)
    }
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()
    geometry.boundingSphere.radius += size + Math.hypot(...drift)
    return plane({ name, position: center, geometry, vertex: motesVertex, fragment: motesFragment, uniforms: {
      drift: { value: new T.Vector3(...drift) }, diameter: { value: size },
      speed: { value: speed }, power: { value: opacity },
      tint: { value: new T.Color(color) }, star: { value: star }
    } })
  }

  return {
    plane, glow, motes, seconds,
    get animated() { return animated },
    update(camera, time, reduced) {
      seconds.value = reduced ? 0 : time * .001
      for (const mesh of billboards) mesh.quaternion.copy(camera.quaternion)
    }
  }
}
