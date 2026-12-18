import { scenery } from './scenery.js'
import * as T from '../vendor/three-gallery.js'

function copier({ room, primary }) {
  primary.traverse(node => {
    if (/^Plant frond|^Glazed planter/.test(node.name) || (node.isMesh && [node.material].flat().some(mat => /^(Plant frond|Planter pottery)/.test(mat?.name)))) node.visible = false
  })
  const set = scenery(room, 'Copier room | joinery and paper archive', { roughness: .86 })
  // A recessed archive lives on the empty left wall, clear of the walk and copier.
  set.box([-3.73, 1.44, -1.94], [.52, 2.52, 1.14], 0x879b9a)
  set.box([-3.42, 1.45, -1.94], [.08, 2.4, 1.02], 0x4e676a)
  for (const y of [.36, .84, 1.32, 1.8, 2.28]) {
    set.box([-3.30, y, -1.94], [.46, .044, 1.07], 0xc5c7b9)
  }
  for (let i = 0; i < 22; i++) {
    const row = Math.floor(i / 8), col = i % 8
    if (row === 2 && col > 5) continue
    const y = .43 + row * .48, z = -2.37 + col * .12
    const color = [0xe5e3d8, 0xc2d4d1, 0x718b94, 0xe7d7bd][(i * 7) % 4]
    set.box([-3.11, y, z], [.26, .22 + (i % 3) * .048, .077], color, [0, .07 * (i % 3 - 1), 0])
    set.box([-2.956, y + .015, z], [.004, .12, .037], 0x727d78)
  }
  // Paper trays have visible thickness and irregular stacks.
  for (const [x, z] of [[-3.12, -1.57], [-3.08, -2.16]]) {
    set.box([x, .31, z], [.46, .20, .34], 0xc2d3d0)
    for (let i = 0; i < 8; i++) {
      set.box([x, .43 + i * .009, z], [.34, .004, .28], i % 3 ? 0xf5f1e6 : 0xcbd8d5, [0, (i % 3 - 1) * .04, 0])
    }
  }
  set.box([-3.72, 2.82, -1.94], [.58, .05, 1.2], 0x485d5e)
  set.finish()
  // The original view exposes an otherwise empty wall beside the operator.
  // Proofs and job slips give the copy room an identifiable working surface.
  const board = scenery(room, 'Copier room | walnut proof-board frame', { roughness: .62, castShadow: true })
  const paper = scenery(room, 'Copier room | pinned offset proofs and job slips', { roughness: .96, doubleSide: true })
  const metal = scenery(room, 'Copier room | brushed bronze clips and rails', { roughness: .35, metalness: .66 })
  board.box([-2.82, 1.57, -2.92], [1.55, 1.55, .07], 0x596d6e)
  board.box([-2.82, 1.57, -2.867], [1.36, 1.37, .01], 0x9aa9a0)
  for (const x of [-3.62, -2.02]) board.box([x, 1.57, -2.82], [.055, 1.61, .08], 0x344b50)
  for (const y of [.77, 2.37]) board.box([-2.82, y, -2.82], [1.63, .055, .08], 0x344b50)
  const proof = document.createElement('canvas')
  proof.width = 1536
  proof.height = 1540
  const ctx = proof.getContext('2d')
  ctx.fillStyle = '#9aa9a0'
  ctx.fillRect(0,0,1536,1540)
  ctx.fillStyle = '#f7f3e9'
  ctx.fillRect(61,43,1414,1450)
  ctx.fillStyle = '#234d56'
  ctx.fillRect(61,43,1414,156)
  ctx.fillStyle = '#fffdf2'
  ctx.font = 'bold 73px "Noto Sans TC",sans-serif'
  ctx.fillText('編輯室  /  校樣進度',120,140)
  ctx.font = '32px Georgia,serif'
  ctx.fillText('EDITORIAL PROOFS  •  DEC 2026',890,139)
  ctx.fillStyle = '#b9ad98'
  ctx.font = '30px Georgia,serif'
  for(let i=0;i<11;i++) ctx.fillText(String(i+1).padStart(2,'0'),87,288+i*105)
  for(let i=0;i<4;i++) {
    const x=143+i*336
    ctx.fillStyle = '#e7e3d7'
    ctx.fillRect(x,250,302,1112)
    ctx.fillStyle = '#d9aa63'
    ctx.fillRect(x,250,302,10)
    ctx.fillStyle = '#fdfbf3'
    ctx.fillRect(x+17,282,268,990)
    ctx.fillStyle = '#203c44'
    ctx.font='bold 29px Georgia,serif'
    ctx.fillText(['COVER','ESSAY','PLATES','CAPTIONS'][i],x+34,330)
    ctx.fillStyle = ['#507c81','#bc8e6a','#718c72','#888aa7'][i]
    ctx.fillRect(x+33,357,233,180)
    for(let j=0;j<14;j++){
      ctx.fillStyle = j%5===0?'#34525c':'#a8b8b4'
      ctx.fillRect(x+33,575+j*42, j%4===3?153:221, 4)
    }
    ctx.strokeStyle='#c64f4a'
    ctx.lineWidth=5
    ctx.strokeRect(x+22,278,260,1003)
    ctx.font='bold 34px Georgia,serif'
    ctx.fillStyle='#bd443a'
    ctx.fillText('0'+(i+1),x+220,1300)
    metal.box([-3.36+i*.355, 2.255, -2.775], [.07,.027,.019], 0xbaa88a)
  }
  ctx.fillStyle='#315661'
  ctx.font='32px Georgia,serif'
  ctx.fillText('CHECK  •  COLOR  •  RELEASE',111,1440)
  const map=new T.TextureLoader().load(proof.toDataURL())
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const display=new T.Mesh(new T.PlaneGeometry(1.35,1.37),new T.MeshBasicMaterial({map,toneMapped:false}))
  display.position.set(-2.82,1.57,-2.857)
  room.add(display)
  metal.box([-2.82, .64, -2.83], [1.5, .04, .13], 0x52676d)
  board.finish(); paper.finish(); metal.finish()
  const side = scenery(room, 'Copier room | wall-mounted walnut job archive', { roughness: .68, castShadow: true })
  const slips = scenery(room, 'Copier room | proof copies on side wall', { roughness: .96, doubleSide: true })
  side.box([-3.94, 1.52, .62], [.32, 1.78, 1.65], 0x526c6b)
  side.box([-3.77, 1.52, .62], [.012, 1.59, 1.48], 0xaab5aa)
  for (const z of [-.22, 1.46]) side.box([-3.75, 1.52, z], [.035, 1.86, .04], 0x344b50)
  for (const y of [.61, 2.43]) side.box([-3.75, y, .62], [.035, .045, 1.7], 0x344b50)
  const sideProof=document.createElement('canvas')
  sideProof.width=1024
  sideProof.height=1190
  const pc=sideProof.getContext('2d')
  pc.fillStyle='#d9d4c4'
  pc.fillRect(0,0,1024,1190)
  pc.fillStyle='#153c47'
  pc.fillRect(24,24,976,125)
  pc.fillStyle='#f6f3e9'
  pc.font='bold 54px "Noto Sans TC",sans-serif'
  pc.fillText('本週校樣  /  編輯排程',65,105)
  for(let i=0;i<4;i++){
    const x=50+(i%2)*480,y=195+Math.floor(i/2)*480
    pc.fillStyle='#f6f4ec'
    pc.fillRect(x,y,440,443)
    pc.fillStyle='#b7c4bb'
    pc.fillRect(x+15,y+15,410,6)
    pc.fillStyle='#244a55'
    pc.font='bold 32px Georgia,serif'
    pc.fillText(['01  ARTWORK','02  REVIEW','03  PROOF','04  PRINT'][i],x+30,y+70)
    pc.fillStyle=['#ad9272','#578481','#bd8767','#7e8f9c'][i]
    pc.fillRect(x+30,y+98,380,147)
    for(let j=0;j<5;j++){
      pc.fillStyle=j%2?'#9eaaa2':'#315566'
      pc.fillRect(x+30,y+273+j*30,330-j*21,4)
    }
    pc.strokeStyle='#b63e3d'
    pc.lineWidth=4
    pc.strokeRect(x+18,y+20,402,390)
  }
  const sideMap=new T.TextureLoader().load(sideProof.toDataURL())
  sideMap.colorSpace=T.SRGBColorSpace
  sideMap.anisotropy=4
  const sideDisplay=new T.Mesh(new T.PlaneGeometry(1.465,1.585),new T.MeshBasicMaterial({map:sideMap,toneMapped:false}))
  sideDisplay.rotation.y=Math.PI/2
  sideDisplay.position.set(-3.759,1.52,.62)
  room.add(sideDisplay)
  side.finish(); slips.finish()
  const lining=scenery(room,'Copier room | full-height acoustic wall joinery',{roughness:.88})
  lining.box([-3.958,1.52,.66],[.028,2.93,3.8],0xa9bab4)
  lining.box([-3.93,.42,.66],[.065,.83,3.8],0x4b6b68)
  for(let z=-1.12;z<2.45;z+=.29) lining.box([-3.91,1.85,z],[.041,2.04,.017],0xe5e1d3)
  lining.box([-3.87,.88,.66],[.045,.055,3.8],0x906e51)
  lining.box([-3.87,2.85,.66],[.045,.05,3.8],0x906e51)
  lining.finish()
  const archive=scenery(room,'Copier room | rolled press proofs in brass stands',{roughness:.85})
  for(const [cx,cz] of [[-2.06,-2.71],[2.9,-3.16]]){
    archive.box([cx,.30,cz],[.42,.58,.42],0x637976)
    for(let i=0;i<7;i++){
      const x=cx+((i%3)-1)*.105,z=cz+(Math.floor(i/3)-1)*.08
      archive.rod([x,.54,z],[x,.90+(i%4)*.09,z],.032,i%3?0xe6e1d4:0xb4c6c3,.032,10)
    }
    archive.box([cx,.59,cz],[.46,.025,.46],0xa78958)
  }
  archive.finish()
}

