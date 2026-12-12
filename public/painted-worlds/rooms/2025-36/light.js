import * as T from '../../vendor/three-gallery.js'

// The light is inside the room. Depth testing keeps it behind the figures
// and the enamel signs, even when the visitor moves the camera.
const planeVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`

const air = `
  varying vec2 vUv;
  uniform float visibility;
  float hash(vec2 p) {
    vec3 v = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
    v += dot(v, v.yzx + 33.33);
    return fract((v.x + v.y) * v.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  void main() {
    vec2 p = (vUv-.5)*vec2(10.,5.);
    float soft = noise(p*2.1)*.53 + noise(p*5.)*.27 + noise(p*12.)*.13 + noise(p*28.)*.07;
    float haze = .55+.76*soft;
    float y = p.y + .06;
    float x = p.x - y*.55;
    float beam = .55 + .30*noise(vec2(x*8.,.1)) + .15*noise(vec2(x*47.,.7));
    float fan = exp(-.84*x*x)*(.55+.45*cos(x*14.7)) + .8*exp(-.80*(x-1.55)*(x-1.55));
    float pool = exp(-.48*p.x*p.x-1.27*y*y);
    vec3 tint = vec3(.66,.016,.044)*pool*haze;
    tint += vec3(.37,.061,.022)*fan*beam*smoothstep(-1.2,1.4,y)*haze;
    tint += vec3(.006,.071,.28)*exp(-1.31*pow(abs(p.x+.45*y+1.9),2.)-.50*y*y)*haze;
    tint += vec3(.53,.063,.018)*exp(-.78*p.x*p.x-8.1*pow(abs(y+.77),2.))*soft;
    tint *= smoothstep(0.,.32,min(vUv.y,1.-vUv.y))*smoothstep(0.,.21,min(vUv.x,1.-vUv.x));
    gl_FragColor = vec4(tint*visibility,1.);
  }
`

const glass = `
  varying vec2 vUv;
  uniform vec3 color;
  uniform float side;
  uniform float visibility;
  void main() {
    vec2 p = (vUv-.5)*3.3;
    float r = length(p), d = abs(r-1.);
    float edge = exp(-18.*d)*.39+exp(-5.*d)*.18;
    vec2 q = p - vec2(.60*side,.80);
    float sparkle = .72*exp(-17.*length(q)) + .55*exp(-7.*abs(q.x)-136.*abs(q.y))
                  + .32*exp(-155.*abs(q.x)-22.*abs(q.y));
    vec3 halo = color*edge+sparkle*(color+.55);
    gl_FragColor = vec4(halo*visibility,1.);
  }
`

const floor = `
  varying vec2 vUv;
  uniform float visibility;
  void main() {
    vec2 p = (vUv-.5)*2.32;
    float r = length(p);
    float ring = .4*exp(-19.*abs(r-.92))+.16*exp(-9.*abs(r-.79));
    float side = smoothstep(-.50,.5,p.x);
    vec3 tint = mix(vec3(.026,.31,.74),vec3(.84,.06,.041),side);
    float reflection = exp(-8.*pow(abs(abs(p.x)-.70),2.)-3.*pow(abs(p.y-.24),2.));
    gl_FragColor = vec4(tint*(ring+.35*reflection)*smoothstep(.08,.64,abs(p.x))*(1.-smoothstep(.84,1.13,r))*visibility,1.);
  }
`

// Each quad uses its own world-space position, colour and drift phase.
// A single indexed draw handles the entire field of dust.
const dustVertex = `
  uniform float seconds;
  varying vec2 vUv;
  varying float seed;
  varying float light;
  void main() {
    vUv = uv-.5;
    seed = fract(dot(position,vec3(31.42,16.24,7.135)));
    float t = seconds*(.34 + seed*.45) + seed*89.;
    vec3 p = position + vec3(.072*sin(t),.11*cos(t*.85),.05*cos(t*.3));
    vec4 mv = modelViewMatrix*vec4(p,1.);
    light = (.64+.36*sin(t*2.3))*smoothstep(.3,1.1,-mv.z);
    mv.xy += vUv*(.014+.045*seed*seed);
    gl_Position = projectionMatrix*mv;
  }
`
const dustFragment = `
  varying vec2 vUv;
  varying float seed;
  varying float light;
  uniform float visibility;
  void main() {
    float r = length(vUv);
    float fleck = 1.-smoothstep(.016,.085,r);
    float glow = .33*exp(-9.*r);
    if (seed>.945) fleck += .54*exp(-43.*min(abs(vUv.x),abs(vUv.y))-6.*r);
    vec3 rgb = seed<.20 ? vec3(.22,.57,1.) : vec3(1.,.64,.31);
    gl_FragColor = vec4(rgb*(fleck+glow)*light*visibility,1.);
  }
`

function lightMesh(geometry, fragment, uniforms = {}, vertex = planeVertex) {
  const visibility = { value: 1 }
  const material = new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  })
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, { visibility })
    shader.vertexShader = vertex
    shader.fragmentShader = fragment
  }
  material.customProgramCacheKey = () => fragment
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Light scattering'
  mesh.userData.visibility = visibility
  return mesh
}

function dust(seconds) {
  const count = 158
  const geometry = new T.PlaneGeometry(1, 1, 2 * count - 1, 1)
  const { position, uv } = geometry.attributes
  const indices = []
  let state = 3619
  const random = () => (state = state * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < count; ++i) {
    const x = (random() - .5) * 5.4
    const y = random() * 2.65
    const z = -.38 - 1.42 * random()
    const a = 2 * i, b = a + 2 * count
    for (const v of [a, a + 1, b, b + 1]) {
      position.setXYZ(v, x, y, z)
      uv.setXY(v, v % 2, Number(v < b))
    }
    indices.push(a, b, a+1, b, b+1, a+1)
  }
  geometry.setIndex(indices)
  return lightMesh(geometry, dustFragment, { seconds }, dustVertex)
}

export function lightTwins(room, primary) {
  const seconds = { value: 0 }
  const mist = lightMesh(new T.PlaneGeometry(10, 5), air)
  mist.position.set(.70, 1.14, -1.88)
  const pool = lightMesh(new T.PlaneGeometry(2.32, 2.32), floor)
  pool.rotation.x = -Math.PI / 2
  pool.position.y = .0036
  const flecks = dust(seconds)
  const rearFill = new T.PointLight(0xffead8, 0, 4.2)
  rearFill.position.set(0, 1.72, -1.13)
  room.add(mist, pool, flecks, rearFill)
  const rings = []
  for (const [side, x, y, z, yaw, radius, color] of [
    [-1, -.51, .81, -1.16, .18, .477, [.04,.44,1]],
    [1, 1.56, 1.30, -.99, -.45, .503, [1,.039,.03]]
  ]) {
    const size = radius * 3.3
    const ring = lightMesh(new T.PlaneGeometry(size, size), glass, {
      color: { value: new T.Vector3(...color) }, side: { value: side }
    })
    ring.position.set(x, y, z)
    ring.rotation.y = yaw
    ring.translateZ(.054)
    room.add(ring)
    rings.push(ring)
  }
  const stage = []
  const rimLights = []
  primary.traverse(node => {
    if (node.isLight && /cool.left.edge|rear.garnet.wash/i.test(node.name)) {
      rimLights.push({ node, intensity: node.intensity })
    }
    if (!node.isMesh) return
    for (let parent = node; parent && parent !== primary; parent = parent.parent) {
      if (!/horology|nameplate/i.test(parent.name)) continue
      stage.push({ node, materials: [...new Set([node.material].flat())], castShadow: node.castShadow, nameplate: /nameplate/i.test(parent.name) })
      break
    }
  })
  let shadowsVisible = true
  return {
    update(camera, time, reducedMotion) {
      seconds.value = reducedMotion ? 0 : time * .001
      // Keep the backlight off the hands when it becomes the camera-side light.
      const { x, z } = camera.position
      const facing = z / Math.max(.01, Math.hypot(x, z))
      const rear = 1 - T.MathUtils.smoothstep(facing, -.62, .10)
      const side = 1 - T.MathUtils.smoothstep(facing, -.22, .72)
      for (const { node, intensity } of rimLights) node.intensity = intensity * (1 - .68 * side)
      for (const { node, materials, castShadow, nameplate } of stage) {
        const opacity = 1 - rear * (nameplate ? .95 : .975)
        for (const material of materials) {
          const transparent = opacity < .995
          if (material.transparent !== transparent) {
            material.transparent = transparent
            material.needsUpdate = true
          }
          material.opacity = opacity
          material.depthWrite = !transparent
        }
        node.castShadow = castShadow && rear < .45
      }
      const visible = rear < .45
      const shadowChanged = visible !== shadowsVisible
      shadowsVisible = visible
      mist.userData.visibility.value = 1 - rear * .93
      pool.userData.visibility.value = 1 - rear * .68
      flecks.userData.visibility.value = 1 - rear * .7
      for (const ring of rings) ring.userData.visibility.value = 1 - rear * .96
      rearFill.position.set(x / Math.max(1, Math.hypot(x, z)), 1.54, -.96)
      rearFill.intensity = side * 3.4
      return shadowChanged
    }
  }
}
