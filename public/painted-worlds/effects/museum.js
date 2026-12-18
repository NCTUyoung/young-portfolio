import { wallAngles } from '../hall-hanging.js'
import { entrance } from './entrance.js'
import * as T from '../vendor/three-gallery.js'

const country = ['2021-e39','2022-07-12','2021-13','2022-01-16','2022-02-26']
const interior = ['2021-e39','2022-07-12','2021-01-14','2023-31','2024-55','2023-51','stage','mirror','2024-23','2024-28','solitude','porsche-356','cosplayer']

export function textureList(id) {
  if (id === 'hall') return ['stone','walnut','verde','paris','dome','runner']
  const names = []
  if (country.includes(id)) names.push('provence')
  if (id === '2022-15') names.push('forest')
  if (id === '2024-28') names.push('mosaic')
  if (id === '2022-23') names.push('rose')
  if (['2023-20','2023-22'].includes(id)) names.push('sea')
  if (interior.includes(id)) names.push('stone','walnut')
  return names
}

function screen(counter) {
  const paper = document.createElement('canvas')
  paper.width = 700
  paper.height = 480
  const ctx = paper.getContext('2d')
  ctx.fillStyle = '#0b3837'
  ctx.fillRect(0,0,700,480)
  ctx.strokeStyle = '#d5b176'
  ctx.lineWidth = 3
  ctx.strokeRect(19,19,662,442)
  ctx.fillStyle = '#dfc088'
  ctx.textAlign = 'center'
  ctx.font = '38px Georgia,serif'
  ctx.fillText('M U S É E    Y O U N G',350,102)
  ctx.fillRect(80,142,540,2)
  ctx.font = '600 86px "PMingLiU",serif'
  ctx.fillStyle = '#fff8e3'
  ctx.fillText('免費入館',350,267)
  ctx.font = '37px Georgia,serif'
  ctx.fillText('ENTRÉE   LIBRE',350,348)
  ctx.fillStyle = '#d5b176'
  ctx.fillRect(300,400,100,3)
  const map = new T.TextureLoader().load(paper.toDataURL())
  map.colorSpace = T.SRGBColorSpace
  const display = new T.Mesh(new T.PlaneGeometry(.613,.424),new T.MeshBasicMaterial({map,toneMapped:false}))
  display.position.set(-3.62,1.60,5.529)
  counter.add(display)
}

function floorPlan(counter) {
  const paper = document.createElement('canvas')
  paper.width = 1024
  paper.height = 980
  const ctx = paper.getContext('2d')
  const ink = '#174239'
  ctx.fillStyle = '#fbf0d7'
  ctx.fillRect(0,0,1024,980)
  ctx.strokeStyle = '#a47c3e'
  ctx.lineWidth = 5
  ctx.strokeRect(14,14,996,952)
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 56px "PMingLiU",serif'
  ctx.fillText('展 廳 導 覽',512,85)
  ctx.font = '32px Georgia,serif'
  ctx.fillText('P L A N    D U    M U S É E',512,150)
  ctx.translate(512,540)
  for (const r of [242,265]) {
    ctx.beginPath()
    for(let i=0;i<10;i++) {
      const a = (i+.5)*Math.PI/5
      ctx.lineTo(-Math.sin(a)*r,-Math.cos(a)*r)
    }
    ctx.closePath()
    ctx.stroke()
  }
  ctx.font = '600 42px Georgia,serif'
  for (const [name,angle] of Object.entries(wallAngles)) {
    const a = angle*Math.PI/180
    ctx.fillText(name.startsWith('archive') ? '2018' : name,-338*Math.sin(a),-315*Math.cos(a))
    ctx.save()
    ctx.rotate(-a)
    ctx.fillRect(-68,-252,136,23)
    ctx.restore()
  }
  ctx.fillRect(-113,-72,20,65)
  ctx.fillRect(93,-72,20,65)
  ctx.fillRect(-112,89,86,38)
  ctx.fillRect(26,89,86,38)
  ctx.beginPath()
  ctx.arc(0,0,42,0,Math.PI*2)
  ctx.fill()
  ctx.fillStyle = '#a12f25'
  ctx.beginPath()
  ctx.arc(65,155,14,0,Math.PI*2)
  ctx.fill()
  ctx.font = '600 38px "PMingLiU",serif'
  ctx.fillText('入口',0,329)
  const map = new T.TextureLoader().load(paper.toDataURL())
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const plan = new T.Mesh(new T.PlaneGeometry(1.114,1.069),new T.MeshBasicMaterial({map,toneMapped:false}))
  plan.position.set(1.95,1.75,5.083)
  counter.add(plan)
}

function lettering(room, x, title, caption) {
  const paper = document.createElement('canvas')
  paper.width = 1536
  paper.height = 234
  const ctx = paper.getContext('2d')
  ctx.fillStyle = '#12332f'
  ctx.fillRect(0,0,paper.width,paper.height)
  ctx.strokeStyle = '#bb9354'
  ctx.lineWidth = 5
  ctx.strokeRect(5,5,1526,224)
  ctx.lineWidth = 1.8
  ctx.strokeRect(16,16,1504,202)
  for (const x of [172,1364]) {
    ctx.save()
    ctx.translate(x,117)
    for (let i=0;i<12;i++) {
      ctx.rotate(Math.PI/6)
      ctx.beginPath()
      ctx.ellipse(0,26,8,23,0,0,Math.PI*2)
      ctx.stroke()
    }
    ctx.restore()
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#f9dda2'
  ctx.font = '600 106px "Noto Serif TC","PMingLiU",serif'
  ctx.fillText(title,768,83)
  ctx.font = '46px Georgia,serif'
  ctx.fillText(caption,768,177)
  const map = new T.TextureLoader().load(paper.toDataURL())
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(3.12,.476),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,toneMapped:false
  }))
  sign.position.set(x,2.53,6.708)
  sign.name = title
  room.add(sign)
}

