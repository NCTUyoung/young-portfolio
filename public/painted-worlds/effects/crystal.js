import * as T from '../vendor/three-gallery.js'

const prismCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.6, 4.6);
    float fold = p.x + .42 * p.y + .14 * sin(p.y * 2.8 + seconds * .14);
    float violet = exp(-.42 * pow(abs(fold + 1.10), 2.));
    float indigo = exp(-.80 * pow(abs(fold - .70), 2.));
    float seam = exp(-28. * pow(abs(fold + .22), 2.)) * .10;
    float mask = smoothstep(.0, 1.0, p.y + 2.1)
               * smoothstep(.0, 1.0, 2.1 - p.y)
               * smoothstep(.0, 1.0, 2.65 - abs(p.x));
    vec3 light = vec3(.29, .12, .48) * violet
               + vec3(.052, .20, .48) * indigo
               + vec3(.32, .28, .54) * seam;
    gl_FragColor = vec4(light * mask, .66 * mask);
  }
`

const iceCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(6.2, 4.6);
    float skew = p.x - .55 * p.y + .10 * sin(p.y * 2.3 + seconds * .11);
    float broad = exp(-.34 * pow(abs(skew + 1.22), 2.));
    float second = exp(-.72 * pow(abs(skew - 1.24), 2.));
    float facet = pow(max(0., sin(skew * 7.3)), 22.) * broad;
    float blade = exp(-19. * pow(abs(skew - .72), 2.));
    float mask = smoothstep(.0, 1.1, p.y + 2.15)
               * smoothstep(.0, 1.0, 2.05 - p.y)
               * smoothstep(.0, 1.0, 2.8 - abs(p.x));
    vec3 light = vec3(.025, .14, .23) * broad
               + vec3(.035, .17, .28) * second
               + vec3(.09, .32, .40) * (facet * .22 + blade * .32);
    gl_FragColor = vec4(light * mask, .60 * mask);
  }
`

const iceFacets = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(7.2, 5.0);
    float a = p.x + .64 * p.y + 1.52;
    float b = p.x - .73 * p.y - 1.37;
    float c = p.x + .21 * p.y - 2.25;
    float crease = exp(-85. * a * a) * smoothstep(-1.8, -.1, p.y);
    crease += exp(-110. * b * b) * smoothstep(-1.8, .5, p.y);
    crease += .50 * exp(-70. * c * c) * smoothstep(-.9, 1.5, p.y);
    float narrow = exp(-7. * a * a) * smoothstep(-1.4, .4, p.y);
    narrow += .7 * exp(-9. * b * b) * smoothstep(-1.3, .7, p.y);
    float mask = smoothstep(.0, .8, 2.35 - abs(p.y))
               * smoothstep(.0, .7, 3.35 - abs(p.x));
    vec3 color = vec3(.07, .36, .53) * crease
               + vec3(.035, .16, .24) * narrow;
    gl_FragColor = vec4(color * mask, .57 * mask);
  }
`

const goldCurtain = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(5.2, 4.3);
    float r = length(vec2(p.x * .93 + .40, p.y * 1.04 + .15));
    float halo = exp(-.52 * r * r);
    float ray = pow(max(0., sin(atan(p.y, p.x + .4) * 9. + seconds * .09)), 20.);
    float gold = halo * (.79 + .21 * ray);
    float mask = smoothstep(0., .85, 2.45 - abs(p.x))
               * smoothstep(0., .85, 1.9 - abs(p.y));
    gl_FragColor = vec4(vec3(.43, .23, .055) * gold * mask, .60 * gold * mask);
  }
`

const goldFacets = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(3.8, 3.5);
    float r = length(p);
    float angular = atan(p.y, p.x);
    float spokes = pow(max(0., sin(angular * 8. + .3)), 32.);
    float cut = pow(max(0., sin(angular * 13. - .9)), 48.);
    float ring = smoothstep(.28, .77, r) * (1. - smoothstep(1.35, 1.77, r));
    float fade = smoothstep(.04, .25, min(min(vUv.x, 1.-vUv.x),
                                          min(vUv.y, 1.-vUv.y)));
    float facets = (spokes + .37 * cut) * ring * fade;
    gl_FragColor = vec4(vec3(.59, .37, .13) * facets, .52 * facets);
  }
`

const iceFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(4.3, 3.4);
    float sword = exp(-.52 * pow(abs(p.x + .90), 2.) - 1.20 * pow(abs(p.y - .36), 2.));
    float shard = pow(max(0., sin(p.x * 12. + p.y * 7.)), 28.);
    float mask = smoothstep(0., .7, 2.0 - abs(p.x))
               * smoothstep(0., .6, 1.45 - abs(p.y));
    vec3 light = vec3(.035, .22, .31) * sword * (.65 + shard * .35);
    gl_FragColor = vec4(light * mask, .64 * sword * mask);
  }
`

