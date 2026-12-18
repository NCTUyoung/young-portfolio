import { finishes } from './finishes.js'
import { props } from './props.js'
import { atelierSurfaces } from './atelier-surfaces.js'
import { park } from './park.js'
import { botanical } from './botanical.js'
import { platform } from './city.js'
import { interiors } from './interiors.js'
import { skyFlowers } from './sky-flowers.js'
import { vistas } from './vistas.js'

// Key position in the coordinates of each miniature.
const light = {
  '2021-e39': [-1.35, 2.13],
  '2021-13': [-1.24, 1.97],
  '2021-01-14': [.82, 1.75],
  '2022-07-12': [-1.3, 2.05],
  '2022-08-13': [.76, 2.06],
  '2022-01-16': [-1.28, 2.14],
  '2022-02-26': [1.17, 2.42],
  '2022-23': [-1.18, 1.02],
  '2022-15': [-.78, 1.47],
  '2023-22': [1.26, 1.54],
  '2023-20': [-1.32, 2.46],
  '2023-31': [-1.17, 1.41],
  '2023-51': [1.36, 1.65]
}

export function atelier(context) {
  const { id, room, fx, fill, key, hemi } = context
  const [x, y] = light[id]
  key.position.set(x * 2.8, y * 2.4, 3.2)
  fill.position.set(-x * 2, 2.4, 3.8)
  key.intensity *= .72
  fill.intensity *= .72
  hemi.intensity *= .83
  atelierSurfaces({ id, room, fx })
  if (id === '2023-51') platform(context)
  else if (['2022-08-13', '2023-20', '2022-23'].includes(id)) vistas(context)
  else if (['2021-13', '2022-01-16', '2022-15', '2023-22'].includes(id)) botanical(context)
  else if (id !== '2022-02-26') interiors(context)
  if (id === '2023-31' || id === '2021-01-14') props(context)
  if (id === '2022-23' || id === '2022-08-13') skyFlowers(context)
  park(context)
  finishes(context)
}