// World projection keeps the limestone courses aligned across batched GLB
// meshes, including the unwrapped architectural trim and the original floor.
function grain(material, map, kind) {
  const previous = material.onBeforeCompile
  const cache = material.customProgramCacheKey()
  material.userData.finish = kind
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this,shader,renderer)
    shader.uniforms.finishMap = { value: map }
    const v = 'varying vec3 finishPosition, finishNormal;\n'
    shader.vertexShader = v + shader.vertexShader.replace('#include <project_vertex>', `
      finishPosition = (modelMatrix * vec4(transformed, 1.)).xyz;
      finishNormal = normalize(mat3(modelMatrix) * objectNormal);
      #include <project_vertex>`)
    shader.fragmentShader = v + 'uniform sampler2D finishMap;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 n = abs(finishNormal);
      vec2 st = n.y > max(n.x,n.z) ? finishPosition.xz : (n.x > n.z ? finishPosition.zy : finishPosition.xy);
      vec3 stoneSample = texture2D(finishMap,st * ${kind==='walnut'?'.89':kind==='verde'?'.73':'.55'}).rgb;
      ${kind==='walnut' ? 'diffuseColor.rgb = mix(diffuseColor.rgb,stoneSample*vec3(.78,.98,1.25),.55);'
        : kind==='verde' ? 'diffuseColor.rgb = .25*diffuseColor.rgb + stoneSample*1.38;'
          : 'diffuseColor.rgb *= mix(vec3(1.),stoneSample*vec3(1.31,1.58,1.91),.64);'}
    `)
  }
  material.customProgramCacheKey = () => cache + '-mineral-' + kind
}

export function finishMuseum({ id, room, artwork }, software = false) {
  const hall = id === 'hall'
  if (hall) {
    const vase = room.getObjectByName('bouquet')
    if (vase) {
      const second = vase.clone()
      vase.position.set(-5.54,.012,5.30)
      second.position.set(5.54,.012,5.30)
      second.rotation.y = 1.85
      room.add(second)
    }
    const stations = []
    for (const [name, x, title, label] of [
      ['billetterie',-2.95,'售　票　處','B I L L E T T E R I E'],
      ['concierge',2.95,'服務・寄物','A C C U E I L   ·   V E S T I A I R E']
    ]) {
      const model = room.getObjectByName(name)
      if (!model) continue
      // These thin counter windows need surface reflections and a hint of tint.
      // Volume transmission would draw every gallery mesh a second time.
      model.traverse(node => {
        if (!node.isMesh) return
        for (const glass of [node.material].flat()) {
          if (!glass.transmission) continue
          glass.transmission = 0
          if (glass.transparent) {
            glass.depthWrite = false
            glass.opacity = glass.name === 'glass_smoked' ? .38 : glass.name.includes('lamp') ? .52 : .09
          } else {
            glass.emissive.copy(glass.color).multiplyScalar(.12)
          }
        }
      })
      lettering(model,x,title,label)
      if (name === 'concierge') floorPlan(model)
      else screen(model)
      // Leave a clear sightline to the sculpture between the two free-standing desks.
      model.position.set(Math.sign(x)*.33,0,-1.12)
      model.userData.desk = name
      model.userData.bounds = {
        min: new T.Vector3(x < 0 ? -5.12 : 1.44, 0, 3.59),
        max: new T.Vector3(x < 0 ? -1.44 : 5.12, 3.25, 5.61)
      }
      stations.push(model)
    }
    room.userData.stations = stations
    entrance(room,artwork)
    if (artwork.paris) {
      for (const sign of [-1,1]) {
        const vista = new T.Mesh(new T.PlaneGeometry(28,18.66),new T.MeshBasicMaterial({
          map:artwork.paris,toneMapped:false,fog:false
        }))
        vista.position.set(0,3.34,sign*18.92)
        vista.rotation.y = sign === 1 ? Math.PI : 0
        room.add(vista)
      }
    }
  }
  for (const name of ['stone','walnut','verde']) {
    const map = artwork[name]
    if (!map) continue
    map.wrapS = map.wrapT = 1002 // MirroredRepeatWrapping
    map.anisotropy = software ? 1 : 4
  }
  const seen = new Set()
  room.traverse(node => {
    if (!node.isMesh) return
    if (artwork.dome && node.material.name === 'glass_smoked_skylight') {
      node.material.dispose()
      node.material = new T.MeshBasicMaterial({map:artwork.dome,side:2,toneMapped:false})
      node.castShadow = false
    }
    for (const m of [node.material].flat()) {
      if (!m.isMeshStandardMaterial || seen.has(m) || m.transparent || m.map) continue
      seen.add(m)
      const name = m.name
      if (/bronze|brass|gilt/i.test(name) && hall) {
        m.metalness = .72
        m.roughness = .29
      }
      const kind = /verde|green marble|marble green|emerald/i.test(name) ? 'verde'
        : /walnut|mahogany|oak|rosewood|honey wood|timber|stage floor joinery|woodwork/i.test(name) ? 'walnut'
          : /limestone|terrazzo|plaster|marble|travertine|floor tile|stone border|concrete/i.test(name) ? 'stone' : null
      if (kind && artwork[kind]) grain(m,artwork[kind],kind)
    }
  })
}
