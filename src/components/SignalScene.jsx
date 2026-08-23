import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

const MODEL_URL = '/models/master-clock.glb'
const BONE = '#e9e4d9'
const AMBER = '#e89a27'
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smooth = (value) => { const x = clamp(value); return x * x * (3 - 2 * x) }
const beat = (time, start, end, overshoot = 0) => {
  const x = clamp((time - start) / (end - start))
  return smooth(x) + Math.sin(x * Math.PI) * overshoot * (1 - x)
}
const snapSettle = (time, start, end, weight = 0.08) => {
  const x = clamp((time - start) / (end - start))
  return smooth(x) + Math.sin(x * Math.PI * 3) * Math.exp(-x * 4.2) * weight
}

const PART_NAMES = [
  'flywheel', 'escapement', 'core_shell', 'core_slices_01', 'core_slices_02',
  'core_slices_03', 'core_slices_04', 'yoke_A', 'yoke_B', 'relay_A', 'relay_B',
  'service_ribs_01', 'service_ribs_02', 'service_ribs_03', 'service_ribs_04',
  'service_ribs_05', 'service_blocks', 'printer_lid', 'receipt', 'review_lever', 'datum_rail',
]

const PULSE_POINTS = [
  [-4.95, 1.45, 0.5], [-4.1, 1.18, 0.48], [-2.45, 1.18, 0.48], [-1.2, 1.3, 0.42],
  [0.35, 1.82, 0.25], [1.9, 1.82, 0.22], [3.0, 1.42, 0.15], [4.25, 1.42, 0.15],
  [5.28, 1.95, 0.62], [5.28, 3.0, 0.28], [4.65, 0.92, -0.82], [2.2, 0.86, -1.08],
  [-0.9, 0.9, -1.02], [-3.75, 1.0, -0.34], [-4.95, 1.45, 0.5],
].map((point) => new THREE.Vector3(...point))

const DESKTOP_CAMERA = [
  [0.2, 3.4, 18.5], [-1.8, 4.0, 17.2], [-3.7, 4.8, 14.0], [-1.2, 4.4, 12.2],
  [4.8, 5.5, 16.4], [7.6, 5.1, 13.4], [10.2, 5.3, 4.2], [9.5, 4.0, 10.2],
  [7.7, 5.8, 14.2], [6.8, 7.2, 18.5],
].map((point) => new THREE.Vector3(...point))
const DESKTOP_TARGET = [
  [-3.7, 1.65, 0], [-3.0, 1.55, 0], [-1.2, 1.5, 0], [-0.2, 1.55, 0],
  [0.8, 1.65, 0], [1.8, 1.6, 0], [2.8, 1.55, 0], [4.45, 1.55, 0],
  [3.7, 1.55, 0], [0.45, 1.5, 0],
].map((point) => new THREE.Vector3(...point))
const MOBILE_CAMERA = [
  [-2.0, 3.4, 18.2], [-2.8, 4.2, 17.2], [-3.8, 5.0, 14.8], [-1.8, 4.7, 13.8],
  [3.5, 6.0, 17.5], [6.0, 5.6, 15.0], [8.0, 5.8, 7.0], [7.4, 4.4, 12.2],
  [5.2, 6.2, 15.5], [4.0, 8.0, 20.0],
].map((point) => new THREE.Vector3(...point))
const MOBILE_TARGET = [
  [-4.35, 2.3, 0], [-3.55, 2.2, 0], [-2.15, 2.15, 0], [-1.1, 2.2, 0],
  [-0.1, 2.3, 0], [1.05, 2.25, 0], [2.15, 2.2, 0], [3.55, 2.2, 0],
  [2.7, 2.2, 0], [-0.2, 2.2, 0],
].map((point) => new THREE.Vector3(...point))

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return reduced
}

