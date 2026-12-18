import * as T from '../vendor/three-gallery.js'

// The two large roses are made of separate shells in the original set.
// Read their extents in the model's own coordinates and fit thin whorls to
// the same pedicels. No changes are made to the portrait or the floral crown.
export function pearlRoses(primary) {
  const petals = []
  primary.traverse(node => {
    if (/^Cupped_coral_rose_petal\d*$/.test(node.name)) petals.push(node)
  })
  if (petals.length !== 60) return
  primary.updateMatrixWorld(true)
  const inverse = primary.matrixWorld.clone().invert()
  for (let k=0;k<2;k++) {
    let bounds
    for (const part of petals.slice(k*30,k*30+30)) {
      part.traverse(node=>{
        if (!node.isMesh) return
        const geometry = node.geometry
        if (!geometry.boundingBox) geometry.computeBoundingBox()
        const box = geometry.boundingBox.clone().applyMatrix4(node.matrixWorld)
        if (bounds) bounds.union(box)
        else bounds=box
      })
      part.visible = false
    }
    bounds.applyMatrix4(inverse)
    const center = bounds.getCenter(new T.Vector3())
    const size = bounds.getSize(new T.Vector3())
    const bloom = gardenRose(k)
    bloom.position.copy(center)
    bloom.scale.set(size.x*.5,size.y*.50,size.z)
    bloom.rotation.set(-.10,.05,k ? -.42 : .18)
    primary.add(bloom)
  }
}

function gardenRose(seed) {
  const pos=[], colors=[], idx=[]
  const heart=new T.Color(0x762941), shadow=new T.Color(0xba4d74)
  const petal=new T.Color(seed ? 0xda7892 : 0xe38da9)
  const silk=new T.Color(0xffe5dd), pigment=new T.Color()
  const rows=12, cols=20
  const spiral=[ [8,1,.16,.91], [7,.825,.30,.99], [6,.65,.39,1.03],
    [5,.48,.425,1.11], [5,.34,.44,1.17], [4,.22,.48,1.31], [3,.126,.46,1.42], [3,.065,.45,1.53] ]
  for(const [layer,[count,radius,depth,halfArc]] of spiral.entries()){
    const open=Math.max(.07,1-layer*.185)
    for(let j=0;j<count;j++){
      const first=pos.length/3
      const phase=j*2.399+layer*1.98+seed*1.23
      const angle=2*Math.PI*j/count+layer*1.67+.11*Math.sin(phase)
      const r=radius*(.95+.065*Math.sin(phase*3.7))
      const rise=depth+.043*Math.cos(phase*2.6)
      for(let row=0;row<=rows;row++) {
        const t=row/rows, lip=t*t*t*t
        for(let col=0;col<=cols;col++){
          const w=2*col/cols-1, shoulder=1-w*w
          const edge=.018*Math.sin(6*w+phase)+.016*Math.sin(12*w+phase*1.6)
          const a=angle+halfArc*w*(.41+.59*Math.sin(1.56*t))+.54*(1-t)
          const fold=lip*(.5+.42*Math.sin(3*w+phase))
          const span=r*(.12+.88*Math.sin(t*1.62))*(1-.36*w*w+.061*Math.sin(3*w+phase)*t)
          const radial=span*(1-.23*(1-open)*lip+.085*fold*open+edge*t)
          const z=-.50+(.48+rise)*t*(1-.25*w*w)+.12*w*t-.18*fold*open+edge*lip*open
          pos.push(radial*Math.cos(a),radial*Math.sin(a),z)
          const warmth=.91+.09*Math.cos(phase)
          pigment.copy(heart).lerp(shadow, Math.min(1,.19+.77*t))
          pigment.lerp(petal,Math.pow(t,1.6)*(.47+.46*open)*(.79+.21*shoulder))
          pigment.lerp(silk,Math.pow(t,7)*(.26+.42*open)*(.7+.28*Math.sin(phase+2*w)))
          pigment.multiplyScalar(warmth*(.84+.16*shoulder+.022*Math.sin(40*w+phase+t*2)))
          colors.push(pigment.r,pigment.g,pigment.b)
          if(row && col){
            const v=first+row*(cols+1)+col
            idx.push(v-cols-2,v-1,v,v-cols-2,v,v-cols-1)
          }
        }
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(pos),3))
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(colors),3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:2,roughness:.87})
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*(.29+.1*(1.-abs(normal.z)));
    `)
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Pearl | garden rose '+seed
  mesh.raycast=()=>{}
  mesh.receiveShadow=true
  return mesh
}
