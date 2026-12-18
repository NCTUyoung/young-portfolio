import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

// Each street receives lights from fixtures already present in its model.
function pool(room, position, color, intensity, distance) {
  const lamp = new T.PointLight(color, intensity, distance, 2)
  lamp.position.set(...position)
  room.add(lamp)
  return lamp
}

// Architectural additions use actual depth and rough materials. Keep their
// silhouettes outside the authored portrait views.
function block(room, name, position, size, color, roughness = .8, metalness = 0) {
  const material = new T.MeshStandardMaterial({ name, color, roughness, metalness })
  const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
  mesh.name = name
  mesh.position.set(...position)
  mesh.receiveShadow = true
  mesh.castShadow = size[1] > .08
  room.add(mesh)
  return mesh
}

export function platform({ room, primary, key, fill }) {
  // The original view is a close portrait over the station parapet. The
  // architecture lies behind the train and to either side of the portrait.
  key.intensity *= .88
  fill.intensity *= .94
  const steel = 0x50606b
  const warm = 0xd8c7ac
  for (const x of [-3.8, -2.8, 2.8, 3.8]) {
    block(room, 'Station | cast iron canopy post', [x, 1.65, -4.9], [.12, 3.3, .14], steel, .5, .45)
    block(room, 'Station | post foot', [x, .10, -4.9], [.35, .20, .37], 0x62615b, .93)
  }
  for (const z of [-4.85, -6.35, -7.85]) {
    block(room, 'Station | canopy cross beam', [0, 3.32, z], [8.2, .14, .19], steel, .52, .42)
    block(room, 'Station | warm soffit', [0, 3.21, z - .55], [8.2, .04, .94], warm, .87)
  }
  const iron = scenery(room, 'Station | riveted cast iron roof trusses', { roughness: .47, metalness: .55 })
  const glass = scenery(room, 'Station | smoked roof glazing', { roughness: .28, metalness: .09, doubleSide: true })
  for (const z of [-4.85, -6.35, -7.85]) {
    for (let i = -4; i < 4; i++) {
      const x = i + .5
      iron.rod([i, 2.88, z], [i + 1, 3.28, z], .022, 0x52616a, .022, 6)
      iron.rod([i + 1, 2.88, z], [i, 3.28, z], .017, 0x6a7478, .017, 6)
      iron.box([x, 3.30, z], [.055, .045, .22], 0x414f58)
    }
    for (const x of [-3, -1, 1, 3]) glass.box([x, 3.245, z - .54], [1.84, .015, .88], 0x82959d)
  }
  iron.finish(); glass.finish()
  const station = scenery(room, 'Station | limestone plinths and enamel platform 2 sign', { roughness: .77 })
  // A numbered enamel plate is readable at station scale; no dummy timetable.
  station.box([-3.18, 2.81, -4.69], [.68, .57, .045], 0x243d4b)
  for (const x of [-3.53, -2.83]) station.box([x, 2.81, -4.65], [.025, .62, .055], 0xb4aa91)
  for (const y of [2.50, 3.12]) station.box([-3.18, y, -4.65], [.72, .024, .055], 0xb4aa91)
  // The numeral is made from a continuous painted stroke, not placeholder text.
  const digit = [[-3.34, 2.98], [-3.24, 3.03], [-3.10, 3.03], [-3.01, 2.96], [-3.01, 2.88], [-3.11, 2.80], [-3.34, 2.64], [-3.00, 2.64]]
  for (let i = 0; i < digit.length - 1; i++) {
    station.rod([digit[i][0], digit[i][1], -4.615], [digit[i + 1][0], digit[i + 1][1], -4.615], .013, 0xe8e0cc, .013, 6)
  }
  for (const x of [-3.75, -2.85, 2.85, 3.75]) {
    station.box([x, .35, -4.72], [.08, .48, .12], 0xb1afa3)
    station.box([x, .62, -4.72], [.18, .055, .17], 0x85847f)
  }
  station.finish()
  const hardware = scenery(room, 'Station | weathered rivets and overhead cable', { roughness: .43, metalness: .62 })
  for (const x of [-3.8, -2.8, 2.8, 3.8]) {
    // Gusset plates, bolted knees and downspouts belong to the old canopy.
    hardware.box([x, 3.08, -4.73], [.26, .31, .055], 0x43525b)
    hardware.rod([x, 3.13, -4.70], [x + (x < 0 ? .39 : -.39), 3.32, -4.70], .025, 0x53616a, .025, 8)
    for (const y of [2.99, 3.16]) for (const dx of [-.085, .085]) {
      hardware.ellipsoid([x + dx, y, -4.688], [.013, .013, .007], 0xadb3ad, [0, 0, 0], 8)
    }
    hardware.rod([x + .06, 2.95, -4.76], [x + .06, 2.28, -4.76], .014, 0x465861, .014, 8)
  }
  for (const [a, b] of [[-3.55, -1.7], [1.65, 3.55]]) {
    const span = b - a
    for (let i = 0; i < 8; i++) {
      const x1 = a + span * i / 8, x2 = a + span * (i + 1) / 8
      const sag = x => .11 * (1 - Math.pow(2 * (x - a) / span - 1, 2))
      hardware.rod([x1, 3.02 - sag(x1), -4.62], [x2, 3.02 - sag(x2), -4.62], .008, 0x303b42, .008, 6)
    }
  }
  hardware.finish()
  const lamps = scenery(room, 'Station | enamel pendant lamps and roof fasteners', { roughness: .48, metalness: .35 })
  for (const x of [-2.28, -.83, 1.18, 2.48]) {
    lamps.rod([x, 3.26, -5.10], [x, 2.95, -5.10], .012, 0x4c565c, .012, 8)
    lamps.ellipsoid([x, 2.94, -5.10], [.22, .065, .22], 0x455762, [0, 0, 0], 12)
    lamps.ellipsoid([x, 2.905, -5.10], [.125, .023, .125], 0xc9c4af, [0, 0, 0], 12)
  }
  for (const z of [-4.85, -6.35, -7.85]) for (const x of [-3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5]) {
    lamps.ellipsoid([x, 3.32, z + .105], [.012, .012, .009], 0xb3bab7, [0, 0, 0], 8)
    lamps.box([x, 3.19, z - .11], [.018, .20, .025], 0x73848b)
  }
  lamps.finish()
  const clerestory = scenery(room, 'Station | bronze clerestory glazing and limestone piers', { roughness: .42, metalness: .27 })
  for (let i = 0; i < 9; i++) {
    const x = -3.68 + i * .92
    clerestory.box([x, 2.70, -4.96], [.78, .77, .035], i % 3 === 0 ? 0x829095 : 0x657782)
    clerestory.box([x, 3.08, -4.90], [.84, .045, .10], 0x414d54)
    clerestory.box([x, 2.31, -4.90], [.84, .065, .12], 0x969a98)
    for (const dx of [-.40, .40]) clerestory.box([x + dx, 2.70, -4.90], [.042, .78, .10], 0x485b64)
    clerestory.box([x, 2.70, -4.89], [.78, .018, .11], 0xb2aaa0)
    if (i === 1 || i === 4 || i === 7) {
      // Narrow, uneven reflections sit on individual panes, never a glowing wall.
      clerestory.box([x - .24, 2.79, -4.873], [.012, .29, .014], 0xc3c5bc, [0, 0, -.13])
      clerestory.box([x + .16, 2.60, -4.872], [.008, .16, .014], 0x9aabae, [0, 0, -.13])
    }
  }
  clerestory.finish()
  // The lateral camera otherwise looks past the carriage into empty sky.
  // A long station shed closes that view while leaving the portrait axis open.
  const shed = scenery(room, 'Station | blue-gray brick side shed', { roughness: .9 })
  shed.box([6.15, 2.18, -3.0], [.28, 4.35, 12.0], 0x697c86)
  shed.box([5.99, .43, -3.0], [.17, .86, 12.1], 0x818c8e)
  shed.box([5.98, 3.90, -3.0], [.20, .14, 12.15], 0x515f69)
  for (let z = -7.9; z <= 1.9; z += 1.65) {
    shed.box([5.973, 2.64, z], [.045, 1.73, 1.17], 0x344c59)
    shed.box([5.944, 2.63, z], [.012, 1.55, 1.00], 0x617f8b)
    shed.box([5.920, 2.63, z], [.012, .025, 1.13], 0xa2a8a6)
    shed.box([5.919, 2.63, z], [.012, 1.75, .035], 0x9ca7a9)
    shed.box([5.94, 1.71, z], [.25, .10, 1.27], 0xabb1aa)
    shed.box([5.94, 3.55, z], [.26, .13, 1.32], 0x94a2a4)
  }
  for (let z = -8.7; z <= 2.7; z += 1.65) {
    shed.box([5.91, 2.45, z], [.16, 3.13, .14], 0x9fa9aa)
    shed.box([5.90, .55, z], [.28, .24, .32], 0x7a8588)
  }
  for (const y of [.73, 1.07, 1.41]) {
    shed.box([5.985, y, -3.0], [.027, .014, 11.82], 0x465963)
    for (let z = -8.6 + (y === 1.07 ? .34 : 0); z < 2.7; z += .68) {
      shed.box([5.98, y + .17, z], [.028, .32, .012], 0x50626c)
    }
  }
  shed.box([5.91, 1.66, -3.0], [.15, .085, 12.1], 0xa1aaa8)
  shed.finish()
  // The opposite orbit needs a matching city edge. Keep it beyond the
  // portrait parapet and use softer stone, lit upper panes and ironwork so
  // the side view reads as a station building, not a flat sky backdrop.
  const west = scenery(room, 'Station | misted west limestone station wing', { roughness: .88 })
  const westGlass = scenery(room, 'Station | reflected glass and quiet window lamps', { roughness: .28, metalness: .08 })
  const westIron = scenery(room, 'Station | west wing iron frames and overhead wires', { roughness: .49, metalness: .46 })
  west.box([-6.25, 2.32, -2.85], [.44, 4.64, 12.3], 0x8b9aa0)
  west.box([-5.97, .48, -2.85], [.20, .96, 12.4], 0x9ca5a3)
  west.box([-5.95, 4.43, -2.85], [.25, .15, 12.5], 0x687982)
  west.box([-5.93, 3.58, -2.85], [.16, .10, 12.4], 0x617681)
  for (let z = -8.15; z <= 2.5; z += 1.55) {
    west.box([-5.94, 2.32, z], [.16, 4.18, .17], 0x637782)
    west.box([-5.91, .38, z], [.28, .29, .34], 0xa1a5a0)
    west.box([-5.90, 3.43, z], [.29, .17, .35], 0xb6b7ac)
    for (const y of [1.38, 2.74]) {
      west.box([-5.995, y, z + .77], [.05, 1.04, 1.25], 0x566c79)
      westGlass.box([-5.956, y, z + .77], [.013, .86, 1.10], y > 2 ? 0x78909b : 0x5b7582)
      westIron.box([-5.946, y, z + .77], [.021, .035, 1.15], 0xa6b1af)
      westIron.box([-5.943, y, z + .77], [.023, .93, .025], 0x70828c)
      west.box([-5.91, y - .57, z + .77], [.19, .07, 1.32], 0xa7ada9)
    }
    if (Math.round((z + 8.15) / 1.55) % 3 === 0) {
      westGlass.box([-5.936, 2.80, z + .54], [.008, .34, .045], 0xd2c4aa)
      westGlass.box([-5.937, 1.31, z + .99], [.008, .20, .028], 0xb6c3c1)
    }
  }
  for (const y of [.94, 3.52]) west.box([-5.925, y, -2.85], [.075, .043, 12.4], 0x8a999c)
  for (const z of [-4.85, -6.35, -7.85]) {
    westIron.rod([-5.94, 3.47, z], [-3.75, 3.25, z], .025, 0x65727b, .025, 8)
  }
  west.finish(); westGlass.finish(); westIron.finish()
  // Platform edge, paving joints and rail ties add real scale to the train.
  block(room, 'Station | tactile sandstone platform edge', [0, .09, -3.88], [9, .18, .22], 0xb5aa92, .95)
  const sleepers = scenery(room, 'Station | rail sleepers', { roughness: 1 })
  for (let z = -4.15; z > -10; z -= .48) sleepers.box([0, -.07, z], [8.8, .08, .12], 0x6c6761)
  sleepers.finish()
  for (const x of [-2.8, -1.5, 1.8, 3.1]) {
    block(room, 'Station | distant town silhouette', [x, 1.0, -11.6], [.95, 2.1 + (x % 2) * .4, .65], 0x86929b, .99)
  }
  // Refine the long bare counter without changing the character's hands.
  block(room, 'Station | counter front brass line', [0, .87, .31], [3.15, .018, .025], 0x8e7d65, .43, .58)
  block(room, 'Station | honed stone counter lip', [0, .965, .30], [3.18, .038, .11], 0xb2afa7, .84)
  block(room, 'Station | brushed silver reflection at counter rail', [0, 1.004, .274], [4.94, .006, .013], 0xa6b3ba, .25, .38)
  const fascia = scenery(room, 'Station | brushed bronze and weathered blue fascia', { roughness: .56, metalness: .31 })
  fascia.box([0, .62, .168], [4.96, .026, .018], 0x697d8b)
  fascia.box([0, .59, .179], [4.96, .009, .012], 0xa3aaa6)
  fascia.box([0, .19, .170], [4.96, .015, .016], 0x344857)
  for (let x = -2.2; x < 2.5; x += .48) fascia.box([x, .42, .171], [.006, .26, .01], 0x547081)
  fascia.finish()
  primary.traverse(node => {
    if (!node.isMesh) return
    if (node.name === 'counter' || node.name === 'station parapet' || node.name === 'counter rail') {
      for (const material of [node.material].flat()) {
        material.roughness = node.name === 'counter rail' ? .38 : .78
      }
    }
  })
  pool(room, [2.8, 2.9, -5.15], 0xffe1aa, 3.2, 5.5)
}