function useHeroProgress(provided) {
  const [progress, setProgress] = useState(() => clamp(provided ?? 0))
  useEffect(() => {
    if (typeof provided === 'number') { setProgress(clamp(provided)); return undefined }
    const update = () => {
      const hero = document.getElementById('top')
      if (!hero) return setProgress(0)
      setProgress(clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - window.innerHeight)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [provided])
  return progress
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch { return false }
}

function TimelineDriver({ progress, reducedMotion, timeline }) {
  useFrame((_, delta) => {
    timeline.current = reducedMotion ? 1 : THREE.MathUtils.damp(timeline.current, progress, 5.2, delta)
  }, -2)
  return null
}

function AuthoredMachine({ timeline, reducedMotion }) {
  const { scene } = useGLTF(MODEL_URL)
  const { size } = useThree()
  const model = useMemo(() => scene.clone(true), [scene])
  const rig = useMemo(() => {
    const parts = Object.fromEntries(PART_NAMES.map((name) => [name, model.getObjectByName(name)]))
    const initial = Object.fromEntries(Object.entries(parts).map(([name, node]) => [name, node ? {
      position: node.position.clone(), rotation: node.rotation.clone(), scale: node.scale.clone(),
    } : null]))
    model.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true
        object.receiveShadow = true
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        const toned = materials.map((source) => {
          const material = source.clone()
          if (material.name.includes('Copper_CutEdge')) {
            material.color.set('#8b462c')
            material.roughness = Math.max(material.roughness, 0.34)
          }
          return material
        })
        object.material = Array.isArray(object.material) ? toned : toned[0]
      }
    })
    return { parts, initial }
  }, [model])

  useFrame(() => {
    const t = reducedMotion ? 1 : timeline.current
    const { parts, initial } = rig
    const hardware = beat(t, 0.12, 0.34, 0.08)
    const coordination = beat(t, 0.34, 0.49, 0.08)
    const relaySnap = snapSettle(t, 0.385, 0.475, 0.12)
    const software = beat(t, 0.5, 0.76, 0.06)
    const field = beat(t, 0.69, 0.86, 0.05)
    const review = snapSettle(t, 0.865, 0.995, 0.1)

    if (parts.flywheel) parts.flywheel.rotation.z = initial.flywheel.rotation.z - beat(t, 0, 0.17) * 0.62
    if (parts.escapement) parts.escapement.rotation.z = initial.escapement.rotation.z + Math.sin(clamp(t / 0.17) * Math.PI * 2) * 0.13 * (1 - clamp(t / 0.2))
    if (parts.core_shell) {
      parts.core_shell.position.y = initial.core_shell.position.y + hardware * 0.22
      parts.core_shell.position.z = initial.core_shell.position.z - hardware * 0.16
    }
    ;['core_slices_01', 'core_slices_02', 'core_slices_03', 'core_slices_04'].forEach((name, index) => {
      if (parts[name]) parts[name].position.x = initial[name].position.x + (index - 1.5) * 0.2 * hardware
    })
    if (parts.yoke_A) parts.yoke_A.position.z = initial.yoke_A.position.z - coordination * 0.34
    if (parts.yoke_B) parts.yoke_B.position.z = initial.yoke_B.position.z + coordination * 0.34
    if (parts.relay_A) parts.relay_A.rotation.z = initial.relay_A.rotation.z - relaySnap * 0.22
    if (parts.relay_B) parts.relay_B.rotation.z = initial.relay_B.rotation.z + relaySnap * 0.22
    const firstRibX = initial.service_ribs_01?.position.x ?? 0
    ;['service_ribs_01', 'service_ribs_02', 'service_ribs_03', 'service_ribs_04', 'service_ribs_05'].forEach((name, index) => {
      if (!parts[name]) return
      const stagger = beat(t, 0.5 + index * 0.035, 0.61 + index * 0.04, 0.08)
      parts[name].position.x = firstRibX + (initial[name].position.x - firstRibX) * stagger
      parts[name].position.z = initial[name].position.z + Math.sin(stagger * Math.PI) * 0.16 * (index % 2 ? -1 : 1)
      parts[name].rotation.z = initial[name].rotation.z + Math.sin(stagger * Math.PI) * 0.055 * (index % 2 ? -1 : 1)
    })
    if (parts.service_blocks) parts.service_blocks.scale.y = initial.service_blocks.scale.y * (0.3 + software * 0.7)
    if (parts.printer_lid) parts.printer_lid.rotation.x = initial.printer_lid.rotation.x - (1 - field) * 0.36
    if (parts.receipt) {
      parts.receipt.position.y = initial.receipt.position.y + field * 1.28
      parts.receipt.position.z = initial.receipt.position.z - field * 0.16
    }
    if (parts.review_lever) parts.review_lever.rotation.z = initial.review_lever.rotation.z - (1 - review) * 0.72
  })

  const mobile = size.width < 720
  return <group position={mobile ? [0, -1.65, 0] : [3.8, -1.35, 0]} scale={mobile ? 0.66 : 0.78}><primitive object={model} /></group>
}

