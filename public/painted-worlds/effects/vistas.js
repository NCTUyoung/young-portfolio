import * as T from '../vendor/three-gallery.js'
import { horizon } from './landscape.js'
import { scenery } from './scenery.js'

function shoreline(room, rose, sea, panorama) {
  const ridge = scenery(room, 'Inlet | distant wooded banks', { unlit: true, doubleSide: true })
  const shades = rose ? [0x956679,0xc48991,0xe9b4ac] : [0x3b7573,0x63949a,0x92b4bd]
  for (let k=0;k<3;k++) {
    const z = -4.95-k*1.24
    const crest = x => {
      const u = (rose ? 3.7 - x : x) + 3.4*k + (sea ? 2.1 : 0)
      const cut = Math.min(1,Math.max(0,(Math.abs(x-1+k*.3)-1.3)/4))
      return [x, -.17 + cut*(.28+.16*k+.15*Math.sin(u*1.24)+.05*Math.cos(u*4.3)+.022*Math.sin(18*u)+.009*Math.sin(69*u)),z+.18*Math.sin(3*u)]
    }
    for (let i=-180;i<180;i++) {
      const a = crest(i/24), b = crest((i+1)/24)
      const bottom = [a[0],-.42,a[2]+.18], next = [b[0],-.42,b[2]+.18]
      ridge.triangle(a,b,bottom,shades[k])
      ridge.triangle(bottom,b,next,shades[k])
    }
  }
  const banks = ridge.finish()
  banks.material.toneMapped = false
  banks.visible = !panorama
  if (sea) {
    const rig = scenery(room, 'Breakwater | overhead lines and insulators', { roughness: .55 })
    rig.box([0,-.10,-2.53],[11,.13,.57],0x687570)
    rig.box([0,-.025,-2.33],[11,.028,.14],0xc4bd9d)
    let seed = 18
    const grass = scenery(room, 'Breakwater | windblown oats', { doubleSide: true })
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let i=0;i<1024;i++) {
      const x = rand()*11-5.5, z = -2.41-.33*rand()
      const h = (.035+rand()*.19)*(.75+.23*Math.sin(7*x)+.17*Math.sin(15*x))
      const c = [0xb3b951,0x74873c,0x54733f,0xffdc7e][i%4]
      grass.triangle([x-.009,0,z],[x+.009,0,z],[x+.29*h,h,z+.03],c)
    }
    grass.finish()
    for (const x of [-3.4,3.4]) {
      rig.rod([x,0,-2.6],[x,2.86,-2.6],.044,0x424c4d,.032)
      rig.box([x,2.61,-2.6],[.68,.047,.066],0x43504c)
      for (const d of [-.28,.28]) rig.rod([x+d,2.62,-2.6],[x+d,2.7,-2.6],.022,0xd6dedc)
    }
    for (const d of [-.28,.28]) {
      const point = t => [-3.4+6.8*t+d,2.7-(.42+d*.4)*4*t*(1-t),-2.6]
      for (let j=0;j<22;j++) rig.rod(point(j/22),point((j+1)/22),.005,0x404b55,.005,4)
    }
    rig.finish()
  }
}

// Keep a clear pocket of air just under the shoes. The soft surface rolls
// up behind the flowers, fading into the painted sky at the far horizon.
function cloudGarden(room, primary, fx) {
  const sky = primary.getObjectByName('watercolour_horizon')
  const paint = sky?.material.emissiveMap ?? sky?.material.map
  if (paint) {
    horizon(room,paint,{radius:8,width:25.1,height:8.4,y:1.66,sky:0x92dafa,inverted:true})
    sky.visible=false
  }
  let offset = 0
  primary.traverse(node => {
    if (!node.isMesh || !/^butterfly(?:_\d+)?$/.test(node.name)) return
    const phase = { value: offset++*1.83 }
    // The authored thorax is parallel to the local Y axis. Rotate each wing
    // about that axis, with a slight pause at the end of each beat.
    node.material = node.material.clone()
    node.material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms,{ seconds:fx.seconds, phase })
      shader.vertexShader = 'uniform float seconds, phase;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float beat=seconds*(11.6+.64*phase)+phase;
        float flap=sign(position.z)*smoothstep(.012,.072,abs(position.z))*(.31*sin(beat)+.07*sin(2.*beat));
        transformed.xz=mat2(cos(flap),sin(flap),-sin(flap),cos(flap))*transformed.xz;
        transformed+=vec3(.07*sin(seconds*2.1+phase),.17*cos(seconds*1.83+phase),.27*sin(seconds*1.41+phase));
      `)
    }
    node.castShadow = false
  })
  const geometry = new T.PlaneGeometry(20, 16, 144, 120)
  geometry.rotateX(-Math.PI/2)
  const position = geometry.attributes.position
  const colors = []
  const blue = new T.Color(0x96cee9), white = new T.Color(0xfffdf4)
  const pigment = new T.Color()
  for (let i=0; i<position.count; i++) {
    const x = position.getX(i), z = position.getZ(i)
    const rolls = .29*Math.sin(x*2+z*.72) + .21*Math.sin(z*3.4-x*1.19) +
      .13*Math.cos(4.3*x+z*3) + .07*Math.cos(8*x-z*5) + .05*Math.sin(11*z+7*x)
    const bank = Math.min(1,Math.max(0,(-z-1)*.32))
    const y = -.025 + .12*bank + (.054+.15*bank)*rolls
    position.setY(i,y)
    pigment.copy(blue).lerp(white,Math.min(1,.52+.56*rolls+.19*bank))
    colors.push(pigment.r,pigment.g,pigment.b)
  }
  geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  const cloud = new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,transparent:true,opacity:.90,depthWrite:false}))
  cloud.name = 'Sky | illuminated mist'
  room.add(cloud)

}

export function vistas({ id, room, primary, artwork, fx }) {
  const sea = id === '2023-20', rose = id === '2022-23'
  const panorama = rose ? artwork?.rose : artwork?.sea
  primary.traverse(mesh => {
    if (mesh.name === 'Travel_sun_green' || mesh.name === 'Travel_sun_grass') mesh.visible = false
    if (panorama && /^watercolour[ _]horizon$/i.test(mesh.name)) mesh.visible = false
    if (!sea && /^(ground|dais|inlaid_trim\d*)$/.test(mesh.name)) {
      if (mesh.name === 'ground' || !rose) mesh.visible = false
    }
  })
  if (id === '2022-08-13') {
    primary.traverse(mesh => { if (/^(peak|pearl)/.test(mesh.name)) mesh.visible = false })
    cloudGarden(room,primary,fx)
    return
  }
  horizon(room,panorama,rose
    ? {radius:14.3,width:37,height:15.4,y:1.34,sky:0xf7c5b6}
    : {radius:14.3,width:45,height:27.25,y:1.50,sky:0xa0d8f4})
  shoreline(room, rose, sea,panorama)
  if (sea) return
  const floating = scenery(room,'Garden | fallen petals',{doubleSide:true})
  let seed = 83
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i=0;i<62;i++) {
    const x = (i%2 === 0 ? 1 : -1) * (.52+rand()*3.7), z = .62-rand()*3.3
    if (Math.hypot(x,z)<1.6) continue
    const rotation = rand()*6.28
    for (let j=0;j<4;j++) {
      const a = rotation + j*.7, r = .12*rand()
      floating.ellipsoid([x+r*Math.sin(a),-.009,z+r*Math.cos(a)],[.015,.006,.044],
        [0xf8beaa,0xda6278,0xc54760][j%3],[.15,a,0],6)
    }
  }
  floating.finish()
}
