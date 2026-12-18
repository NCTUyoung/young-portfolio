import * as T from '../vendor/three-gallery.js'

// Plane elevations and palettes follow each work, from pastel to graphite.
const waters = {
  '2022-23': [-.019, 7.8, 22, 0xffe5cb, 0xc489b5, 0xffd5c2, .56],
  '2023-20': [-.14, -2.72, 25, 0x62f6e5, 0x0961aa, 0xa1dffa, .93],
  '2023-22': [.035, -1.95, 19, 0x89e6ea, 0x15588f, 0x90c9f1, .74],
  'porsche-356': [-.215, -6.14, 74, 0xd4d6c8, 0x607781, 0xf0ddc6, 1.8]
}

const vertex = `
  uniform float seconds, scale, level;
  varying vec3 surface;
  varying vec2 slope;
  void wave(vec2 d, float k, float h, inout vec3 p) {
    float t = dot(p.xz,d) * k - sqrt(9.81*k)*seconds*.69;
    p.y += h*sin(t);
    slope += d*k*h*cos(t);
  }
  void main(){
    vec3 p = (modelMatrix*vec4(position,1.)).xyz;
    slope = vec2(0.);
    wave(vec2(.34,.94),4.3/scale,.010*scale,p);
    wave(vec2(-.65,.76),7.2/scale,.005*scale,p);
    wave(vec2(.18,-.98),12.1/scale,.0026*scale,p);
    surface = p;
    gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
  }
`

const fragment = `
  uniform float seconds, scale, front, level, ink, rose, hasMirror, terrace;
  uniform vec3 shallows, depths, daylight;
  uniform mat4 reflectedView;
  uniform sampler2D reflection;
  varying vec3 surface;
  varying vec2 slope;
  float hash(vec2 p) {
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
    h+=dot(h,h.yzx+19.19);
    return fract((h.x+h.y)*h.z);
  }
  float noise(vec2 p) {
    vec2 a=floor(p), w=smoothstep(0.,1.,fract(p));
    return mix(mix(hash(a),hash(a+vec2(1,0)),w.x),
               mix(hash(a+vec2(0,1)),hash(a+1.),w.x),w.y);
  }
  float caustic(vec2 p,float t){
    p += .37*sin(p.yx*2.32+t*.72)+.16*sin(p*4.5-t);
    float sheet = sin(p.x*3.6+t)+sin(p.y*3.8-t*.77)+.53*sin((p.x+p.y)*5.);
    return 1.-smoothstep(.02,.19+fwidth(sheet),abs(sheet));
  }
  void main(){
    if(terrace>.5 && surface.z>front && abs(surface.x)<3.16) discard;
    vec2 p=surface.xz/scale;
    float t=seconds;
    vec3 v=normalize(cameraPosition-surface);
    float along=max(0.,(front-surface.z)/scale);
    float shore=rose>.5 ? max(.01,(length(surface.xz)-1.42)*1.8) : along;
    float depth=.13+shore*.18+.16*noise(p*.64);
    float fade=smoothstep(.0,.72,abs(v.y));
    vec2 r=p*vec2(3.6,17.8);
    r+=vec2(.32*sin(p.y*5.-t),1.48*sin(1.9*p.x+.94*t)+sin(p.y*3.-t));
    float small=noise(r+vec2(.48*t,-2.1*t));
    float crossWave=noise(r*vec2(1.7,.63)+vec2(-.6*t,1.45*t));
    vec3 n=normalize(vec3(-slope.x+.079*(crossWave-.5),1.,-slope.y+.14*(small-.5)));
    float fresnel=.035+.965*pow(1.-clamp(dot(n,v),0.,1.),4.);
    vec3 d=refract(-v,n,.7502);
    vec2 bed=p+d.xz*(depth/max(.35,-d.y));
    float sandy=.83+.19*noise(bed*3.)+.06*noise(bed*32.);
    float lines=caustic(bed*1.8,t)*.73+caustic(bed*2.4,-t*.82)*.27;
    float clarity=exp(-depth*1.32);
    vec3 color=mix(depths,shallows*sandy,clarity);
    color+=vec3(.54,.73,.61)*lines*clarity*fade*.65;
    vec4 projected=reflectedView*vec4(surface.x,level,surface.z,1.);
    vec2 uv=projected.xy/max(.001,projected.w)*.5+.5;
    uv+=n.xz*vec2(.075,.18)*(.6+fade);
    vec3 reflected=mix(daylight,texture2D(reflection,clamp(uv,.002,.998)).rgb,hasMirror*.74);
    color=mix(color,reflected,clamp(.13+.53*fresnel,.15,.86));
    float crest=small*.65+crossWave*.35-slope.y*1.3;
    float glint=smoothstep(.745,.838,crest);
    float glimmer=exp(-pow(abs(v.x+(rose>.5?.47:-.29))*3.7,2.));
    float light=glint*(.23+.84*glimmer)+.075*(small-.5);
    float whitecap=(1.-smoothstep(.0,.11,abs(shore-.35-.11*sin(t*1.6+p.x*3.)-.25*small)));
    color+=vec3(1.,.95,.84)*(light+.26*whitecap)*(1.-.53*ink);
    color=mix(color,vec3(dot(color,vec3(.29,.59,.12)))*vec3(1.08,1.,.86),ink*.73);
    color=mix(color,daylight,smoothstep(11.,35.,along)*.67);
    gl_FragColor=vec4(color,clamp(.72+.25*fresnel+.16*glint+.12*(1.-clarity),.68,1.));
    #include <colorspace_fragment>
  }
`