function mirror({ room, primary }) {
  // Tile and metal get the same restrained finish as a real dressing room.
  primary.traverse(node => {
    if (!node.isMesh) return
    for (const material of [node.material].flat()) {
      if (/^(blue tile|green tile|pale tile|pearl tile)$/i.test(material.name)) {
        material.roughness = .29
        material.metalness = .02
        material.onBeforeCompile = shader => {
          const v = 'varying vec3 ceramic;\n'
          shader.vertexShader = v + shader.vertexShader.replace('#include <project_vertex>',
            'ceramic = (modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
          shader.fragmentShader = v + shader.fragmentShader.replace('#include <opaque_fragment>', `
            float glaze = sin(ceramic.y*41. + sin(ceramic.x*13.) + cos(ceramic.z*27.));
            float highlight = pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
            float light = exp(-pow(abs(ceramic.x+ceramic.z*.74+ceramic.y*.54-.14)*2.3,2.));
            outgoingLight *= .98+.022*glaze;
            outgoingLight += vec3(.87,.95,.98) * (.19*highlight+.10*light);
            #include <opaque_fragment>`)
        }
      } else if (/brushed nickel|silver mirror rim|pearl brass/i.test(material.name)) {
        material.roughness = .28
        material.metalness = .77
      } else if (/joint grout/i.test(material.name)) {
        material.color.lerp(new T.Color(0xe9e2d4),.34)
      }
    }
  })
  const vanity = new T.PointLight(0xffe8c9,.65,2.4)
  vanity.position.set(.43,2.68,.22)
  room.add(vanity)
  const set = scenery(room, 'Dressing room | fine edge details', { roughness: .44, metalness: .28 })
  // The lit figure stays clear in all three views. All pieces sit on the rear tile.
  for (const x of [-3.24, 1.33]) {
    set.box([x, .43, -1.02], [.035, .8, .04], 0x88aba9)
    set.box([x, .81, -1.02], [.17, .023, .11], 0xd1c4ac)
  }
  for (let i = 0; i < 8; i++) {
    set.box([1.31, 1.19 + i * .27, -1.03], [.22, .007, .038], i % 3 ? 0x84a2a4 : 0xacc0b9)
  }
  set.finish()
}

function convention({ room, primary }) {
  primary.traverse(node => {
    if (!node.isMesh) return
    for(const material of [node.material].flat()) {
      if (/^audience edge/.test(material.name)) material.color.lerp(new T.Color(0x8b7888),.16)
      if (!/^audience hand/.test(material.name)) continue
      material.roughness=.88
      material.onBeforeCompile=shader=>{
        const coord='varying vec3 printPosition;\n'
        shader.vertexShader=coord+shader.vertexShader.replace('#include <project_vertex>',
          'printPosition=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>')
        shader.fragmentShader=coord+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 ink=printPosition.xy*vec2(125.,135.)+printPosition.z*31.;
          float hatch=smoothstep(.93,.99,sin(ink.x+ink.y*.24));
          float dots=smoothstep(.86,.95,sin(ink.x*.41)*sin(ink.y*.44));
          diffuseColor.rgb*=1.-.085*hatch-.055*dots;
        `)
      }
      material.customProgramCacheKey=()=> 'audience-fine-ink-v1'
    }
  })
  const set = scenery(room, 'FF45 | exhibition structure', { roughness: .71, metalness: .16 })
  // A framed photo bay sits outside the three camera sightlines.
  for (const x of [-4.82, 4.82]) {
    set.box([x, 2.55, -2.86], [.13, 5.1, .16], 0x3b3548)
    set.box([x, .13, -2.86], [.44, .26, .46], 0x564b61)
  }
  set.box([0, 4.87, -2.86], [9.75, .14, .17], 0x403b4a)
  for (const x of [-4.3, 4.3]) {
    set.box([x, 2.4, -3.04], [.62, 3.22, .045], 0x4d425c)
    set.box([x, 2.4, -2.98], [.48, 3.04, .015], 0xd8aec4)
    for (const y of [1.3, 2.9]) {
      set.box([x, y, -2.963], [.39, .013, .02], 0xeedee5)
    }
  }
  set.finish()
  // Grip hardware follows the two existing edge lights. Keep the central
  // shooting lane and the visitor's phone entirely open.
  const grip = scenery(room, 'FF45 | photographic grip hardware', { roughness: .43, metalness: .56 })
  const cable = scenery(room, 'FF45 | floor cable and soft cases', { roughness: .92 })
  for (const x of [-4.4,4.4]) {
    const side = Math.sign(x)
    for (const y of [.88,1.64,2.41,3.22]) {
      grip.rod([x,y,-2.79],[x-side*.17,y,-2.79],.018,0x55505b,.018,8)
      grip.rod([x-side*.19,y-.045,-2.79],[x-side*.19,y+.045,-2.79],.012,0xb9a7b1,.012,8)
      grip.ellipsoid([x,y,-2.79],[.034,.034,.034],0x342e36,[0,0,0],10)
    }
    grip.rod([x,.18,-2.79],[x,.18,-2.12],.014,0x645f69,.014,8)
    grip.rod([x,.18,-2.79],[x-side*.49,.07,-3.17],.016,0x645f69,.016,8)
    grip.rod([x,.18,-2.79],[x+side*.30,.07,-3.17],.016,0x645f69,.016,8)
    for(let i=0;i<18;i++) {
      const a=i/18, b=(i+1)/18
      const path=t=>[x+side*(.08+.15*t),.045,-2.65+1.15*t+.07*Math.sin(t*9)]
      cable.rod(path(a),path(b),.010,0x312f38,.010,6)
    }
    cable.box([x+side*.20,.055,-1.25],[.55,.11,.35],0x36343c)
    cable.box([x+side*.20,.12,-1.25],[.35,.02,.27],0x968b98)
  }
  grip.finish()
  cable.finish()

  // Printed manga-convention scenery wraps around the original front page.
  // Its flat ink and halftone treatment follows the source artwork's language.
  const page=document.createElement('canvas')
  page.width=2048;page.height=1024
  const ctx=page.getContext('2d')
  const glow=ctx.createLinearGradient(0,0,0,1024)
  glow.addColorStop(0,'#f7dfeb');glow.addColorStop(.57,'#f4dbe5');glow.addColorStop(1,'#ded1df')
  ctx.fillStyle=glow;ctx.fillRect(0,0,2048,1024)
  ctx.fillStyle='#b683a334'
  for(let y=30;y<900;y+=26)for(let x=32;x<2048;x+=26){
    const scale=.5+.5*(y/1024)
    ctx.beginPath();ctx.arc(x,y,2.8*scale,0,Math.PI*2);ctx.fill()
  }
  ctx.strokeStyle='#6c536888';ctx.lineWidth=7
  ctx.beginPath();ctx.moveTo(0,250);ctx.lineTo(2048,250)
  ctx.moveTo(0,278);ctx.lineTo(2048,278);ctx.stroke()
  for(let x=60;x<2048;x+=360){
    ctx.strokeStyle='#65536a';ctx.lineWidth=7
    ctx.strokeRect(x,342,288,420)
    ctx.fillStyle='#fff5f4';ctx.fillRect(x+17,365,254,318)
    ctx.fillStyle='#bd88a8';ctx.fillRect(x+12,345,264,54)
    // Layered editorial plates read as printed convention art, without crude mascot icons.
    ctx.save();ctx.translate(x+144,526)
    const variant=Math.round((x-60)/360)%3
    ctx.beginPath();ctx.rect(-123,-125,246,270);ctx.clip()
    ctx.fillStyle=['#e5b2ca','#c5a2bb','#cba2c3'][variant]
    ctx.fillRect(-123,-125,246,270)
    ctx.fillStyle='#fff5f4'
    ctx.beginPath();ctx.moveTo(-123,130);ctx.lineTo(116,-125);ctx.lineTo(123,-125)
    ctx.lineTo(123,-48);ctx.lineTo(-48,145);ctx.closePath();ctx.fill()
    ctx.strokeStyle='#584559';ctx.lineWidth=3
    for(let i=-190;i<210;i+=19){
      ctx.beginPath();ctx.moveTo(i,-130);ctx.lineTo(i-105,145);ctx.stroke()
    }
    ctx.fillStyle='#684d69'
    ctx.beginPath();ctx.arc(variant===1?-43:45,variant===2?-5:-22,70,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#f4d9e5'
    ctx.beginPath();ctx.arc(variant===1?-43:45,variant===2?-5:-22,54,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#684d69'
    ctx.beginPath();ctx.arc(variant===1?-43:45,variant===2?-5:-22,31,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#fff5f4'
    ctx.beginPath();ctx.arc(variant===1?-43:45,variant===2?-5:-22,13,0,Math.PI*2);ctx.fill()
    ctx.fillStyle='#4d3b50';ctx.fillRect(-123,81,246,64)
    ctx.fillStyle='#fff5f4';ctx.font='bold 29px sans-serif'
    ctx.fillText(['COSPLAY','PHOTO / 03','STAGE'][variant],-109,120)
    ctx.restore()
    ctx.fillStyle='#ead0df';ctx.fillRect(x+28,702,232,37)
    ctx.strokeStyle='#79546a';ctx.lineWidth=3;ctx.strokeRect(x+28,702,232,37)
  }
  ctx.strokeStyle='#97708988';ctx.lineWidth=5
  for(let i=0;i<14;i++){
    const x=i*156
    ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(1024+(x-1024)*.8,248);ctx.stroke()
  }
  const print=new T.TextureLoader().load(page.toDataURL())
  print.colorSpace=T.SRGBColorSpace
  print.anisotropy=4
  const ink=new T.MeshBasicMaterial({map:print,side:2,toneMapped:false,fog:false})
  for(const x of [-7.4,7.4]){
    const wall=new T.Mesh(new T.PlaneGeometry(12.8,6.4),ink)
    wall.position.set(x,2.9,.5)
    wall.rotation.y=x>0?-Math.PI/2:Math.PI/2
    wall.raycast=()=>{}
    room.add(wall)
  }
  const rear=new T.Mesh(new T.PlaneGeometry(15,6.4),ink)
  rear.position.set(0,2.9,6.6)
  rear.raycast=()=>{}
  room.add(rear)
}

export function dressStudio(context) {
  if (context.id === '2024-55') copier(context)
  else if (context.id === 'mirror') mirror(context)
  else if (context.id === 'cosplayer') convention(context)
}
