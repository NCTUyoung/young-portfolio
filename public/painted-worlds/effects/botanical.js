import { horizon } from './landscape.js'
import { scenery } from './scenery.js'
import { bulbs } from './bulbs.js'
import { wildflowers } from './wildflowers.js'
import { coastalPalms } from './garden-palms.js'
import { finishCamellias, finishMonstera } from './botanical-craft.js'

const looks = {
  '2021-13': { style: 'glasshouse', stone: 0xc9bba0, shade: 0x8f9f78, beam: 0x96795c, plants: /^(tulip|daisy|lawn)$/ },
  '2022-01-16': { style: 'courtyard', stone: 0xd8cdb4, shade: 0x88a99e, beam: 0xb6a184, plants: /^(poppy|dove)$/ },
  '2022-15': { style: 'shade', stone: 0x596e57, shade: 0x345a46, beam: 0x524c3a, plants: /^(monstera|blossom|pinkbells)$/ },
  '2023-22': { style: 'coast', stone: 0x7399a4, shade: 0x326780, beam: 0x7996a0, plants: /^(camellia|palm)$/ }
}

function forestFloor(room) {
  const litter=scenery(room,'Forest floor | fallen leaves and new shoots',{roughness:1,doubleSide:true})
  const colors=[0x405948,0x526a50,0x5b674d,0x607157,0x4f6652]
  let seed=251
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for (let i=0;i<115;i++) {
    const side=i%2 ? 1 : -1
    const x=side*(1.08+rand()*1.55),z=.95-rand()*2.5
    const a=rand()*Math.PI*2, length=.043+.06*rand(),width=length*(.19+.11*rand())
    const y=.014+.003*rand()
    const color=colors[i%colors.length]
    litter.ellipsoid([x,y,z],[length*.52,.004,width],color,[0,a,0],8)
  }
  for (let i=0;i<14;i++) {
    const side=i%2 ? 1 : -1
    const x=side*(1.08+rand()*1.52),z=.9-rand()*2.4,y=.01
    const h=.045+.055*rand()
    litter.rod([x,y,z],[x,y+h,z],.0025,0x668b67,.001,5)
    for (const dir of [-1,1]) {
      const reach=.04+.035*rand()
      litter.triangle([x,y+h*.59,z],[x+dir*reach,y+h*.79,z-.012],
        [x+dir*reach*.22,y+h*.9,z+.014],i%3 ? 0x78956b : 0x9caf79)
    }
  }
  litter.finish()
}

// The matte curves behind the plants so rotating the camera never reveals
// a cut edge within the two composed views.
function gardenView(room, primary, texture, coast) {
  if (!texture) return
  primary.traverse(mesh => {
    if (/^(curved_wall_plinth|fluted_panel)/.test(mesh.name)) mesh.visible = false
    if (!coast && mesh.name === 'monstera') mesh.material.color.setHex(0x8db993)
  })
  horizon(room,texture,coast
    ? { radius:13,width:44.85,height:14.4,y:.94,sky:0x7fa1c5,tint:0xd1e4fa }
    : { radius:3.75,width:12.94,height:4.9,y:1.15,sky:0x2e4539,tint:0xa1b49d })
  if (!coast) return
  const rail = scenery(room,'Veranda | porcelain and brass rail',{roughness:.48,castShadow:true})
  for (const h of [.13,.61,.71]) {
    rail.rod([-3.1,h,-1.94],[3.1,h,-1.94],h === .71 ? .033 : .012,h === .71 ? 0xc09558 : 0xe6e5d8)
  }
  for (let i=-5;i<=5;i++) {
    const x = i*.55
    rail.rod([x,0,-1.94],[x,.71,-1.94],.021,0xf2efe2)
    for (const h of [.12,.63]) rail.rod([x,h,-1.94],[x,h+.035,-1.94],.029,0xcfac78)
  }
  rail.finish()
}

export function botanical({ id, room, primary, key, fill, artwork, fx }) {
  const spec = looks[id]
  if (!spec) return
  primary.traverse(node => {
    if (/^(dais|filigree|inlaid[ _]trim|brass[ _]rail|porcelain[ _]medallion)(?:[._]?\d+)?$/i.test(node.name)) node.visible = false
    if (id === '2023-22' && /^palm(?:[._]\d+)?$/i.test(node.name)) node.visible = false
    if (node.isMesh && spec.plants.test(node.name)) {
      const materials=Array.isArray(node.material) ? node.material : [node.material]
      for (const material of materials) {
        if (!material) continue
        material.roughness=Math.max(.82,material.roughness ?? 0)
        material.metalness=0
      }
    }
  })
  if (spec.style === 'glasshouse' || spec.style === 'courtyard') {
    primary.traverse(node => {
      if (/^(tulip|daisy|lawn|poppy)(?:[._]\d+)?$/i.test(node.name)) node.visible = false
    })
    wildflowers({room, id, fx})
    bulbs({room, id, fx})
  }
  if (spec.style === 'coast') gardenView(room,primary,artwork?.sea,true)
  if (spec.style === 'shade') gardenView(room,primary,artwork?.forest,false)
  if (id === '2023-22') {
    coastalPalms(room)
    finishCamellias(primary)
  }
  if (id === '2022-15') {
    forestFloor(room)
    finishMonstera(primary)
  }
  key.intensity *= .93
  fill.intensity *= spec.style === 'shade' ? 1.12 : .91
}
