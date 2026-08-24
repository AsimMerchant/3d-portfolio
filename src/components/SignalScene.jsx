import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

const BONE = '#e9e4d9'
const AMBER = '#e89a27'
const CHAPTERS = 6
// Where the field rests when motion is reduced: fully phase-locked and still.
const REDUCED_POSE = 0.97

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smooth = (value) => { const x = clamp(value); return x * x * (3 - 2 * x) }

// Within a chapter the camera holds still; it only travels in the tail of the
// band, arriving before the next chapter's text appears. One thing moves at a time.
const HOLD_UNTIL = 0.52
const ARRIVE_BY = 0.9
const chapterOf = (t) => Math.min(CHAPTERS - 1, Math.floor(clamp(t) * CHAPTERS))
const travelWithin = (t) => {
  const local = clamp(t) * CHAPTERS - chapterOf(t)
  return smooth(clamp((local - HOLD_UNTIL) / (ARRIVE_BY - HOLD_UNTIL)))
}

// --- The field -------------------------------------------------------------
// A strict grid of pivoting timing elements. Each runs at its own slightly wrong
// natural rate; scroll raises the coupling between them until they phase-lock.
// This is the Kuramoto model in its mean-field form, so the cost is O(n) per
// frame rather than O(n^2).
const COLUMNS = 26
const ROWS = 16
const SPACING = 0.54
const COUNT = COLUMNS * ROWS
const SWING = 0.44
const ROD_HEIGHT = 0.9

// The element already keeping honest time before anything else exists.
const REFERENCE_INDEX = Math.floor(ROWS / 2) * COLUMNS + Math.floor(COLUMNS / 2)

// A block that detaches from the group mid-story and later rejoins it: the
// offline field device in the MRP workflow.
const DETACHED = new Set()
for (let row = 1; row < 9; row += 1) {
  for (let column = COLUMNS - 11; column < COLUMNS - 2; column += 1) DETACHED.add(row * COLUMNS + column)
}

function buildField() {
  const offsets = new Float32Array(COUNT * 2)
  const natural = new Float32Array(COUNT)
  const phase = new Float32Array(COUNT)
  let seed = 20260824
  const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296
  for (let index = 0; index < COUNT; index += 1) {
    const column = index % COLUMNS
    const row = Math.floor(index / COLUMNS)
    offsets[index * 2] = (column - (COLUMNS - 1) / 2) * SPACING
    offsets[index * 2 + 1] = (row - (ROWS - 1) / 2) * SPACING
    // Real oscillators are never identical; this spread is what coupling has to beat.
    natural[index] = 1.5 + (random() - 0.5) * 2.6
    phase[index] = random() * Math.PI * 2
  }
  natural[REFERENCE_INDEX] = 1.5
  phase[REFERENCE_INDEX] = 0
  return { offsets, natural, phase }
}

// How much of the grid exists, how hard it is coupled, and whether the offline
// block is listening — all driven by which chapter the reader is in.
function fieldState(t) {
  const raw = clamp(t) * CHAPTERS
  return {
    // The grid materialises across chapter 2.
    presence: smooth(clamp((raw - 0.8) / 1.2)),
    // Coupling switches on and completes inside chapter 3, where the copy says
    // separate parts have to agree.
    coupling: smooth(clamp((raw - 2.0) / 0.85)) * 9.2,
    // Chapter 5: a block goes offline, runs alone, and rejoins before the end.
    detach: smooth(clamp((raw - 4.05) / 0.2)) * (1 - smooth(clamp((raw - 4.62) / 0.28))),
  }
}

