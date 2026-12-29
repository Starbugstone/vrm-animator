// Models can share materials, textures, and skeletons across many meshes.
export function disposeObject3D(root) {
  const resources = new Set()
  const images = new Set()
  const dispose = (resource) => {
    if (!resource || resources.has(resource)) return
    resources.add(resource)
    if (resource.isTexture) {
      const source = resource.source?.data ?? resource.image
      for (const image of Array.isArray(source) ? source : [source]) {
        if (image && !images.has(image)) {
          images.add(image)
          image.close?.()
        }
      }
    }
    resource.dispose?.()
  }

  root?.traverse((object) => {
    dispose(object.geometry)
    dispose(object.skeleton)
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      if (!material || resources.has(material)) continue
      for (const value of Object.values(material)) {
        if (value?.isTexture) dispose(value)
      }
      for (const uniform of Object.values(material.uniforms || {})) {
        const values = Array.isArray(uniform?.value) ? uniform.value : [uniform?.value]
        values.filter((value) => value?.isTexture).forEach(dispose)
      }
      dispose(material)
    }
  })
}
