import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { createViewerStage } from './viewerStage.js'

const countLights = (scene) => scene.children.filter((child) => child.isLight).length

describe('createViewerStage', () => {
  it('builds the base, rings and beam by default', () => {
    const { stage, update } = createViewerStage(new THREE.Scene())

    expect(stage.children).toHaveLength(6)
    const beam = stage.children.find((mesh) => mesh.material.blending === THREE.AdditiveBlending)
    expect(beam).toBeDefined()
    update(0.016, 1)
    expect(beam.material.opacity).toBeCloseTo(0.02 + Math.sin(2) * 0.015)
  })

  it('keeps the lights but no stage meshes when the stage is hidden', () => {
    const fullScene = new THREE.Scene()
    const avatarOnlyScene = new THREE.Scene()
    createViewerStage(fullScene)
    const { stage, update } = createViewerStage(avatarOnlyScene, { showStage: false })

    expect(stage.children).toHaveLength(0)
    expect(countLights(avatarOnlyScene)).toBe(countLights(fullScene))
    expect(() => update(0.016, 1)).not.toThrow()
  })
})
