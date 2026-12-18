import { scenery } from './scenery.js'

// Fronds and their midribs share two static draws. Each leaflet bends away
// from a tapered rachis, with a second bend and a narrow pointed tip.
export function coastalPalms(room) {
  const blades=scenery(room,'Coastal palms | layered feather leaflets',{roughness:.98,doubleSide:true})
  const ribs=scenery(room,'Coastal palms | fine veins and curved stems',{roughness:1})
  const palette=[0x336f79,0x438089,0x528d90,0x679d9b,0x3a7882,0x74a4a0]
  let seed=177
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  for (const side of [-1,1]) {
    const x=side*1.13, z=-1.55, crown=[x+side*.04,1.12,z]
    const base=[x-side*.10,-.075,z+.15]
    ribs.rod(base,[x, .65,z+.035],.042,0x315866,.028,9)
    ribs.rod([x,.65,z+.035],crown,.028,0x3b6571,.012,8)
    for (let k=0;k<10;k++) {
      const angle=(side<0 ? Math.PI : 0)+(k-4.5)*.30+(rand()-.5)*.10
      const length=.98+.30*rand()
      const sag=.38+.18*rand()
      const dx=Math.cos(angle), dz=Math.sin(angle)
      const spine=t=>[
        crown[0]+dx*length*t,
        crown[1]+.29*Math.sin(Math.PI*t)-sag*t*t,
        crown[2]+dz*length*t
      ]
      let previous=crown
      for (let s=1;s<=11;s++) {
        const t=s/11, next=spine(t)
        ribs.rod(previous,next,.011*(1-t)+.0015,0x376a74,.010*(1-t)+.001,6)
        previous=next
      }
      for (let j=2;j<=19;j++) {
        const t=j/21
        const root=spine(t)
        const span=(.23+.09*rand())*Math.pow(Math.sin(Math.PI*t),.72)
        const shade=palette[(j+k+(side>0?2:0))%palette.length]
        for (const direction of [-1,1]) {
          const sweep=direction*span
          const sway=dx*.09*t
          const tip=[root[0]-dz*sweep+dx*length*.10+sway,
            root[1]+direction*span*.48-.12*t-.03*rand(),
            root[2]+dx*sweep+dz*length*.10]
          const width=.039+.015*rand()
          const at=(t,w)=>[
            root[0]+(tip[0]-root[0])*t-dx*w,
            root[1]+(tip[1]-root[1])*t+.022*Math.sin(Math.PI*t)+w*.3,
            root[2]+(tip[2]-root[2])*t-dz*w
          ]
          const a=at(.31,width*.8),b=at(.31,-width*.8)
          const c=at(.68,width*.63),d=at(.68,-width*.63)
          blades.triangle(root,a,b,shade)
          blades.triangle(a,c,b,shade)
          blades.triangle(b,c,d,shade)
          blades.triangle(c,tip,d,shade)
          if (j%3===0) ribs.rod(root,tip,.0009,0x7faeac,.0003,4)
        }
      }
    }
  }
  ribs.finish()
  const fronds=blades.finish()
  fronds.material.emissive.setHex(0x204650)
  fronds.material.emissiveIntensity=.75
}
