import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

export function entrance(room, artwork) {
  if (artwork.runner) {
    artwork.runner.anisotropy = 8
    const carpet = new T.Mesh(new T.PlaneGeometry(2.06,8.77),
      new T.MeshStandardMaterial({map: artwork.runner, roughness: .96, color: 0xe5ced1}))
    carpet.rotation.x = -Math.PI/2
    carpet.position.set(0,.024,7.595)
    carpet.receiveShadow = true
    carpet.name = 'Grand hall | woven runner'
    room.add(carpet)
  }

  // Turned brass stanchions and velvet ropes follow each counter's inner edge.
  const brass = scenery(room,'Queue | antique bronze',{roughness:.27,metalness:.74,castShadow:true})
  const velvet = scenery(room,'Queue | garnet velvet',{roughness:.98,castShadow:true})
  for (const side of [-1,1]) {
    const x = side*1.75
    for (const z of [5.91,7.41]) {
      const profile = [[.008,.158],[.034,.158],[.041,.134],[.059,.129],[.071,.095],
        [.096,.069],[.14,.045],[.145,.054],[.16,.054],[.182,.029],[.831,.026],
        [.844,.044],[.872,.044],[.884,.032],[.928,.042],[.944,.058],[.963,.046]]
      for (let i=1;i<profile.length;i++) {
        const [a,r] = profile[i-1], [b,s] = profile[i]
        brass.rod([x,a,z],[x,b,z],r,0xc39148,s,24)
      }
      brass.ellipsoid([x,1.014,z],[.071,.071,.071],0xe1bb6f,[0,0,0],20)
    }
    const loop = t => [x,.91-.258*4*t*(1-t),5.915+t*1.49]
    for(let i=0;i<32;i++) {
      const metal = i<2 || i>29
      const r = metal ? .034 : .026
      const mesh = metal ? brass : velvet
      mesh.rod(loop(i/32),loop((i+1)/32),r,metal ? 0xd3aa60 : 0x851b29,r,12)
    }
    const counter = new T.PointLight(0xffe2ad,5.2,4.6)
    counter.position.set(3.13*side,2.33,6.21)
    room.add(counter)
  }
  brass.finish()
  velvet.finish()
}
