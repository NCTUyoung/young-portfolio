import { scenery } from './scenery.js'

// One shared material per finish: the stems and petals bend by a few
// millimetres at their tips, while the roots stay planted in the soil.
function breeze(mesh, seconds) {
  if (!seconds) return
  mesh.material.onBeforeCompile = shader => {
    shader.uniforms.seconds = seconds
    shader.vertexShader = 'uniform float seconds;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
      float reach = smoothstep(.015,.38,position.y);
      transformed.x += reach * .007 * sin(seconds*.55 + position.x*2.7 + position.z*1.9);
      transformed.z += reach * .004 * sin(seconds*.43 + position.x*1.8 - position.z*2.4);
      #include <project_vertex>`)
  }
  mesh.material.customProgramCacheKey = () => 'wildflower-breeze'
}

function flowerPose(random) {
  const yaw=(random()-.5)*1.6, pitch=(random()-.5)*.76
  return {
    u:[Math.cos(yaw),0,-Math.sin(yaw)],
    v:[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)],
    n:[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)]
  }
}

function petal(flora, center, pose, angle, length, width, color, curl) {
  const c=Math.cos(angle), s=Math.sin(angle)
  const radial=pose.u.map((v,i)=>v*c+pose.v[i]*s)
  const side=pose.u.map((v,i)=>-v*s+pose.v[i]*c)
  const at=(t,w)=>center.map((v,i)=>v+radial[i]*length*t+side[i]*width*w+pose.n[i]*(Math.sin(t*Math.PI)*curl+t*t*curl*.8))
  const stages=[[.09,.11],[.28,.52],[.53,.88],[.76,1],[.93,.82],[1,.34]]
  for (let i=1;i<stages.length;i++) {
    const [a,aw]=stages[i-1], [b,bw]=stages[i]
    const leftA=at(a,-aw), rightA=at(a,aw), leftB=at(b,-bw), rightB=at(b,bw)
    flora.triangle(leftA,leftB,rightB,color)
    flora.triangle(leftA,rightB,rightA,color)
  }
  // A shallow cleft at the rounded tip reads as a real petal, not a sharp star.
  flora.triangle(at(1,-.34),at(.97,0),at(1,.34),color)
}

function shoot(green, foot, head, random, shade) {
  const mid=[foot[0]+(head[0]-foot[0])*.34,head[1]*.54,foot[2]+(head[2]-foot[2])*.34]
  green.rod(foot,mid,.0037,shade,.0031,6)
  green.rod(mid,head,.0031,shade,.0018,6)
  for (const side of [-1,1]) {
    const y=head[1]*(.26+.15*random())
    const x=foot[0]+(head[0]-foot[0])*.25
    const z=foot[2]+(head[2]-foot[2])*.25
    const span=.042+.038*random()
    const root=[x,y,z], tip=[x+side*span,y+.015,z-.012]
    green.rod(root,tip,.0012,0x82996c,.0004,4)
    for (let i=0;i<3;i++) {
      const t=.24+i*.22
      const base=[x+side*span*t,y+.015*t,z-.012*t]
      const reach=span*(.30-i*.055)
      for (const face of [-1,1]) {
        const point=[base[0]+side*reach*.48,base[1]+.012,base[2]+face*reach*.52]
        const tiplet=[base[0]+side*reach,base[1]+.017,base[2]+face*reach*.72]
        green.triangle(base,point,tiplet,shade)
      }
    }
  }
}

