import * as T from '../vendor/three-gallery.js'
import { scenery } from './scenery.js'

// A crown grows from forked boughs. Every leaf has a folded midrib and a
// tapered outline. There are no transparent images or camera-facing planes.
export function grove(room, spec, rand, soil, seconds) {
  const wood = scenery(room,'Grove | bark, roots and branch forks',{roughness:.97})
  const positions=[], colors=[], indices=[], roots=[]
  const tau=Math.PI*2
  const gold = spec.cafe
  const light = new T.Color(gold ? 0xf6c566 : 0xdde384)
  const green = new T.Color(gold ? 0xb17144 : 0x799b50)
  const dark = new T.Color(gold ? 0x633f45 : 0x1c4841)
  const pigment = new T.Color()
  function vertex(x,y,z,t) {
    positions.push(x,y,z)
    colors.push(pigment.r*t,pigment.g*t,pigment.b*t)
  }
  function leaf(x,y,z,size,a,lift,shade) {
    const dx=Math.cos(a)*size, dz=Math.sin(a)*size, dy=size*lift
    const i=positions.length/3, fold=(rand()-.48)*.36
    const w=.17+rand()*.13
    const hue=Math.max(0, Math.min(1,shade+(rand()-.5)*.38))
    if(hue<.62) pigment.copy(dark).lerp(green,hue/.62)
    else pigment.copy(green).lerp(light,(hue-.62)/.38)
    // Stagger the two lobes, with a raised spine and a drooping point.
    vertex(x,y,z,.62)
    vertex(x+dx*.21-dz*w*.78,y+dy*.21+size*(.095+.7*fold),z+dz*.21+dx*w*.78,.82)
    vertex(x+dx*.51-dz*w,y+dy*.51+size*(.126+fold),z+dz*.51+dx*w,.97)
    vertex(x+dx*.77-dz*w*.56,y+dy*.77+size*(.082+.4*fold),z+dz*.77+dx*w*.56,1.04)
    vertex(x+dx,y+dy-size*.056,z+dz,1.12)
    vertex(x+dx*.73+dz*w*.68,y+dy*.73+size*(.099-.5*fold),z+dz*.73-dx*w*.68,.95)
    vertex(x+dx*.44+dz*w,y+dy*.44+size*(.133-fold),z+dz*.44-dx*w,.85)
    vertex(x+dx*.18+dz*w*.66,y+dy*.18+size*(.082-.65*fold),z+dz*.18-dx*w*.66,.74)
    vertex(x+dx*.47,y+dy*.47+size*.19,z+dz*.47,1.13)
    for (let j=0;j<8;j++) indices.push(i+j,i+(j+1)%8,i+8)
  }
  function tree(x,z,h,width,lean,seed) {
    const y=soil(x,z)-.056
    roots.push([x,z,h])
    const point=(u,v,w)=>[x+h*(u+v*lean),y+h*v,z+h*w]
    const bend=.012+rand()*.028, twist=(rand()-.5)*.12
    const base=point(0,0,0), knee=point(-bend,.20,twist*.46), fork=point(-bend*.63,.42,twist)
    const bark=seed%2 ? 0x796959 : 0x67564f
    wood.rod(base,knee,h*.039,bark,h*.024,10)
    wood.rod(knee,fork,h*.025,bark,h*.019,9)
    wood.ellipsoid(knee,[h*.025,h*.027,h*.025],bark,[0,0,0],9)
    wood.ellipsoid(fork,[h*.019,h*.022,h*.019],bark,[0,0,0],8)
    for (let i=0;i<5;i++) {
      const a=tau*i/5+rand()*.51
      wood.rod(point(0,.085,0),point(.083*Math.cos(a),.003,.083*Math.sin(a)),h*.022,bark,h*.004,6)
    }
    const n=8+Math.floor(rand()*4)
    for(let i=0;i<n;i++) {
      const a=seed+i*2.39996+rand()*.32
      const progress=i/(n-1)
      const reach=(.53+.48*rand())*width*(1-.77*progress)
      const v=.52+progress*.40+.09*rand()
      const origin=i===0 ? knee : fork
      const ax=Math.cos(a)*reach, az=Math.sin(a)*reach
      const joint=point(ax*.43-bend*.7,v*.73+.038,az*.39+twist)
      const elbow=point(ax*.85-bend*.2,v-.062,az*.80+twist)
      wood.rod(origin,joint,h*(.009+.006*progress),bark,h*.007,7)
      wood.rod(joint,elbow,h*.008,bark,h*.004,6)
      // A mixture of outward and upright shoots gives an uneven silhouette.
      for(let j=0;j<5;j++) {
        const b=a+(j-2)*.88+rand()*.55, d=width*(.18+rand()*.41)
        const u=ax*.86+Math.cos(b)*d, w=az*.81+twist+Math.sin(b)*d
        const top=v+.05+rand()*.11-.051*Math.abs(j-2)
        const tip=point(u,top,w)
        wood.rod(j===4 ? joint : elbow,tip,h*.0037,0x84755d,h*.0006,4)
        const r=(.074+rand()*.08)*Math.min(1.15,width*3.7)
        const tint=rand()*.27-.13
        for(let k=0;k<46;k++) {
          const t=rand()*tau, radial=Math.sqrt(rand())*r
          const du=radial*Math.cos(t),dw=radial*Math.sin(t)
          const dv=(rand()-.39)*.88*Math.sqrt(r*r-radial*radial)+du*.21
          const [px,py,pz]=point(u+du,top+dv,w+dw)
          const shade=.33+(top-.66)*.76+dv*3.4-du*1.4+tint-.24*Math.max(0,w)
          leaf(px,py,pz,h*(.021+.033*rand()),t+rand()*1.3,(rand()-.61)*1.14,shade)
        }
      }
    }
  }

  // Overlapping clusters at different depths, with a wedge of sky down
  // the centre of the portrait. Dimensions are in the room's world units.
  const spring=spec.seed===23
  const field=spec.seed===36
  const layout=spring ? [
    [-5.46,-3.72,4.76,.35,.08],[-3.2,-3.08,3.9,.32,.11],
    [-2.52,-5.4,2.07,.36,-.15],[-1.71,-7.6,1.64,.3,-.11],
    [2.52,-6.22,2.55,.34,.08],[3.09,-4.32,3.65,.29,-.12],
    [4.5,-3.56,4.95,.34,.07],[6.24,-5.04,3.18,.34,-.04]
  ] : [
    [-6.5,-.44,1.33,.36,-.05],[-4.7,.46,1.2,.32,.07],[-3.56,-2.08,.76,.4,.09],
    [-2.19,-1.26,.87,.31,-.064],[-1.76,-2.8,.72,.36,-.13],
    [1.96,-3.12,.69,.35,.079],[2.76,-1.75,1.07,.34,.13],[4.02,-.13,1.43,.3,-.1],
    [5.7,-.64,1.13,.34,.17],[7.43,-1.93,.86,.28,.05]
  ]
  for (const [i,[x,z,h,w,lean]] of layout.entries()) {
    tree(x,spring ? z : spec.depth+z,spring ? h : h*spec.height*(field ? 1.18 : 1.11),w,lean,i*1.4)
  }
  const trunk = wood.finish()
  trunk.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 cambium;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncambium=position;')
    shader.fragmentShader = 'varying vec3 cambium;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 p=cambium;
      float flow=p.x*.83+p.z*.56+.031*sin(4.*p.y+4.2*p.z)+.006*cos(14.*p.y+p.x*2.);
      float fine=sin(flow*389.+sin(p.z*97.+p.y*9.));
      float streak=sin(flow*156.+.8*cos(flow*55.+p.y*5.));
      float lichen=smoothstep(.3,.9,sin(p.z*55.+p.x*41.+p.y*15.)+.4*fine);
      diffuseColor.rgb*=(.98+.14*streak+.074*fine);
      diffuseColor.rgb+=vec3(.09,.096,.046)*lichen;
      diffuseColor.rgb*=mix(.75,1.13,smoothstep(.10,.63,p.y));
    `)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3))
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  geometry.setIndex(indices)
  const finish=new T.MeshBasicMaterial({side:2,vertexColors:true,toneMapped:false})
  finish.onBeforeCompile=shader=>{
    shader.uniforms.gardenTime=seconds
    shader.vertexShader='uniform float gardenTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wind=.014*sin(gardenTime*1.34+position.x*1.35+position.z*.84);
      float tremor=.005*sin(gardenTime*3.3+position.y*6.+position.x*8.1);
      transformed.x+=(wind+tremor)*min(position.y,2.);
      transformed.y+=tremor*.8;
    `)
  }
  const mesh=new T.Mesh(geometry,finish)
  mesh.name='Grove | folded deciduous leaves'
  mesh.raycast=()=>{}
  room.add(mesh)
  return roots
}
