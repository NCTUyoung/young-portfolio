import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

function velvetPanel(room, side) {
  const folds = 14, rows = 18, vertices = [], colors = []
  const cloth = new T.Color()
  const point = (u, v) => {
    const x = side * (2.58 + u * 1.36)
    const y = .26 + v * 4.75 + (1 - v) * .065 * Math.sin(u * 21)
    const ripple = Math.cos(u * Math.PI * folds)
    const z = -.82 - .28 * u + .15 * ripple * (.4 + .6 * (1 - v))
    return [x, y, z]
  }
  for (let row = 0; row < rows; row++) for (let col = 0; col < folds * 4; col++) {
    const u = col / (folds * 4), un = (col + 1) / (folds * 4)
    const v = row / rows, vn = (row + 1) / rows
    const quad = [point(u, v), point(un, v), point(un, vn), point(u, vn)]
    const shade = .54 + .34 * Math.max(0, Math.cos((u + un) * Math.PI * folds * .5))
    cloth.setRGB(.25 * shade, .055 * shade, .095 * shade)
    for (const index of [0, 1, 2, 0, 2, 3]) {
      vertices.push(...quad[index]); colors.push(cloth.r, cloth.g, cloth.b)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()
  const panel = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: 2 }))
  panel.name = 'Concert | gathered burgundy velvet side curtain'
  panel.raycast = () => {}
  room.add(panel)
}

function sideDrape(room, side, start) {
  const vertices = [], colors = []
  const point = (u, v) => [side * (4.41 - .10 * Math.cos(u * Math.PI * 13) * (.55 + .45 * (1-v))),
    .38 + v * 4.26 + (1-v) * .07 * Math.sin(u * 19), start + u * 1.76]
  for (let row = 0; row < 12; row++) for (let col = 0; col < 52; col++) {
    const u = col / 52, un = (col + 1) / 52, v = row / 12, vn = (row + 1) / 12
    const quad = [point(u,v),point(un,v),point(un,vn),point(u,vn)]
    const light = .52 + .28 * Math.max(0, Math.sin((u + un) * Math.PI * 6.5))
    for (const index of [0,1,2,0,2,3]) {
      vertices.push(...quad[index]); colors.push(.22 * light, .045 * light, .075 * light)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()
  const curtain = new T.Mesh(geometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: .96, side: 2 }))
  curtain.name = 'Concert | pleated backstage return curtain'
  curtain.raycast = () => {}
  room.add(curtain)
}

