import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Edges, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import { EffectComposer, N8AO, SMAA, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'

const BONE = '#e9e4d9'
const GRAPHITE = '#242724'
const AMBER = '#e89a27'
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const smooth = (value) => {
  const x = clamp(value)
  return x * x * (3 - 2 * x)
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

function useHeroProgress(provided) {
  const [progress, setProgress] = useState(() => clamp(provided ?? 0))
  useEffect(() => {
    if (typeof provided === 'number') {
      setProgress(clamp(provided))
      return undefined
    }
    const update = () => {
      const hero = document.getElementById('top')
      if (!hero) return setProgress(0)
      setProgress(clamp(-hero.getBoundingClientRect().top / Math.max(1, hero.offsetHeight - window.innerHeight)))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [provided])
  return progress
}

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')))
  } catch {
    return false
  }
}

function AbstractCube({ pointer, progress, reducedMotion }) {
  const sculpture = useRef()
  const outer = useRef()
  const core = useRef()
  const light = useRef()
  const { size } = useThree()

  useFrame(({ clock }, delta) => {
    if (!sculpture.current || !outer.current || !core.current || !light.current) return
    const mobile = size.width < 720
    const t = reducedMotion ? 0.62 : smooth(progress)
    const idle = reducedMotion ? 0 : clock.elapsedTime
    const targetX = -0.24 + t * 0.92 + pointer.current.y * 0.08
    const targetY = 0.48 + t * 1.35 + pointer.current.x * 0.12
    sculpture.current.rotation.x = THREE.MathUtils.damp(sculpture.current.rotation.x, targetX, 4.5, delta)
    sculpture.current.rotation.y = THREE.MathUtils.damp(sculpture.current.rotation.y, targetY, 4.5, delta)
    sculpture.current.rotation.z = THREE.MathUtils.damp(sculpture.current.rotation.z, -0.08 + t * 0.3, 4.5, delta)
    sculpture.current.position.y = THREE.MathUtils.damp(sculpture.current.position.y, (mobile ? -0.45 : 0.05) + Math.sin(idle * 0.62) * 0.12, 3.8, delta)

    outer.current.rotation.x = idle * 0.055 - t * 0.44
    outer.current.rotation.y = -idle * 0.075 + t * 0.58
    const outerScale = 1 + Math.sin(t * Math.PI) * 0.12
    outer.current.scale.setScalar(outerScale)

    core.current.rotation.x = idle * 0.16 + t * Math.PI * 0.75
    core.current.rotation.y = idle * 0.2 - t * Math.PI * 0.55
    const coreScale = 0.88 + t * 0.24
    core.current.scale.setScalar(coreScale)

    light.current.position.x = 2.6 + Math.sin(idle * 0.45) * 1.4
    light.current.position.y = 2.2 + Math.cos(idle * 0.38) * 0.8
  })

  const mobile = size.width < 720
  return (
    <group position={mobile ? [0.7, -1.2, 0] : [4.15, 0.05, 0]} scale={mobile ? 0.62 : 0.88}>
      <group ref={sculpture} rotation={[-0.24, 0.48, -0.08]}>
        <RoundedBox args={[3.8, 3.8, 3.8]} radius={0.22} smoothness={5} castShadow receiveShadow>
          <meshPhysicalMaterial color={GRAPHITE} metalness={0.48} roughness={0.2} clearcoat={0.9} clearcoatRoughness={0.16} />
          <Edges threshold={18} color="#706b61" />
        </RoundedBox>

        <group ref={outer}>
          <RoundedBox args={[4.75, 4.75, 4.75]} radius={0.14} smoothness={4}>
            <meshPhysicalMaterial color="#d8e2df" transparent opacity={0.055} metalness={0.12} roughness={0.12} depthWrite={false} />
            <Edges threshold={16} color="#b9b2a7" />
          </RoundedBox>
        </group>

        <group ref={core} position={[0.2, 0.15, 2.08]}>
          <RoundedBox args={[0.9, 0.9, 0.9]} radius={0.12} smoothness={4} castShadow>
            <meshStandardMaterial color={AMBER} emissive="#b9650d" emissiveIntensity={1.15} metalness={0.22} roughness={0.24} />
          </RoundedBox>
        </group>

        {[[-2.18, 2.18, 2.18], [2.18, -2.18, 2.18], [2.18, 2.18, -2.18], [-2.18, -2.18, -2.18]].map((position, index) => (
          <mesh key={position.join('-')} position={position} rotation={[index * 0.3, index * 0.45, 0]} castShadow>
            <boxGeometry args={[0.28, 0.28, 0.28]} />
            <meshStandardMaterial color={index === 0 ? AMBER : BONE} metalness={0.42} roughness={0.3} />
          </mesh>
        ))}
      </group>
      <pointLight ref={light} position={[2.6, 2.2, 4]} color={AMBER} intensity={20} distance={10} decay={2} />
    </group>
  )
}

function CameraRig({ pointer, progress, reducedMotion }) {
  const { camera, size } = useThree()
  const desiredPosition = useMemo(() => new THREE.Vector3(), [])
  const target = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    const mobile = size.width < 720
    const t = reducedMotion ? 0.62 : smooth(progress)
    desiredPosition.set(
      mobile ? 0.7 : 1.2 + t * 0.9,
      mobile ? 1.2 + t * 0.5 : 1.25 + t * 0.75,
      mobile ? 12.8 : 13.5 - t * 1.1,
    )
    if (!reducedMotion && !mobile) {
      desiredPosition.x += pointer.current.x * 0.2
      desiredPosition.y -= pointer.current.y * 0.12
    }
    const damping = reducedMotion ? 1 : 1 - Math.exp(-delta * 5)
    camera.position.lerp(desiredPosition, damping)
    target.set(mobile ? 0.7 : 4, mobile ? -1.05 : 0.05, 0)
    camera.lookAt(target)
  })
  return null
}