const wetStreet = `
  varying vec2 vUv;
  uniform float seconds;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(71.12, 113.47))) * 43758.5453); }
  void main() {
    vec2 p = (vUv - .5) * vec2(7., 7.);
    float streak = pow(max(0., sin(p.y * 61. + .6 * sin(p.x * 13.))), 24.);
    float breakUp = hash(floor(p * vec2(2., 8.))) * .65 + .35;
    float lampA = exp(-1.8 * (p.x + 1.78) * (p.x + 1.78) - .16 * (p.y + 1.4) * (p.y + 1.4));
    float lampB = exp(-1.7 * (p.x - 1.23) * (p.x - 1.23) - .13 * (p.y + 2.0) * (p.y + 2.0));
    float shimmer = .88 + .12 * sin(seconds * 1.7 + p.y * 13.);
    float edge = smoothstep(.5, 1.6, 3.5 - abs(p.x)) * smoothstep(.25, 1.8, 3.5 - abs(p.y));
    vec3 silver = vec3(.32, .48, .60) * lampA + vec3(.48, .56, .60) * lampB;
    gl_FragColor = vec4(silver * (streak * breakUp * .36 + .055) * shimmer * edge, .49 * edge);
  }
`

const roadReflections = `
  varying vec2 vUv;
  uniform float seconds;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.31, 85.97))) * 43758.5453); }
  void main() {
    vec2 p = (vUv - .5) * vec2(3.8, 9.);
    float lampA = exp(-.80 * (p.x + .87) * (p.x + .87) - .12 * (p.y + 1.0) * (p.y + 1.0));
    float lampB = exp(-.99 * (p.x - .77) * (p.x - .77) - .17 * (p.y - 2.4) * (p.y - 2.4));
    float ribbon = pow(max(0., sin(p.y * 40. + sin(p.x * 9.) * 1.3)), 18.);
    float scatter = .4 + .6 * hash(floor(p * vec2(3., 11.)));
    float shimmer = .87 + .13 * sin(seconds * 2. + p.y * 7.);
    float edge = smoothstep(.02, .6, 1.9 - abs(p.x)) * smoothstep(.1, 1., 4.5 - abs(p.y));
    vec3 hue = vec3(.38, .56, .68) * lampA + vec3(.39, .48, .55) * lampB;
    gl_FragColor = vec4(hue * (.12 + .90 * ribbon * scatter) * shimmer * edge, .72 * edge);
  }
`

