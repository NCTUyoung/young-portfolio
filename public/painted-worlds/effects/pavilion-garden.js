import { scenery } from './scenery.js'

// A pair of inner gardens beyond the openings. Keep the centre of the north
// arch clear so the limestone figure reads against the light from the valley.
export function courtyard(room) {
  let seed = 575
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const landscape = scenery(room, 'Pavilion | valley through the gates', { doubleSide: true, unlit: true })
  const plants = scenery(room, 'Pavilion | bamboo and liriope', { doubleSide: true })
  const bed = scenery(room, 'Pavilion | dry garden and slate edging', { roughness: .96 })
  for (const side of [-1,1]) {
    bed.box([0,-.14,side*17],[20,.22,10],0xab9d84)
    for (let i=0;i<7;i++) bed.box([0,-.025,side*(12.5+i*.85)],[2.28,.034,.79],i%2?0xd2c5ae:0xc4b396)
    for (let k=0;k<4;k++) {
      const z = side*(19+2.9*k)
      const hill = x => [x,.27+k*.57+.42*Math.sin(x*.56+k*1.6)+.27*Math.sin(x*1.4+k*2.6)+.085*random(),z]
      const color = [0x55715c,0x749078,0x9fa998,0xbec3af][k]
      let prev = hill(-29)
      for (let i=1;i<=400;i++) {
        const next = hill(-29+i*.145)
        const a = [prev[0],-.8,z+.2], b = [next[0],-.8,z+.2]
        landscape.triangle(prev,next,a,color)
        landscape.triangle(a,b,next,color)
        prev = next
      }
    }
    for (const sign of [-1,1]) {
      bed.box([sign*1.28,.02,side*15.6],[.18,.15,6.7],0x5a5549)
      for (let i=0;i<38;i++) {
        const x = sign*(1.45+random()*4.8), z = side*(12.6+random()*5)
        const h = 2.7+random()*4.8, lean = (random()-.53)*1.8
        const trunk = t => [x+t*lean,t*h,z+.22*t*t]
        const hue = i%3 ? 0x596537 : 0x787544
        plants.rod(trunk(0),trunk(1),.043,hue,.016,7)
        for (let j=0;j<7;j++) {
          const t = .26 + j*.108
          const origin = trunk(t)
          plants.rod(origin,trunk(t+.006),.048,0x45472a,.044,7)
          const branch = (random()-.5)*1.5
          const tip = [origin[0]+branch,origin[1]+.34,origin[2]+random()-.5]
          plants.rod(origin,tip,.011,hue,.003,5)
          for (let n=0;n<14;n++) {
            const d = n/14
            const a = tip[0]-d*.6*branch, b = tip[1]-.21*d, c = tip[2]
            const w = (random()-.5)*.53
            plants.triangle([a,b,c],[a+.045,b-.062,c+.04],[a+w,b-.39*random(),c+.18*random()],
              [0x365936,0x69813e,0x92a449,0x485f2c][n%4])
          }
        }
        for(let j=0;j<15;j++) {
          const w = (random()-.5)*.55
          plants.triangle([x-.042,-.06,z],[x+.043,-.06,z],[x+w,.1+.48*random(),z+.24*random()],j%2?0x526833:0x8a9548)
        }
      }
    }
  }
  bed.finish()
  plants.finish()
  landscape.finish().material.toneMapped = false
}
