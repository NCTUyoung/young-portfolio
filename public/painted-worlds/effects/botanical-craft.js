// The source camellia has sculpted 3D petals and painted normals. Work the
// authored geometry rather than adding another set of duplicated blooms.
export function finishCamellias(primary) {
  primary.traverse(node => {
    if (!node.isMesh || !/^camellia(?:[._]\d+)?$/i.test(node.name)) return
    const side = Math.abs(node.position.x) > .4
    const geometry = node.geometry.clone()
    const points = geometry.attributes.position
    for (let i = 0; i < points.count; i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
      if (side) {
        // Relieve thick petals along the facing axis. The curl varies between
        // flowers so their silhouettes no longer read as identical casts.
        const radius = Math.hypot(y, z)
        const edge = Math.max(0, (radius - .15) / .35)
        points.setXYZ(i, x * (.83 + .035 * Math.sin(radius * 28 + node.position.x))
          + .006 * edge * Math.sin(i * .019 + node.position.x * 7), y, z)
      }
    }
    points.needsUpdate = true
    geometry.computeVertexNormals()
    node.geometry = geometry
    if (side) node.scale.multiplyScalar(.88)
    const material = node.material.clone()
    material.color.setHex(side ? 0xfff3f4 : 0xfff9f8)
    material.roughness = .95
    material.metalness = 0
    if (material.normalScale) material.normalScale.multiplyScalar(.7)
    node.material = material
  })
}

export function finishMonstera(primary) {
  primary.traverse(node => {
    if (!node.isMesh || !/^monstera(?:[._]\d+)?$/i.test(node.name)) return
    const material = node.material.clone()
    material.color.setHex(0x748669)
    material.roughness = .96
    material.metalness = 0
    if (material.normalScale) material.normalScale.multiplyScalar(.42)
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLeafLocal;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeafLocal = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vLeafLocal;')
        .replace('#include <map_fragment>', `#include <map_fragment>
          float leafWash = sin(vLeafLocal.x * 27.0 + sin(vLeafLocal.y * 21.0) * 2.5)
                         * sin(vLeafLocal.z * 19.0 - vLeafLocal.y * 11.0);
          diffuseColor.rgb *= 0.92 + 0.075 * leafWash;`)
    }
    material.customProgramCacheKey = () => 'monstera-painted-wash-v1'
    node.material = material
  })
}
