import * as T from '../vendor/three-gallery.js'

// Each street receives lights from fixtures already present in its model.
function pool(room, position, color, intensity, distance) {
  const lamp = new T.PointLight(color, intensity, distance, 2)
  lamp.position.set(...position)
  room.add(lamp)
  return lamp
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

const stationPavement = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.4, 7.);
    float copper = exp(-1.6 * (p.x + 1.70) * (p.x + 1.70) - .27 * (p.y + .75) * (p.y + .75));
    float cold = exp(-1.2 * (p.x - 1.75) * (p.x - 1.75) - .22 * (p.y - .8) * (p.y - .8));
    float seams = .36 + .64 * pow(max(0., sin(p.y * 52. + sin(p.x * 8.) * .7)), 14.);
    float edge = smoothstep(.1, 1., 2.7 - abs(p.x)) * smoothstep(.2, 1.1, 3.5 - abs(p.y));
    vec3 tint = vec3(.54, .24, .085) * copper + vec3(.06, .19, .30) * cold;
    gl_FragColor = vec4(tint * seams * .42 * edge, .58 * edge);
  }
`

const concourseFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(6.5, 6.);
    float carmine = exp(-1.8 * (p.x + 1.65) * (p.x + 1.65) - .25 * p.y * p.y);
    float cyan = exp(-1.5 * (p.x - 1.65) * (p.x - 1.65) - .20 * p.y * p.y);
    float line = .60 + .40 * pow(max(0., sin(p.y * 31.)), 10.);
    float edge = smoothstep(.1, 1.2, 3.25 - abs(p.x)) * smoothstep(.1, 1.2, 3. - abs(p.y));
    vec3 tint = vec3(.47, .033, .055) * carmine + vec3(.015, .19, .31) * cyan;
    gl_FragColor = vec4(tint * line * .49 * edge, .48 * edge);
  }
`

function ground(fx, name, position, size, fragment) {
  fx.plane({ name, position, size, rotation: [-Math.PI / 2, 0, 0], fragment, additive: true })
}

export function city({ room, id, fx, key, fill, hemi }) {
  if (id === 'solitude') {
    // The existing sodium-white street globes graze the wet road while a soft
    // light under the shelter leaves the seated figure's eyes legible.
    key.intensity *= .78
    fill.intensity *= .78
    hemi.intensity *= .82
    pool(room, [-1.72, 3.02, -2.05], 0xc7dbe5, 9.0, 6.1)
    pool(room, [1.38, 2.85, -3.72], 0xd6e4e8, 6.0, 5.4)
    pool(room, [-0.40, 2.09, 1.36], 0xe8edf0, 3.0, 3.15)
    // The poured sidewalk is 14 cm above the road mesh.
    ground(fx, 'Rain | broken pavement reflections', [0, .147, -1.10], [7, 7], wetStreet)
    ground(fx, 'Rain | streetlight ribbons on road', [2.27, .0025, -2.1], [3.8, 9], roadReflections)
    fx.plane({ name: 'Rain | falling at the shelter', position: [.17, 1.65, 2.1], size: [4.4, 3.1], fragment: fallingRain })
    fx.plane({ name: 'Rain | falling behind the shelter', position: [.35, 2.05, -.56], size: [5.5, 4.1], fragment: fallingRain })
    fx.motes({ name: 'Rain | sparse near-lens glints', center: [0, 1.7, 1.1], span: [5.1, 2.7, 3.8], color: 0xbcd5dd, count: 22, size: .015, opacity: .30, drift: [0, -.65, .04], speed: .45, seed: 8701 })
    return
  }

  if (id === '2024-23') {
    // Warm transom and windows on the left, cool carriage glazing on the right.
    key.intensity *= .87
    pool(room, [-2.45, 2.35, -1.95], 0xffce94, 7.2, 5.4)
    pool(room, [-.83, 2.20, -1.03], 0xffecd7, 2.65, 2.2)
    pool(room, [2.2, 2.04, -3.1], 0x93b9cc, 4.1, 4.2)
    ground(fx, 'Platform | window light on wet setts', [-.15, .016, -1.60], [5.4, 7], stationPavement)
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
    ground(fx, 'Concourse | stained light from twin columns', [0, .020, .35], [6.5, 6], concourseFloor)
    fx.glow({ name: 'Concourse | red light through glass', position: [-1.42, 2.27, 2.02], size: [2.8, 4.0], color: 0xee5c66, opacity: .19, sharpness: 2.9 })
    fx.glow({ name: 'Concourse | blue light through glass', position: [1.46, 2.25, 1.80], size: [2.8, 4.0], color: 0x70c8f5, opacity: .18, sharpness: 2.9 })
    fx.glow({ name: 'Concourse | warm distant passage', position: [0, 2.24, -6.5], size: [1.45, 2.25], color: 0xffbb87, opacity: .14, sharpness: 4 })
  }
}
