import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

const materials = {
  plaster: new T.MeshStandardMaterial({ color: 0xfce8cf, roughness: .92 }),
  walnut: new T.MeshStandardMaterial({ color: 0xa07a59, roughness: .62, metalness: .05 }),
  rosewood: new T.MeshStandardMaterial({ color: 0xca8e7f, roughness: .69 }),
  brass: new T.MeshStandardMaterial({ color: 0xb48c53, metalness: .78, roughness: .29 }),
  linen: new T.MeshStandardMaterial({ color: 0xfff5d9, roughness: 1 }),
  shadow: new T.MeshStandardMaterial({ color: 0x785e4c, roughness: .97 }),
}

function block(room, name, material, position, size) {
  room.userData.interiorBuilders ??= new Map()
  if (!room.userData.interiorBuilders.has(material)) {
    room.userData.interiorBuilders.set(material, scenery(room, 'Interior | ' + material, {
      roughness: materials[material].roughness,
      metalness: materials[material].metalness,
      castShadow: true,
      receiveShadow: true
    }))
  }
  room.userData.interiorBuilders.get(material).box(position, size, materials[material].color)
}

function photographStudio({ room, primary }) {
  primary.traverse(object => {
    if (/^(brass_rail|filigree|inlaid_trim|curved_wall_plinth|fluted_panel|ground|dais)\d*$/.test(object.name)) object.visible = false
  })
  block(room, 'studio walnut back wall', 'plaster', [0, 1.7, -1.50], [4.5, 3.44, .16])
  block(room, 'studio lower wainscot', 'rosewood', [0, .47, -1.39], [4.48, .92, .12])
  block(room, 'studio skirting', 'shadow', [0, .10, -1.29], [4.49, .13, .14])
  block(room, 'studio picture rail', 'brass', [0, 1.68, -1.38], [4.48, .025, .04])
  for (let x = -1.9; x <= 1.9; x += .38) {
    block(room, 'studio timber battens', 'rosewood', [x, 2.17, -1.39], [.028, .92, .04])
  }
  for (const x of [-2.22, 2.22]) {
    block(room, 'studio side wall', 'plaster', [x, 1.25, -.37], [.13, 2.55, 2.25])
    block(room, 'studio side dado', 'walnut', [x * .97, .55, -.37], [.045, 1.02, 2.25])
    for (const z of [-1.2, -.3, .6]) block(room, 'studio pilaster', 'brass', [x * .94, 1.32, z], [.025, 2.36, .026])
  }
  // A real floor with staggered boards makes the figure and furniture sit in a room.
  block(room, 'studio subfloor', 'shadow', [0, -.105, .15], [4.52, .11, 3.75])
  for (let i = 0; i < 15; i++) {
    const x = -2.1 + i * .3
    block(room, 'studio floorboard', i % 4 === 0 ? 'rosewood' : 'walnut', [x, -.017, .17], [.286, .034, 3.7])
  }
  // The neutral studio backdrop puts the photographer's actual clothing and equipment first.
  block(room, 'studio seamless linen backdrop', 'linen', [0, 1.17, -1.30], [2.19, 2.27, .024])
  for (const x of [-1.13, 1.13]) block(room, 'studio backdrop support', 'brass', [x, 1.18, -1.27], [.02, 2.31, .03])
}

function bearRoom({ room, primary }) {
  primary.traverse(object => {
    if (/^(brass_rail|filigree|inlaid_trim|curved_wall_plinth|fluted_panel|ground|dais)\d*$/.test(object.name)) object.visible = false
  })
  block(room, 'bear room rear plaster', 'plaster', [0, 1.22, -1.43], [4.5, 2.5, .14])
  block(room, 'bear room pink lower wall', 'rosewood', [0, .36, -1.33], [4.5, .72, .05])
  block(room, 'bear room skirting', 'walnut', [0, .07, -1.29], [4.5, .11, .07])
  for (const x of [-2.1, -.98, .98, 2.1]) {
    block(room, 'bear room carved pilaster', 'rosewood', [x, 1.34, -1.3], [.055, 2.3, .08])
    block(room, 'bear room pilaster highlight', 'brass', [x + .035, 1.34, -1.25], [.012, 2.25, .025])
  }
  for (const y of [.72, 1.66, 2.43]) block(room, 'bear room picture moulding', 'brass', [0, y, -1.23], [4.43, .023, .035])
  for (const x of [-2.2, 2.2]) {
    // Side walls face inward so orbit views beyond them still show the portrait.
    for (const [y,height,material] of [[1.61,1.78,materials.plaster],[.37,.74,materials.rosewood]]) {
      const panel=new T.Mesh(new T.PlaneGeometry(2.27,height),material)
      panel.rotation.y=x<0?Math.PI/2:-Math.PI/2
      panel.position.set(x<0?-2.19:2.19,y,-.33)
      panel.receiveShadow=true
      room.add(panel)
    }
  }
  block(room, 'bear room parquet base', 'walnut', [0, -.11, .14], [4.45, .12, 3.7])
  for (let i = 0; i < 12; i++) block(room, 'bear room parquet', i % 3 ? 'rosewood' : 'walnut', [-2.05+i*.37,-.014,.16], [.354,.029,3.65])
}

function textureExisting(primary) {
  primary.traverse(object => {
    if (!object.isMesh) return
    for (const material of [object.material].flat()) {
      if (!material?.isMeshStandardMaterial) continue
      if (/plaster|stucco|wall|floor tile/i.test(material.name)) material.roughness = .93
      else if (/wood|mahogany|lacquer/i.test(material.name)) material.roughness = .54
      else if (/brass|gold|burnished/i.test(material.name)) {
        material.metalness = .72
        material.roughness = .31
      }
    }
  })

}

export function interiors({ id, room, primary, key, fill }) {
  textureExisting(primary)
  if (id === '2023-31' || id === '2021-01-14') {
    key.intensity *= 1.25
    fill.intensity *= 1.4
    const bounce = new T.PointLight(0xffefd7, 1.95, 3.8)
    bounce.position.set(.66, 1.85, 1.22)
    room.add(bounce)
  }
  if (id === '2021-01-14') bearRoom({ room, primary })
  else if (id === '2023-31') photographStudio({ room, primary })
  else if (id === '2021-e39') {
    key.intensity *= .88
    fill.intensity *= .85
  } else if (id === '2022-07-12') {
    key.intensity *= .85
    fill.intensity *= .9
  }
  for (const builder of room.userData.interiorBuilders?.values() ?? []) builder.finish()
  delete room.userData.interiorBuilders
}
