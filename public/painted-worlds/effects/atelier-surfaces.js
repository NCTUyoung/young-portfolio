import * as T from '../vendor/three-gallery.js'

// One restrained pool of reflected light per miniature. Each pattern is
// sourced from an existing window, leaf canopy, flower, sea or rail surface.
const cues = {
  '2021-e39': [0, 0xffae5a, .42, [-1.8, 3.2, -2], 0xffd99f],
  '2021-13': [0, 0xe6c485, .27, [-1.8, 3.2, -2], 0xffeed2],
  '2021-01-14': [0, 0xffb991, .31, [-1.7, 3.0, -2], 0xffd9c1],
  '2022-07-12': [0, 0xffc494, .33, [-2.1, 3.1, -1.8], 0xffe3c4],
  '2022-08-13': [1, 0x93c9ea, .29, [-2.0, 3.8, -1.5], 0xeaf5ff],
  '2022-01-16': [0, 0xf6c992, .29, [-1.8, 3.2, -1.8], 0xffe7d1],
  '2022-02-26': [2, 0xffd273, .34, [-1.8, 3.9, -1.7], 0xffe4a9],
  '2022-23': [3, 0xff9e83, .36, [-1.8, 2.9, -2], 0xffc4a5],
  '2022-15': [2, 0xb8c585, .42, [-1.7, 3.0, -1.5], 0xffd1a0],
  '2023-22': [1, 0x8fbadf, .27, [-1.8, 3.1, -1.6], 0xcfe5ff],
  '2023-20': [4, 0xb5d8ec, .18, [-1.8, 3.8, -1.5], 0xffe4c9],
  '2023-31': [0, 0xeabd83, .26, [-1.8, 3.1, -1.5], 0xffdfb4],
  '2023-51': [5, 0x9eb9d3, .28, [-1.8, 3.0, -2.3], 0xdde9f7]
}

const platforms = {
  '2021-13': 3.6,
  '2021-01-14': 3.2,
  '2022-08-13': 3.4,
  '2022-01-16': 3.4,
  '2022-23': 3.3,
  '2022-15': 3.2,
  '2023-22': 3.4,
  '2023-31': 3.3
}

const reflectedLight = `
  varying vec2 vUv;
  uniform vec3 tint;
  uniform float strength, mode, seconds;
  void main() {
    vec2 p = (vUv-.5)*2.;
    float edge = smoothstep(.0,.35,1.-max(abs(p.x),abs(p.y)));
    float pool = exp(-2.5*dot(p-vec2(-.24,.06),p-vec2(-.24,.06)));
    float pattern;
    if (mode < .5) {
      float bars = smoothstep(.05,.18,abs(sin((p.x+.34*p.y)*10.)));
      float cross = smoothstep(.06,.19,abs(sin(p.y*7.)));
      pattern = .12+.88*bars*cross;
    } else if (mode < 1.5) {
      pattern = .42+.20*sin(p.x*6.+sin(p.y*4.))*sin(p.y*4.);
    } else if (mode < 2.5) {
      pattern = .38+.30*sin(p.x*18.+p.y*6.)*sin(p.y*15.-p.x*5.);
    } else if (mode < 3.5) {
      pattern = .39+.27*sin(8.*atan(p.y,p.x)+2.*length(p))*sin(12.*length(p));
    } else if (mode < 4.5) {
      pattern = .30+.12*sin(p.y*15.+1.5*sin(p.x*4.)+seconds*.45);
    } else {
      float rail = exp(-90.*pow(abs(p.x)-.43,2.));
      pattern = .23+.35*rail+.22*pow(max(0.,sin(p.y*33.)),16.);
    }
    float value = edge*pool*pattern*strength*2.4;
    gl_FragColor = vec4(tint*value,.80*edge);
  }
`

const leafyWall = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p=(vUv-.5)*vec2(4.,3.);
    float leaf=sin(p.x*8.+p.y*3.+seconds*.08)*sin(p.y*7.-p.x*4.);
    float center=1.-smoothstep(.7,1.6,length(p-vec2(-.7,.25)));
    float light=(.23+.23*leaf)*center;
    gl_FragColor=vec4(vec3(.48,.57,.24)*light,.58);
  }
`

const trainGlass = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p=(vUv-.5)*vec2(5.,2.);
    float bands=pow(max(0.,sin(p.y*19.+p.x*.25)),18.);
    float window=exp(-8.*pow(p.x+.9,2.))+exp(-8.*pow(p.x-1.1,2.));
    float glint=.16*bands+.11*window;
    float edge=smoothstep(.06,.22,vUv.x)*smoothstep(.06,.22,1.-vUv.x);
    float shimmer=.95+.05*sin(seconds*.33);
    gl_FragColor=vec4(vec3(.55,.72,.88)*glint*edge*shimmer,.66*edge);
  }
`

function source(room, position, color) {
  const lamp = new T.SpotLight(color, 7.5, 6.4, .67, .87)
  lamp.position.set(...position)
  lamp.target.position.set(0, .8, 0)
  room.add(lamp, lamp.target)
}

export function atelierSurfaces({ id, room, fx }) {
  const [mode, color, strength, position, lightColor] = cues[id]
  source(room, position, lightColor)
  const width = platforms[id] || 4.4
  if (!['2021-13','2022-01-16','2022-02-26'].includes(id)) fx.plane({ name: `${id} | reflected scene light`, position: [0, .013, -.58],
    size: [width, width], rotation: [-Math.PI / 2, 0, 0], fragment: reflectedLight,
    uniforms: { tint: { value: new T.Color(color) }, strength: { value: strength }, mode: { value: mode } } })
  if (id === '2022-15') {
    fx.plane({ name: 'Green alcove | leaf shadow through the arch',
      position: [0, 1.38, -1.27], size: [2.9, 2.9], fragment: leafyWall })
  }
  if (id === '2023-51') {
    fx.plane({ name: 'Platform | train window glancing light',
      position: [0, 1.34, -1.14], size: [4.8, 1.8], fragment: trainGlass })
  }

  const accents = {
    '2021-e39': ['Orange terrace | tea glass', [-1.02, .88, .58], .22, 0xffbb62],
    '2022-07-12': ['Tea room | teapot glaze', [.95, .84, .22], .19, 0xffdfbf],
    '2022-23': ['Heart sceptre | gilt edge', [.39, 1.50, .16], .24, 0xffd88f],
    '2023-31': ['Photographer | camera lens', [-.87, .84, .48], .22, 0xffe6b6],
    '2023-51': ['Platform | station clock glass', [1.12, 2.36, -.79], .14, 0xdcecff]
  }
  if (accents[id]) {
    const [name, point, opacity, tint] = accents[id]
    fx.glow({ name, position: point, size: [.25, .25], color: tint, opacity, sharpness: 9 })
  }
}
