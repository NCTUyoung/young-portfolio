import * as T from '../vendor/three-gallery.js'

// Thin, curved heart-shaped blades replace the thick foliage on the authored
// sunflower model. Each leaf has its own colour and a raised central vein.
export function sunflowerLeaves(room, plant, seconds) {
  plant.traverse(node => {
    if (node.isMesh && /^helianthus_(foliage_|leaf_)/.test(node.name)) node.visible = false
    if (node.name === 'helianthus_stem_fibrous_green') {
      // Continue the cut stalks below soil level and soften their dark edges.
      const position = node.geometry.attributes.position
      for (let i=0; i<position.count; i++) {
        if (position.getY(i)<.07) position.setY(i,-.018)
      }
      position.needsUpdate = true
      node.material.emissive.setHex(0x283816)
      node.material.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec3 stalk;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nstalk=position;')
        shader.fragmentShader = 'varying vec3 stalk;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          float fibre=sin(512.*stalk.x+271.*stalk.z-29.*stalk.y);
          diffuseColor.rgb*=.95+.14*fibre+.07*sin(163.*stalk.x+127.*stalk.z);
        `)
      }
    }
  })
  const positions=[], colors=[], indices=[]
  const veins=[], veinColors=[], veinIndices=[]
  const green=new T.Color()
  function vertex(p,c,wire=false) {
    const a=wire?veins:positions, b=wire?veinColors:colors
    const n=a.length/3
    a.push(...p)
    if (c.isColor) green.copy(c)
    else green.setHex(c)
    b.push(green.r,green.g,green.b)
    return n
  }
  // Keep the original eight stalks and the 24 petioles exported by Blender.
  // Each blade starts a little way along the petiole and follows its tip.
  const stalks = [
    [-1.12,-.10,1.36,1,-.08],[-.88,-1.12,1.19,.75,.09],
    [-1.53,-1.75,1.59,.80,-.12],[-.96,.51,.83,.69,-.06],
    [.888,-.51,1.34,1.02,.07],[1.245,-1.468,1.62,.84,.12],
    [1.57,-.71,1.07,.78,.06],[.945,.598,.89,.70,.05]
  ]
  const leaves=[]
  for (const [k,[x,z,h,s,lean]] of stalks.entries()) {
    for (const [l,t] of [.34,.49,.63].entries()) {
      const side = l === 1 || (l === 2 && k%2 === 0) ? 1 : -1
      const offset = side*(.25+.045*((k+l)%3))*s
      const anchor = [x+lean*(.13+.69*t),h*(.29+.63*t),z+.005-.115*t]
      const base = [anchor[0]+offset*.3,anchor[1]+.025,anchor[2]+.01]
      const delta = [offset*.7,.01+.055*l,.055*(l-1)-.01]
      leaves.push({base,delta,side,s})
    }
  }
  leaves.forEach(({base,delta,side,s},n)=>{
    const width=s*(.082+.012*Math.sin(n*1.9))
    const roll=.43*Math.sin(n*2.67+.38)
    const length=Math.hypot(delta[0],delta[2])
    const perp=[delta[2]/length,0,-delta[0]/length]
    const rows=28, cols=8, start=positions.length/3
    for(let i=0;i<=rows;i++){
      const t=i/rows
      const heart=Math.pow(Math.sin(Math.PI*t),.66)*(1+.22*Math.cos(Math.PI*t))
      for(let j=0;j<=cols;j++){
        const v=j/cols*2-1
        const serration=1 + .044*Math.sin(18*Math.PI*t+v*3)*Math.abs(v)
        const across=v*width*heart*serration
        const p=[base[0]+delta[0]*t+perp[0]*across,
          base[1]+delta[1]*t+roll*across-(.021+.024*v*v)*heart-.005*Math.sin(19*t-2*v)*heart,
          base[2]+delta[2]*t+perp[2]*across+side*.008*v*v*heart]
        const rib = Math.pow(Math.max(0, Math.cos(t*29 - Math.abs(v)*4.4)), 8)
        const light=.35+.22*t+.18*(1-v*v)+.12*rib+.08*Math.sin(17*t+n)
        const c=new T.Color(0x183e22).lerp(new T.Color(0x8bb049),Math.min(.92,light))
        vertex(p,c)
      }
    }
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=start+i*(cols+1)+j,b=a+cols+1
      indices.push(a,b,a+1,b,b+1,a+1)
    }
    const center=[]
    for(let i=0;i<=rows;i++){
      const at=start+i*(cols+1)+cols/2
      const p=positions.slice(at*3,at*3+3)
      p[1]+=.004
      center.push(vertex(p,0xa2b76e,true))
      center.push(vertex([p[0]+perp[0]*.003,p[1],p[2]+perp[2]*.003],0x71904b,true))
      if(i){
        const a=center[(i-1)*2],b=center[i*2]
        veinIndices.push(a,a+1,b,a+1,b+1,b)
      }
    }
  })
  function mesh(name,p,c,idx){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3))
    g.setAttribute('color',new T.BufferAttribute(new Float32Array(c),3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:2})
    const flex = new Float32Array(p.length/3)
    const stride = p===positions ? 9 : 2
    for(let k=0;k<flex.length;k++) flex[k]=Math.sin(Math.PI*(Math.floor(k/stride)%29)/28)
    g.setAttribute('blade',new T.BufferAttribute(flex,1))
    m.onBeforeCompile = shader => {
      shader.uniforms.gardenSeconds=seconds
      shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=.31*diffuseColor.rgb;
      `)
      shader.vertexShader = 'uniform float gardenSeconds; attribute float blade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        transformed.y+=.009*blade*sin(position.x*6.+position.y*3.2+gardenSeconds*1.7);
      `)
    }
    const obj=new T.Mesh(g,m)
    obj.name=name
    obj.receiveShadow=true
    room.add(obj)
  }
  mesh('Sunflowers | thin curved leaves',positions,colors,indices)
  mesh('Sunflowers | raised leaf veins',veins,veinColors,veinIndices)
}