export function tidalWater({ id, room, primary, fx }, software) {
  if (!waters[id]) return
  const [level, front, length, pale, dark, sky, scale] = waters[id]
  const ink = id === 'porsche-356'
  const rose = id === '2022-23'
  primary.traverse(node => {
    if (/^(Travel_sun_sea|Water|Coast_?\|?_?distant_paper-white_surf_lines)/i.test(node.name) &&
      !/horizon/i.test(node.name)) node.visible = false
  })
  const mirror = new T.PerspectiveCamera()
  const reflectedView = mirror.projectionMatrix.clone()
  const target = software ? null : new T.WebGLRenderTarget(640,360)
  const material = new T.ShaderMaterial({
    vertexShader: vertex, fragmentShader: fragment, transparent: true, depthWrite: false, toneMapped:false,
    uniforms: {
      reflection:{value:target?.texture ?? null}, reflectedView:{value:reflectedView},
      seconds:fx.seconds, hasMirror:{value:target ? 1 : 0},
      terrace:{value:Number(id === '2023-22')}, level:{value:level}, scale:{value:scale}, front:{value:front}, ink:{value:Number(ink)}, rose:{value:Number(rose)},
      shallows:{value:new T.Color(pale)}, depths:{value:new T.Color(dark)}, daylight:{value:new T.Color(sky)}
    }
  })
  const extend = id === '2023-20' ? 10 : id === '2023-22' ? 14 : 0
  const water = new T.Mesh(new T.PlaneGeometry(ink ? 110 : 36,length+extend,144,132),material)
  water.rotation.x=-Math.PI/2
  water.position.set(0,level,front+(extend-length)/2)
  water.name='Tide | daylight on moving water'
  water.raycast=()=>{}
  water.renderOrder=1
  room.add(water)
  if (!target) return { animated:true }
  material.addEventListener('dispose',()=>target.dispose())
  const direction = new T.Vector3()
  const last = new T.PerspectiveCamera()
  let reflectedAt = -Infinity
  return {
    animated:true,
    reflect(renderer, scene, camera, time, immediate) {
      // Waves animate every frame. Reproject the previous mirror between
      // captures, keeping its matrix paired with the actual reflected image.
      if (reflectedAt !== -Infinity) {
        if (last.matrixWorld.equals(camera.matrixWorld) && last.projectionMatrix.equals(camera.projectionMatrix)) return
        if (!immediate && time - reflectedAt < 32) return
      }
      last.copy(camera)
      mirror.copy(camera)
      mirror.position.y = 2*level-camera.position.y
      camera.getWorldDirection(direction)
      direction.y *= -1
      mirror.up.set(0,-1,0)
      mirror.lookAt(direction.add(mirror.position))
      mirror.updateMatrixWorld()
      reflectedView.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      const previous = renderer.getRenderTarget()
      water.visible=false
      try {
        renderer.setRenderTarget(target)
        renderer.render(scene,mirror)
        reflectedAt = time
      } finally {
        renderer.setRenderTarget(previous)
        water.visible=true
      }
    }
  }
}
