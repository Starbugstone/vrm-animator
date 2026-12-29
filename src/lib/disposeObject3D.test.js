import { expect, it, vi } from 'vitest'
import { disposeObject3D } from './disposeObject3D.js'

it('releases shared GPU resources and bitmap images once', () => {
  const image = { close: vi.fn() }
  const texture = { isTexture: true, source: { data: image }, dispose: vi.fn() }
  const geometry = { dispose: vi.fn() }
  const skeleton = { dispose: vi.fn() }
  const material = { map: texture, uniforms: { map: { value: texture } }, dispose: vi.fn() }
  disposeObject3D({ traverse: (visit) => {
    visit({ geometry, skeleton, material })
    visit({ geometry, skeleton, material: [material] })
  } })
  for (const resource of [texture, geometry, skeleton, material]) expect(resource.dispose).toHaveBeenCalledOnce()
  expect(image.close).toHaveBeenCalledOnce()
})