const fallingRain = `
  varying vec2 vUv;
  uniform float seconds;
  float hash(float n) { return fract(sin(n * 78.233) * 43758.5453); }
  void main() {
    vec2 p = vUv * vec2(90., 15.);
    float lane = floor(p.x);
    float speed = seconds * (4.4 + 2.2 * hash(lane));
    float fall = fract(p.y + speed + hash(lane * 3.1));
    float x = abs(fract(p.x + .10 * fall) - .5);
    float line = exp(-240. * x * x);
    float dash = smoothstep(.68, .75, fall) * (1. - smoothstep(.92, .99, fall));
    float density = step(.67, hash(lane * 5.83));
    float brightness = (.35 + .65 * hash(lane * 8.11));
    float edge = smoothstep(.02, .11, vUv.x) * smoothstep(.02, .11, 1. - vUv.x);
    gl_FragColor = vec4(vec3(.47, .61, .69) * line * dash * density * brightness * .30 * edge, .30);
  }
`

// Fine droplets belong to the shelter glass. The model's large faceted
// droplets look like fist-sized discs when viewed from behind the canopy.
const shelterDroplets = `
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    vec2 grid = vUv * vec2(84., 58.);
    vec2 cell = floor(grid);
    vec2 p = fract(grid) - vec2(.5, .5);
    vec2 center = vec2(hash(cell), hash(cell + 19.7)) * .52 - .26;
    float r = length((p - center) * vec2(1., 1.45));
    float chosen = step(.70, hash(cell + 41.3));
    float rim = exp(-210. * (r - .13) * (r - .13));
    float core = exp(-125. * r * r);
    float edge = smoothstep(.01, .09, vUv.x) * smoothstep(.01, .09, 1. - vUv.x);
    float mark = (rim * .20 + core * .055) * chosen * edge;
    gl_FragColor = vec4(vec3(.74, .86, .91) * mark, mark);
  }
`

