import * as T from '../vendor/three-gallery.js'

// Grazing light catches the silhouette facing a window, softbox or luminous prop.
// Selector, light colour, energy and incident direction in world space.
const accents = {
  statue: [/warm ivory limestone/i, 0xffedc6, .23, [-1, 1, -1]],
  orchard: [/^Roxy/i, 0xffd28c, .39, [-1, .85, .54]],
  stage: [/performance pigment/i, 0xffb4b1, .48, [1, .82, -.55]],
  '2024-55': [/portrait \| satin/i, 0xffefcb, .35, [.76, .6, -1]],
  '2024-23': [/portrait \| satin/i, 0xffbd79, .47, [-1, .52, -.6]],
  '2024-18-4': [/portrait \| satin/i, 0xffc8dd, .38, [1, .6, -.52]],
  '2024-28': [/tripo/i, 0xb7dfff, .36, [1, .78, -.26]],
  '2024-52': [/warm matte pigments/i, 0xffce7d, .48, [.96, .2, .21]],
  solitude: [/portrait \| satin/i, 0xd7ebff, .35, [-1, 1, -.68]],
  '2025-36': [/^Velvet.*satin/i, 0x9bbfff, .25, [-1, .76, -.25]],
  mirror: [/mirror \| original palette|painted face/i, 0x9ce1f2, .30, [1, 1, .6]],
  diamond: [/tripo_material|blue-ivory petal/i, 0xd4beff, .55, [-1, .78, -.74]],
  cosplayer: [/Tripo color fields|tripo_material/i, 0xffc7e1, .24, [1, 1, .2]],
  'porsche-356': [/on scanned paper|^Reader /i, 0xffedcd, .23, [-1, .65, -.88]],
  raven: [/^tripo_node|Raven hair/i, 0x54dafa, .51, [.86, .21, -.23]]
}

export function contourLight(id, material) {
  const setup = accents[id] ?? (/^202[123]-/.test(id) && [/202[123]-.*porcelain/i, 0xffe4cd, .24, [-.72, .62, -.8]])
  if (!setup || !material.isMeshStandardMaterial || !setup[0].test(material.name)) return
  const [, color, strength, direction] = setup
  material.onBeforeCompile = shader => {
    shader.uniforms.edgeTint = { value: new T.Color(color).multiplyScalar(strength) }
    shader.uniforms.edgeSource = { value: new T.Vector3(...direction).normalize() }
    shader.fragmentShader = `
      uniform vec3 edgeTint, edgeSource;
      ${shader.fragmentShader}
    `.replace('#include <opaque_fragment>', `
      vec3 ray = (viewMatrix * vec4(edgeSource, 0.)).xyz;
      float lit = smoothstep(-.18, .84, dot(normal, ray));
      float grazing = pow(1.-clamp(dot(normal, normalize(vViewPosition)),0.,1.), 2.8);
      outgoingLight += edgeTint * grazing * lit;
      #include <opaque_fragment>
    `)
  }
  material.customProgramCacheKey = () => 'gallery-contour'
}
