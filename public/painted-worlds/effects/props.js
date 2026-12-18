import { scenery } from './scenery.js'

function tripod(room, x, z) {
  const metal = scenery(room, 'Photo atelier | aged brass tripod', { metalness: .69, roughness: .35, castShadow: true })
  const leather = scenery(room, 'Photo atelier | leather fittings', { roughness: .78, castShadow: true })
  const foot = [x, .05, z]
  const head = [x, 1.46, z]
  metal.rod(foot, head, .017, 0x9c815d, .017)
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3 + .4
    metal.rod([x, .76, z], [x + Math.sin(angle) * .43, .035, z + Math.cos(angle) * .43], .018, 0x8b785e, .01)
    metal.ellipsoid([x + Math.sin(angle) * .43, .03, z + Math.cos(angle) * .43], [.085,.023,.06], 0x262725, [0,angle,0], 8)
  }
  metal.rod([x, 1.45, z], [x, 1.64, z - .1], .017, 0xb99b6d)
  leather.box([x, 1.49, z - .12], [.17, .09, .20], 0x3d3530)
  metal.finish()
  leather.finish()
}

function lightbox(room, x, z) {
  const stand = scenery(room, 'Photo atelier | folding lightbox and shade', { roughness: .42, metalness: .28, castShadow: true, doubleSide: true })
  const silk = scenery(room, 'Photo atelier | warm diffusion silk', { unlit: true, doubleSide: true })
  stand.rod([x, .1, z], [x, 1.44, z], .018, 0x7a7065)
  for (const side of [-1, 1]) stand.rod([x, .55, z], [x + side * .3, .03, z + .18], .013, 0x6e665d)
  const panel = [x, 1.53, z - .16]
  stand.box(panel, [.44, .34, .08], 0x6e6052, [0,.22,-.11])
  silk.box([x, 1.53, z - .09], [.39, .305, .014], 0xe0c19d, [0,.22,-.11])
  for (const s of [-1, 1]) stand.box([x + s * .23,1.53,z-.16], [.022,.34,.13],0x323334,[0,.22,-.11])
  stand.finish()
  silk.finish()
}

function studioProps(room) {
  tripod(room, -1.67, -.41)
  lightbox(room, 1.98, -.79)
  const shelf = scenery(room, 'Photo atelier | film storage', { roughness: .73, castShadow: true })
  const print = scenery(room, 'Photo atelier | archival paper', { roughness: .99, doubleSide: true })
  for (const x of [-1.92, -1.15]) shelf.box([x, .85, -1.12], [.035, 1.36, .29], 0x715342)
  for (const y of [.28, .7, 1.11, 1.48]) shelf.box([-1.54, y, -1.12], [.82, .035, .32], 0x765440)
  for (let i = 0; i < 9; i++) {
    const x = -1.88 + i * .07
    print.box([x, .93, -1.1], [.025, .39 - (i % 3) * .035, .22], i % 4 ? 0x857768 : 0xc2ab8c, [0,0,(i % 3 - 1) * .05])
  }
  shelf.finish()
  print.finish()

  // A contact sheet rests between the two upper shelf boards, beside the
  // photographer. The shelf at y=1.11 supports its lower edge.
  const proof = scenery(room, 'Photo atelier | walnut contact-print mount and silver gelatin proofs', { roughness: .86, doubleSide: true })
  proof.box([-1.54, 1.285, -.946], [.63, .32, .012], 0x302c2a)
  proof.box([-1.54, 1.285, -.936], [.59, .285, .004], 0xd4c8ad)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const x = -1.735 + col * .195
      const y = 1.36 - row * .142
      const shade = [0x5e574f, 0x72695e, 0x4c4a46, 0x776f61, 0x55524b, 0x68645a][row * 3 + col]
      proof.box([x, y, -.930], [.168, .123, .002], 0x26282a)
      proof.box([x, y, -.927], [.147, .103, .002], shade)
      proof.box([x, y + .027, -.924], [.143, .046, .002], row ? 0xa29b8d : 0xaaa596)
      proof.box([x, y - .032, -.923], [.143, .032, .002], 0x3b3b38)
      proof.box([x + (col - 1) * .026, y - .008, -.921], [.034 + row * .010, .059, .002], 0x323635)
      proof.box([x - .047 + col * .015, y + .018, -.921], [.018, .013, .002], 0xc0b5a0)
      proof.box([x, y - .064, -.928], [.16, .006, .002], 0xc6baa3)
    }
  }
  proof.finish()

  // Real 35 mm proportions: metal-lipped cassettes and a negative strip on
  // the existing round camera table, whose top is y=.50 and radius .262.
  const film = scenery(room, 'Photo atelier | 35 mm negatives and perforations', { roughness: .56, doubleSide: true })
  const metal = scenery(room, 'Photo atelier | worn metal film cassettes', { roughness: .39, metalness: .62 })
  for (const [x, z, label] of [[-1.015, -.145, 0x9a8971], [-.67, -.13, 0x897b6d]]) {
    metal.rod([x, .501, z], [x, .555, z], .018, 0x272a2c, .018, 16)
    metal.rod([x, .549, z], [x, .555, z], .020, 0xb4aca0, .020, 16)
    metal.rod([x, .517, z], [x, .539, z], .0185, label, .0185, 16)
    metal.rod([x, .555, z], [x, .563, z], .006, 0x585753, .006, 10)
  }
  film.box([-.842, .502, .075], [.365, .002, .064], 0x282a29)
  for (let i = 0; i < 6; i++) {
    const x = -.992 + i * .060
    film.box([x, .504, .075], [.046, .001, .040], i % 3 ? 0x675d4f : 0x776b59)
    film.box([x - .008, .505, .079], [.014, .001, .018], 0x3b403d)
    for (const z of [.047, .103]) film.box([x, .505, z], [.010, .001, .004], 0xc2bba8)
  }
  film.finish()
  metal.finish()
}

