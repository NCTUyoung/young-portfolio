import * as T from '../vendor/three-gallery.js'

// Keep each kind of surface in one indexed mesh. The gallery's minimal Three
// build exposes the buffer attribute constructor through its primitive geometry.
function batch(room, seconds, name, shade, sway = '') {
  const positions = [], normals = [], coords = [], indices = [], pivots = []
  function vertex(p, n, u, v, pivot) {
    pivots.push(pivot.x, pivot.y, pivot.z)
    positions.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    coords.push(u, v)
    return coords.length / 2 - 1
  }
  function quad(a, b, c, d, first = false, last = false) {
    // Tips and poles collapse one edge to a single point.
    if (!first) indices.push(a, b, c)
    if (!last) indices.push(b, d, c)
  }
  function finish() {
    const geometry = new T.PlaneGeometry()
    const Attribute = geometry.attributes.position.constructor
    geometry.setAttribute('position', new Attribute(positions, 3))
    geometry.setAttribute('normal', new Attribute(normals, 3))
    geometry.setAttribute('uv', new Attribute(coords, 2))
    geometry.setAttribute('pivot', new Attribute(pivots, 3))
    geometry.setIndex(indices)
    const material = new T.MeshBasicMaterial({ side: 2, toneMapped: false })
    material.name = name
    material.onBeforeCompile = shader => {
      shader.uniforms.seconds = seconds
      shader.vertexShader = `
        uniform float seconds;
        attribute vec3 pivot;
        varying vec3 point, tilt;
        varying vec2 st;
        void main() {
          point = position;
          tilt = normal;
          st = uv;
          ${sway}
          // Keep complete leaves and fruit together through a close orbit.
          // Taper the whole sprig about its attachment as it approaches the lens.
          vec3 axis = vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z);
          vec3 delta = cameraPosition - pivot;
          float inFront = smoothstep(.55,.87,dot(axis,pivot-vec3(.10,1.16,-7.72)));
          float open = smoothstep(.30,.73,length(cross(axis,delta)));
          float scale = smoothstep(.47,1.06,length(delta)) * mix(1.,open,inFront);
          point = mix(pivot,point,scale);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(point,1.);
        }
      `
      shader.fragmentShader = `
        varying vec3 point, tilt;
        varying vec2 st;
        void main() {
          vec3 toEye = cameraPosition - point;
          float d = length(toEye);
          vec3 light = normalize(vec3(-.46,.82,.28));
          vec3 n = normalize(tilt);
          vec3 eye = toEye/d;
          ${shade}
          float haze = .60*smoothstep(2.7,11.5,d) + .295*smoothstep(9.,17.,d);
          vec3 mist = mix(vec3(.66,.75,.63),vec3(1.,.927,.735),smoothstep(.15,3.7,point.y));
          gl_FragColor = vec4(mix(color,mist,haze),1.);
        }
      `
    }
    material.customProgramCacheKey = () => name
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.raycast = () => {}
    room.add(mesh)
  }
  return { vertex, quad, finish }
}

