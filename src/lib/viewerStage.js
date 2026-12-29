import * as THREE from 'three'

const STAGE_BASE_HEIGHT = 0.18
const STAGE_BASE_Y = -0.1
export const STAGE_TOP_Y = 0.02
export const STAGE_FLOOR_Y = STAGE_BASE_Y - STAGE_BASE_HEIGHT / 2

export function createViewerStage(scene, { showStage = true } = {}) {
  scene.add(new THREE.AmbientLight(0xffffff, showStage ? 1.15 : 1.05))

  const keyLight = new THREE.DirectionalLight(0xa0f2ff, 2.2)
  keyLight.position.set(3, 6, 4)
  scene.add(keyLight)

  const fill1 = new THREE.PointLight(0x3f6bff, 40, 9)
  fill1.position.set(-3, 2, 2)
  scene.add(fill1)

  const fill2 = new THREE.PointLight(0x62ffff, 28, 8)
  fill2.position.set(3, 4, -2)
  scene.add(fill2)

  const stage = new THREE.Group()
  scene.add(stage)

  if (!showStage) return { stage, update() {} }

  // Slick modern desktop hologram base
  const baseRadius = 1.4;

  // Core metallic cylinder
  const baseCore = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius, baseRadius, STAGE_BASE_HEIGHT, 64),
    new THREE.MeshStandardMaterial({
      color: 0x111111,
      metalness: 0.9,
      roughness: 0.2,
    }),
  )
  baseCore.position.y = STAGE_BASE_Y
  stage.add(baseCore)

  // Inner glowing ring/plate
  const innerPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius - 0.05, baseRadius - 0.05, STAGE_BASE_HEIGHT + 0.005, 64),
    new THREE.MeshStandardMaterial({
      color: 0x000000,
      emissive: 0x00e5ff,
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2,
    }),
  )
  innerPlate.position.y = STAGE_BASE_Y
  stage.add(innerPlate)

  // Sleek top glass surface
  const glassTop = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius, baseRadius, 0.01, 64),
    new THREE.MeshPhysicalMaterial({
      color: 0x050505,
      metalness: 0.9,
      roughness: 0.05,
      transparent: true,
      opacity: 0.7,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    }),
  )
  glassTop.position.y = STAGE_BASE_Y + (STAGE_BASE_HEIGHT / 2) + 0.005
  stage.add(glassTop)

  // Neon ring 1
  const neonRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius - 0.15, 0.005, 16, 100),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff }),
  )
  neonRing1.rotation.x = Math.PI / 2
  neonRing1.position.y = STAGE_BASE_Y + (STAGE_BASE_HEIGHT / 2) + 0.01
  stage.add(neonRing1)

  // Neon ring 2
  const neonRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(baseRadius - 0.3, 0.002, 16, 100),
    new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.5 }),
  )
  neonRing2.rotation.x = Math.PI / 2
  neonRing2.position.y = STAGE_BASE_Y + (STAGE_BASE_HEIGHT / 2) + 0.01
  stage.add(neonRing2)

  // Clean, subtle beam
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius - 0.35, baseRadius - 0.35, 4, 64, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.03,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  beam.position.y = 2.0
  stage.add(beam)
  return {
    stage,
    update(dt, t) {
      neonRing1.rotation.z -= dt * 0.2
      neonRing2.rotation.z += dt * 0.3
      innerPlate.material.emissiveIntensity = 0.5 + Math.sin(t * 3) * 0.15
      beam.material.opacity = 0.02 + Math.sin(t * 2) * 0.015
    },
  }
}