function star(builder, x, y, z, scale) {
  const points = []
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * 2 * i / 10 - Math.PI / 2
    const r = i % 2 ? scale * .42 : scale
    points.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z])
  }
  for (let i = 0; i < 10; i++) {
    builder.triangle([x,y,z+.012], points[i], points[(i+1)%10], 0xc59d57)
    builder.triangle([x,y,z-.012], points[(i+1)%10], points[i], 0xa77944)
  }
}

function bearProps(room) {
  const cloth = scenery(room, 'Bear room | gathered russet velvet', { roughness: .98, doubleSide: true })
  const trim = scenery(room, 'Bear room | cord and tiny stars', { roughness: .5, metalness: .43, doubleSide: true })
  // Swept velvet curtains gather at the far sides, clear of the cherubs.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const a = side * (1.49 + i * .08)
      const b = side * (1.57 + i * .08)
      const lowerA = side * (1.78 + i * .05)
      const lowerB = side * (1.82 + i * .05)
      const upper = 2.25 - (i % 2) * .025
      const z = -1.13 + (i % 2) * .025
      cloth.triangle([a,upper,z],[b,upper,z],[lowerA,.78,z+.04], i%2 ? 0xa15a57 : 0x884244)
      cloth.triangle([b,upper,z],[lowerB,.78,z+.04],[lowerA,.78,z+.04], i%2 ? 0xa15a57 : 0x884244)
    }
    trim.rod([side*1.74,1.21,-1.02],[side*2.09,1.23,-1.02],.012,0xd6aa67)
  }
  cloth.finish()
  for (const [x,y,s] of [[-1.15,2.2,.10],[1.18,2.06,.13],[-1.55,1.57,.075],[1.63,1.47,.075]]) {
    trim.rod([x,2.55,-1.1],[x,y+s,-1.1],.004,0xa8845b)
    star(trim,x,y,-1.07,s)
  }
  trim.finish()
  const rug = scenery(room, 'Bear room | woven round carpet', { roughness: 1, doubleSide: true, receiveShadow: true })
  // A dark pile and narrow stitched rings keep the toy grounded.
  const rings = [[1.18,1.03,0x906055],[1.03,.78,0xe3bd9c],[.78,0,0xbe887c]]
  for (const [outer,inner,color] of rings) {
    for (let i = 0; i < 48; i++) {
      const a = i * Math.PI * 2 / 48, b = (i+1)*Math.PI*2/48
      const p = [Math.cos(a)*outer,.012,Math.sin(a)*outer+.17]
      const q = [Math.cos(b)*outer,.012,Math.sin(b)*outer+.17]
      if (!inner) rug.triangle([0,.012,.17],p,q,color)
      else {
        const u = [Math.cos(a)*inner,.012,Math.sin(a)*inner+.17]
        const v = [Math.cos(b)*inner,.012,Math.sin(b)*inner+.17]
        rug.triangle(p,q,v,color)
        rug.triangle(p,v,u,color)
      }
    }
  }
  const pile = rug.finish()
  pile.material.onBeforeCompile = shader => {
    const v = 'varying vec2 weave;\n'
    shader.vertexShader = v + shader.vertexShader.replace('#include <project_vertex>',
      'weave=position.xz-vec2(0.,.17);\n#include <project_vertex>')
    shader.fragmentShader = v + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float r=length(weave);
      float a=atan(weave.y,weave.x);
      float thread = sin(weave.x*466.)*sin(weave.y*398.);
      float braid=sin(a*36.+.6*sin(a*72.))*.052;
      float chain=1.-smoothstep(.0,.009,abs(abs(r-.902)-abs(braid)));
      float stitch=1.-smoothstep(.0,.008,abs(abs(r-.906)-.103));
      float nap = .86+.055*thread+.065*cos(8.*r+sin(a*6.));
      diffuseColor.rgb = mix(diffuseColor.rgb*nap,vec3(.36,.13,.07),.82*max(chain,stitch));
      diffuseColor.rgb *= 1.-.16*smoothstep(.0,.17,r-.99);
    `)
  }
}

export function props({ id, room }) {
  if (id === '2023-31') studioProps(room)
  else if (id === '2021-01-14') bearProps(room)
}
