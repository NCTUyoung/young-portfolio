import * as T from '../vendor/three-gallery.js'

// Horizon samples are in view space, so orbiting and switching focal lengths
// does not change the distance at which two surfaces occlude one another.
const vertexShader = `
  varying vec2 coord;
  void main() {
    coord = uv;
    gl_Position = vec4(position.xy, 0., 1.);
  }
`
const fragmentShader = `
  varying vec2 coord;
  uniform sampler2D depths;
  uniform vec2 pixel, lens;
  uniform float nearClip, farClip, radius, strength, moving;

  vec3 surface(vec2 uv) {
    float d = texture2D(depths, uv).r;
    float z = nearClip * farClip / (farClip - d * (farClip - nearClip));
    return z * vec3((uv * 2. - 1.) * lens, -1.);
  }
  vec3 tangent(vec3 p, vec2 stepUV) {
    vec3 a = surface(coord + stepUV) - p;
    vec3 b = p - surface(coord - stepUV);
    return abs(a.z) < abs(b.z) ? a : b;
  }
  void main() {
    vec3 p = surface(coord);
    vec3 normal = normalize(cross(tangent(p, vec2(pixel.x,0.)), tangent(p, vec2(0.,pixel.y))));
    float extent = min(30., radius / max(.001, -2. * p.z * pixel.y * lens.y));
    vec2 dir = vec2(.9659, .2588);
    float shadow = 0.;
    float sampleCount = moving > .5 ? 8. : 16.;
    for (int i=0; i<16; i++) {
      if (moving > .5 && i >= 8) break;
      float t = (float(i)+.5) / sampleCount;
      vec2 offset = floor(dir * (1.5 + extent * t*t) + .5);
      vec3 v = surface(coord + pixel * offset) - p;
      float dist = max(length(v), .0001);
      float horizon = max(0., (dot(normal,v) - .00035) / dist - .09);
      shadow += horizon * max(0., 1. - dist*dist/(radius*radius));
      dir = mat2(-.73737,.67549,-.67549,-.73737) * dir;
    }
    float ao = min(.46, shadow * (strength / sampleCount));
    gl_FragColor = vec4(vec3(ao), 1.);
  }
`

const compositeShader = `
  varying vec2 coord;
  uniform sampler2D artwork, depths, occlusion;
  uniform vec2 halfPixel;
  uniform float nearClip, farClip, moving;
  float linearDepth(vec2 uv) {
    float d = texture2D(depths, uv).r;
    return nearClip * farClip / (farClip - d * (farClip - nearClip));
  }
  void main() {
    vec3 color = texture2D(artwork, coord).rgb;
    float center = linearDepth(coord);
    float sum = 0., weight = 0.;
    // Keep the original wide reconstruction at rest. During interaction the
    // depth-weighted 3x3 kernel avoids the cost of 25 full-resolution taps.
    for (int y = -2; y <= 2; y++) {
      for (int x = -2; x <= 2; x++) {
        if (moving > .5 && (abs(x) > 1 || abs(y) > 1)) continue;
        vec2 sampleUV = coord + vec2(float(x), float(y)) * halfPixel;
        float z = linearDepth(sampleUV);
        float spatial = exp(-.46 * float(x*x + y*y));
        float edge = exp(-14. * abs(z - center) / max(.16, center));
        float w = spatial * edge;
        sum += texture2D(occlusion, sampleUV).r * w;
        weight += w;
      }
    }
    float ao = sum / max(.0001, weight);
    gl_FragColor = vec4(color * (1. - ao * vec3(1.,.97,.92)), 1.);
  }
`

