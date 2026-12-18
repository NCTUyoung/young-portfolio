import { courtyard } from './pavilion-garden.js'
import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

// The pavilion is batched by material. Evaluate the skylight in world space so
// the ten walls meet without texture seams or a separate light on every wall.
const wall = `
  vec3 p = pavilionPoint;
  float sector = floor(atan(p.x,p.z) / .62831853 + .5) * .62831853;
  float x = dot(p.xz, vec2(cos(sector),-sin(sector)));
  float reveal = smoothstep(0., .74, 3.85 - abs(x));
  float cornice = 1. - smoothstep(4.4,5.67,p.y);
  float plinth = smoothstep(.06,.66,p.y);
  float ambient = (.68 + .32*reveal) * (.66 + .34*cornice) * (.63 + .37*plinth);
  float shaft = x + .52*p.y + 1.8*sin(sector*4.) + .32*sin(hallSeconds*.064);
  float screen = 1. - smoothstep(.13,.36,abs(sin(shaft*3.7)));
  float glaze = exp(-.81*shaft*shaft) + .43*exp(-.56*pow(abs(shaft-2.36),2.));
  float sun = glaze * (1. - .72*screen) * smoothstep(.04,1.,p.y);
  vec2 pool = vec2(sin(1.28*x), (p.y-3.5)*.33);
  outgoingLight *= ambient * (.53 + .44*exp(-1.62*dot(pool,pool)));
  outgoingLight += vec3(1.,.86,.66)*(.39*sun*ambient+.095*exp(-abs(p.y-5.54)*3.8));
`
const paving = `
  vec2 q = pavilionPoint.xz - vec2(0.,-.16);
  float r = length(q);
  float clearance = smoothstep(1.13,1.88,r);
  float border = smoothstep(9.8,12.45,r);
  outgoingLight *= (.70+.30*clearance) * (1.-.32*border);
  if (pavilionPoint.y < .07) {
    vec2 glass = q - vec2(1.35,-.66);
    float radius = length(glass);
    float spoke = smoothstep(.02,.14,abs(sin(atan(glass.y,glass.x)*5.)));
    float daylightPool = (1.-smoothstep(3.8,4.64,radius))*(.25+.75*spoke);
    float a = atan(q.y,q.x)*20.;
    float ribs = smoothstep(.04,.53,abs(sin(a)));
    float glare = exp(-abs(q.x+.10*q.y)*1.05) * smoothstep(3.,11.,-q.y);
    float squares = abs(sin(q.x*3.14159265/2.)) * abs(sin(q.y*3.14159265/2.));
    float joint = 1.-smoothstep(.0006,.011,squares);
    // Large stone slabs carry a fine, low-contrast mineral grain. The seams
    // follow the existing two-metre paving module at every viewing angle.
    vec2 slab = floor(q/2.);
    float fleck = fract(sin(dot(floor(q*27.),vec2(127.1,311.7)))*43758.5453);
    float mineral = sin(q.x*8.4 + sin(q.y*2.2)*1.4) * sin(q.y*5.7);
    float slabTint = fract(sin(dot(slab,vec2(39.346,11.135)))*47453.5453);
    outgoingLight *= (.47+.095*ribs-.096*joint) * (.95+.045*slabTint+.025*mineral+.018*fleck);
    float polishedEdge = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight += vec3(.22,.20,.16)*.075*polishedEdge*(1.-joint);
    vec2 sunlight = (q-vec2(1.1+.34*sin(hallSeconds*.064),-1.05+.25*cos(hallSeconds*.064)))*vec2(.88,1.);
    float sunRadius = length(sunlight);
    float skylight = 1.-smoothstep(3.55,4.54,sunRadius);
    float theta = atan(sunlight.y,sunlight.x);
    float mullion = smoothstep(.025,.105,abs(sin(10.*theta)));
    float tracery = smoothstep(.035,.13,abs(sin(3.25*sunRadius+.19*sin(10.*theta))));
    float screening = (.19+.81*mullion)*(.37+.63*tracery);
    outgoingLight *= 1.-.36*skylight*(1.-screening);
    float secondary = 1.-smoothstep(1.75,3.85,length((q-vec2(-3.4,2.65))*vec2(1.,.84)));
    float lattice = .34+.66*smoothstep(.035,.18,abs(sin(q.x*1.68+.48*q.y)));
    // Two side pools place readable tracery in the visible aisle beside the runner.
    vec2 aisle = vec2(abs(q.x)-5.05,q.y-4.65);
    float aisleRadius = length(aisle);
    float aislePool = 1.-smoothstep(2.15,3.12,aisleRadius);
    float aisleFan = smoothstep(.035,.18,abs(sin(8.*atan(aisle.y,aisle.x))));
    float aisleRing = smoothstep(.04,.19,abs(aisleRadius-1.85));
    float aisleTracery = (.21+.79*aisleFan)*(.41+.59*aisleRing);
    outgoingLight *= 1.-.43*aislePool*(1.-aisleTracery);
    float openDoor = exp(-abs(q.x-.26*q.y-2.72)*.92)*smoothstep(3.4,11.8,-q.y);
    outgoingLight += vec3(1.,.77,.48)*(.16*daylightPool + .67*screening*skylight + .31*secondary*lattice + .48*aislePool*aisleTracery + .43*openDoor + .22*glare)*clearance;
  }
`
const timber = `
  vec3 p = pavilionPoint;
  float grain = .035 * sin(128.*length(p.xz) + 3.*sin(p.y*4.));
  float pore = .018*sin(310.*length(p.xz) + sin(p.y*13.));
  float high = smoothstep(5.5,6.5,p.y);
  outgoingLight *= .54 + .19*high + grain + pore;
  outgoingLight += vec3(1.,.68,.40) * high * (.012 + .036*exp(-abs(p.y-6.1)*3.));
`