// Light follows the visible object in each room. The shared effect toolkit
// batches the fine glints and disposes them together with the room.
export function crystal({ room, id, fx }) {
  if (!['diamond', 'raven', '2024-52'].includes(id)) return

  const source = (light, position, target) => {
    light.position.set(...position)
    if (target) {
      light.target.position.set(...target)
      room.add(light, light.target)
    } else room.add(light)
  }

  if (id === 'diamond') {
    // The crown and sword point already motivate the only extra light.
    source(new T.SpotLight(0xddefff, 3.8, 3.2, .48, .92),
      [-.62, 3.44, .54], [-.24, 2.88, -.36])
    source(new T.PointLight(0xb394fb, 1.55, 1.1), [-.55, .77, .45])
    fx.plane({ name: 'diamond | folded violet and indigo refraction',
      position: [-.40, 2.10, -1.78], size: [5.6, 4.4],
      fragment: prismCurtain, additive: true })
    // Three tiny facet reflections. The model already has a star field.
    fx.glow({ name: 'diamond | crown facet', position: [-1.49, 2.48, -.63],
      size: [.054, .16], color: 0xe4f1ff, opacity: .22, sharpness: 11, star: .23 })
    fx.glow({ name: 'diamond | violet facet', position: [1.30, 1.58, -.79],
      size: [.045, .11], color: 0xaaa0f5, opacity: .18, sharpness: 10, star: .14 })
    fx.glow({ name: 'diamond | sword tip', position: [-.59, .68, .42],
      size: [.10, .10], color: 0xcab8ff, opacity: .28, sharpness: 8, star: .3 })
  } else if (id === 'raven') {
    // The ice blade is the local source. Mist stays below the slate pedestal.
    source(new T.PointLight(0x6dd8f6, 1.15, 1.5), [-.51, .75, .65])
    fx.plane({ name: 'raven | ice prism curtain',
      position: [-.34, 2.05, -1.50], size: [6.1, 4.35],
      fragment: iceCurtain, additive: true })
    fx.plane({ name: 'raven | angular ice refraction',
      position: [-.34, 2.05, -1.48], size: [7.1, 4.6],
      fragment: iceFacets, additive: true })
    fx.plane({ name: 'raven | blade reflected on slate',
      position: [-.2, -.026, -.35], size: [4.3, 3.0],
      rotation: [-Math.PI / 2, 0, 0], fragment: iceFloor, additive: true })
    fx.plane({
      name: 'raven | low sword mist',
      position: [-.08, .175, -.10],
      size: [2.5, 1.62],
      rotation: [-Math.PI / 2, 0, 0],
      additive: true,
      fragment: `
        precision highp float;
        varying vec2 vUv;
        uniform float seconds;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float w = .10 * sin(p.x * 6.0 + seconds * .25)
                  + .055 * sin(p.y * 8.0 - seconds * .18);
          float r = length(vec2(p.x * .84, p.y * 1.7 + w));
          float veil = pow(max(0.0, 1.0 - r), 1.35);
          float edge = smoothstep(.12, .52, abs(p.x));
          gl_FragColor = vec4(.29, .67, .80, .36 * veil * edge);
        }
      `
    })
    fx.glow({ name: 'raven | ice on slate', position: [-.52, .25, .43],
      size: [.60, .18], color: 0x64cbe8, opacity: .24, sharpness: 6 })
    fx.glow({ name: 'raven | cold spill beside stage', position: [.90, .19, .17],
      size: [.72, .22], color: 0x82dbea, opacity: .17, sharpness: 7 })
  } else {
    // The gold heart throws warm light onto the hand. The softer cyan source
    // keeps the green eye and white sleeve legible.
    source(new T.PointLight(0xffc56d, .94, 1.32), [.78, 1.72, -.08])
    source(new T.PointLight(0x8ee5ee, .22, 1.5), [-.8, 2.02, -.33])
    fx.plane({ name: '52 | amber heart refraction behind crystal',
      position: [.53, 1.87, -1.13], size: [4.0, 3.5],
      fragment: goldCurtain, additive: true })
    fx.plane({ name: '52 | cut gold rays from the heart',
      position: [.54, 1.80, -1.11], size: [3.2, 3.0],
      fragment: goldFacets, additive: true })
    fx.glow({ name: '52 | heart refraction', position: [.94, 1.67, .13],
      size: [.12, .12], color: 0xffde94, opacity: .35, sharpness: 9, star: .25 })
    fx.glow({ name: '52 | upper facet', position: [1.16, 2.06, -.31],
      size: [.075, .075], color: 0xffd68b, opacity: .26, sharpness: 10, star: .18 })
    fx.glow({ name: '52 | low facet', position: [-.77, 1.39, .20],
      size: [.09, .09], color: 0xffe1aa, opacity: .22, sharpness: 9, star: .1 })
    fx.motes({ name: '52 | gold crystal dust', center: [.64, 1.82, -.20],
      span: [.94, .72, .50], count: 9, size: .012, color: 0xffd598,
      opacity: .32, drift: [.015, .025, .01], speed: .17, seed: 522, star: .12 })
  }
}
