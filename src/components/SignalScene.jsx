import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

const COLORS = {
  bone: '#e9e4d9', ceramic: '#d5ccbd', ceramicEdge: '#aaa194', graphite: '#30312d',
  graphiteMid: '#505149', graphiteLight: '#74736a', copper: '#9f5c40', copperDark: '#704434',
  blue: '#315f73', amber: '#e89a27', receipt: '#f3ecdf',
}

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const ease = (value) => { const x = clamp(value); return x * x * (3 - 2 * x) }

function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update(); query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return reduced
}

function useHeroProgress(providedProgress) {
  const [progress, setProgress] = useState(() => clamp(providedProgress ?? 0))
  useEffect(() => {
    if (typeof providedProgress === 'number') { setProgress(clamp(providedProgress)); return undefined }
    const update = () => {
      const hero = document.getElementById('top')
      if (!hero) return setProgress(0)
      const travel = Math.max(1, hero.offsetHeight - window.innerHeight)
      setProgress(clamp(-hero.getBoundingClientRect().top / travel))
    }
    update(); window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update)
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update) }
  }, [providedProgress])
  return progress
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch { return false }
}

function Material({ color, metalness = 0.52, roughness = 0.46, emissive, emissiveIntensity }) {
  return <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
}

function Box({ position, rotation, size, color = COLORS.graphite, metalness, roughness, cast = true, receive = true }) {
  return <mesh position={position} rotation={rotation} castShadow={cast} receiveShadow={receive}><boxGeometry args={size} /><Material color={color} metalness={metalness} roughness={roughness} /></mesh>
}

function Drum({ position, rotation = [Math.PI / 2, 0, 0], radius, depth, color = COLORS.graphiteMid, segments = 32 }) {
  return <mesh position={position} rotation={rotation} castShadow receiveShadow><cylinderGeometry args={[radius, radius, depth, segments]} /><Material color={color} metalness={0.7} roughness={0.32} /></mesh>
}

function Trace({ points, color = COLORS.copper, radius = 0.055, tubularSegments = 64 }) {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)), false, 'centripetal'), [points])
  return <mesh castShadow><tubeGeometry args={[curve, tubularSegments, radius, 6, false]} /><Material color={color} metalness={0.72} roughness={0.32} /></mesh>
}

function Reveal({ children, start, progress, from = [0, -0.5, -0.8] }) {
  const group = useRef()
  const amount = ease((progress - start) / 0.13)
  useFrame(() => {
    if (!group.current) return
    group.current.visible = amount > 0.005
    group.current.position.set(from[0] * (1 - amount), from[1] * (1 - amount), from[2] * (1 - amount))
    group.current.scale.setScalar(0.86 + amount * 0.14)
  })
  return <group ref={group}>{children}</group>
}

function Oscillator() {
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const angle = (index / 12) * Math.PI * 2
    return { angle, position: [-2.45 + Math.cos(angle) * 1.05, -0.34 + Math.sin(angle) * 1.05, 2.18] }
  })
  return <group>
    <Box position={[-2.45, -1.55, 2.05]} size={[2.75, 0.42, 2.2]} /><Box position={[-3.38, -0.45, 2.06]} size={[0.28, 2.2, 1.55]} color={COLORS.graphiteMid} /><Box position={[-1.52, -0.45, 2.06]} size={[0.28, 2.2, 1.55]} color={COLORS.graphiteMid} />
    <Drum position={[-2.45, -0.34, 2.14]} radius={0.88} depth={0.78} />
    <mesh position={[-2.45, -0.34, 2.57]} castShadow><torusGeometry args={[0.66, 0.12, 10, 36]} /><Material color={COLORS.copperDark} metalness={0.78} roughness={0.28} /></mesh>
    <Drum position={[-2.45, -0.34, 2.64]} radius={0.24} depth={0.16} color={COLORS.copper} />
    {ticks.map(({ angle, position }) => <Box key={angle} position={position} rotation={[0, 0, angle]} size={[0.08, 0.26, 0.12]} color={COLORS.copper} />)}
    <Box position={[-2.45, 0.92, 2.12]} size={[1.44, 0.11, 0.9]} color={COLORS.graphiteLight} /><Box position={[-2.84, 1.03, 2.58]} size={[0.58, 0.045, 0.04]} color={COLORS.blue} metalness={0.15} />
  </group>
}

