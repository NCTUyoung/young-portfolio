import * as T from '../vendor/three-gallery.js'

const groundLight = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float a = 0.0;
    for (int i = 0; i < 9; i++) {
      float n = float(i);
      vec2 c = vec2(sin(n * 12.73) * 0.78, cos(n * 7.91) * 0.73);
      c.x += 0.018 * sin(seconds * 0.27 + n);
      vec2 q = (p - c) / vec2(0.23 + 0.06 * sin(n * 2.2), 0.13 + 0.04 * cos(n));
      a += exp(-dot(q, q) * 2.3);
    }
    a *= 1.0 - smoothstep(0.55, 1.0, length(p));
    gl_FragColor = vec4(1.0, 0.83, 0.49, min(a * 0.14, 0.20));
  }
`

const orchardBeams = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d0 = (p.x + 0.49 - 0.26 * p.y) * 3.2;
    float d1 = (p.x - 0.22 - 0.32 * p.y) * 5.1;
    float beam = exp(-d0 * d0) * 0.46 + exp(-d1 * d1) * 0.32;
    float fade = smoothstep(-1.0, -0.35, p.y) * (1.0 - smoothstep(0.40, 1.0, p.y));
    float air = 0.94 + 0.06 * sin(seconds * 0.29);
    gl_FragColor = vec4(1.0, 0.76, 0.34, beam * fade * air * .53);
  }
`

const seaLight = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = vUv * vec2(23.0, 18.0);
    float ridge = pow(max(0.0, sin(p.y * 5.2 + sin(p.x * 0.8) * 0.8 + seconds * 0.38)), 13.0);
    float grain = sin(p.x * 17.0 + p.y * 3.0) * sin(p.x * 9.0 - p.y * 2.1);
    float pools = smoothstep(0.22, 0.90, grain) * ridge;
    float coast = smoothstep(0.0, 0.24, vUv.y) * (1.0 - smoothstep(0.71, 1.0, vUv.y));
    float edge = smoothstep(0.02, 0.23, vUv.x) * (1.0 - smoothstep(0.77, 0.98, vUv.x));
    gl_FragColor = vec4(1.0, 0.82, 0.51, pools * coast * edge * 0.54);
  }
`

const coastSky = `
  varying vec2 vUv;
  void main() {
    vec3 blue = vec3(0.54, 0.72, 0.78);
    vec3 peach = vec3(0.94, 0.74, 0.59);
    float horizon = smoothstep(0.25, 0.66, vUv.y);
    vec3 color = mix(peach, blue, horizon);
    float veil = (1.0 - smoothstep(0.73, 1.0, vUv.y)) * 0.54;
    gl_FragColor = vec4(color, veil);
  }
`

const seaTint = `
  varying vec2 vUv;
  void main() {
    vec3 aqua = vec3(0.52, 0.70, 0.73);
    vec3 pale = vec3(0.77, 0.82, 0.77);
    float depth = smoothstep(0.16, 0.83, vUv.y);
    gl_FragColor = vec4(mix(pale, aqua, depth), 0.32);
  }
`

const irisLight = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(1.0, 1.08);
    float r = length(p);
    float ring = (r - 0.35) * 38.0;
    float halo = exp(-ring * ring);
    float glint = pow(max(0.0, sin(atan(p.y, p.x) * 3.0 + seconds * 0.19)), 12.0);
    float fade = smoothstep(0.0, 0.11, p.x);
    vec3 rose = vec3(0.93, 0.47, 0.60);
    vec3 aqua = vec3(0.23, 0.72, 0.79);
    vec3 color = mix(rose, aqua, smoothstep(-0.33, 0.33, p.y));
    gl_FragColor = vec4(color, halo * (0.30 + glint * 0.13) * fade);
  }
`