function SignalPulse({ timeline, reducedMotion }) {
  const pulse = useRef()
  const { size } = useThree()
  const curve = useMemo(() => new THREE.CatmullRomCurve3(PULSE_POINTS, false, 'centripetal'), [])
  const point = useMemo(() => new THREE.Vector3(), [])
  const tangent = useMemo(() => new THREE.Vector3(), [])
  const quaternion = useMemo(() => new THREE.Quaternion(), [])
  const axis = useMemo(() => new THREE.Vector3(1, 0, 0), [])
  useFrame(() => {
    if (!pulse.current) return
    const t = reducedMotion ? 1 : timeline.current
    curve.getPointAt(clamp(0.006 + t * 0.988), point)
    curve.getTangentAt(clamp(0.006 + t * 0.988), tangent).normalize()
    quaternion.setFromUnitVectors(axis, tangent)
    pulse.current.position.copy(point)
    pulse.current.quaternion.slerp(quaternion, reducedMotion ? 1 : 0.2)
  })
  const mobile = size.width < 720
  return <group position={mobile ? [0, -1.65, 0] : [3.8, -1.35, 0]} scale={mobile ? 0.66 : 0.78}>
    <group ref={pulse}>
      <mesh castShadow><boxGeometry args={[0.34, 0.15, 0.15]} /><meshStandardMaterial color={AMBER} emissive={AMBER} emissiveIntensity={0.7} metalness={0.24} roughness={0.23} /></mesh>
      <mesh scale={[0.72, 0.48, 0.48]}><boxGeometry args={[0.34, 0.15, 0.15]} /><meshBasicMaterial color="#ffd68b" /></mesh>
      {[0.27, 0.45, 0.61].map((distance, index) => <mesh key={distance} position={[-distance, 0, 0]} scale={[0.34 - index * 0.07, 0.62 - index * 0.12, 0.62 - index * 0.12]}><boxGeometry args={[0.34, 0.15, 0.15]} /><meshBasicMaterial color={AMBER} transparent opacity={0.28 - index * 0.07} depthWrite={false} /></mesh>)}
    </group>
  </group>
}

function CameraRig({ timeline, pointer, reducedMotion }) {
  const { camera, size } = useThree()
  const desktopPosition = useMemo(() => new THREE.CatmullRomCurve3(DESKTOP_CAMERA, false, 'centripetal'), [])
  const desktopTarget = useMemo(() => new THREE.CatmullRomCurve3(DESKTOP_TARGET, false, 'centripetal'), [])
  const mobilePosition = useMemo(() => new THREE.CatmullRomCurve3(MOBILE_CAMERA, false, 'centripetal'), [])
  const mobileTarget = useMemo(() => new THREE.CatmullRomCurve3(MOBILE_TARGET, false, 'centripetal'), [])
  const desiredPosition = useMemo(() => new THREE.Vector3(), [])
  const desiredTarget = useMemo(() => new THREE.Vector3(), [])
  const currentTarget = useMemo(() => new THREE.Vector3(), [])
  const offset = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const mobile = size.width < 720
    const t = reducedMotion ? 1 : smooth(clamp((timeline.current - 0.04) / 0.96))
    ;(mobile ? mobilePosition : desktopPosition).getPointAt(t, desiredPosition)
    ;(mobile ? mobileTarget : desktopTarget).getPointAt(t, desiredTarget)
    if (mobile) {
      const portrait = 1 + clamp(size.height / Math.max(size.width, 1) - 1, 0, 0.9) * 0.2
      offset.copy(desiredPosition).sub(desiredTarget).multiplyScalar(portrait)
      desiredPosition.copy(desiredTarget).add(offset)
    } else if (!reducedMotion) {
      desiredPosition.x += pointer.current.x * 0.16
      desiredPosition.y -= pointer.current.y * 0.1
      desiredTarget.x += pointer.current.x * 0.06
    }
    const damping = reducedMotion ? 1 : 1 - Math.exp(-delta * 5.8)
    camera.position.lerp(desiredPosition, damping)
    currentTarget.lerp(desiredTarget, damping)
    const desiredFov = mobile ? 44 : 37
    if (Math.abs(camera.fov - desiredFov) > 0.01) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, damping)
      camera.updateProjectionMatrix()
    }
    camera.lookAt(currentTarget)
  })
  return null
}

function PostEffects() {
  const { size, gl } = useThree()
  const desktop = size.width >= 720
  return <EffectComposer multisampling={0} enableNormalPass={desktop}>
    {desktop && gl.capabilities.isWebGL2 ? <N8AO halfRes aoRadius={1.7} intensity={1.05} distanceFalloff={0.8} quality="performance" /> : null}
    <SMAA />
    <Vignette eskil={false} offset={0.28} darkness={0.2} />
  </EffectComposer>
}

