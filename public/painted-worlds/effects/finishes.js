import { scenery } from './scenery.js'

// Pigment changes at three scales: the moving eye first reads the direction
// of the daylight, then the construction joints and finally the surface grain.
const noise = `
  varying vec3 roomPosition;
  float fleck(vec2 st) {
    vec3 p = fract(st.xyx*vec3(.123,.117,.109));
    p += dot(p, p.yzx+31.32);
    return fract((p.x+p.z)*p.y);
  }
  float mottling(vec2 uv) {
    vec2 p = floor(uv), s = smoothstep(vec2(0.),vec2(1.),fract(uv));
    return mix(mix(fleck(p),fleck(p+vec2(1.,0.)),s.x),
      mix(fleck(p+vec2(0.,1.)),fleck(p+1.),s.x),s.y);
  }
`
const morning = `
  vec3 p = roomPosition;
  vec2 q = vec2(p.x+.74*p.y,p.z-.64*p.y);
  float canopy = .58*mottling(q*2.7)+.31*mottling(q*9.)+.11*mottling(q*31.);
  float shade = smoothstep(.39,.66,canopy);
  float sun = smoothstep(.06,.38,abs(sin((q.x+.26*q.y)*3.1))) * smoothstep(.03,.25,abs(sin(q.y*3.5+.6)));
  float pool = smoothstep(-1.55,.6,-q.y+.16*q.x+.26);
  float edges = 1.-.38*smoothstep(1.49,2.79,abs(p.x));
  float textureValue = mottling((p.xz+p.y*vec2(.67,1.))*147.);
  outgoingLight *= (.67+.12*textureValue+.29*pool*sun*shade)*edges;
  outgoingLight += vec3(.26,.19,.10) * pool*sun*shade*edges;
`
const timber = `
  vec3 p=roomPosition;
  vec2 q=vec2(p.x+p.y*.13,p.z+p.y);
  float grain = mottling(q*vec2(38.,2.4));
  float pore = mottling(vec2(q.x*205.+5.*grain, q.y*14.));
  float glint = pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
  outgoingLight *= (.64+.27*pore+.25*grain)*(.75+.25*smoothstep(.0,.64,p.y+.16));
  outgoingLight += vec3(.065,.042,.023)*glint*(.5+pore);
`
const canopy = `
  vec2 q = roomPosition.xz;
  float caustic = mottling(2.5*q)+.46*mottling(8.*q);
  float ripple = mottling(q*vec2(8.,43.));
  float light = smoothstep(.64,1.07,caustic);
  vec2 local = q*vec2(.84,1.78);
  float shadow = 1.-.58*exp(-dot(local,local));
  outgoingLight *= shadow*(.62+.41*light+.12*ripple);
  outgoingLight += diffuseColor.rgb*shadow*(.06+.25*light)*ripple;
`
const road = `
  vec2 q=roomPosition.xz;
  float gravel=mottling(q*185.);
  float asphalt=mottling(q*2.4)+.34*mottling(q*18.);
  float seam=smoothstep(.989,.999,abs(sin(q.x*.9+.04*asphalt)));
  float edge=smoothstep(1.8,2.2,abs(q.y));
  vec2 shadow=(q-vec2(.07,.06))*vec2(.95,3.8);
  outgoingLight *= (.58+.18*asphalt+.29*gravel-.08*seam-.21*edge)*(1.-.57*exp(-dot(shadow,shadow)));
`

function finish(material, surface) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 roomPosition;\n' + shader.vertexShader.replace('#include <project_vertex>',
      'roomPosition = (modelMatrix * vec4(transformed,1.)).xyz;\n#include <project_vertex>')
    shader.fragmentShader = noise + shader.fragmentShader.replace('#include <opaque_fragment>',
      surface + '\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey = () => surface
}

function wainscot(room, cafe) {
  const timber = scenery(room,'Salon | walnut reveals',{ roughness: .64 })
  const brass = scenery(room,'Salon | brass stringing',{ roughness: .48, metalness: .22 })
  const span = cafe ? 2.18 : 2.69
  const colour = cafe ? 0x643a32 : 0x42766a
  const height = cafe ? 1.02 : .85
  for (const side of [-1,1]) {
    const x = side*(span-.02)
    for (const y of [.06,height-.033]) {
      timber.box([x,y,-.74],[.09,.094,4.78],colour)
      brass.box([x-side*.05,y+.036,-.74],[.012,.018,4.78],0xbb9558)
    }
    for (let i=0;i<6;i++) {
      const z = -2.72+i*.78
      for (const y of [.18,height-.16]) timber.box([x,y,z],[.037,.027,.64],colour)
      for (const dz of [-.32,.32]) timber.box([x,height*.5,z+dz],[.04,height-.34,.024],colour)
    }
  }
  timber.finish()
  brass.finish()
}

export function finishes({id,room}) {
  const salon = id === '2022-07-12' || id === '2021-e39'
  if (salon) wainscot(room,id === '2022-07-12')
  const visited = new Set()
  room.traverse(mesh => {
    if (!mesh.isMesh || !mesh.visible) return
    for (const mat of [mesh.material].flat()) {
      if (!mat.isMeshStandardMaterial || visited.has(mat) || mat.map) continue
      visited.add(mat)
      if (mesh.name === 'ground' && (id === '2023-22' || id === '2022-15')) finish(mat,canopy)
      else if (/Travel sun_road/.test(mat.name)) finish(mat,road)
      else if (/^Interior \| (rosewood|walnut)|mahogany|honey wood|Salon \| walnut/.test(mat.name) || /^boardwalk/.test(mesh.name)) finish(mat,timber)
      else if ((salon && /tile|plaster|rose|mint|ivory|brick/i.test(mat.name)) || mesh.name === 'ground' ||
        /^Interior \| (plaster|linen)/.test(mat.name)) finish(mat,morning)
    }
  })
}
