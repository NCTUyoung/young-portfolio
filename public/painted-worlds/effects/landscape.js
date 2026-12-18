import * as T from '../vendor/three-gallery.js'

// Bend the distant illustration around the orbit, keeping a continuous waterline
// on both sides of the authored shot. The sky fades into the room colour above.
export function horizon(room, texture, {radius, width, height, y, sky, tint = 0xffffff, inverted = false}) {
  if (!texture) return
  const segments = 144
  const geometry = new T.PlaneGeometry(1, height, segments, 2)
  const {position, uv} = geometry.attributes
  for (let i=0;i<position.count;i++) {
    const a = position.getX(i)*2*Math.PI
    const span = width/radius
    const turn = Math.asin(Math.sin(a))
    const u = turn / Math.PI + (1/span-1/Math.PI)*Math.sin(2*turn)*.5
    uv.setX(i,.5+u)
    // Continue the faded skyline over the zenith on tall phones.
    const cap = i <= segments
    const top = i < (segments+1)*2
    uv.setY(i, top !== inverted ? 1 : 0)
    const r = cap ? 0 : radius
    position.setXYZ(i, r*Math.sin(a), y+(cap ? radius*3 : top ? height*.5 : -height*.5), -r*Math.cos(a))
  }
  const material = new T.MeshBasicMaterial({map:texture,side:2,toneMapped:false,depthWrite:false,fog:false,color:tint})
  material.onBeforeCompile = shader => {
    shader.uniforms.upperSky = {value:new T.Color(sky)}
    shader.uniforms.skyInverted = {value:Number(inverted)}
    shader.fragmentShader = 'uniform vec3 upperSky; uniform float skyInverted;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb,upperSky,smoothstep(.78,.997,mix(vMapUv.y,1.-vMapUv.y,skyInverted)));
    `)
  }
  const view = new T.Mesh(geometry,material)
  view.name = 'Landscape | continuous painted horizon'
  view.renderOrder = -1
  view.raycast = () => {}
  room.add(view)
}

// Shared elevation for roots, ground, ripening grasses and herbaceous plants.
export function orchardFloor(field) {
  return (x,z) => {
    const distance = Math.hypot(x,z)
    const rise = Math.min(1,Math.max(0,(distance-1.55)*.32))
    const path = field ? Math.min(1,Math.max(0,Math.abs(x)-.68)) : 1
    return -.009+path*rise*rise*(3-2*rise)*(
      .22+.115*Math.sin(.82*x+z*.53)+.12*Math.cos(.91*x-z*.81)+.024*Math.cos(4*x-3*z))
  }
}

const fieldNoise = `
  varying vec3 fieldPosition;
  varying float canopy;
  float grassSeed(vec2 x) {
    vec3 a=fract(vec3(x.xyx)*vec3(.117,.101,.269));
    a+=dot(a,a.zyx+19.71);
    return fract((a.x+a.y)*a.z);
  }
  float meadowNoise(vec2 p) {
    vec2 a=floor(p),d=smoothstep(0.,1.,fract(p));
    return mix(mix(grassSeed(a),grassSeed(a+vec2(1,0)),d.x),
      mix(grassSeed(a+vec2(0,1)),grassSeed(a+1.),d.x),d.y);
  }
`
export function meadow(room, rand, interior, field, soil, seconds, roots) {
  const terrain = new T.PlaneGeometry(28,28,176,176)
  terrain.rotateX(-Math.PI/2)
  const pos=terrain.attributes.position
  const shade = new Float32Array(pos.count)
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i)
    pos.setY(i,soil(x,z))
    let value = 1
    for (const [rx,rz,h] of roots) {
      const u=(x-rx)/h, v=(z-rz)/h
      const base = Math.exp(-100*(u*u+v*v))
      const crown = Math.exp(-8*((u-.24)**2+(v+.16)**2))
      value *= 1-.48*base-.30*crown
    }
    shade[i]=value
  }
  terrain.setAttribute('boughShade', new T.BufferAttribute(shade,1))
  terrain.computeVertexNormals()
  const earth=new T.MeshStandardMaterial({roughness:1,side:2})
  earth.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float boughShade; varying float canopy; varying vec3 fieldPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      fieldPosition=position;
      canopy=boughShade;
    `)
    shader.fragmentShader=fieldNoise+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=fieldPosition.xz;
      float v=.50*meadowNoise(p*1.3)+.27*meadowNoise(p*4.6)+.15*meadowNoise(p*15.6)+.08*meadowNoise(p*67.);
      float fringe=.6*meadowNoise(p*7.1)+.4*meadowNoise(p*34.);
      float sun=smoothstep(.39,.66,v);
      float grass=meadowNoise(p*vec2(124.,79.));
      vec3 turf=mix(vec3(.097,.19,.085),vec3(.42,.505,.166),sun*.78+.22*fringe);
      float d = abs(p.x-.19*sin(p.y*1.7)+.14*sin(2.*p.y))+.22*(fringe-.5);
      float road=(1.-smoothstep(.23,.52,d))*(1.-smoothstep(.45,3.4,-p.y));
      vec3 ground=mix(turf,vec3(.69,.57,.334),.54*road);
      float contact=exp(-dot(p*vec2(3.,4.),p*vec2(3.,4.)));
      diffuseColor.rgb=ground*(.77+.28*grass+.2*fringe)*(1.-.36*contact)*canopy;
    `)
  }
  const ground = new T.Mesh(terrain,earth)
  ground.name='Meadow | dappled turf and footpath'
  ground.receiveShadow=true
  ground.raycast=()=>{}
  room.add(ground)

  // Curved blades are planted in drifts, with a few slender seed heads. A
  // single indexed mesh retains the root-to-tip gradient at every distance.
  const positions=[], colors=[], flex=[], indices=[]
  const base=new T.Color(0x375c40), middle=new T.Color(0x78a259),tip=new T.Color(0xdbdd84)
  const pigment=new T.Color()
  const emit=(x,y,z,f,t)=>{
    positions.push(x,y,z)
    if(t<.53) pigment.copy(base).lerp(middle,t/.53)
    else pigment.copy(middle).lerp(tip,(t-.53)/.47)
    colors.push(pigment.r,pigment.g,pigment.b)
    flex.push(f)
  }
  const clusters=interior ? 850 : 5250
  for(let i=0;i<clusters;i++) {
    const x=(rand()-.5)*(i<clusters*.46 ? 5.6 : 15)
    const z=interior ? -3.29-rand()*5.7 : i<clusters*.46 ? 1.6-rand()*4.25 : 3.1-rand()*12.4
    const d=Math.abs(x-.16*Math.sin(z*1.7))
    if (field ? Math.abs(x)<.86&&z> -4.2 : d<.33+rand()*.21&&z> -2.22) continue
    const wave=.5+.23*Math.sin(x*3.2+z*.61)+.21*Math.cos(z*4.3+x*.85)
    if (rand()>wave+.42) continue
    const reach=(.036+rand()*.093)*(1+wave*.57)
    const shade=.19+.56*wave+.23*rand()
    const count=3+Math.floor(rand()*6)
    for(let k=0;k<count;k++){
      const a=rand()*Math.PI*2, t=x+.085*Math.sin(a), u=z+.07*Math.cos(a)
      const y=soil(t,u)-.005, h=reach*(.53+.59*rand())
      const width=(.002+.0058*rand())*(1+Math.max(0,-z)*.072)
      const dx=width*Math.cos(a), dz=width*Math.sin(a)
      const bendX=h*(.27+.41*Math.sin(a)),bendZ=h*.54*Math.cos(a)
      const n=positions.length/3
      emit(t-dx,y,u+dz,0,shade*.23)
      emit(t+dx,y,u-dz,0,shade*.32)
      emit(t-dx*.56+bendX*.32,y+h*.65,u+dz*.56+bendZ*.32,.28*h,shade*.80)
      emit(t+dx*.56+bendX*.32,y+h*.65,u-dz*.56+bendZ*.32,.28*h,shade*.86)
      emit(t+bendX,y+h,u+bendZ,h,Math.min(1,shade+.14))
      indices.push(n,n+1,n+2,n+2,n+1,n+3,n+2,n+3,n+4)
    }
  }
  const grass=new T.BufferGeometry()
  grass.setAttribute('position',new T.BufferAttribute(new Float32Array(positions),3))
  grass.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  grass.setAttribute('flex',new T.BufferAttribute(new Float32Array(flex),1))
  grass.setIndex(indices)
  const finish=new T.MeshBasicMaterial({vertexColors:true,side:2,toneMapped:false})
  finish.onBeforeCompile=shader=>{
    shader.uniforms.seconds=seconds
    shader.vertexShader='attribute float flex; uniform float seconds;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float gust=sin(seconds*1.34+position.z*2.25+1.3*position.x);
      transformed.x+=flex*(.18*gust+.054*sin(3.72*seconds+6.92*position.x));
      transformed.y-=flex*.041*abs(gust);
    `)
  }
  const tuft = new T.Mesh(grass,finish)
  tuft.name='Meadow | bent grass ribbons'
  tuft.raycast=()=>{}
  room.add(tuft)
}