function HardwareCore() {
  return <group>
    <Box position={[-0.5, -1.46, 0.77]} size={[2.6, 0.58, 2.65]} color={COLORS.graphiteMid} /><Box position={[-0.5, -0.64, 0.77]} size={[2.25, 0.95, 2.25]} /><Box position={[-0.5, -0.05, 0.77]} size={[1.42, 0.2, 1.43]} color={COLORS.copperDark} />
    {[-1.13, -0.71, -0.29, 0.13].map((x) => <Box key={x} position={[x, 0.38, 0.77]} size={[0.16, 0.82, 1.55]} color={COLORS.graphiteLight} />)}
    {[-0.96, -0.48, 0, 0.48, 0.96].map((z) => <Box key={z} position={[-0.5, -1.13, 0.77 + z]} size={[2.72, 0.12, 0.08]} color={COLORS.copper} />)}
  </group>
}

function Gate({ position, mirrored = false }) {
  return <group position={position} rotation={[0, mirrored ? -0.16 : 0.12, 0]} scale={0.88}>
    <Box position={[-0.76, -0.3, 0]} size={[0.18, 2.45, 0.4]} color={COLORS.graphiteLight} /><Box position={[0.76, -0.3, 0]} size={[0.18, 2.45, 0.4]} color={COLORS.graphiteLight} /><Box position={[0, 0.86, 0]} size={[1.72, 0.18, 0.4]} color={COLORS.graphiteMid} /><Drum position={[0, 0.15, 0.02]} radius={0.34} depth={0.48} color={COLORS.copperDark} /><Box position={[0, -1.55, 0]} size={[2.12, 0.2, 0.58]} color={COLORS.graphiteMid} /><Box position={[-0.34, 1.03, 0.22]} size={[0.54, 0.05, 0.035]} color={COLORS.blue} metalness={0.1} />
  </group>
}

function Coordination() {
  return <group><Gate position={[1.06, -0.1, -0.66]} /><Gate position={[2.65, 0.02, -2.08]} mirrored /><Box position={[1.85, -1.36, -1.38]} rotation={[0, -0.74, 0]} size={[2.8, 0.16, 0.48]} color={COLORS.copperDark} /><Trace points={[[0.98, 0.18, -0.58], [1.46, 0.32, -1.02], [2.17, 0.32, -1.62], [2.63, 0.18, -2.02]]} radius={0.075} /></group>
}

function ServiceFrame({ z, width, height }) {
  return <group position={[0.72, -0.1, z]}><Box position={[-width / 2, -0.2, 0]} size={[0.11, height, 0.18]} color={COLORS.graphiteLight} /><Box position={[width / 2, -0.2, 0]} size={[0.11, height, 0.18]} color={COLORS.graphiteLight} /><Box position={[0, height / 2 - 0.2, 0]} size={[width, 0.11, 0.18]} color={COLORS.graphiteMid} /><Box position={[0, -height / 2 - 0.2, 0]} size={[width, 0.11, 0.18]} color={COLORS.graphiteMid} /><Box position={[-width * 0.18, 0.48, 0.13]} size={[width * 0.42, 0.045, 0.035]} color={COLORS.blue} metalness={0.1} /></group>
}

function SoftwareStack() {
  return <group scale={0.86}><ServiceFrame z={-2.9} width={3.65} height={3.15} /><ServiceFrame z={-3.65} width={3.08} height={2.65} /><ServiceFrame z={-4.34} width={2.55} height={2.15} /><Box position={[-0.28, -0.36, -3.64]} size={[0.54, 0.6, 1.58]} color={COLORS.copperDark} /><Box position={[1.14, 0.3, -3.64]} size={[0.68, 0.4, 1.58]} color={COLORS.graphiteLight} /><Box position={[1.14, -0.45, -3.64]} size={[0.68, 0.4, 1.58]} color={COLORS.graphiteMid} /></group>
}