const lining = `
  vec3 p = pavilionPoint;
  float r = length(p.xz);
  float angle = atan(p.x,p.z);
  float slat = pow(abs(sin(angle*180.)), 8.);
  float joist = pow(abs(sin(angle*30.)),30.);
  float edge = exp(-abs(r-4.24)*1.55) + exp(-abs(r-11.9)*1.68);
  float shade = .32 + .14*sin(3.14*(r-4.)/8.);
  outgoingLight *= shade + .10*slat - .11*joist;
  outgoingLight += vec3(1.,.70,.46) * (.077 + .055*slat + .29*edge);
`

function daylightOn(material, fragment) {
  material.onBeforeCompile = shader => {
    shader.uniforms.hallSeconds = hallSeconds
    const varying = 'varying vec3 pavilionPoint;\n'
    shader.vertexShader = varying + shader.vertexShader.replace('#include <project_vertex>', `
      pavilionPoint = (modelMatrix * vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader = varying + 'uniform float hallSeconds;\n' + shader.fragmentShader.replace('#include <opaque_fragment>',
      fragment + '\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey = () => fragment
}

const hallSeconds = { value: 0 }
const sunbeam = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    float height = smoothstep(.02,.23,vUv.y)*(1.-smoothstep(.86,1.,vUv.y));
    float width = mix(.44,.105,vUv.y);
    float axis = abs(vUv.x-.5 + .028*sin(vUv.y*3.8));
    float soft = 1.-smoothstep(width*.35,width,axis);
    float striation = .78+.22*sin(31.*vUv.x+8.*vUv.y);
    float breath = .92+.08*sin(seconds*.28+vUv.y*2.4);
    float strength = .16*height*soft*striation*breath;
    gl_FragColor = vec4(.94,.72,.43,strength);
  }
`

export function hall({ room, primary, fx }) {
  courtyard(room)
  primary.traverse(mesh => {
    if (/HALL_\d+_Garden_/.test(mesh.name)) mesh.visible = false
    if (!mesh.isMesh) return
    for (const material of [mesh.material].flat()) {
      if (/plaster/i.test(material.name)) daylightOn(material, wall)
      if (/limestone|stone_border/i.test(material.name)) daylightOn(material, paving)
      if (/walnut/i.test(material.name)) daylightOn(material, timber)
      if (/roof_lining/i.test(material.name)) daylightOn(material, lining)
    }
  })
  const sun = new T.SpotLight(0xfff3de, 98, 16, .72, .92)
  sun.position.set(-.72, 7.65, 1.42)
  sun.target.position.set(0, .55, -.16)
  room.add(sun, sun.target)

  // The primary roof is a fine lattice. Twenty substantial radial ribs make
  // the oculus read as an engineered opening at both overview and walking scale.
  const roofRibs = scenery(room, 'Pavilion | suspended laminated oak', { roughness: .7, castShadow: true })
  const bronze = scenery(room, 'Pavilion | bronze light rails', { roughness: .38, metalness: .72 })
  const light = scenery(room, 'Pavilion | concealed warm uplight', { unlit: true })
  for (let i = 0; i < 20; i++) {
    const angle = i * Math.PI / 10
    const radial = radius => [Math.sin(angle) * radius, Math.cos(angle) * radius]
    const [innerX, innerZ] = radial(4.28)
    const [outerX, outerZ] = radial(11.28)
    roofRibs.rod([innerX, 8.12, innerZ], [outerX, 6.35, outerZ], .085, 0x624635, .095, 8)
    bronze.rod([innerX, 8.03, innerZ], [outerX, 6.26, outerZ], .012, 0xa37a4a, .014, 6)
    // A pierced leaf and two concentric beads articulate the oculus lip.
    const next = angle + Math.PI / 10
    const at = (r, a, y = 8.075) => [r * Math.sin(a), y, r * Math.cos(a)]
    bronze.rod(at(4.18, angle), at(4.18, next), .013, 0xbc9660, .013, 6)
    bronze.rod(at(4.48, angle), at(4.48, next), .009, 0x8c683f, .009, 6)
    const mid = angle + Math.PI / 20
    bronze.rod(at(4.27, mid-.085), at(4.59, mid), .012, 0xd0aa6e, .007, 6)
    bronze.rod(at(4.59, mid), at(4.27, mid+.085), .007, 0xd0aa6e, .012, 6)
  }
  // The lower ring is interrupted into ten structural bays, preserving the
  // opening and the existing garden sightlines below the roof.
  for (let i = 0; i < 10; i++) {
    const a = (i - .5) * Math.PI / 5
    const b = (i + .5) * Math.PI / 5
    for (let j = 0; j < 5; j++) {
      const t0 = a + (b - a) * j / 5
      const t1 = a + (b - a) * (j + 1) / 5
      roofRibs.rod([8.72 * Math.sin(t0), 7.03, 8.72 * Math.cos(t0)],
        [8.72 * Math.sin(t1), 7.03, 8.72 * Math.cos(t1)], .075, 0x674633, .075, 8)
    }
    // The eight picture walls each receive one recessed linear luminaire.
    // Keep the two garden openings free of fittings.
    if (i === 0 || i === 5) continue
    const angle = i * Math.PI / 5
    const x = 11.92 * Math.sin(angle), z = 11.92 * Math.cos(angle)
    const tangentX = Math.cos(angle), tangentZ = -Math.sin(angle)
    const left = [x - tangentX * 2.72, 5.63, z - tangentZ * 2.72]
    const right = [x + tangentX * 2.72, 5.63, z + tangentZ * 2.72]
    bronze.rod(left, right, .041, 0x715239, .041, 8)
    light.rod([left[0], 5.58, left[2]], [right[0], 5.58, right[2]], .012, 0xffd6a1, .012, 6)
  }
  roofRibs.finish()
  bronze.finish()
  light.finish()

  // The shafts are camera-facing air, with depth testing against the art and
  // counters. Their low opacity keeps the collection legible from every bay.
  const shafts = []
  for (const [x,z,w] of [[-2.5,-1.15,4.15],[2.25,-1.8,3.8]]) {
    shafts.push(fx.plane({ name: 'Oculus | warm suspended daylight',
      position: [x,4.12,z], size: [w,7.7], fragment: sunbeam, additive: false }))
  }
  fx.motes({ name: 'Oculus | dust in the daylight', center: [0,3.8,-1.4],
    span: [5.2,5.8,3.2], count: 58, size: .025, opacity: .27,
    color: 0xffd6a0, drift: [.07,.06,.04], speed: .12, seed: 819 })

  // A low oak dado gives each picture wall a human scale and a visible
  // material boundary without entering the artwork's hanging zone.
  const dado = scenery(room, 'Pavilion | inset oak dado', { roughness: .68 })
  const reveal = scenery(room, 'Pavilion | bronze dado reveal', { roughness: .43, metalness: .65 })
  for (let i = 0; i < 10; i++) {
    if (i === 0 || i === 5) continue
    const angle = i * Math.PI / 5
    const x = 11.91 * Math.sin(angle), z = 11.91 * Math.cos(angle)
    dado.box([x, .31, z], [6.95, .54, .042], 0x4b3427, [0, angle, 0])
    const tangentX = Math.cos(angle), tangentZ = -Math.sin(angle)
    for (let panel = -3; panel <= 3; panel++) {
      const offset = panel * .97
      dado.box([x + offset * tangentX - .042 * Math.sin(angle), .31,
        z + offset * tangentZ - .042 * Math.cos(angle)],
      [.91, .48, .045], panel % 2 ? 0x86674e : 0x806249, [0, angle, 0])
    }
    reveal.rod([x - 3.46 * tangentX, .595, z - 3.46 * tangentZ],
      [x + 3.46 * tangentX, .595, z + 3.46 * tangentZ], .012, 0xb58c57, .012, 6)
  }
  dado.finish()
  reveal.finish()

  // The view through the oculus stays above the roof even at the far perimeter.
  fx.plane({
    name: 'Morning sky above the oculus',
    position: [0, 13, 0], rotation: [Math.PI / 2, 0, 0], size: [46, 46], additive: false,
    fragment: `
      varying vec2 vUv;
      void main() {
        vec2 q = vUv-.5;
        float air = smoothstep(.05,.44,length(q));
        float cloud = .12*exp(-abs(q.x + q.y*.4 + .08*sin(q.y*31.))*16.);
        vec3 colour = mix(vec3(.63,.79,.92), vec3(.96,.94,.88), air+cloud);
        gl_FragColor = vec4(colour,1.);
      }
    `
  })
  return { animated: true, update(camera, time, reduced) {
    hallSeconds.value = reduced ? 0 : time * .001
    for (const shaft of shafts) shaft.rotation.y = Math.atan2(
      camera.position.x - shaft.position.x, camera.position.z - shaft.position.z)
    return false
  } }
}
