import { scenery } from './scenery.js'

// The original velvet cushion remains the seat. This joinery occupies only
// the air below it and is scaled to each authored cushion.
export function seating({ id, room, primary }) {
  if (id !== '2022-01-16' && id !== '2022-07-12') return
  let cushionFound = false
  primary.traverse(node => { if (/^velvet[ _]cushion$/i.test(node.name)) cushionFound = true })
  if (!cushionFound) return
  const cafe = id === '2022-07-12'
  const [cx, top, cz, radius] = cafe
    ? [.035, .488, -.245, .217]
    : [-.167, .457, -.212, .244]
  const timber = scenery(room, 'Salon stool | shaped joinery', {
    roughness: cafe ? .64 : .75, castShadow: true, receiveShadow: true
  })
  const bronze = scenery(room, 'Salon stool | fine gilt trim', {
    roughness: .33, metalness: .72, castShadow: true
  })
  const wood = cafe ? 0x67462e : 0xd7c8a8
  const shade = cafe ? 0x463525 : 0xb9a887
  const rimY = top - .071
  const foot = .13
  const ring = (builder, y, r, thickness, color) => {
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16
      builder.rod([cx+r*Math.cos(a),y,cz+r*Math.sin(a)],
        [cx+r*Math.cos(b),y,cz+r*Math.sin(b)],thickness,color,thickness,8)
    }
  }
  // Two rings support the cushion while leaving its soft edge visible.
  ring(timber, rimY, radius*.94, .024, wood)
  ring(bronze, rimY+.016, radius*.95, .006, 0xb99a60)
  ring(timber, rimY-.048, radius*.78, .013, shade)
  const hips=[]
  for(let i=0;i<4;i++) {
    const a=(i+.5)*Math.PI/2
    const radial=(r,y)=>[cx+Math.cos(a)*r,y,cz+Math.sin(a)*r]
    const p=radial(radius*.68,rimY-.028)
    const knee=radial(radius*.84,.23)
    const toe=radial(radius*1.07,.047)
    timber.rod(p,knee,.018,wood,.013,10)
    timber.rod(knee,toe,.013,wood,.021,10)
    bronze.ellipsoid(toe,[.029,.014,.029],0xa88956,[0,a,0],12)
    bronze.ellipsoid(p,[.023,.016,.023],0xb99a60,[0,a,0],10)
    hips.push(radial(radius*.79,foot))
  }
  for(let i=0;i<4;i++){
    const a=hips[i],b=hips[(i+1)%4]
    timber.rod(a,b,.009,shade,.009,8)
  }
  ring(bronze,foot,radius*.7,.004,0xa78a5b)
  timber.finish()
  bronze.finish()
}
