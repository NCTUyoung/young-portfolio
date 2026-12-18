import * as T from '../vendor/three-gallery.js'
import { concert } from './fantasy.js'
import { dressStudio } from './studio-set.js'

// The curved metal trim on the apron catches the pink footlights.
const footlights = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv-.5)*4.;
    float d = length(p);
    float angle = atan(p.y,p.x);
    float pool = (1.-smoothstep(.63,1.0,d))*.13 + .09*exp(-d*d);
    float aureole = exp(-29.*abs(d-1.06))*.24+exp(-120.*abs(d-1.12))*.35;
    float lamps = .5+.5*cos(40.*angle);
    float brass = aureole + .33*exp(-100.*abs(d-1.22))*smoothstep(.62,.88,lamps);
    float band = .76+.24*sin(3.*angle+.3*seconds);
    vec3 silk = vec3(1.,.34,.23)*pool + vec3(.88,.37,.14)*brass*band;
    gl_FragColor = vec4(silk,1.);
  }
`

// The window muntins cast long, interrupted shafts down the plaster and terrazzo.
const casement = `
  varying vec2 vUv;
  void main() {
    vec2 p=vUv-.5;
    float x = p.x + p.y*.31;
    float grids = smoothstep(.042,.20,abs(sin(x*13.)))
                * smoothstep(.06,.18,abs(sin(8.*p.y+.24)));
    float soften = smoothstep(.0,.1,min(.5-abs(p.x),.5-abs(p.y)));
    float shape = (1.-smoothstep(.27,.48,abs(x)))*soften;
    gl_FragColor = vec4(vec3(1.,.826,.55)*shape*(.03+.19*grids),1.);
  }
`

const stageHalo = `
  varying vec2 vUv;
  uniform float seconds;
  void main() {
    vec2 p = (vUv - .5) * vec2(3.9, 3.2);
    float r = length(p * vec2(1., .85));
    float bloom = exp(-2.0 * r * r) * .16;
    float angle = atan(p.x, p.y + .34);
    float rays = pow(max(0., sin(angle * 14.0 + .05 * sin(seconds * .31))), 18.0);
    rays *= smoothstep(.2, .75, r) * (1. - smoothstep(1.2, 2., r));
    float edge = exp(-24. * abs(r - 1.26)) * .13;
    vec3 c = vec3(.65, .10, .16) * (bloom + .11 * rays + edge);
    gl_FragColor = vec4(c, min(.35, bloom + .10 * rays + edge));
  }
`

const darkroomGlass = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(3., 2.5);
    float stripe = exp(-19. * pow(abs(p.x + .27 * p.y - .65), 2.));
    float falloff = 1.-smoothstep(.76,1.02,length(p*vec2(.667,.8)));
    float rim = exp(-13. * abs(length(p * vec2(.76, 1.2)) - 1.));
    float sweep = exp(-8.*abs(p.x + .5*p.y + .63));
    float silver = exp(-65. * pow(abs(p.x + .18 * p.y + 1.09), 2.));
    vec3 c = vec3(.48, .86, .94) * (stripe*.14 + rim*.11 + sweep*.14 + silver*.09);
    // Let the fingers meet the glass without bleaching the reflected hand.
    float clearSpot = smoothstep(.17,.51,length(p-vec2(.55,-.36)));
    gl_FragColor = vec4(c*falloff*clearSpot,.78);
  }
`

const photoFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(6., 5.);
    float left = exp(-.90 * length((p - vec2(-1.36, -.5)) * vec2(.82, 1.42)));
    float right = exp(-1.02 * length((p - vec2(1.50, -.25)) * vec2(.92, 1.34)));
    float subject = exp(-2.7 * length(p - vec2(.02, .22)));
    float edge = smoothstep(.0, .8, 3. - abs(p.x)) * smoothstep(.0, .8, 2.5 - abs(p.y));
    vec3 light = vec3(.42, .21, .25) * left + vec3(.31, .20, .39) * right;
    gl_FragColor = vec4(light * (.65 + .70 * subject) * edge, .62 * edge);
  }
`

const concertFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(6., 5.);
    float axis = p.x + .19 * p.y;
    float red = exp(-2.6 * (axis + 1.3) * (axis + 1.3) - .20 * p.y * p.y);
    float pearl = exp(-6. * (axis - .35) * (axis - .35) - .32 * p.y * p.y);
    float brass = exp(-28. * (length(p * vec2(1., 1.2)) - 1.45) * (length(p * vec2(1., 1.2)) - 1.45));
    float edge = smoothstep(.1, 1., 3. - abs(p.x)) * smoothstep(.1, 1., 2.5 - abs(p.y));
    vec3 light = vec3(.46, .025, .05) * red + vec3(.35, .36, .38) * pearl + vec3(.48, .23, .07) * brass;
    gl_FragColor = vec4(light * .84 * edge, .70 * edge);
  }
`

