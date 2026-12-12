import * as T from '../vendor/three-gallery.js'

// Quiet daylight from the central clerestory and the high side glazing.
// The artworks use unlit materials, so the light describes the architecture
// without changing the colour of the paintings.
export function hall({ room, fx }) {
  const daylight = new T.SpotLight(0xe6f1f7, 62, 13, .67, .95)
  daylight.position.set(-.4, 6.5, 1.1)
  daylight.target.position.set(0, .55, -.5)

  const westWash = new T.SpotLight(0xfff0d9, 32, 11, .62, .92)
  westWash.position.set(-4.3, 5.1, 1.2)
  westWash.target.position.set(-7.45, 2.1, -2.9)

  const eastWash = new T.SpotLight(0xf1f3ec, 29, 11, .62, .92)
  eastWash.position.set(4.3, 5.1, 1.2)
  eastWash.target.position.set(7.45, 2.1, -2.9)

  room.add(daylight, daylight.target, westWash, westWash.target, eastWash, eastWash.target)

  // A broken, soft-edged skylight projection lives on the stone floor only.
  fx.plane({
    name: 'Clerestory light on limestone',
    position: [0, .028, 1.1],
    rotation: [-Math.PI / 2, 0, 0],
    size: [5.8, 8.7],
    fragment: `
      varying vec2 vUv;
      void main() {
        vec2 p = vUv - .5;
        float across = p.x + .20*p.y;
        float pane = smoothstep(.09,.22,abs(sin(across*12.)));
        float extent = (1.-smoothstep(.32,.49,abs(p.y))) * (1.-smoothstep(.25,.42,abs(across)));
        float light = .16 * pane * extent;
        gl_FragColor = vec4(vec3(.79,.87,.91)*light,1.);
      }
    `
  })
}