function PhaseField({ progress, reducedMotion, coherence }) {
  const rods = useRef()
  const tips = useRef()
  const pads = useRef()
  const { size } = useThree()
  const field = useMemo(buildField, [])
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const tint = useMemo(() => new THREE.Color(), [])
  const arrivals = useMemo(() => new Float32Array(COUNT), [])
  // Pivot at the base rather than the centre, so the rods hinge off their pads.
  const rodGeometry = useMemo(() => {
    const geometry = new THREE.BoxGeometry(0.062, ROD_HEIGHT, 0.062)
    geometry.translate(0, ROD_HEIGHT / 2, 0)
    return geometry
  }, [])

  useFrame((_, delta) => {
    if (!rods.current || !tips.current || !pads.current) return
    const t = reducedMotion ? REDUCED_POSE : progress.current
    const { presence, coupling, detach } = fieldState(t)
    const { offsets, natural, phase } = field
    const step = Math.min(delta, 1 / 30)

    // Mean field: the group's shared phase, and how tightly it is held. Weighted
    // by how present each element is, so the readout is honest mid-materialisation.
    let sumSin = 0
    let sumCos = 0
    let weight = 0
    for (let index = 0; index < COUNT; index += 1) {
      const distance = Math.hypot(offsets[index * 2], offsets[index * 2 + 1])
      const arrival = index === REFERENCE_INDEX ? 1 : smooth(clamp(presence * 1.9 - distance / 11))
      arrivals[index] = arrival
      if (arrival <= 0.001) continue
      sumSin += Math.sin(phase[index]) * arrival
      sumCos += Math.cos(phase[index]) * arrival
      weight += arrival
    }
    const order = weight > 0 ? Math.hypot(sumSin, sumCos) / weight : 1
    const meanPhase = Math.atan2(sumSin, sumCos)
    coherence.current = reducedMotion ? 1 : order

    for (let index = 0; index < COUNT; index += 1) {
      if (reducedMotion) {
        phase[index] = 0
      } else {
        // A detached block stops listening to the group and drifts on its own.
        const listening = DETACHED.has(index) ? 1 - detach : 1
        phase[index] += (natural[index] + coupling * order * listening * Math.sin(meanPhase - phase[index])) * step
      }

      const arrival = arrivals[index]
      const present = arrival > 0.001

      // Mounting pad.
      dummy.position.set(offsets[index * 2], 0.018, offsets[index * 2 + 1])
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(present ? arrival : 0)
      dummy.updateMatrix()
      pads.current.setMatrixAt(index, dummy.matrix)

      // Rod, hinged at its base.
      dummy.position.set(offsets[index * 2], 0, offsets[index * 2 + 1])
      dummy.rotation.set(0, 0, present ? Math.sin(phase[index]) * SWING : 0)
      dummy.scale.set(present ? 1 : 0, present ? arrival : 0, present ? 1 : 0)
      dummy.updateMatrix()
      rods.current.setMatrixAt(index, dummy.matrix)

      // The tip rides the top of the rod and brightens at the top of its swing.
      dummy.translateY(ROD_HEIGHT)
      dummy.scale.setScalar(present ? 1 : 0)
      dummy.updateMatrix()
      tips.current.setMatrixAt(index, dummy.matrix)

      const flash = arrival * (0.16 + 0.84 * clamp((Math.cos(phase[index]) + 1) / 2) ** 2.6)
      tint.setRGB(flash, flash * 0.62, flash * 0.2)
      tips.current.setColorAt(index, tint)
    }
    pads.current.instanceMatrix.needsUpdate = true
    rods.current.instanceMatrix.needsUpdate = true
    tips.current.instanceMatrix.needsUpdate = true
    if (tips.current.instanceColor) tips.current.instanceColor.needsUpdate = true
  })

  const mobile = size.width < 720
  return (
    <group position={mobile ? [0, -0.6, 0] : [1.6, -0.9, 0]} scale={mobile ? 0.72 : 1}>
      <instancedMesh ref={pads} args={[undefined, undefined, COUNT]} receiveShadow>
        <boxGeometry args={[0.2, 0.036, 0.2]} />
        <meshStandardMaterial color="#22241f" metalness={0.5} roughness={0.55} />
      </instancedMesh>
      <instancedMesh ref={rods} args={[rodGeometry, undefined, COUNT]} castShadow receiveShadow>
        <meshStandardMaterial color="#9e9d94" metalness={0.9} roughness={0.28} />
      </instancedMesh>
      <instancedMesh ref={tips} args={[undefined, undefined, COUNT]}>
        <boxGeometry args={[0.11, 0.11, 0.11]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  )
}

// --- Camera ----------------------------------------------------------------
// One station per chapter. The camera parks for most of the band and only
// travels in the tail, so the field's behaviour never competes with a moving view.
const DESKTOP_STATIONS = [
  { at: [2.4, 1.35, 3.4], to: [1.6, -0.35, 0] },
  { at: [5.6, 3.9, 8.6], to: [1.6, -0.5, 0] },
  { at: [-6.4, 3.0, 9.4], to: [0.8, -0.5, 0] },
  { at: [1.8, 12.4, 4.6], to: [1.6, -0.7, 0] },
  { at: [10.4, 3.4, 6.2], to: [5.0, -0.5, -2.2] },
  { at: [1.6, 5.0, 11.8], to: [1.6, -0.45, 0] },
]
const MOBILE_STATIONS = [
  { at: [1.9, 1.5, 3.6], to: [0, -0.1, 0] },
  { at: [3.6, 4.2, 9.0], to: [0, -0.2, 0] },
  { at: [-4.8, 3.6, 9.6], to: [0, -0.2, 0] },
  { at: [0.6, 12.0, 5.6], to: [0, -0.3, 0] },
  { at: [7.6, 3.8, 7.4], to: [2.6, -0.2, -1.6] },
  { at: [0, 7.4, 16.0], to: [0, -0.1, 0] },
]
const toVectors = (stations) => stations.map((station) => ({
  at: new THREE.Vector3(...station.at), to: new THREE.Vector3(...station.to),
}))

function CameraRig({ progress, pointer, reducedMotion }) {
  const { camera, size } = useThree()
  const desktopStations = useMemo(() => toVectors(DESKTOP_STATIONS), [])
  const mobileStations = useMemo(() => toVectors(MOBILE_STATIONS), [])
  const desiredPosition = useMemo(() => new THREE.Vector3(), [])
  const desiredTarget = useMemo(() => new THREE.Vector3(), [])
  const currentTarget = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const mobile = size.width < 720
    const stations = mobile ? mobileStations : desktopStations
    const t = reducedMotion ? REDUCED_POSE : progress.current
    const index = chapterOf(t)
    const next = stations[Math.min(CHAPTERS - 1, index + 1)]
    const blend = travelWithin(t)
    desiredPosition.copy(stations[index].at).lerp(next.at, blend)
    desiredTarget.copy(stations[index].to).lerp(next.to, blend)

    if (!mobile && !reducedMotion) {
      desiredPosition.x += pointer.current.x * 0.28
      desiredPosition.y -= pointer.current.y * 0.18
    }
    const damping = reducedMotion ? 1 : 1 - Math.exp(-delta * 5.4)
    camera.position.lerp(desiredPosition, damping)
    currentTarget.lerp(desiredTarget, damping)
    const desiredFov = mobile ? 50 : 42
    if (Math.abs(camera.fov - desiredFov) > 0.01) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, desiredFov, damping)
      camera.updateProjectionMatrix()
    }
    camera.lookAt(currentTarget)
  })
  return null
}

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

