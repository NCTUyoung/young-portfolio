import * as T from '../vendor/three-gallery.js'

// Batch the static set dressing for one finish into a single indexed draw.
export function scenery(room, name, { roughness = .78, metalness = 0, castShadow = false, receiveShadow = true, doubleSide = false, unlit = false } = {}) {
  const positions = [], normals = [], colors = [], indices = []
  const unit = new T.BoxGeometry(1, 1, 1)
  const spheres = new Map()
  const point = new T.Vector3(), normal = new T.Vector3(), transform = new T.Group()
  const tint = new T.Color()

  function vertex(p, n, color) {
    positions.push(p.x, p.y, p.z)
    normals.push(n.x, n.y, n.z)
    tint.set(color)
    colors.push(tint.r, tint.g, tint.b)
  }

  function add(geometry, center, dimensions, color, rotation = [0, 0, 0]) {
    const offset = positions.length / 3
    const { position, normal: surface } = geometry.attributes
    transform.rotation.set(...rotation)
    transform.position.fromArray(center)
    transform.scale.fromArray(dimensions)
    transform.updateMatrix()
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(transform.matrix)
      normal.fromBufferAttribute(surface, i).divide(transform.scale).normalize().applyQuaternion(transform.quaternion)
      vertex(point, normal, color)
    }
    for (const index of geometry.index.array) indices.push(offset + index)
  }
  function triangle(a, b, c, color) {
    const offset = positions.length / 3
    const p = new T.Vector3(...a), q = new T.Vector3(...b), r = new T.Vector3(...c)
    normal.subVectors(q, p).cross(point.subVectors(r, p)).normalize()
    for (const v of [p, q, r]) vertex(v, normal, color)
    indices.push(offset, offset + 1, offset + 2)
  }
  function rod(from, to, radius, color, topRadius = radius, sides = 8) {
    const a = new T.Vector3(...from), b = new T.Vector3(...to)
    const axis = new T.Vector3().subVectors(b, a)
    const length = axis.length()
    if (!length) return
    axis.normalize()
    const u = new T.Vector3(Math.abs(axis.y) > .95 ? 1 : 0, Math.abs(axis.y) > .95 ? 0 : 1, 0).cross(axis).normalize()
    const v = new T.Vector3().crossVectors(axis, u)
    const start = positions.length / 3
    for (let i = 0; i < sides; i++) {
      const angle = Math.PI * 2 * i / sides
      const radial = new T.Vector3().copy(u).multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle))
      normal.copy(radial).addScaledVector(axis, (radius - topRadius) / length).normalize()
      vertex(point.copy(a).addScaledVector(radial, radius), normal, color)
      vertex(point.copy(b).addScaledVector(radial, topRadius), normal, color)
      const j = start + 2 * i, k = start + 2 * ((i + 1) % sides)
      indices.push(j, k, j + 1, j + 1, k, k + 1)
      if (i > 0 && i < sides - 1) indices.push(start, k, j, start + 1, j + 1, k + 1)
    }
  }
  return {
    box: (center, size, color, rotation) => add(unit, center, size, color, rotation),
    ellipsoid(center, radii, color, rotation, segments = 10) {
      if (!spheres.has(segments)) spheres.set(segments, new T.SphereGeometry(1, segments, Math.max(4, Math.round(segments * .6))))
      add(spheres.get(segments), center, radii, color, rotation)
    },
    rod, triangle,
    finish() {
      const geometry = new T.BufferGeometry()
      for (const [key, values] of Object.entries({ position: positions, normal: normals, color: colors })) {
        geometry.setAttribute(key, new T.BufferAttribute(new Float32Array(values), 3))
      }
      geometry.setIndex(indices)
      const material = unlit ? new T.MeshBasicMaterial({ vertexColors: true }) : new T.MeshStandardMaterial({ vertexColors: true, roughness, metalness })
      if (doubleSide) material.side = 2
      const mesh = new T.Mesh(geometry, material)
      mesh.name = material.name = name
      mesh.castShadow = castShadow
      mesh.receiveShadow = receiveShadow
      mesh.raycast = () => {}
      room.add(mesh)
      return mesh
    }
  }
}