const foliage = `
  vec2 p = vec2(abs(st.x),st.y);
  float spine = 1.-smoothstep(.0,.055,p.x);
  float vein = abs(fract(p.y*7.-p.x*1.8+p.x*p.x*.62)-.5);
  float detail = 1.-smoothstep(.015,.1,fwidth(p.y));
  float rib = (spine*.22 + .09*(1.-smoothstep(.0,.10,vein))*(1.-p.x))*detail;
  float fold = .82+.14*st.x+.12*spine;
  float mottling = sin(32.*point.x-13.*point.y)*sin(17.*point.z+21.*point.y);
  float wash = .5+.5*sin(7.*point.x+5.*point.z+1.7*sin(point.y*8.));
  float sun = clamp(length(tilt)-1.+.24*(wash-.5)+.054*mottling,.0,1.);
  vec3 shadow = mix(vec3(.045,.122,.113),vec3(.15,.32,.181),p.y);
  vec3 lime = mix(vec3(.27,.47,.128),vec3(1.,.898,.31),p.y);
  vec3 color = mix(shadow,lime,sun*sun) * fold * (.88+.19*wash+.05*mottling);
  color += (rib+.07*pow(p.x,4.))*vec3(1.,.91,.4);
  float shine = pow(abs(dot(n,normalize(light+eye))),16.);
  color += (.032+.17*shine+.077*pow(p.x,6.)*sun)*vec3(1.,.95,.75);
`
const breeze = `
  float wind = sin(.93*seconds+position.x*2.2+position.z) + .45*sin(1.67*seconds+position.z*4.);
  point.x += .018*wind*uv.y*uv.y;
  point.y += .009*wind*uv.y;
`
const fruit = `
  float t = clamp(.45 + dot(n,light)*.57 + n.y*.18,.0,1.);
  vec3 color = mix(vec3(.46,.165,.035), vec3(.99,.455,.026), smoothstep(.0,.64,t));
  color = mix(color,vec3(1.,.79,.165), smoothstep(.56,1.,t));
  color *= .79 + st.x*.28;
  float grain = fract(sin(dot(floor(point*525.),vec3(23.91,17.37,9.35)))*3241.);
  float gloss = pow(max(.0,dot(n,normalize(eye+light))),32.);
  color += (.17*gloss+.23*pow(gloss,7.)+.036*(grain-.5))*vec3(1.,.94,.74);
  color *= 1.-.29*smoothstep(.78,1.,n.y);
  color += .14*vec3(1.,.52,.08)*pow(1.-abs(dot(n,eye)),2.);
  color *= .62+.38*smoothstep(-.94,-.26,n.y);
`
const wood = `
  float highlight = .5+.5*dot(n,light);
  vec3 color = mix(vec3(.125,.132,.076),vec3(.48,.39,.195),highlight);
  color *= .92+.06*sin(st.x*39.+st.y*2.)+.06*sin(st.x*60.-st.y*4.);
  color *= .91+.13*sin(7.*point.y-3.*point.z+sin(point.x*11.));
  color += vec3(.29,.19,.02)*pow(clamp(dot(n,light),0.,1.),3.);
`

export const windfalls = [[1.17, -7.35], [1.35, -7.29], [-1.04, -6.66], [-1.79, -6.03], [2.12, -5.27], [-1.98, -10.12]]
const up = new T.Vector3(0, 1, 0)
function radial(angle, r, h) {
  return new T.Vector3(r * Math.cos(angle), h, r * Math.sin(angle))
}