// Scroll is read into a ref, not state: the field and camera sample it every
// frame, and re-rendering the tree on each scroll event would be waste.
function useHeroProgress(provided) {
  const progress = useRef(clamp(provided ?? 0))
  useEffect(() => {
    if (typeof provided === 'number') { progress.current = clamp(provided); return undefined }
    const update = () => {
      const hero = document.getElementById('top')
      if (!hero) return
      progress.current = clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - window.innerHeight))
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

function PostEffects() {
  const { size, gl } = useThree()
  const desktop = size.width >= 720
  return (
    <EffectComposer multisampling={0} enableNormalPass={desktop}>
      {desktop && gl.capabilities.isWebGL2 ? <N8AO halfRes aoRadius={1.1} intensity={0.9} distanceFalloff={0.7} quality="performance" /> : null}
      <SMAA />
      <Vignette eskil={false} offset={0.3} darkness={0.22} />
    </EffectComposer>
  )
}

function Scene({ progress, pointer, reducedMotion, coherence }) {
  const { size } = useThree()
  const mobile = size.width < 720
  return (
    <>
      <CameraRig progress={progress} pointer={pointer} reducedMotion={reducedMotion} />
      <PhaseField progress={progress} reducedMotion={reducedMotion} coherence={coherence} />
      <mesh position={[0, -0.92, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#cbc2b1" roughness={0.92} metalness={0.02} />
      </mesh>
      <ContactShadows
        position={[1.6, -0.89, 0]} scale={34} resolution={mobile ? 320 : 512}
        blur={2.4} opacity={0.5} far={5} color="#241f18"
        frames={reducedMotion ? 1 : Infinity}
      />
      <hemisphereLight args={['#fff7e6', '#4a4e4b', 0.6]} />
      <directionalLight
        position={[-6, 11, 7]} intensity={2.7} color="#fff0d4" castShadow
        shadow-mapSize-width={mobile ? 1024 : 1536} shadow-mapSize-height={mobile ? 1024 : 1536}
        shadow-camera-near={1} shadow-camera-far={40}
        shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={12} shadow-camera-bottom={-12}
        shadow-bias={-0.00025}
      />
      <directionalLight position={[9, 5, -8]} intensity={0.9} color="#8facb8" />
      <Environment resolution={mobile ? 128 : 256} background={false}>
        <Lightformer form="rect" intensity={3.1} color="#fff3dc" position={[-5, 9, 7]} rotation={[-0.5, -0.5, 0]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#7895a2" position={[9, 4, -8]} rotation={[0.2, 2.2, 0]} scale={[7, 4, 1]} />
        <Lightformer form="rect" intensity={5.5} color="#ffffff" position={[0, 10, -3]} rotation={[Math.PI / 2, 0, 0]} scale={[18, 0.5, 1]} />
        <Lightformer form="rect" intensity={3.4} color="#ffe9c4" position={[2, 5, 10]} scale={[14, 0.4, 1]} />
      </Environment>
      <PostEffects />
    </>
  )
}

// Same content without WebGL: free-running elements on the left, locked on the right.
function StaticDiagram() {
  const tilts = [0.5, -0.32, 0.24, -0.44, 0.12, 0.38, -0.18, 0.46, -0.05, 0.29, -0.4, 0.17]
  return (
    <figure className="signal-fallback" role="img" aria-labelledby="signal-title signal-description" style={{ margin: 0, background: BONE }}>
      <svg viewBox="0 0 900 520" width="100%" height="100%" aria-hidden="true">
        <rect x="0" y="0" width="900" height="520" fill={BONE} />
        {tilts.map((tilt, index) => (
          <g key={`free-${index}`} transform={`translate(${86 + (index % 6) * 54} ${232 + Math.floor(index / 6) * 104}) rotate(${tilt * 26})`}>
            <rect x="-3" y="-96" width="6" height="96" fill="#5c5f58" />
            <rect x="-8" y="-112" width="16" height="16" fill="#b8b2a8" />
          </g>
        ))}
        {tilts.map((_, index) => (
          <g key={`locked-${index}`} transform={`translate(${540 + (index % 6) * 54} ${232 + Math.floor(index / 6) * 104}) rotate(9)`}>
            <rect x="-3" y="-96" width="6" height="96" fill="#30312d" />
            <rect x="-8" y="-112" width="16" height="16" fill={AMBER} />
          </g>
        ))}
        <path d="M436 286h58m-14-9 14 9-14 9" fill="none" stroke="#315f73" strokeWidth="3" />
        <g fill="#315f73" fontFamily="ui-monospace, monospace" fontSize="14" fontWeight="700" letterSpacing="2">
          <text x="86" y="452">FREE-RUNNING</text>
          <text x="540" y="452">PHASE-LOCKED</text>
        </g>
      </svg>
      <figcaption style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        <strong id="signal-title">Phase lock.</strong>{' '}
        <span id="signal-description">
          A field of independent timing elements, each running at its own rate, is progressively coupled
          until every element swings in phase, while one detached group runs offline before rejoining.
        </span>
      </figcaption>
    </figure>
  )
}

// A live measurement, so the lock is something you can read as well as see.
// It lives outside the canvas so it stays crisp DOM text.
function CoherenceReadout({ coherence, reducedMotion, active }) {
  const value = useRef()
  const bar = useRef()
  useEffect(() => {
    if (!active) return undefined
    let frame
    let shown = -1
    const tick = () => {
      const rounded = Math.round((reducedMotion ? 1 : coherence.current) * 100)
      if (rounded !== shown) {
        shown = rounded
        if (value.current) value.current.textContent = (rounded / 100).toFixed(2)
        if (bar.current) bar.current.style.transform = `scaleX(${Math.max(0.015, rounded / 100)})`
      }
      frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [coherence, reducedMotion, active])
  return (
    <div className="coherence" aria-hidden="true">
      <span>Phase coherence</span>
      <strong ref={value}>0.00</strong>
      <i><b ref={bar} /></i>
    </div>
  )
}

export default function SignalScene({ progress: providedProgress, className = 'signal-scene', style }) {
  const container = useRef()
  const pointer = useRef({ x: 0, y: 0 })
  const coherence = useRef(0)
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

  return (
    <div
      ref={container} className={className}
      style={{ position: 'relative', minHeight: 360, background: BONE, ...style }}
      onPointerMove={handlePointerMove} onPointerLeave={resetPointer}
    >
      {webGLAvailable ? (
        <>
          <Canvas
            aria-hidden="true"
            camera={{ position: DESKTOP_STATIONS[0].at, fov: 42, near: 0.1, far: 120 }}
            dpr={[1, 1.5]}
            frameloop={reducedMotion || !onscreen ? 'demand' : 'always'}
            performance={{ min: 0.65 }}
            shadows={{ type: THREE.PCFSoftShadowMap }}
            gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
            onCreated={({ gl }) => {
              gl.setClearColor(BONE, 1)
              gl.outputColorSpace = THREE.SRGBColorSpace
              gl.toneMapping = THREE.ACESFilmicToneMapping
              gl.toneMappingExposure = 1.02
              gl.domElement.addEventListener('webglcontextlost', () => setWebGLAvailable(false), { once: true })
            }}
          >
            <fog attach="fog" args={[BONE, 26, 62]} />
            <Scene progress={progress} pointer={pointer} reducedMotion={reducedMotion} coherence={coherence} />
          </Canvas>
          <CoherenceReadout coherence={coherence} reducedMotion={reducedMotion} active={onscreen} />
          <p style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            A field of independent timing elements, each running at its own rate, is progressively coupled
            until every element swings in phase. One group detaches and runs alone before rejoining.
          </p>
        </>
      ) : <StaticDiagram />}
    </div>
  )
}