function FieldPrinter() {
  return <group position={[3.12, -0.83, 1.42]} rotation={[0, -0.32, 0]} scale={0.86}>
    <Box position={[0, -0.38, 0]} size={[1.9, 1.18, 1.72]} color={COLORS.graphiteMid} /><Box position={[0, 0.32, -0.15]} rotation={[-0.12, 0, 0]} size={[1.62, 0.38, 1.28]} color={COLORS.graphiteLight} /><Box position={[0, 0.57, 0.5]} size={[1.3, 0.07, 0.2]} color={COLORS.copperDark} />
    <group position={[0, 1.31, 0.66]} rotation={[-0.23, 0, 0]}><Box position={[0, 0, 0]} size={[1.34, 1.55, 0.045]} color={COLORS.receipt} metalness={0.02} roughness={0.9} />{[0.42, 0.18, -0.07, -0.32].map((y, index) => <Box key={y} position={[-0.17 + index * 0.04, y, 0.028]} size={[index === 0 ? 0.68 : 0.88, 0.025, 0.012]} color={COLORS.graphiteLight} metalness={0} />)}<Box position={[0, -0.58, 0.03]} size={[0.52, 0.24, 0.012]} color={COLORS.graphite} metalness={0} /></group>
  </group>
}

function HumanReview() {
  return <group><Trace points={[[3.1, -0.75, 0.3], [2.62, -1.2, -0.3], [1.1, -1.34, -1.42], [-0.55, -1.38, -0.3], [-1.55, -1.32, 1.28]]} color={COLORS.blue} radius={0.042} /><group position={[-1.65, -1.12, 0.48]} rotation={[0, 0.18, 0]}><Box position={[0, 0, 0]} size={[1.55, 0.36, 1.12]} color={COLORS.blue} metalness={0.28} /><Box position={[0, 0.23, 0]} size={[0.9, 0.14, 0.58]} /><Box position={[0.24, 0.33, 0]} size={[0.22, 0.1, 0.22]} color={COLORS.ceramic} metalness={0.05} /></group></group>
}

const SIGNAL_POINTS = [[-2.45, -0.34, 2.78], [-1.28, -0.34, 2.25], [-0.5, -0.12, 1.53], [0.2, 0.12, 0.42], [1.05, 0.18, -0.58], [1.75, 0.3, -1.35], [2.62, 0.18, -2.03], [1.7, 0.18, -2.86], [0.72, 0.12, -3.72], [1.72, -0.08, -2.42], [2.65, -0.26, -0.62], [3.08, -0.24, 0.72]]

function SignalPath() { return <Trace points={SIGNAL_POINTS} radius={0.05} /> }

function SignalPulse({ progress, reducedMotion }) {
  const pulse = useRef()
  const curve = useMemo(() => new THREE.CatmullRomCurve3(SIGNAL_POINTS.map((point) => new THREE.Vector3(...point)), false, 'centripetal'), [])
  const direction = useMemo(() => new THREE.Vector3(), []), point = useMemo(() => new THREE.Vector3(), []), orientation = useMemo(() => new THREE.Quaternion(), []), xAxis = useMemo(() => new THREE.Vector3(1, 0, 0), [])
  useFrame(({ clock }) => {
    if (!pulse.current) return
    const drift = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.4) * 0.008
    const location = clamp(0.012 + ease(progress) * 0.975 + drift, 0.01, 0.99)
    curve.getPointAt(location, point); curve.getTangentAt(location, direction).normalize(); orientation.setFromUnitVectors(xAxis, direction)
    pulse.current.position.copy(point); pulse.current.quaternion.slerp(orientation, 0.2)
  })
  return <mesh ref={pulse} castShadow><boxGeometry args={[0.34, 0.15, 0.15]} /><Material color={COLORS.amber} metalness={0.35} roughness={0.28} emissive={COLORS.amber} emissiveIntensity={0.28} /></mesh>
}

const CAMERA_POSITIONS = [new THREE.Vector3(0.2, 0.5, 9.6), new THREE.Vector3(-5.8, 3.15, 6.8), new THREE.Vector3(5.9, 3.55, 4.6), new THREE.Vector3(4.25, 3.2, -5.6), new THREE.Vector3(7.1, 1.55, 4.8), new THREE.Vector3(6.8, 6.4, 10.2)]
const CAMERA_TARGETS = [new THREE.Vector3(-1.65, -0.32, 1.25), new THREE.Vector3(-0.7, -0.32, 0.7), new THREE.Vector3(1.2, -0.05, -0.8), new THREE.Vector3(0.75, -0.05, -3.1), new THREE.Vector3(2.5, -0.35, 0.6), new THREE.Vector3(0.2, -0.3, -0.6)]
const MOBILE_CAMERA_POSITIONS = [new THREE.Vector3(1.2, 1.15, 10.8), new THREE.Vector3(-3.7, 3.45, 8.5), new THREE.Vector3(7.1, 4.15, 6.5), new THREE.Vector3(6.1, 4.45, -7.4), new THREE.Vector3(8.2, 2.3, 6.4), new THREE.Vector3(8.3, 7.25, 13.2)]
const MOBILE_CAMERA_TARGETS = [new THREE.Vector3(-0.7, 0.35, 1.25), new THREE.Vector3(0.5, 0.25, 0.55), new THREE.Vector3(2.35, 0.42, -0.75), new THREE.Vector3(2.05, 0.48, -3), new THREE.Vector3(4.15, 0.28, 0.55), new THREE.Vector3(1.65, 0.38, -0.55)]