export function canopy(room, seconds, ground) {
  const leaves = batch(room, seconds, 'Citrus | sunlit leaves', foliage, breeze)
  const oranges = batch(room, seconds, 'Citrus | mandarins', fruit)
  const flowers = batch(room, seconds, 'Citrus | orange blossom', `
    vec3 color = mix(vec3(.91,.53,.12),vec3(1.,.97,.80),smoothstep(.06,.55,st.y));
    color *= .90+.09*st.y-.09*abs(st.x);
  `)
  const twigs = batch(room, seconds, 'Citrus | fruiting wood', wood)
  let seed = 27987
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const tau = Math.PI * 2

  // Convex, folded lamina with a raised spine and a lightly curled tip.
  function leaf(base, angle, size, lift, sun, far, pivot = base) {
    const stem = radial(angle, size, lift * size)
    const side = radial(angle + Math.PI / 2, size * .232, (random() - .5) * size * .38)
    const normal = new T.Vector3().crossVectors(side, stem).normalize().multiplyScalar(1 + sun)
    const steps = far ? 3 : 5
    const cols = far ? 2 : 3
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const width = Math.sin(Math.PI * t) ** .78 * (.84 + .20 * t)
      const ridge = base.clone().addScaledVector(stem, t).addScaledVector(up, size * ((.12 + .13 * lift) * width - .075 * t * t))
      for (let j = 0; j < cols; j++) {
        const u = 2 * j / (cols - 1) - 1
        const p = ridge.clone().addScaledVector(side, u * width)
        p.y -= .06 * size * Math.abs(u) * width
        const k = leaves.vertex(p, normal, u, t, pivot)
        if (i && j) leaves.quad(k - cols - 1, k - cols, k - 1, k, i === 1, i === steps)
      }
    }
  }

  function stick(a, b, r1, r2, pivot = a) {
    const axis = b.clone().sub(a).normalize()
    const x = new T.Vector3(-axis.z, 0, axis.x)
    if (x.lengthSq() < .0001) x.set(1, 0, 0)
    x.normalize()
    const y = new T.Vector3().crossVectors(axis, x)
    const sides = r1 > .045 ? 8 : 4
    const rings = r1 > .045 ? 5 : 1
    const curl = Math.cos(a.x * 5 + a.z) * r1 * .64
    const start = a.clone().addScaledVector(axis, -r1 * .53)
    const end = b.clone().addScaledVector(axis, r2 * .52)
    for (let j = 0; j <= rings; j++) {
      const v = j / rings
      const center = start.clone().lerp(end, v).addScaledVector(x, curl * Math.sin(Math.PI * v))
      for (let i = 0; i <= sides; i++) {
        const t = i / sides
        const phi = t * tau + v * .35
        const n = x.clone().multiplyScalar(Math.cos(phi)).addScaledVector(y, Math.sin(phi))
        const width = (r1 + (r2 - r1) * v) * (1 + .093 * Math.sin(3 * phi + 3 * v))
        const k = twigs.vertex(center.clone().addScaledVector(n, width), n, t, v, pivot)
        if (i && j) twigs.quad(k - sides - 2, k - sides - 1, k - 1, k)
      }
    }
  }

  function blossom(center, r, angle) {
    const face = radial(angle, .86, .5)
    const across = radial(angle + Math.PI / 2, 1, 0)
    const upright = new T.Vector3().crossVectors(across, face)
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5 + angle
      const direction = across.clone().multiplyScalar(Math.cos(a)).addScaledVector(upright, Math.sin(a))
      const side = new T.Vector3().crossVectors(face, direction)
      for (let j = 0; j <= 4; j++) {
        const t = j * .25
        const p = center.clone().addScaledVector(direction, r * t).addScaledVector(face, r * (.15 * t + .18 * t * t))
        const w = r * Math.sin(Math.PI * t) ** .58 * (.18 + .25 * t)
        const k = flowers.vertex(p.clone().addScaledVector(side, -w), face, -1, t, center)
        flowers.vertex(p.clone().addScaledVector(side, w), face, 1, t, center)
        if (j) flowers.quad(k - 2, k - 1, k, k + 1, j === 1, j === 4)
      }
    }
  }

  function mandarin(center, r, far, pivot = center) {
    const rows = far ? 5 : 9, cols = far ? 8 : 14
    const hue = random()
    for (let j = 0; j <= rows; j++) {
      const phi = (j / rows - .5) * Math.PI
      for (let i = 0; i <= cols; i++) {
        const n = radial(tau * i / cols, Math.cos(phi), Math.sin(phi))
        const p = center.clone().addScaledVector(n, r)
        p.y -= r * (n.y * .13 + .06 * n.y ** 11)
        const k = oranges.vertex(p, n, hue, j / rows, pivot)
        if (i && j) oranges.quad(k - cols - 2, k - cols - 1, k - 1, k, j === 1, j === rows)
      }
    }
  }

  const bunches = []
  function spray(base, size, count, far, ripe) {
    const start = random() * tau
    const illumination = .24 + .42 * random() + .20 * Math.sin(base.x * 4. + base.y * 7. + base.z * 3.)
    for (let i = 0; i < count; i++) {
      const lift = random() * 1.52 - .78
      const sun = T.MathUtils.clamp(illumination + .38 * lift + .29 * random(), .04, 1)
      leaf(base, start + i * 2.4, size * (.64 + .56 * random()), lift, sun, far)
    }
    if (!ripe) return
    const r = size * (.182 + .124 * random())
    const center = base.clone().add(radial(start, r * .42, -r * 1.71))
    // Spread crowded pairs along the stem. Leave a clear arc between fruit.
    if (!far) {
      for (const other of bunches) {
        if (other.center.distanceTo(center) < other.r + r + .042) center.y -= r * 1.58
      }
      bunches.push({ center, r })
    }
    stick(base, center, .008, .005)
    mandarin(center, r, far, base)
    if (!far) {
      const cap = center.clone().addScaledVector(up, .83 * r)
      for (let i = 0; i < 4; i++) leaf(cap, start + i * 1.57, .45 * r, -.18, .41, false, base)
      if (base.y - center.y > r * 2) {
        const node = base.clone().lerp(center, .52)
        const saved = seed
        leaf(node, start + .3, r * 1.56, .13, .68, false, base)
        leaf(node, start + 3.8, r * 1.25, -.12, .39, false, base)
        seed = saved
      }
    }
  }

  // Grow clusters from the existing leaf-bearing branches, including the back
  // of the clearing. Spatial sampling keeps the density independent of topology.
  const occupied = new Set()
  room.traverse(node => {
    if (!node.isMesh || !/citron green/.test(node.material.name)) return
    const positions = node.geometry.attributes.position
    const p = new T.Vector3()
    for (let i = 0; i < positions.count; i += 11) {
      p.fromBufferAttribute(positions, i).applyMatrix4(node.matrixWorld)
      if (p.y < 1.31 || Math.hypot(p.x, p.z + 7.7) < 1.08) continue
      const far = Math.hypot(p.x, p.z + 7.7) > 4.8
      const step = far ? .49 : .34
      const cell = Math.round(p.x / step) + 100 * Math.round(p.y / step) + 10000 * Math.round(p.z / step)
      if (occupied.has(cell)) continue
      occupied.add(cell)
      spray(p, far ? .38 : .277, far ? 8 : 10, far, random() < .14)
    }
  })

  // Overhanging limbs on either side frame a sunlit gap over the picking hand.
  const tips = []
  function limb(points) {
    const knots = points.map(p => new T.Vector3(...p))
    tips.push(knots.at(-1))
    for (let i = 1; i < knots.length; i++) {
      const a = knots[i - 1], b = knots[i], thickness = .056 * (1 - i / knots.length)
      stick(a, b, thickness + .017, thickness)
      for (let j = 0; j < 6; j++) {
        const start = a.clone().lerp(b, j / 5)
        const end = start.clone().add(radial(j * 2.4, .16 + random() * .23, random() * .42 - .16))
        stick(start, end, .014, .005, end)
        spray(end, .27 + random() * .12, 12, false, j === 1 || j === 4)
        if (j === 3 || j === 5) {
          const tip = end.clone().add(new T.Vector3(.06 * Math.sin(i * 9 + j), -.087, -.19))
          stick(end, tip, .005, .003, tip)
          blossom(tip, .054, -1.7 + .63 * Math.sin(i * 6 + j))
          blossom(tip.clone().add(radial(.4, .046, .062)), .037, -1.35)
        }
      }
    }
  }
  limb([[2.63, 1.15, -4.3], [2.47, 1.81, -5.49], [1.91, 2.08, -6.76], [1.37, 2.04, -7.51], [.72, 2.075, -7.85]])
  limb([[-3.03, 1.12, -6.02], [-2.52, 1.59, -6.51], [-2.05, 1.91, -7.26], [-1.57, 1.86, -7.87], [-1.22, 1.84, -7.79]])
  limb([[3.69, .982, -5.129], [3.68, 1.88, -6.31], [3.36, 2.38, -7.07], [2.7, 2.34, -7.73]])
  limb([[-2.52, 1.59, -6.51], [-2.20, 1.91, -7.43], [-1.89, 1.95, -7.77], [-1.42, 1.77, -8.11]])

  function plant(angle, radius) {
    const root = radial(angle, radius, 0)
    // The bank behind the viewer ends sooner than the valley in front.
    if (root.z < 0) root.z *= .61
    root.z -= 7.7
    const y = ground(root.x, root.z)
    if (!Number.isFinite(y)) return null
    root.y = y - .18
    return root
  }

  // A second rank of trees breaks up the flat horizon seen under the crowns.
  for (let i = 0; i < 18; i++) {
    const angle = (i + random() * .52) * tau / 18
    const root = plant(angle, 7.3 + random() * 3.6)
    if (!root) continue
    const trunk = root.clone().add(radial(angle + 1, .21, .53 + random() * .24))
    const fork = trunk.clone().add(radial(angle + 3, .31, .36 + random() * .61))
    stick(root, trunk, .23, .145)
    stick(trunk, fork, .155, .111)
    for (let j = 0; j < 6; j++) {
      const a = angle + tau * j / 6 + random() * .5
      const elbow = fork.clone().add(radial(a, .39 + random() * .38, .14 + random() * .48))
      const crown = elbow.clone().add(radial(a + random() * .73, .45 + random() * .35, .12 + random() * .72))
      stick(fork, elbow, .096, .068)
      stick(elbow, crown, .071, .026)
      for (let k = 0; k < 6; k++) {
        const tip = crown.clone().add(radial(k, random() * .61, random() * .53 - .23))
        stick(crown, tip, .024, .009)
        spray(tip, .61, 10, true, k === 0)
      }
    }
  }
  // Thin outer branches trace the receding treeline behind the first row.
  for (let i = 0; i < 23; i++) {
    const theta = tau * (i + .25) / 23
    const start = plant(theta, 12 + Math.sin(4 * theta))
    if (!start) continue
    const fork = start.clone().add(radial(theta + 1, .64, 1.05 + random() * .85))
    stick(start, fork, .174, .095)
    for (let j = 0; j < 4; j++) {
      const tip = fork.clone().add(radial(j * 1.64, 1.12, .32 + random() * .83))
      stick(fork, tip, .062, .023)
      spray(tip, .94, 10, true, false)
    }
  }
  // Fold the last leaf spray over the tapered tip of each bough.
  for (const tip of tips) spray(tip, .23, 9, false, false)
  for (const [x, z] of windfalls) {
    const r = .071 + .021 * random()
    const height = ground(x, z)
    if (!Number.isFinite(height)) continue
    const p = new T.Vector3(x, height + .68 * r, z)
    mandarin(p, r, false)
    leaf(p.clone().addScaledVector(up, .78 * r), random() * tau, .125, -.28, .58, false)
  }
  // Low growth around the tree bases and on the far bank.
  for (const [x, z, r] of [[2.69, -4.31, 1.2], [-3, -6, 1.33], [3.8, -5.2, .92], [1.48, -7.17, .42],
    [-1.51, -6.28, .6], [1.6, -9.44, .68], [-2.41, -10.4, 1.07], [.84, -12.44, 1.12], [3.4, -11.7, 1.32],
    [-4.4, -8.5, 1.6], [-2.4, -3.46, .78], [4.75, -3.74, 1.29]]) {
    for (let i = 0; i < 26; i++) {
      const t = random(), a = random() * tau
      const p = radial(a, r * t, 0)
      p.x += x
      p.z += z
      p.y = ground(p.x, p.z)
      if (!Number.isFinite(p.y)) continue
      const size = (.11 + random() * .13) * Math.min(1, r + .55)
      p.y += size * (1. - t) * .7
      stick(p.clone().addScaledVector(up, -size), p, .008, .004)
      spray(p, size, 8, false, false)
    }
  }
  flowers.finish()
  leaves.finish()
  oranges.finish()
  twigs.finish()
}
