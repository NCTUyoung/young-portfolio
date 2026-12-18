import * as T from '../vendor/three-gallery.js'
import { canopy, windfalls } from './orchard-canopy.js'
import { meadow } from './orchard-meadow.js'

const rays = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = vUv * 2. - 1.;
    float x = (p.x - .54*p.y) / (1. - .23*p.y);
    float streak = .42*exp(-9.*x*x) + .46*exp(-240.*pow(abs(x+.18),2.))
      + .22*exp(-830.*pow(abs(x+.31),2.)) + .36*exp(-150.*pow(abs(x-.1),2.));
    float fade = (1.-smoothstep(.4,1.,abs(p.y))) * (1.-smoothstep(.7,1.,abs(p.x)));
    gl_FragColor = vec4(1.,.77,.32,streak*fade*(.46+.025*sin(seconds*.37)));
  }
`

// Project broken sunlight onto the actual rolling ground. The coordinates
// follow the hillside while the high-frequency patches drift in the breeze.
function sunflecks(material, seconds) {
  material.onBeforeCompile = shader => {
    shader.uniforms.seconds = seconds
    shader.uniforms.fallen = { value: windfalls.map(p => new T.Vector2(...p)) }
    shader.vertexShader = 'varying vec3 field;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      field = (modelMatrix * vec4(position,1.)).xyz;
    `)
    shader.fragmentShader = `
      varying vec3 field;
      uniform float seconds;
      uniform vec2 fallen[${windfalls.length}];
      float seed(vec2 p) {
        vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973));
        a += dot(a, a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float stipple(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = smoothstep(0.,1.,fract(p));
        return mix(mix(seed(cell),seed(cell+vec2(1,0)),f.x),
          mix(seed(cell+vec2(0,1)),seed(cell+vec2(1)),f.x),f.y);
      }
      ${shader.fragmentShader}
    `.replace('#include <opaque_fragment>', `
      vec2 p = field.xz+vec2(-.15,7.7);
      float bank = smoothstep(.18,1.6,abs(p.x+.45*sin(p.y*1.65)));
      vec2 q = (p+vec2(-.52,.3)*field.y)*vec2(7.5,11.);
      q.x += q.y*.43+.16*sin(seconds*.61+q.y*.53);
      float wash = stipple(q*.23);
      float light = smoothstep(.55,.78,.49*wash+.36*stipple(q)+.15*stipple(q*3.6));
      float path = (1.-bank)*(.28+.34*wash);
      outgoingLight *= mix(vec3(1.11,.98,.77),vec3(.62,.79,.82),bank);
      outgoingLight += vec3(.14,.066,.018)*path + vec3(.215,.135,.031)*light;
      float shadow = 0.;
      for (int i=0; i<${windfalls.length}; i++) {
        vec2 r = (field.xz - fallen[i] - vec2(.019,-.007))*vec2(9.5,12.);
        shadow += .72*exp(-dot(r,r)*1.25);
      }
      vec2 body = (p - vec2(.17,.04))*vec2(1.73,4.2);
      shadow += .32*exp(-dot(body,body));
      outgoingLight *= (1.-min(.78,shadow));
      #include <opaque_fragment>
    `)
  }
  material.customProgramCacheKey = () => 'citrus-meadow'
}

function harvestCrate(room, heightAt) {
  const x = 1.83, z = -7.02, y = heightAt(x,z)
  if (!Number.isFinite(y)) return
  const wood = new T.MeshStandardMaterial({color:0x725234,roughness:.94,metalness:0})
  const citrus = new T.MeshStandardMaterial({color:0xe9a829,roughness:.46,metalness:0})
  const rail = (sx,sy,sz,px,py,pz) => {
    const mesh = new T.Mesh(new T.BoxGeometry(sx,sy,sz),wood)
    mesh.name = 'Citrus | slatted harvest crate'
    mesh.position.set(x+px,y+py,z+pz)
    mesh.raycast = () => {}
    room.add(mesh)
  }
  rail(.83,.06,.53,0,.045,0)
  for (const side of [-1,1]) {
    for (const level of [.10,.21]) {
      rail(.83,.052,.045,0,level,side*.28)
      rail(.045,.052,.53,side*.43,level,0)
    }
  }
  for (const [dx,dz,r] of [[-.23,-.11,.12],[.04,-.08,.13],[.24,.06,.11],[-.14,.12,.115]]) {
    const fruit = new T.Mesh(new T.SphereGeometry(r,10,8),citrus)
    fruit.name = 'Citrus | harvested mandarin'
    fruit.position.set(x+dx,y+.25,z+dz)
    fruit.raycast = () => {}
    room.add(fruit)
  }
}

export function orchard({ room, primary, fx }) {
  primary.traverse(node => {
    if (!node.isMesh) return
    const m = node.material
    // The old billboard glints and detached peel details overlap the new fruit.
    if (/long afternoon|waxen fruit highlights|backlit narrow leaflets/i.test(m.name)) node.visible = false
    if (/meadow in broken light/i.test(m.name)) sunflecks(m, fx.seconds)
    if (/citron green/i.test(m.name)) m.color.setHex(0xdbe7be)
    if (/picking peel|upper peel/i.test(m.name)) {
      m.emissiveIntensity = .42
      m.color.setHex(0xffbc52)
      m.roughness = .73
    }
  })
  const ground = meadow(room, fx.seconds)
  if (ground) {
    canopy(room, fx.seconds, ground)
    harvestCrate(room, ground)
  }

  const morning = new T.PointLight(0xffc979, 8.5, 4.8, 2)
  morning.name = 'Citrus | morning warmth on the nearest trunk'
  morning.position.set(-1.3, 2.25, -7.15)
  room.add(morning)
  fx.plane({
    name: 'Citrus | sunshafts between boughs',
    position: [-1.05, 1.52, -4.78], size: [2.79, 3.45], rotation: [0, Math.PI, 0],
    fragment: rays
  })
  fx.glow({
    name: 'Citrus | light between the trees',
    position: [-1.74, 2.51, -4.75], size: [2.9, 2.8],
    color: 0xffefb4, opacity: .41, sharpness: 4
  })
  fx.glow({
    name: 'Citrus | glint on the offered fruit',
    position: [-.108, 1.692, -7.853], size: [.075, .075],
    color: 0xffefb4, opacity: .13, sharpness: 12, star: .11
  })
  fx.motes({
    name: 'Citrus | pollen under the canopy',
    center: [-.33, 1.28, -7.15], span: [3.9, 2.67, 3.15],
    color: 0xffe09d, count: 96, size: .041, opacity: .63,
    drift: [.072, .081, .039], speed: .32, seed: 3601
  })
}