function CameraRig({ progress, pointer, reducedMotion }) {
  const { camera, size } = useThree()
  const desktopPositionCurve = useMemo(() => new THREE.CatmullRomCurve3(CAMERA_POSITIONS, false, 'centripetal'), []), desktopTargetCurve = useMemo(() => new THREE.CatmullRomCurve3(CAMERA_TARGETS, false, 'centripetal'), [])
  const mobilePositionCurve = useMemo(() => new THREE.CatmullRomCurve3(MOBILE_CAMERA_POSITIONS, false, 'centripetal'), []), mobileTargetCurve = useMemo(() => new THREE.CatmullRomCurve3(MOBILE_CAMERA_TARGETS, false, 'centripetal'), [])
  const desiredPosition = useMemo(() => new THREE.Vector3(), []), desiredTarget = useMemo(() => new THREE.Vector3(), []), target = useMemo(() => new THREE.Vector3(), []), offset = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const chapter = reducedMotion ? 1 : ease(progress)
    const mobile = size.width < 720
    const positionCurve = mobile ? mobilePositionCurve : desktopPositionCurve
    const targetCurve = mobile ? mobileTargetCurve : desktopTargetCurve
    positionCurve.getPointAt(chapter, desiredPosition); targetCurve.getPointAt(chapter, desiredTarget)
    if (mobile) {
      const portraitCompensation = 1 + clamp(size.height / Math.max(size.width, 1) - 1, 0, 0.8) * 0.24
      offset.copy(desiredPosition).sub(desiredTarget).multiplyScalar(portraitCompensation)
      desiredPosition.copy(desiredTarget).add(offset)
    }
    if (!reducedMotion) { desiredPosition.x += pointer.current.x * 0.24; desiredPosition.y -= pointer.current.y * 0.16; desiredTarget.x += pointer.current.x * 0.09; desiredTarget.y -= pointer.current.y * 0.06 }
    const damping = reducedMotion ? 1 : 0.055
    const desiredFov = mobile ? 43 : 38
    if (Math.abs(camera.fov - desiredFov) > 0.01) { camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, damping); camera.updateProjectionMatrix() }
    camera.position.lerp(desiredPosition, damping); target.lerp(desiredTarget, damping); camera.lookAt(target)
  })
  return null
}

function ClockMachine({ progress, pointer, reducedMotion }) {
  const revealProgress = reducedMotion ? 1 : progress
  return <><CameraRig progress={progress} pointer={pointer} reducedMotion={reducedMotion} /><group position={[1.45, 0.24, 0]}>
    <Box position={[0, -1.88, -0.6]} size={[9.2, 0.38, 8.9]} color={COLORS.ceramic} metalness={0.04} roughness={0.86} /><Box position={[0, -2.12, -0.6]} size={[9.2, 0.12, 8.9]} color={COLORS.ceramicEdge} metalness={0.1} roughness={0.72} />
    <Oscillator /><Reveal start={0.08} progress={revealProgress} from={[0, -0.7, 0.4]}><HardwareCore /></Reveal><Reveal start={0.25} progress={revealProgress} from={[0.8, -0.5, -1.1]}><Coordination /></Reveal><Reveal start={0.43} progress={revealProgress} from={[0, 0, 1.2]}><SoftwareStack /></Reveal><Reveal start={0.62} progress={revealProgress} from={[1.1, -0.7, 0]}><FieldPrinter /></Reveal><Reveal start={0.81} progress={revealProgress} from={[-0.6, -0.4, 0.8]}><HumanReview /></Reveal><SignalPath /><SignalPulse progress={progress} reducedMotion={reducedMotion} />
  </group></>
}