// A built stage gives the singer a room, wings and a visible source for the light.
export function concert({ room, primary }) {
  primary.traverse(object => {
    if (/^Backdrop \| seamless carmine cyclorama$/.test(object.name) ||
        object.material?.name === 'Mika touring / carmine glaze / printed horizon') object.visible = false
  })

  const paint = (color, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness })
  const velvet = paint(0x180a15, .96)
  const wallVelvet = axis => {
    const material = velvet.clone()
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wallPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nwallPosition = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 wallPosition;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float panel = sin(wallPosition.${axis} * 3.4);
          float piping = pow(max(0.0, cos(wallPosition.${axis} * 6.8)), 34.0);
          float nap = .84 + .14 * panel * panel;
          diffuseColor.rgb *= nap + .32 * piping;
        `)
    }
    material.customProgramCacheKey = () => `concert-wall-velvet-${axis}`
    return material
  }
  const darkWood = paint(0x402027, .7)
  const bronze = paint(0xa56c47, .37, .56)
  const frosted = new T.MeshStandardMaterial({ color: 0xffcfb7, emissive: 0xff806a, emissiveIntensity: .42, roughness: .45 })
  function beam(name, size, position, material) {
    const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
    mesh.name = `Concert | ${name}`
    mesh.position.set(...position)
    mesh.castShadow = false
    mesh.receiveShadow = true
    mesh.raycast = () => {}
    room.add(mesh)
    return mesh
  }

  beam('back acoustic wall', [9.4, 6.4, .28], [0, 2.7, -3.5], wallVelvet('x'))
  beam('stage left wing', [.32, 6.4, 5.8], [-4.7, 2.7, -.7], wallVelvet('z'))
  beam('stage right wing', [.32, 6.4, 5.8], [4.7, 2.7, -.7], wallVelvet('z'))
  beam('fly loft', [9.4, .42, 5.8], [0, 5.8, -.7], darkWood)
  beam('rear riser', [7.1, .3, 1.4], [0, .08, -2.45], darkWood)

  // Real vertical acoustic relief replaces the featureless painted background.
  for (let i = -13; i <= 13; i++) {
    const x = i * .32
    beam(`rear timber rib ${i}`, [.075, 4.85, .13], [x, 2.72, -3.27], i % 4 ? darkWood : bronze)
  }
  // Beyond the footlights the side boxes curve around the audience.
  // Sightlines from the wings see a second tier of oxblood velvet and brass.
  const boxes = scenery(room, 'Concert | curved boxes and balustrades', { roughness: .68 })
  const lamps = scenery(room, 'Concert | low house lights', { unlit:true })
  for (let i = -12; i <= 12; i++) {
    const a = i * .133
    const at = (r,y) => [r*Math.sin(a), y, 2.03+r*Math.cos(a)]
    const rot = [0,a,0]
    boxes.box(at(6.2,3.1), [.86,8.6,.4], 0x2a111f,rot)
    for (const h of [.2,2.42,4.64]) {
      boxes.box(at(5.65,h),[.78,.65,1.08],0x552030,rot)
      boxes.box(at(5.12,h),[.70,.47,.072],0x32101d,rot)
      for(const dy of [-.31,.29]) boxes.box(at(5.05,h+dy),[.72,.037,.08],0xc78254,rot)
      if (i%2 === 0) {
        boxes.rod(at(5.45,h+.32),at(5.45,h+1.92),.054,0x8b5742,.04)
        lamps.ellipsoid(at(5.27,h+1.05),[.05,.105,.05],0xe8ac73,rot,8)
      }
      lamps.ellipsoid(at(5.01,h+.12),[.021,.018,.02],0xc37856,rot,6)
    }
  }
  boxes.finish()
  lamps.finish()
  const metalwork = scenery(room, 'Concert | blackened steel stage rigging', { roughness: .34, metalness: .76 })
  for (const side of [-1, 1]) {
    velvetPanel(room, side)
    sideDrape(room, side, -2.7)
    sideDrape(room, side, -.9)
    sideDrape(room, side, 1.02)
    metalwork.rod([side * 2.58, 5.04, -.7], [side * 4.04, 5.04, -1.05], .035, 0x8b5b49, .035, 10)
    for (let i = 0; i < 5; i++) {
      const x = side * (2.68 + i * .27)
      metalwork.rod([x, 5.02, -.82], [x, 5.18, -.82], .009, 0xb38a62, .009, 6)
    }
    beam(`${side} proscenium pilaster`, [.23, 5.18, .33], [side * 4.1, 2.58, -.66], darkWood)
    beam(`${side} pilaster gilt bead`, [.03, 4.85, .35], [side * 3.97, 2.58, -.64], bronze)
    beam(`${side} side stage deck`, [.61, .14, 3.65], [side * 3.34, .23, .45], darkWood)
    // Recessed side wall bays keep oblique views from ending in a flat red slab.
    for (let bay = 0; bay < 5; bay++) {
      const z = -2.5 + bay * 1.03
      beam(`${side} side wall raised panel ${bay}`, [.045, 3.78, .82], [side * 4.49, 2.55, z], darkWood)
      beam(`${side} side wall inset velvet ${bay}`, [.051, 3.30, .60], [side * 4.46, 2.55, z], velvet)
      beam(`${side} side wall bronze stile ${bay}`, [.057, 3.83, .035], [side * 4.43, 2.55, z - .4], bronze)
    }
    // The outside face is exposed in the side camera: frame it as a theatre wall.
    for (let bay = 0; bay < 5; bay++) {
      const z = -2.85 + bay * 1.08
      beam(`${side} outer acoustic velvet bay ${bay}`, [.018, 4.22, .84], [side * 4.87, 2.56, z], darkWood)
      beam(`${side} outer inset silk ${bay}`, [.022, 3.76, .65], [side * 4.89, 2.56, z], velvet)
      for (const y of [.63, 4.49])
        beam(`${side} outer bronze rail ${bay} ${y}`, [.035, .022, .74], [side * 4.91, y, z], bronze)
      beam(`${side} outer bronze stile ${bay}`, [.035, 4.08, .025], [side * 4.92, 2.56, z - .39], bronze)
    }
    metalwork.rod([side * 4.27, .45, 1.84], [side * 4.27, 4.63, 1.84], .027, 0x625d5b, .027, 8)
    metalwork.rod([side * 4.27, .45, 2.03], [side * 4.27, 4.63, 2.03], .027, 0x625d5b, .027, 8)
    for (let y = .78; y < 4.4; y += .58)
      metalwork.rod([side * 4.27, y, 1.84], [side * 4.27, y, 2.03], .015, 0x81716a, .015, 6)
  }
  for (let i = -7; i <= 7; i++) {
    const x = i * .55
    beam(`rail lamp ${i}`, [.16, .12, .13], [x, 4.96, -1.43], frosted)
    beam(`rail mount ${i}`, [.20, .06, .2], [x, 5.07, -1.43], bronze)
  }
  for (const y of [4.91, 5.20]) metalwork.rod([-4.13, y, -1.45], [4.13, y, -1.45], .036, 0x514c49, .036, 8)
  for (let x = -4; x < 4; x += .4) {
    metalwork.rod([x, 4.91, -1.45], [x + .4, 5.20, -1.45], .015, 0x6f6660, .015, 6)
    metalwork.rod([x, 5.20, -1.45], [x + .4, 4.91, -1.45], .015, 0x6f6660, .015, 6)
  }
  metalwork.finish()
  beam('apron nosing', [6.2, .055, .09], [0, .28, 2.48], bronze)
  for (let i = -6; i <= 6; i++) beam(`apron light ${i}`, [.12, .055, .07], [i * .44, .29, 2.53], frosted)

  const trim = scenery(room, 'Concert | stage floor joinery', { roughness: .49, metalness: .22 })
  // Long tongue-and-groove boards replace the tiled look of the old platform.
  for (let i = 0; i < 16; i++) {
    const z = -1.46 + i * .25
    const color = i % 4 === 0 ? 0x693637 : i % 3 === 0 ? 0x51282b : 0x5a2b2d
    trim.box([0, .309, z], [6.15, .008, .243], color)
    trim.box([0, .315, z + .122], [6.15, .003, .004], 0x27171c)
    for (const x of [-2.02, .06, 2.03])
      if ((i + Math.round(x * 2)) % 3 === 0)
        trim.box([x, .316, z], [.004, .003, .24], 0x392023)
  }
  for (const side of [-1, 1]) {
    trim.box([side * 2.95, .28, .54], [.042, .025, 3.8], 0x9c5046)
    trim.box([side * 3.25, .40, -1.06], [.58, .24, 3.1], 0x3b1a26)
    trim.box([side * 3.25, .54, -1.06], [.6, .035, 3.12], 0x89504a)
  }
  for (let i = -2; i <= 3; i++) {
    trim.box([0, .273, i * .49], [5.86, .003, .008], 0xad4654)
  }
  for (let i = -5; i <= 5; i++) {
    trim.box([i * .55, .273, .42], [.005, .003, 3.8], 0xad4654)
  }
  trim.finish()

  const rear = new T.SpotLight(0xffa482, 18, 6.5, .58, .88)
  rear.position.set(-1.4, 4.7, -1.8)
  rear.target.position.set(0, 1.05, .78)
  room.add(rear, rear.target)
}