function PostEffects() {
  const { size, gl } = useThree()
  const desktop = size.width >= 720
  return (
    <EffectComposer multisampling={0} enableNormalPass={desktop}>
      {desktop && gl.capabilities.isWebGL2 ? <N8AO halfRes aoRadius={1.8} intensity={0.85} distanceFalloff={0.85} quality="performance" /> : null}
      <SMAA />
      <Vignette eskil={false} offset={0.3} darkness={0.23} />
    </EffectComposer>
  )
}

function Scene({ pointer, progress, reducedMotion }) {
  return (
    <>
      <CameraRig pointer={pointer} progress={progress} reducedMotion={reducedMotion} />
      <AbstractCube pointer={pointer} progress={progress} reducedMotion={reducedMotion} />
      <mesh position={[2.2, -2.45, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 22]} />
        <meshStandardMaterial color="#d4cbbc" roughness={0.92} metalness={0.02} />
      </mesh>
      <hemisphereLight args={['#fff7e6', '#4d5654', 1.25]} />
      <directionalLight position={[-5, 9, 8]} intensity={3.7} color="#fff0d4" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.0002} />
      <directionalLight position={[8, 4, -7]} intensity={1.4} color="#8facb8" />
      <Environment resolution={64} background={false}>
        <Lightformer form="rect" intensity={2.8} color="#fff3dc" position={[-4, 7, 6]} rotation={[-0.5, -0.5, 0]} scale={[7, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#7895a2" position={[7, 3, -6]} rotation={[0.2, 2.2, 0]} scale={[5, 3, 1]} />
      </Environment>
      <PostEffects />
    </>
  )
}

function StaticCube() {
  return (
    <figure className="signal-fallback" role="img" aria-label="An abstract illuminated cube sculpture" style={{ margin: 0, background: BONE }}>
      <svg viewBox="0 0 900 680" width="100%" height="100%" aria-hidden="true">
        <path d="m449 108 230 128-230 128-230-128Z" fill="#454741" stroke="#8f8a81" strokeWidth="4" />
        <path d="m219 236 230 128v236L219 472Z" fill="#292b28" stroke="#8f8a81" strokeWidth="4" />
        <path d="m679 236-230 128v236l230-128Z" fill="#1b1d1b" stroke="#8f8a81" strokeWidth="4" />
        <path d="m489 280 58 32-58 33-58-33Z" fill={AMBER} />
        <path d="M489 345v60l58-33v-60Z" fill="#b96813" />
        <path d="M431 312v60l58 33v-60Z" fill="#e89a27" />
        <path d="m168 206 281-156 281 156M168 206v312l281 156 281-156V206" fill="none" stroke="#b4aea3" strokeWidth="2" opacity=".7" />
      </svg>
    </figure>
  )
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
  const resetPointer = () => {
    pointer.current.x = 0
    pointer.current.y = 0
  }

  return (
    <div ref={container} className={className} style={{ position: 'relative', minHeight: 360, background: BONE, ...style }} onPointerMove={handlePointerMove} onPointerLeave={resetPointer}>
      {webGLAvailable ? (
        <>
          <Canvas aria-hidden="true" camera={{ position: [1.2, 1.25, 13.5], fov: 38, near: 0.1, far: 70 }} dpr={[1, 1.5]} frameloop={reducedMotion || !onscreen ? 'demand' : 'always'} performance={{ min: 0.65 }} shadows gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }} onCreated={({ gl }) => {
            gl.setClearColor(BONE, 1)
            gl.outputColorSpace = THREE.SRGBColorSpace
            gl.toneMapping = THREE.ACESFilmicToneMapping
            gl.toneMappingExposure = 1.02
            gl.domElement.addEventListener('webglcontextlost', () => setWebGLAvailable(false), { once: true })
          }}>
            <fog attach="fog" args={[BONE, 20, 38]} />
            <Scene pointer={pointer} progress={progress} reducedMotion={reducedMotion} />
          </Canvas>
          <p className="visually-hidden">An abstract cube sculpture shifts gently through warm and cool light as the page moves.</p>
        </>
      ) : <StaticCube />}
    </div>
  )
}