const copierFloor = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(5., 4.);
    float paper = exp(-8. * (p.x - .53) * (p.x - .53) - .9 * (p.y + .35) * (p.y + .35));
    float screen = exp(-8. * (p.x + .68) * (p.x + .68) - 1.8 * (p.y - .20) * (p.y - .20));
    float edge = smoothstep(.0, .8, 2.5 - abs(p.x)) * smoothstep(.0, .7, 2. - abs(p.y));
    vec3 color = vec3(.34, .37, .32) * paper + vec3(.09, .34, .43) * screen;
    gl_FragColor = vec4(color * .83 * edge, .62 * edge);
  }
`

const softboxSweep = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(2.7, 2.0);
    float left = exp(-3.6 * length((p - vec2(-.70, .27)) * vec2(.77, 1.2)));
    float right = exp(-4.0 * length((p - vec2(.77, -.16)) * vec2(.95, 1.1)));
    float middle = exp(-3.4 * dot(p, p));
    float edge = smoothstep(0., .19, min(min(vUv.x, 1.-vUv.x),
                                          min(vUv.y, 1.-vUv.y)));
    vec3 tint = vec3(.30,.023,.10) * left
              + vec3(.19,.034,.22) * right
              + vec3(.085,.018,.046) * middle;
    gl_FragColor = vec4(tint * edge, .97 * edge);
  }
`

const windowShafts = `
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - .5) * vec2(5., 4.);
    float x = p.x + .67*p.y - .53;
    float broad = exp(-.65*x*x) * smoothstep(-1.5, .55, p.y);
    float seam = exp(-8.8*(x-.62)*(x-.62)) * smoothstep(-1.0,1.2,p.y);
    float edge = smoothstep(.01, .18, min(vUv.x,1.-vUv.x))
               * smoothstep(.01, .18, min(vUv.y,1.-vUv.y));
    float light = (broad*.21+seam*.068)*edge;
    gl_FragColor = vec4(vec3(.97,.84,.59)*light, .76);
  }
`

function spot(room, color, power, position, target, distance, cone = .62) {
  const lamp = new T.SpotLight(color, power, distance, cone, .88)
  lamp.position.set(...position)
  lamp.target.position.set(...target)
  room.add(lamp, lamp.target)
  return lamp
}

function point(room, color, power, position, distance) {
  const lamp = new T.PointLight(color, power, distance)
  lamp.position.set(...position)
  room.add(lamp)
  return lamp
}