function Scene({ progress, pointer, reducedMotion }) {
  const timeline = useRef(reducedMotion ? 1 : progress)
  return <>
    <TimelineDriver progress={progress} reducedMotion={reducedMotion} timeline={timeline} />
    <CameraRig timeline={timeline} pointer={pointer} reducedMotion={reducedMotion} />
    <Suspense fallback={null}><AuthoredMachine timeline={timeline} reducedMotion={reducedMotion} /><SignalPulse timeline={timeline} reducedMotion={reducedMotion} /></Suspense>
    <mesh position={[1.8, -1.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[28, 18]} /><meshStandardMaterial color="#d4cbbc" roughness={0.94} metalness={0.02} /></mesh>
    <hemisphereLight args={['#fff7e6', '#575b58', 1.1]} />
    <directionalLight position={[-5, 10, 8]} intensity={3.3} color="#fff0d4" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-near={1} shadow-camera-far={30} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={10} shadow-camera-bottom={-8} shadow-bias={-0.00025} />
    <directionalLight position={[8, 4, -7]} intensity={1.15} color="#8facb8" />
    <Environment resolution={64} background={false}>
      <Lightformer form="rect" intensity={2.2} color="#fff3dc" position={[-4, 7, 6]} rotation={[-0.5, -0.5, 0]} scale={[7, 4, 1]} />
      <Lightformer form="rect" intensity={1.1} color="#7895a2" position={[7, 3, -6]} rotation={[0.2, 2.2, 0]} scale={[5, 3, 1]} />
    </Environment>
    <PostEffects />
  </>
}

function StaticDiagram() {
  return <figure className="signal-fallback" role="img" aria-labelledby="signal-title signal-description" style={{ margin: 0, background: BONE }}>
    <svg viewBox="0 0 900 680" width="100%" height="100%" aria-hidden="true">
      <path d="M68 472 358 602 832 395 542 266Z" fill="#d5ccbd" stroke="#aaa194" strokeWidth="3" />
      <path d="M116 379h178v99H116zM331 337h154v135H331zM515 285h30v191h-30zM584 245h30v218h-30zM648 357h137v122H648z" fill="#30312d" />
      <ellipse cx="179" cy="360" rx="63" ry="84" fill="#505149" stroke="#704434" strokeWidth="15" />
      <path d="M179 360 376 404 533 368 598 394 705 429" fill="none" stroke="#9f5c40" strokeWidth="9" />
      <path d="M705 455 476 548 214 454" fill="none" stroke="#315f73" strokeWidth="6" />
      <rect x="521" y="361" width="25" height="17" fill={AMBER} />
      <path d="m684 355 70 26v-108l-70-25Z" fill="#f3ecdf" stroke="#aaa194" strokeWidth="3" />
      <g fill="#315f73" fontFamily="ui-monospace, monospace" fontSize="14" fontWeight="700" letterSpacing="2"><text x="111" y="560">REFERENCE / HARDWARE</text><text x="466" y="220">COORDINATION</text><text x="625" y="205">SOFTWARE</text><text x="650" y="552">FIELD / REVIEW</text></g>
    </svg>
    <figcaption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}><strong id="signal-title">The Master Clock.</strong>{' '}<span id="signal-description">One reference pulse moves through hardware, coordinated relays, software services, field receipt processing, and a human review return circuit.</span></figcaption>
  </figure>
}

export default function SignalScene({ progress: providedProgress, className = 'signal-scene', style }) {
  const container = useRef()
  const pointer = useRef({ x: 0, y: 0 })
  const [webGLAvailable, setWebGLAvailable] = useState(null)
  const [onscreen, setOnscreen] = useState(true)
  const progress = useHeroProgress(providedProgress)
  const reducedMotion = useReducedMotion()

  useEffect(() => setWebGLAvailable(supportsWebGL()), [])
  useEffect(() => {
    if (!container.current || !('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver(([entry]) => setOnscreen(entry.isIntersecting), { rootMargin: '180px' })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  const handlePointerMove = (event) => {
    if (reducedMotion || event.pointerType === 'touch') return
    const bounds = event.currentTarget.getBoundingClientRect()
    pointer.current.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2
    pointer.current.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
  }
  const resetPointer = () => { pointer.current.x = 0; pointer.current.y = 0 }

  return <div ref={container} className={className} style={{ position: 'relative', minHeight: 360, background: BONE, ...style }} onPointerMove={handlePointerMove} onPointerLeave={resetPointer}>
    {webGLAvailable ? <>
      <Canvas aria-hidden="true" camera={{ position: DESKTOP_CAMERA[0].toArray(), fov: 37, near: 0.1, far: 80 }} dpr={[1, 1.5]} frameloop={reducedMotion || !onscreen ? 'demand' : 'always'} performance={{ min: 0.65 }} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }} onCreated={({ gl }) => {
        gl.setClearColor(BONE, 1); gl.outputColorSpace = THREE.SRGBColorSpace; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.02
        gl.domElement.addEventListener('webglcontextlost', () => setWebGLAvailable(false), { once: true })
      }}>
        <fog attach="fog" args={[BONE, 20, 42]} />
        <Scene progress={progress} pointer={pointer} reducedMotion={reducedMotion} />
      </Canvas>
      <p style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>The Master Clock carries one amber reference pulse through physical hardware, coordinated relays, software services, field receipt processing, and human review.</p>
    </> : <StaticDiagram />}
  </div>
}

useGLTF.preload(MODEL_URL)