export function daylight({ room, id, fx }) {
  if (id === 'orchard') {
    const morning = new T.PointLight(0xffc979, 8.5, 4.8, 2)
    morning.name = 'Citrus | morning warmth on the nearest trunk'
    morning.position.set(-1.3, 2.25, -7.15)
    room.add(morning)
    // The canopy has authored shadows already; these small patches extend them
    // onto the grass while keeping the child's face untouched.
    fx.plane({
      name: 'Citrus | shifting pools of afternoon light',
      position: [0.2, 0.018, -7.72], size: [4.8, 4.2],
      rotation: [-Math.PI / 2, 0, 0], fragment: groundLight
    })
    fx.plane({
      name: 'Citrus | morning shafts between the boughs',
      position: [-0.88, 1.82, -7.18], size: [1.55, 2.8], rotation: [0, Math.PI, 0],
      fragment: orchardBeams
    })
    fx.motes({
      name: 'Citrus | pollen in the low branches',
      center: [-0.55, 1.55, -7.45], span: [1.2, 1.5, 1.3],
      color: 0xffdb8c, count: 31, size: 0.034, opacity: 0.54,
      drift: [0.025, 0.045, 0.018], speed: 0.22, seed: 3601
    })
    fx.glow({
      name: 'Citrus | light between the trees',
      position: [-0.68, 2.05, -7.12], size: [1.0, 1.7],
      color: 0xffefb4, opacity: 0.34, sharpness: 4
    })
    fx.glow({
      name: 'Citrus | glint on the offered fruit',
      position: [0.73, 2.04, -7.98], size: [0.42, 0.42],
      color: 0xfff1af, opacity: 0.50, sharpness: 8, star: 0.35
    })
  } else if (id === 'porsche-356') {
    fx.plane({
      name: 'Coast | Mediterranean sky above the graphite shore',
      position: [0, 3.0, -33], size: [100, 15],
      fragment: coastSky, additive: false
    })
    fx.plane({
      name: 'Coast | pale turquoise water',
      position: [0, -0.217, -27], size: [115, 47],
      rotation: [-Math.PI / 2, 0, 0], fragment: seaTint, additive: false
    })
    const coastSun = new T.PointLight(0xffc78d, 11, 16, 2)
    coastSun.name = 'Coast | late sun on the 356'
    coastSun.position.set(-3.1, 4.1, 2.4)
    room.add(coastSun)
    fx.plane({
      name: 'Coast | bright seams on distant water',
      position: [0, -0.216, -10], size: [18, 12],
      rotation: [-Math.PI / 2, 0, 0], fragment: seaLight
    })
    fx.glow({
      name: 'Coast | sun dissolved in haze',
      position: [-10.5, 4.4, -26], size: [7, 3.6],
      color: 0xffd7a0, opacity: 0.38, sharpness: 3.4
    })
    fx.motes({
      name: 'Coast | salt in the backlight',
      center: [-3.7, 1.4, 0.6], span: [2.4, 2.3, 1.5],
      color: 0xffe7bc, count: 14, size: 0.018, opacity: 0.29,
      drift: [0.04, 0.015, 0.025], speed: 0.16, seed: 356
    })
  } else if (id === '2024-18-4') {
    // Keep the iris on the sculpture's right; the face sits left of x = -0.4.
    fx.plane({
      name: 'Flower | quiet iridescent rim',
      position: [0.96, 2.02, 1.32], size: [2.65, 2.65],
      fragment: irisLight, additive: false
    })
    fx.glow({
      name: 'Flower | opal on the glass',
      position: [1.03, 1.18, 0.8], size: [0.72, 0.72],
      color: 0x7cf8ff, opacity: 0.38, sharpness: 7, star: 0.32
    })
    fx.motes({
      name: 'Flower | a little pollen and light',
      center: [0.86, 2.1, 0.25], span: [1.2, 2.5, 1.1],
      color: 0xffc9da, count: 24, size: 0.03, opacity: 0.42,
      drift: [0.018, 0.031, 0.016], speed: 0.18, seed: 184
    })
  }
}