function StaticDiagram() {
  return <figure className="signal-fallback" role="img" aria-labelledby="signal-title signal-description" style={{ margin: 0, background: COLORS.bone }}><svg viewBox="0 0 900 680" width="100%" height="100%" aria-hidden="true">
    <path d="M74 452 347 587 824 387 551 253Z" fill={COLORS.ceramic} stroke={COLORS.ceramicEdge} strokeWidth="3" /><g fill={COLORS.graphite} stroke={COLORS.graphiteMid} strokeWidth="3"><path d="m126 354 123 50 88-40-123-50Z" /><path d="m126 354v96l123 52v-98Z" /><path d="m249 404 88-40v98l-88 40Z" /><path d="m356 351 108 44 78-36-108-44Z" /><path d="m356 351v92l108 45v-93Z" /><path d="m580 397 108 44 79-36-108-44Z" /><path d="m580 397v88l108 45v-89Z" /></g><g fill="none" stroke={COLORS.graphiteMid} strokeWidth="12"><path d="M393 316v-130l92-41v137" /><path d="M506 286V137l95-42v150" /><path d="M615 251V92l93-41v152" /></g><path d="M220 388 399 405 480 359 526 389 625 448" fill="none" stroke={COLORS.copper} strokeWidth="9" /><path d="M625 478 476 538 324 467" fill="none" stroke={COLORS.blue} strokeWidth="6" /><ellipse cx="205" cy="371" rx="55" ry="72" fill={COLORS.graphiteMid} stroke={COLORS.copperDark} strokeWidth="14" /><rect x="460" y="360" width="25" height="18" fill={COLORS.amber} /><path d="m638 365 78 30v-100l-78-30Z" fill={COLORS.receipt} stroke={COLORS.ceramicEdge} strokeWidth="3" /><g fill={COLORS.blue} fontFamily="ui-monospace, monospace" fontSize="14" fontWeight="700" letterSpacing="2"><text x="128" y="552">REFERENCE / HARDWARE</text><text x="388" y="121">COORDINATION</text><text x="596" y="37">SOFTWARE</text><text x="666" y="565">FIELD / REVIEW</text></g>
  </svg><figcaption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}><strong id="signal-title">Clock domains control machine.</strong>{' '}<span id="signal-description">A reference oscillator carries one amber signal through hardware, coordinated nodes, software services, field receipt processing, and a human review return circuit.</span></figcaption></figure>
}

export default function SignalScene({ progress: providedProgress, className = 'signal-scene', style }) {
  const [webGLAvailable, setWebGLAvailable] = useState(null)
  const progress = useHeroProgress(providedProgress), reducedMotion = useReducedMotion(), pointer = useRef({ x: 0, y: 0 })
  useEffect(() => setWebGLAvailable(supportsWebGL()), [])
  const handlePointerMove = (event) => {
    if (reducedMotion) return
    const bounds = event.currentTarget.getBoundingClientRect()
    pointer.current.x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2; pointer.current.y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 2
  }
  const resetPointer = () => { pointer.current.x = 0; pointer.current.y = 0 }
  return <div className={className} style={{ position: 'relative', minHeight: 360, background: COLORS.bone, ...style }} onPointerMove={handlePointerMove} onPointerLeave={resetPointer}>
    {webGLAvailable ? <><Canvas aria-hidden="true" camera={{ position: CAMERA_POSITIONS[0].toArray(), fov: 38, near: 0.1, far: 60 }} dpr={[1, 1.5]} frameloop={reducedMotion ? 'demand' : 'always'} shadows={{ type: THREE.PCFSoftShadowMap }} gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }} onCreated={({ gl }) => { gl.setClearColor(COLORS.bone, 1); gl.outputColorSpace = THREE.SRGBColorSpace; gl.shadowMap.enabled = true; gl.domElement.addEventListener('webglcontextlost', () => setWebGLAvailable(false), { once: true }) }}>
      <fog attach="fog" args={[COLORS.bone, 12, 28]} /><hemisphereLight args={['#fff9eb', '#716b60', 1.7]} /><directionalLight position={[-5, 9, 7]} intensity={3.2} color="#fff4dc" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-near={1} shadow-camera-far={24} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-bias={-0.0003} /><directionalLight position={[7, 2, -6]} intensity={1.1} color="#91a9b0" /><ClockMachine progress={progress} pointer={pointer} reducedMotion={reducedMotion} />
    </Canvas><p style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>A spatial clock-domain machine carries one reference pulse through hardware, coordinated nodes, software services, field receipt processing, and human review.</p></> : <StaticDiagram />}
  </div>
}