export function studio(context) {
  const { room, id, fx } = context
  if (id !== 'stage') dressStudio(context)
  if (id === 'stage') {
    concert(context)
    fx.plane({ name: 'Tour | circular brass runway', position: [.03, .267, .83],
      size: [4, 4], rotation: [-Math.PI / 2, 0, 0], fragment: footlights })
    fx.plane({ name: 'Tour | reflected beams across lacquer', position: [.03, .269, .84],
      size: [5.3, 4.5], rotation: [-Math.PI / 2, 0, 0], fragment: concertFloor })
    // The beam heads already exist in the set. This creates their soft bounce
    // on the singer and a halo behind her silhouette.
    spot(room, 0xffeadb, 17, [-1.25, 3.55, 1.9], [.01, 1.46, .86], 5.5, .48)
    spot(room, 0xff718c, 10, [1.55, 3.05, -.38], [.10, 1.42, .86], 4.5, .48)
    point(room, 0xa8dcf4, 2.0, [-.84, .87, 1.38], 2.15)
    fx.plane({ name: 'Singer | distant ruby rays', position: [0, 1.93, -.92],
      size: [4.0, 3.35], fragment: stageHalo })
    fx.glow({ name: 'Singer | overhead source', position: [-.18, 3.2, -.84],
      size: [1.45, 1.45], color: 0xffafaa, opacity: .18, sharpness: 7 })
    fx.glow({ name: 'Singer | curtain bounce', position: [-.19, 1.53, -1.18],
      size: [2.6, 2.8], color: 0xff728a, opacity: .28, sharpness: 4.7 })
    fx.motes({ name: 'Singer | illuminated stage air', center: [0, 1.70, -.42],
      span: [3.2, 2.7, 1.2], color: 0xffded5, count: 39, size: .028,
      opacity: .42, drift: [.023, .065, .012], speed: .27, seed: 1213 })
    // A small neutral bounce keeps the microphone hand separate from the ruby corset.
    point(room, 0xffeadc, 1.25, [-.28, 2.15, 1.14], 1.08)
  }

  if (id === 'cosplayer') {
    // Both softboxes are visible in the photograph. Their light should read
    // on the model before the pink paper sweep receives the residual flash.
    spot(room, 0xfff3ec, 17, [-2.9, 3.2, 1.45], [.0, 1.82, -.08], 6.4, .69)
    spot(room, 0xf4ebff, 10, [2.85, 3.2, 1.30], [.05, 1.78, -.12], 6.0, .69)
    point(room, 0xffabc3, 3.4, [.95, 2.18, -2.05], 4.2)
    fx.plane({ name: 'FF45 | two softboxes on the paper sweep',
      position: [0, 2.02, -4.84], size: [8.2, 5.2],
      fragment: softboxSweep, additive: true })
    fx.plane({ name: 'FF45 | softbox pools on studio floor',
      position: [0, .014, -.80], size: [6.0, 5.0],
      rotation: [-Math.PI / 2, 0, 0], fragment: photoFloor })
    fx.glow({ name: 'FF45 | sweep flash', position: [1.8, 2.72, -4.87],
      size: [2.15, 1.85], color: 0xffd4e2, opacity: .16, sharpness: 5 })
    fx.motes({ name: 'FF45 | suspended studio dust', center: [0, 1.95, -3.3],
      span: [3.5, 2.4, 1.2], color: 0xfff4f1, count: 26, size: .026,
      opacity: .38, drift: [.013, .036, .007], speed: .24, seed: 4501 })
    // The foreground phone is already modelled; a narrow cool bounce reads as its lit screen.
    point(room, 0xbcd8ed, .75, [.49, .56, 1.88], .82)
  }

  if (id === 'mirror') {
    // The original vanity bulbs are part of the mesh. Keep the new light
    // behind the reflected face, with a cooler contribution on the tiles.
    spot(room, 0xffe9ca, 2.35, [-1.24, 3.83, .70], [.37, 2.58, .15], 3.35, .59)
    point(room, 0xa9e7ee, 1.38, [1.03, 2.92, .65], 1.96)
    fx.plane({ name: 'Vanity | quiet silver glancing light',
      position: [-.32, 2.455, -.271], size: [2.26, 2.55],
      fragment: darkroomGlass })
    fx.glow({ name: 'Vanity | last mirror bulb', position: [.64, 3.52, -.19],
      size: [.56, .56], color: 0xffe6b9, opacity: .13, sharpness: 8 })
    fx.glow({ name: 'Vanity | cool light at mirror edge',
      position: [-1.52, 2.87, -.17], size: [.54, 1.40],
      color: 0xb5f4f8, opacity: .18, sharpness: 6.5 })
    // The specular edge is aligned with the existing hand contact at the glass.
    fx.glow({ name: 'Vanity | paired fingertip glint',
      position: [.26, 2.25, -.20], size: [.09, .12],
      color: 0xfff0db, opacity: .16, sharpness: 11 })
  }

  if (id === '2024-55') {
    fx.plane({ name: 'Copier | north window on plaster', position: [-4.493, 2.12, -2.53],
      size: [3.25, 4.15], rotation: [0, Math.PI / 2, 0], fragment: casement })
    fx.plane({ name: 'Copier | light on terrazzo', position: [-1.90, .006, -.45],
      size: [5.14, 5.7], rotation: [-Math.PI / 2, 0, 0], fragment: casement })
    fx.plane({ name: 'Copier | paper and control-panel bounce on tile',
      position: [-.25, .008, .24], size: [5, 4],
      rotation: [-Math.PI / 2, 0, 0], fragment: copierFloor })
    // The tall rear windows provide the daylight. A small blue copier panel
    // explains the cooler light on the paper without washing out her face.
    spot(room, 0xfff9e8, 13, [1.92, 4.14, -3.68], [-.95, 1.57, -.04], 8.5, .68)
    spot(room, 0xd9ecf6, 5.8, [-2.43, 3.43, -3.67], [.38, 1.92, -.01], 7.0, .53)
    point(room, 0x8ed5e9, 2.4, [.66, 2.20, .51], 1.8)
    fx.plane({ name: 'Copier | slant daylight through the window',
      position: [.02, 2.22, -1.88], size: [5.0, 4.0],
      fragment: windowShafts, additive: true })
    fx.glow({ name: 'Copier | window reflection on paper',
      position: [1.40, 3.11, -4.09], size: [1.28, 2.02],
      color: 0xfff7e4, opacity: .11, sharpness: 3.7 })
    fx.motes({ name: 'Copier | paper dust in window light',
      center: [-.41, 1.94, -1.18], span: [2.35, 1.73, 1.9],
      color: 0xfff7e6, count: 24, size: .022, opacity: .27,
      drift: [.035, .027, .015], speed: .20, seed: 5524 })
    // The source scene already contains a page leaving the rollers.
    point(room, 0xe3f4ff, 1.5, [.57, 1.82, .08], 1.12)
  }
}