export function ambientContact(renderer, software = false) {
  const viewport = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1, {
    depthTexture: software ? null : new T.DepthTexture(1, 1), samples: software ? 0 : Math.min(4, renderer.capabilities.maxSamples),
    colorSpace: T.SRGBColorSpace, internalFormat: 'RGBA8'
  })
  // Match Three's display-target path. This preserves ACES for lit surfaces and
  // leaves authored sRGB illustrations and additive light shaders untouched.
  target.isXRRenderTarget = true
  // On a CPU rasterizer, multisampling the entire room can take seconds.
  // Use a single sample during camera motion and restore native AA at rest.
  if (software) {
    const copy = new T.ShaderMaterial({
      uniforms: { artwork: { value: target.texture } }, vertexShader,
      fragmentShader: 'varying vec2 coord; uniform sampler2D artwork; void main() { gl_FragColor = texture2D(artwork, coord); }',
      depthTest: false, depthWrite: false
    })
    const output = new T.Mesh(new T.PlaneGeometry(2, 2), copy)
    output.frustumCulled = false
    return {
      render(scene, camera, id, moving) {
        if (!moving) return renderer.render(scene, camera)
        renderer.getDrawingBufferSize(viewport)
        target.setSize(Math.max(1, Math.round(viewport.x * .8)), Math.max(1, Math.round(viewport.y * .8)))
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
        renderer.setRenderTarget(null)
        renderer.render(output, camera)
      },
      dispose() {
        output.geometry.dispose()
        copy.dispose()
        target.dispose()
      }
    }
  }
  const aoTarget = new T.WebGLRenderTarget(1, 1, { internalFormat: 'RGBA8' })
  const uniforms = {
    depths: { value: target.depthTexture },
    pixel: { value: new T.Vector2() }, lens: { value: new T.Vector2() },
    nearClip: { value: 0 }, farClip: { value: 0 }, radius: { value: 0 }, strength: { value: 0 },
    moving: { value: 0 }
  }
  const film = new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthWrite: false, depthTest: false })
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), film)
  screen.frustumCulled = false
  const compositeUniforms = {
    artwork: { value: target.texture }, depths: { value: target.depthTexture },
    occlusion: { value: aoTarget.texture }, halfPixel: { value: new T.Vector2() },
    nearClip: uniforms.nearClip, farClip: uniforms.farClip, moving: uniforms.moving
  }
  const composite = new T.ShaderMaterial({ uniforms: compositeUniforms,
    vertexShader, fragmentShader: compositeShader, depthWrite: false, depthTest: false })
  const output = new T.Mesh(new T.PlaneGeometry(2, 2), composite)
  output.frustumCulled = false
  return {
    render(scene, camera, id, moving = false) {
      renderer.getDrawingBufferSize(viewport)
      const { x, y } = viewport
      if (!x || !y || x*y > 4800000) return renderer.render(scene, camera)
      const divisor = moving ? 3 : 2
      const halfX = Math.max(1, Math.ceil(x / divisor))
      const halfY = Math.max(1, Math.ceil(y / divisor))
      if (target.width !== x || target.height !== y) target.setSize(x, y)
      if (aoTarget.width !== halfX || aoTarget.height !== halfY) aoTarget.setSize(halfX, halfY)
      uniforms.pixel.value.set(1/halfX, 1/halfY)
      compositeUniforms.halfPixel.value.set(1/halfX, 1/halfY)
      const matrix = camera.projectionMatrix.elements
      uniforms.lens.value.set(1/matrix[0], 1/matrix[5])
      uniforms.nearClip.value = camera.near
      uniforms.farClip.value = camera.far
      uniforms.radius.value = id === 'hall' ? .52 : id === 'orchard' ? .085 : .21
      uniforms.strength.value = id === 'hall' ? 1.15 : 1.45
      uniforms.moving.value = moving ? 1 : 0
      renderer.setRenderTarget(target)
      renderer.render(scene, camera)
      renderer.setRenderTarget(aoTarget)
      renderer.render(screen, camera)
      renderer.setRenderTarget(null)
      renderer.render(output, camera)
    },
    dispose() {
      screen.geometry.dispose()
      output.geometry.dispose()
      film.dispose()
      composite.dispose()
      target.dispose()
      aoTarget.dispose()
    }
  }
}