const stationPavement = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.4, 7.);
    float copper = exp(-1.6 * (p.x + 1.70) * (p.x + 1.70) - .27 * (p.y + .75) * (p.y + .75));
    float cold = exp(-1.2 * (p.x - 1.75) * (p.x - 1.75) - .22 * (p.y - .8) * (p.y - .8));
    float seams = .36 + .64 * pow(max(0., sin(p.y * 52. + sin(p.x * 8.) * .7)), 14.);
    float edge = smoothstep(.1, 1., 2.7 - abs(p.x)) * smoothstep(.2, 1.1, 3.5 - abs(p.y));
    vec3 tint = vec3(.54, .24, .085) * copper + vec3(.06, .19, .30) * cold;
    gl_FragColor = vec4(tint * seams * .80 * edge, .72 * edge);
  }
`

const concourseFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(6.5, 6.);
    float carmine = exp(-1.8 * (p.x + 1.65) * (p.x + 1.65) - .25 * p.y * p.y);
    float cyan = exp(-1.5 * (p.x - 1.65) * (p.x - 1.65) - .20 * p.y * p.y);
    vec2 tiles = fract(vUv * vec2(18., 14.));
    float grout = smoothstep(.018, .10, min(min(tiles.x, 1. - tiles.x), min(tiles.y, 1. - tiles.y)));
    float lead = .64 + .36 * pow(max(0., sin(p.y * 31.)), 10.);
    float line = grout * lead;
    float edge = smoothstep(.1, 1.2, 3.25 - abs(p.x)) * smoothstep(.1, 1.2, 3. - abs(p.y));
    vec3 tint = vec3(.65, .055, .085) * carmine + vec3(.025, .28, .42) * cyan;
    gl_FragColor = vec4(tint * line * 1.08 * edge, .70 * edge);
  }
`

function ground(fx, name, position, size, fragment) {
  fx.plane({ name, position, size, rotation: [-Math.PI / 2, 0, 0], fragment, additive: true })
}

const dampSole = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * 2.;
    float toe = 1. - smoothstep(.72, 1., length((p - vec2(0., .35)) * vec2(1., 1.15)));
    float heel = 1. - smoothstep(.72, 1., length((p + vec2(0., .48)) * vec2(1.25, 1.)));
    float edge = max(toe, heel);
    gl_FragColor = vec4(.14, .19, .22, edge * .24);
  }