function flower(green, flora, hearts, x, z, height, size, kind, random) {
  const foot=[x,0,z], bend=(random()-.5)*.075
  const head=[x+bend,height,z+(random()-.5)*.05]
  const greens=[0x5d7651,0x758967,0x6b8358,0x4c735a]
  shoot(green,foot,head,random,greens[Math.floor(random()*greens.length)])
  const white=[0xfbf6eb,0xfff9ef,0xf1f1e9,0xf7f2e6]
  const apricot=[0xf2bd99,0xe7aa94,0xf9d5aa,0xf5c3a5]
  const yellow=[0xf4d269,0xeec66a,0xf8df83,0xe5b65e]
  const colors=kind===0 ? white : kind===1 ? apricot : yellow
  if (kind===3) {
    hearts.ellipsoid(head,[size*.25,size*.47,size*.25],0xe8bd98,[.28,random()*6.28,0],8)
    green.ellipsoid([head[0],height-size*.3,head[2]],[size*.23,size*.17,size*.23],0x70845d,[0,0,0],7)
    return
  }
  const pose=flowerPose(random)
  const petals=kind===2 ? 12 : 10+Math.floor(random()*3)
  const offset=random()*6.283
  for (let i=0;i<petals;i++) {
    const angle=offset+i*6.283/petals+(random()-.5)*.08
    const length=size*(.83+.25*random())
    petal(flora,head,pose,angle,length,size*(.18+.035*random()),colors[(i+Math.floor(random()*3))%colors.length],.004+.008*random())
  }
  const core=kind===0 ? 0xe4be72 : kind===1 ? 0xce9173 : 0xd3a44b
  const center=head.map((v,i)=>v+pose.n[i]*size*.18)
  hearts.ellipsoid(center,[size*.19,size*.18,size*.15],core,[0,0,0],9)
  for (let i=0;i<7;i++) {
    const a=offset+i*6.283/7
    const dot=center.map((v,j)=>v+(pose.u[j]*Math.cos(a)+pose.v[j]*Math.sin(a))*size*.11+pose.n[j]*size*.14)
    hearts.ellipsoid(dot,[size*.026,size*.026,size*.026],kind===0 ? 0xffe4a2 : 0xf6d18c,[0,0,0],5)
  }
}

export function wildflowers({ room, id, fx }) {
  if (!['2021-13','2022-02-26','2022-01-16'].includes(id)) return
  let seed=id==='2021-13' ? 193 : id==='2022-02-26' ? 306 : 119
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const green=scenery(room,'Wildflowers | fine stems and feathered leaves',{roughness:1,doubleSide:true})
  const flora=scenery(room,'Wildflowers | curved notched petals',{roughness:.98,doubleSide:true})
  const hearts=scenery(room,'Wildflowers | pollen hearts and buds',{roughness:1})
  const sparse=id==='2022-01-16', corridor=id==='2022-02-26' ? .93 : .45
  const clusters=sparse ? 4 : 10
  for (const side of [-1,1]) for (let group=0;group<clusters;group++) {
    const anchor=side*(corridor+.13+random()*(sparse ? 1.28 : 1.53))
    const depth=-1.28+random()*2.23
    const count=sparse ? 5+Math.floor(random()*5) : 7+Math.floor(random()*7)
    for (let i=0;i<count;i++) {
      const x=anchor+(random()+random()-1)*.26
      const z=depth+(random()+random()-1)*.31
      if (Math.abs(x)<corridor || Math.abs(x)>2.35 || z < -1.35 || z>1.1) continue
      if (z>.48 && Math.abs(x)<(id==='2022-02-26' ? 1.12 : .64)) continue
      const near=z>.45
      const h=(near ? .15 : .09)+random()*.28
      const size=(near ? .039 : .031)+random()*(near ? .033 : .027)
      const roll=random()
      const kind=roll<.64 ? 0 : roll<.78 ? 1 : roll<.92 ? 2 : 3
      flower(green,flora,hearts,x,z,h,size,kind,random)
    }
  }
  if (id !== '2022-02-26') {
    // Loose sprays along the far edge frame the path without touching the shoes.
    for (const side of [-1,1]) {
      for (let i=0;i<28;i++) {
        const x=side*(.51+.98*random()), z=-.85-.82*random()
        const h=.14+.34*random()*(.5+Math.min(.58, Math.abs(x)-.48))
        flower(green,flora,hearts,x,z,h,.027+.018*random(),i%4===1 ? 2 : 0,random)
      }
    }
  }
  for (const mesh of [green.finish(),flora.finish(),hearts.finish()]) breeze(mesh,fx?.seconds)
}