`

function dampFootprint(fx, x, z, angle) {
  fx.plane({ name: 'Platform | one damp boot print',
    position: [x, .021, z], size: [.19, .42],
    rotation: [-Math.PI / 2, 0, angle], fragment: dampSole, additive: false })
}

export function city({ room, id, fx, key, fill, hemi, primary, artwork }) {
  if (id === 'solitude') {
    // The existing sodium-white street globes graze the wet road while a soft
    // light under the shelter leaves the seated figure's eyes legible.
    key.intensity *= .78
    fill.intensity *= .78
    hemi.intensity *= .82
    pool(room, [-1.72, 3.02, -2.05], 0xc7dbe5, 9.0, 6.1)
    pool(room, [1.38, 2.85, -3.72], 0xd6e4e8, 6.0, 5.4)
    pool(room, [-0.40, 2.09, 1.36], 0xe8edf0, 3.0, 3.15)
    // Projecting bays and mullions catch narrow edge highlights on the far
    // side of the road. Their depth survives the view behind the shelter.
    for (const x of [-4.6, -3.48, 3.7, 4.7]) {
      block(room, 'Rain street | recessed storefront jamb', [x, 1.35, -5.62], [.13, 2.7, .30], 0x53616a, .9)
      block(room, 'Rain street | stone sill', [x, .40, -5.25], [.86, .11, .32], 0x667680, .98)
      block(room, 'Rain street | low transom', [x, 2.65, -5.42], [.83, .10, .30], 0x72828a, .81)
    }
    for (const z of [-3.2, -4.25, -5.3]) {
      block(room, 'Rain street | curb relief', [3.08, .09, z], [.2, .15, .82], 0x5a6870, .96)
    }
    const masonry = scenery(room, 'Rain street | limestone shopfront and stone relief', { roughness: .87 })
    const bronze = scenery(room, 'Rain street | bronze mullions and shop fittings', { roughness: .37, metalness: .65 })
    const windows = scenery(room, 'Rain street | blue reflective shop glazing', { roughness: .19, metalness: .24 })
    const nearGlass = scenery(room, 'Rain street | weathered apartment glazing', { roughness: .48, metalness: .04 })
    const reflectedGlass = scenery(room, 'Rain street | rain-dark shop glass and restrained window reflections', { roughness: .25, metalness: .15 })
    for (const side of [-1, 1]) {
      const x = side * 4.05
      for (const z of [-1.95, -3.50, -5.05]) {
        masonry.box([x, .13, z], [.34, .26, 1.42], 0x71828a)
        masonry.box([x, 2.66, z], [.32, .20, 1.42], 0x788995)
        masonry.box([x - side * .19, 1.47, z], [.035, 2.18, 1.20], 0x263d4a)
        windows.box([x - side * .214, 1.45, z], [.013, 1.90, 1.06], 0x355460)
        // Deep panes stay dark in the monochrome scene; tiny reflected slivers
        // suggest interior light without becoming flat illuminated boards.
        reflectedGlass.box([x - side * .246, 1.21, z + .15], [.008, 1.18, .76], 0x344a50)
        reflectedGlass.box([x - side * .254, 1.40, z - .12], [.009, .67, .055], 0x9ba8a8)
        reflectedGlass.box([x - side * .254, 1.21, z + .39], [.009, .36, .023], 0x8b9899)
        for (const dz of [-.55, 0, .55]) bronze.box([x - side * .235, 1.47, z + dz], [.025, 2.0, .036], 0x788788)
        bronze.box([x - side * .235, 2.02, z], [.027, .029, 1.20], 0xa1a49b)
        masonry.box([x - side * .32, .35, z], [.13, .10, 1.28], 0x86969b)
        masonry.box([x - side * .12, 3.03, z], [.83, .055, 1.35], 0x485963)
      }
    }
    // A second row of glazing on the distant building breaks up the white
    // window-card rhythm visible down the street.
    for (const z of [-1.6, -3.05, -4.5]) {
      nearGlass.box([-4.12, 3.36, z], [.018, .64, .82], 0x506977)
      bronze.box([-4.14, 3.36, z], [.025, .025, .84], 0x89989d)
      bronze.box([-4.14, 3.36, z], [.024, .66, .025], 0x7c898e)
    }
    // The near left side of the shelter previously faced an unbroken black
    // slab. Its inset bays, stone base and drip cap now give that edge scale.
    masonry.box([-3.57, 1.48, .62], [.31, 2.96, 2.55], 0x53616a)
    masonry.box([-3.37, .18, .62], [.12, .35, 2.57], 0x7b8589)
    masonry.box([-3.37, 2.83, .62], [.25, .11, 2.67], 0x758187)
    for (const z of [-.58, .63, 1.84]) {
      masonry.box([-3.34, 1.49, z], [.12, 2.53, .15], 0x89969a)
      masonry.box([-3.30, .43, z], [.16, .08, .22], 0xadb5b3)
    }
    for (const z of [.02, 1.23]) {
      nearGlass.box([-3.395, 1.57, z], [.015, 1.95, .84], 0x65777f)
      nearGlass.box([-3.404, 1.79, z - .19], [.009, 1.08, .045], 0xa6b2b2)
      nearGlass.box([-3.405, 1.31, z + .24], [.009, .42, .018], 0x8d9b9d)
      bronze.box([-3.407, 1.82, z], [.016, .026, .92], 0x65777b)
      bronze.box([-3.408, 1.54, z], [.015, 2.02, .025], 0x78888d)
      masonry.box([-3.31, .51, z], [.18, .08, .93], 0x9da7a7)
    }
    // Exterior masonry has reveals and a cap; the close wall is no longer a
    // single uninterrupted slab when the camera turns toward the shelter.
    for (const y of [.54, 1.05, 1.56, 2.07, 2.58]) {
      masonry.box([-3.383, y, .62], [.026, .015, 2.48], 0x8a989c)
      masonry.box([-3.37, y + .245, -.30], [.023, .47, .013], 0x34444b)
      masonry.box([-3.37, y + .245, 1.04], [.023, .47, .013], 0x34444b)
    }
    masonry.box([-3.34, 2.96, .62], [.20, .075, 2.72], 0x9ba5a6)
    bronze.box([-3.258, 2.91, .62], [.025, .10, 2.75], 0x59676a)
    for (const z of [-1.95, -3.50, -5.05]) {
      // A recessed shop has transom, shelving and slivers of interior light,
      // seen through dark panes instead of a featureless illuminated sheet.
      for (const side of [-1, 1]) {
        const x = side * 4.05 - side * .27
        bronze.box([x, .68, z], [.018, .025, .96], 0xa5aaa4)
        bronze.box([x, 1.55, z], [.018, .021, .96], 0x7f8c8d)
        for (const dz of [-.32, .10, .34]) {
          reflectedGlass.box([x - side * .015, .91, z + dz], [.009, .25, .11], 0x61777c)
        }
      }
    }
    masonry.finish(); bronze.finish(); windows.finish(); reflectedGlass.finish(); nearGlass.finish()
    // The authored street ends at the edge of the turning camera. Extend its
    // side blocks into the same mist, with real corners, recessed panes and a
    // continuous curb rather than exposing the sky-coloured world boundary.
    const outskirts = scenery(room, 'Rain street | misty corner buildings and limestone paving', { roughness: .91 })
    const outskirtsGlass = scenery(room, 'Rain street | distant glazed windows', { roughness: .34, metalness: .08 })
    const outskirtsMetal = scenery(room, 'Rain street | zinc shop cornices and drainpipes', { roughness: .52, metalness: .38 })
    for (const side of [-1, 1]) {
      const x = side * 7.24
      const front = x - side * .26
      // Staggered masses keep the turn dimensional and soften into the fog.
      for (const [z, depth, height, tone] of [[-3.25, 5.5, 5.7, 0x465862], [2.0, 5.0, 4.65, 0x52636b]]) {
        outskirts.box([x, height / 2, z], [.52, height, depth], tone)
        outskirts.box([front, .38, z], [.16, .76, depth + .04], 0x66767b)
        outskirts.box([front, height - .18, z], [.22, .12, depth + .08], 0x78868a)
        outskirtsMetal.box([front - side * .05, height - .32, z], [.06, .03, depth + .10], 0x9aa6a7)
        for (let wz = z - depth / 2 + .76; wz < z + depth / 2; wz += 1.36) {
          for (const y of [1.62, 3.37]) {
            if (y > height - .72) continue
            outskirts.box([front - side * .018, y, wz], [.045, 1.10, .78], 0x293b46)
            outskirtsGlass.box([front - side * .048, y, wz], [.014, .95, .66], (Math.round(wz * 10) % 3 === 0) ? 0x7c8e95 : 0x425965)
            outskirtsMetal.box([front - side * .059, y, wz], [.018, .025, .76], 0x8a979a)
            outskirts.box([front - side * .05, y - .59, wz], [.13, .07, .91], 0x899699)
          }
        }
      }
      const cornerZ = 4.72
      outskirts.box([side * 6.03, 1.98, cornerZ], [2.12, 3.96, .43], 0x3e515c)
      outskirts.box([side * 6.03, .32, cornerZ - .25], [2.22, .64, .16], 0x6b7d83)
      outskirtsMetal.box([side * 6.03, 3.91, cornerZ - .25], [2.25, .08, .18], 0x819197)
      for (const dx of [-.64, .64]) {
        outskirtsGlass.box([side * 6.03 + dx, 2.20, cornerZ - .24], [.67, 1.78, .015], 0x405966)
        outskirtsMetal.box([side * 6.03 + dx, 2.20, cornerZ - .258], [.035, 1.82, .023], 0x8c9b9c)
        outskirtsMetal.box([side * 6.03 + dx, 2.20, cornerZ - .258], [.68, .025, .023], 0x8c9b9c)
      }
      outskirts.box([side * 6.64, .09, .75], [.33, .18, 10.3], 0x77878b)
      outskirtsMetal.rod([side * 7.02, 4.62, 1.6], [side * 7.02, .62, 1.6], .027, 0x809096, .027, 8)
    }
    outskirts.finish(); outskirtsGlass.finish(); outskirtsMetal.finish()
    room.traverse(object => {
      if (object.userData.name === 'pinned silver droplets / droplets') object.visible = false
    })
    fx.plane({ name: 'Rain | fine drops on rear glazing', position: [0, 1.84, -.708],
      size: [2.91, 2.30], fragment: shelterDroplets, additive: false })
    // The poured sidewalk is 14 cm above the road mesh.
    ground(fx, 'Rain | broken pavement reflections', [0, .147, -1.10], [7, 7], wetStreet)
    ground(fx, 'Rain | streetlight ribbons on road', [2.27, .0025, -2.1], [3.8, 9], roadReflections)
    fx.plane({ name: 'Rain | falling at the shelter', position: [.17, 1.65, 2.1], size: [4.4, 3.1], fragment: fallingRain })
    fx.plane({ name: 'Rain | falling behind the shelter', position: [.35, 2.05, -.56], size: [5.5, 4.1], fragment: fallingRain })
    // A few nearer streaks put the rain on the shelter glass, behind the face.
    fx.plane({ name: 'Rain | shelter pane in foreground', position: [1.21, 1.82, .88],
      size: [1.05, 2.15], rotation: [0, -.32, 0], fragment: fallingRain })
    fx.motes({ name: 'Rain | sparse near-lens glints', center: [0, 1.7, 1.1], span: [5.1, 2.7, 3.8], color: 0xbcd5dd, count: 12, size: .009, opacity: .20, drift: [0, -.65, .04], speed: .45, seed: 8701 })
    return
  }

  if (id === '2024-23') {
    // Warm transom and windows on the left, cool carriage glazing on the right.
    key.intensity *= .87
    pool(room, [-2.45, 2.35, -1.95], 0xffce94, 8.4, 5.4)
    pool(room, [-.83, 2.20, -1.03], 0xffecd7, 2.65, 2.2)
    pool(room, [2.2, 2.04, -3.1], 0x93b9cc, 4.1, 4.2)
    primary.traverse(node => {
      if (!node.isMesh) return
      for (const material of [node.material].flat()) {
        if (/Damp blue-gray paving/.test(material.name)) material.roughness = .34
      }
      if (node.name === 'Cross street closing wall') {
        node.material = node.material.clone()
        node.material.color.setHex(0x47535a)
        node.material.roughness = .88
        node.material.emissive.setHex(0x10171b)
        node.material.emissiveIntensity = .3
      }
    })
    for (const z of [-3.5, -5.9, -8.3]) {
      block(room, 'Snow platform | canopy lintel', [-1.45, 3.42, z], [2.1, .12, .23], 0x56616a, .57, .3)
      block(room, 'Snow platform | carved plinth', [-2.0, .38, z], [.36, .76, .36], 0xaaa49b, .93)
    }
    const stone = scenery(room, 'Snow street | limestone courses and carved shop doorway', { roughness: .86 })
    const sash = scenery(room, 'Snow street | bronze joinery and narrow glazing', { roughness: .43, metalness: .45 })
    const glass = scenery(room, 'Snow street | night-dark reflected storefront glass', { roughness: .25, metalness: .12 })
    // The authored black closing wall stays in place. Relieve its actual front
    // face, just beyond the steps, rather than adding a detached facade behind it.
    stone.box([3.12, 3.73, -9.78], [5.36, 1.37, .035], 0x66747a)
    stone.box([.88, 1.84, -9.78], [.91, 3.70, .035], 0x69767b)
    stone.box([4.41, .31, -9.77], [2.65, .62, .045], 0x657177)
    stone.box([4.42, 2.84, -9.78], [2.68, .27, .048], 0x788285)
    for (const y of [3.15, 3.70, 4.14]) stone.box([3.12, y, -9.742], [5.36, .013, .023], 0x3e4c53)
    for (const x of [1.17, 2.43, 3.68, 4.96]) stone.box([x, 3.73, -9.74], [.018, 1.34, .025], 0x3f4c52)
    for (const x of [.46, 1.37, 2.91, 3.56, 4.72, 5.78]) {
      stone.box([x, 1.74, -9.84], [.14, 3.47, .18], x === 1.37 || x === 2.91 ? 0x657078 : 0x4c5960)
      stone.box([x, .30, -9.75], [.24, .28, .28], 0x777d7d)
      stone.box([x, 3.43, -9.75], [.23, .17, .28], 0x788184)
    }
    for (const y of [.55, 2.84, 3.54]) stone.box([3.11, y, -9.84], [5.48, .075, .16], y === 3.54 ? 0x7c8484 : 0x505d61)
    stone.box([2.14, 2.74, -9.72], [1.67, .17, .26], 0x84908f)
    stone.box([2.14, .14, -9.73], [1.54, .10, .28], 0x8c8a80)
    stone.box([2.14, .48, -9.72], [1.32, .72, .055], 0x3f4a4e)
    // Recess and keystone make the terminating building read as an older
    // station entrance rather than a dark cube with two glowing rectangles.
    stone.box([2.14, 2.82, -9.65], [1.76, .07, .28], 0xb1aaa0)
    stone.box([2.14, 3.05, -9.67], [.24, .27, .19], 0x9f9d95)
    for (const x of [1.22, 3.06]) {
      stone.box([x, 1.68, -9.64], [.12, 2.24, .24], 0x969c99)
      stone.box([x, 2.77, -9.62], [.21, .16, .30], 0xb0ada5)
    }
    for (const x of [3.98, 5.25]) {
      stone.box([x, 2.76, -9.63], [1.04, .12, .25], 0x9ea5a3)
      stone.box([x, .57, -9.62], [1.06, .11, .25], 0x949b98)
      sash.box([x, 2.37, -9.695], [.94, .025, .025], 0x697879)
    }
    for (const x of [1.81, 2.47]) {
      glass.box([x, 1.69, -9.708], [.54, 1.62, .016], 0x4a5a5e)
      glass.box([x - .14, 1.82, -9.698], [.025, .91, .017], 0x929895)
      sash.box([x, 2.51, -9.687], [.58, .034, .05], 0x857765)
    }
    sash.box([2.14, 1.31, -9.687], [.034, 2.38, .075], 0x675b50)
    sash.box([2.63, 1.17, -9.661], [.02, .17, .06], 0xb1a184)
    for (const x of [3.98, 5.25]) {
      glass.box([x, 1.71, -9.775], [.88, 1.70, .016], 0x354953)
      for (const dx of [-.45, .45]) sash.box([x + dx, 1.71, -9.738], [.048, 1.85, .08], 0x485056)
      sash.box([x, 1.78, -9.731], [.93, .038, .09], 0x8a7868)
      sash.box([x, 2.64, -9.733], [1.01, .058, .11], 0x667174)
      glass.box([x - .20, 2.01, -9.762], [.045, .89, .019], 0x919c9d)
      stone.box([x, .68, -9.72], [1.04, .10, .24], 0x7d8483)
    }
    stone.finish(); sash.finish(); glass.finish()
    const shopShade = scenery(room, 'Snow street | alternating bronze shop awnings', { roughness: .55, metalness: .22 })
    for (const z of [2.72, 1.19, -.83, -2.36]) {
      shopShade.box([1.83, 2.81, z], [.34, .07, .49], 0x554f4c)
      shopShade.box([1.65, 2.74, z], [.035, .10, .49], 0x97755d)
      shopShade.box([1.77, 2.56, z], [.02, .018, .40], 0xd8b497)
    }
    shopShade.finish()
    block(room, 'Snow platform | tactile curb', [1.08, .046, -5.65], [.16, .092, 6.2], 0xb4a99a, .95)
    ground(fx, 'Platform | window light on wet setts', [-.15, .016, -1.60], [5.4, 7], stationPavement)
    // The marks lead away from the figure and do not cross the raised hand.
    dampFootprint(fx, .50, -1.31, -.17)
    dampFootprint(fx, .78, -1.76, .11)
    dampFootprint(fx, 1.06, -2.19, -.14)
    fx.glow({ name: 'Platform | distant lantern', position: [-.54, 2.33, -6.1], size: [.44, .44], color: 0xffdda8, opacity: .18, sharpness: 7 })
    return
  }

  if (id === '2024-28') {
    // The concourse already has two luminous columns and coloured glass. Local
    // lamps make their colours land on coats, tile and the canopy lattice.
    key.intensity *= .87
    pool(room, [-1.48, 2.10, 1.42], 0xf26677, 7.4, 4.3)
    pool(room, [1.45, 2.15, .70], 0x71c9f8, 7.8, 4.6)
    pool(room, [0, 4.7, -2.0], 0xffdfc9, 2.3, 7.6)
    // Deep side bays establish a readable scale beyond the two glass towers.
    for (const x of [-4.28, 4.28]) {
      for (const z of [-2.4, -.7, 1.0]) {
        block(room, 'Concourse | enamel side pier', [x, 1.9, z], [.17, 3.8, .20], 0x303448, .45, .23)
        block(room, 'Concourse | bronze pier shoe', [x, .12, z], [.31, .24, .34], 0x8e725d, .48, .55)
      }
      block(room, 'Concourse | layered cornice', [x, 3.88, -.7], [.42, .11, 5.8], 0x7a5865, .49, .38)
    }
    const frames = scenery(room, 'Concourse | bronze illuminated display frames', { roughness: .38, metalness: .62 })
    const panels = scenery(room, 'Concourse | marble and enamel wall panels', { roughness: .51, metalness: .04 })
    const mural = artwork.mosaic && new T.MeshStandardMaterial({
      map: artwork.mosaic, roughness: .38, metalness: .08, color: 0xcfc2ad
    })
    if (mural) mural.map.anisotropy = 8
    for (const side of [-1, 1]) {
      const x = side * 4.12
      for (const z of [-2.4, -.7, 1.0]) {
        panels.box([x - side * .08, 2.07, z], [.035, 2.56, .98], 0x514555)
        panels.box([x - side * .109, 2.08, z], [.012, 2.34, .78], side < 0 ? 0x462a38 : 0x283042)
        for (const dz of [-.44, .44]) frames.box([x - side * .12, 2.07, z + dz], [.028, 2.56, .028], 0xc69c74)
        for (const y of [.78, 3.35]) frames.box([x - side * .12, y, z], [.028, .025, .91], 0xc69c74)
        if (mural && z !== -.7) {
          const panel = new T.Mesh(new T.PlaneGeometry(.805, 2.41), mural)
          panel.position.set(x - side * .125, 2.07, z)
          panel.rotation.y = -side * Math.PI / 2
          room.add(panel)
        }
      }
    }
    frames.finish()
    panels.finish()
    // The original outer wall has empty, flat display slabs. Give the public
    // side aisle the same finished exhibition language as the inner bays.
    if (mural) {
      const outer = scenery(room, 'Concourse | marble outer-gallery display reveals', { roughness: .55, metalness: .24 })
      for (const side of [-1, 1]) for (const z of [3.8]) {
        const x = side * 7.02
        outer.box([x - side * .08, 2.0, z], [.11, 2.65, 1.34], 0x323847)
        for (const dz of [-.69, .69]) outer.box([x - side * .16, 2.0, z + dz], [.05, 2.77, .045], 0xa68a72)
        for (const y of [.60, 3.40]) outer.box([x - side * .16, y, z], [.05, .045, 1.43], 0xa68a72)
        const canvas = new T.Mesh(new T.PlaneGeometry(1.31, 2.69), mural)
        canvas.position.set(x - side * .19, 2.0, z)
        canvas.rotation.y = -side * Math.PI / 2
        room.add(canvas)
      }
      outer.finish()
    }
    ground(fx, 'Concourse | stained light from twin columns', [0, .020, .35], [6.5, 6], concourseFloor)
    fx.glow({ name: 'Concourse | red glass on near terrazzo', position: [-1.63, .034, 1.30],
      size: [1.18, .23], color: 0xff8080, opacity: .17, sharpness: 8 })
    fx.glow({ name: 'Concourse | blue glass on near terrazzo', position: [1.62, .034, 1.11],
      size: [1.12, .23], color: 0x83dbff, opacity: .19, sharpness: 8 })
    fx.glow({ name: 'Concourse | red light through glass', position: [-1.42, 2.27, 2.02], size: [2.8, 4.0], color: 0xee5c66, opacity: .19, sharpness: 2.9 })
    fx.glow({ name: 'Concourse | blue light through glass', position: [1.46, 2.25, 1.80], size: [2.8, 4.0], color: 0x70c8f5, opacity: .18, sharpness: 2.9 })
    fx.glow({ name: 'Concourse | warm distant passage', position: [0, 2.24, -6.5], size: [1.45, 2.25], color: 0xffbb87, opacity: .14, sharpness: 4 })
  }
}
