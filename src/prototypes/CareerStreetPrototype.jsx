import { Html, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import './career-street-prototype.css'

const keys = new Set()
const STREET_HALF_WIDTH = 5.4
const GARDEN_START = -69
const DOOR_MIN_Z = -15
const DOOR_MAX_Z = -12
const WORKSHOP_MIN_X = -16.85
const WORKSHOP_MAX_X = -5.55
const WORKSHOP_MIN_Z = -19.1
const WORKSHOP_MAX_Z = -7.9
const PLAYER_RADIUS = 0.3
const FIRST_PERSON_EYE_HEIGHT = 2.1
const FIRST_PERSON_FOV = 54
const CAMERA_BLOCKER_PATTERN = /(?:wall|body|tower|core|roof|column|facade|glass|cornice|bay|slab|hall)/i
const spawnTarget = new URLSearchParams(window.location.search).get('spawn')
const startsAtBootLab = spawnTarget === 'boot'
const startsInWorkshop = spawnTarget === 'workshop' || startsAtBootLab
const initialPlayerPosition = startsAtBootLab ? [-9.35, 0, -14.9] : startsInWorkshop ? [-10, 0, -13.5] : [0, 0, 3]
const initialHeading = startsAtBootLab ? Math.PI : startsInWorkshop ? Math.PI * 1.5 : Math.PI
const bootStages = [
  { code: 'STANDBY', title: 'Board powered down', detail: 'Press E to begin the boot sequence.' },
  { code: 'FSBL', title: 'First-stage boot loader', detail: 'Initializes the processing system and locates the next image.' },
  { code: 'PMU / PL', title: 'Platform firmware', detail: 'Configures platform management, clocks, power and programmable logic.' },
  { code: 'LINUX', title: 'Kernel online', detail: 'Hands control to Linux with the configured hardware description.' },
]

const workshopObstacles = [
  { minX: -12.25, maxX: -8.15, minZ: -17.33, maxZ: -15.87 },
  { minX: -12.25, maxX: -7.95, minZ: -11, maxZ: -9.5 },
  { minX: -17.05, maxX: -16.75, minZ: -12.7, maxZ: -8.1 },
  { minX: -15.38, maxX: -13.12, minZ: -15.8, maxZ: -12.2 },
  { minX: -17, maxX: -15.7, minZ: -18.45, maxZ: -16.85 },
  { minX: -15.25, maxX: -12.75, minZ: -18.28, maxZ: -16.92 },
]

function hitsWorkshopObstacle(x, z) {
  return workshopObstacles.some((obstacle) => (
    x > obstacle.minX - PLAYER_RADIUS
    && x < obstacle.maxX + PLAYER_RADIUS
    && z > obstacle.minZ - PLAYER_RADIUS
    && z < obstacle.maxZ + PLAYER_RADIUS
  ))
}

function CareerStreetModel() {
  const { scene } = useGLTF('/models/career-street-lookdev.glb')
  const model = useMemo(() => scene.clone(true), [scene])

  useEffect(() => {
    model.traverse((object) => {
      if (!object.isMesh) return
      object.castShadow = /(?:body|wall|tower|core|roof|crown|trunk)$/i.test(object.name)
      object.receiveShadow = true
      object.userData.cameraBlocker = CAMERA_BLOCKER_PATTERN.test(object.name)
    })
  }, [model])

  return <primitive object={model} />
}

function RendererHealth({ onContextLost }) {
  const { gl } = useThree()

  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event) => {
      event.preventDefault()
      onContextLost(true)
    }
    const restored = () => onContextLost(false)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', restored)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', restored)
    }
  }, [gl, onContextLost])

  return null
}

const workshopZones = [
  { id: '01', title: 'BOOT LAB', detail: 'Zynq · MPSoC · Linux', position: [-10.2, 2.65, -16.6] },
  { id: '02', title: 'PERIPHERAL BENCH', detail: 'I²C · SPI · UART', position: [-10.1, 2.65, -10.25] },
  { id: '03', title: 'POWER DOMAINS', detail: 'PMU · sequencing', position: [-16.65, 5.9, -10.4] },
  { id: '04', title: 'RTOS QUEUE', detail: 'bounded producer / consumer', position: [-14.25, 2.55, -14] },
  { id: '05', title: 'AUTOMATION BAY', detail: 'VMs · toolchains · labs', position: [-15.1, 5.2, -17.65] },
]

function WorkshopLabels({ hiddenZone, showZones }) {
  return (
    <>
      <Html position={[-5.28, 4.4, -13.5]} center distanceFactor={11}>
        <div className="world-building-label">
          <span>COLLABERA / XILINX</span>
          <small>PROGRAMMABLE SYSTEMS WORKSHOP · ENTER</small>
        </div>
      </Html>
      {showZones && workshopZones.filter((zone) => zone.id !== hiddenZone).map((zone) => (
        <Html key={zone.id} position={zone.position} center distanceFactor={7}>
          <div className="world-zone-label">
            <b>{zone.id}</b>
            <span>{zone.title}</span>
            <small>{zone.detail}</small>
          </div>
        </Html>
      ))}
      <Html position={[0, 5.4, -83]} center distanceFactor={14}>
        <div className="world-garden-label"><span>MRP GARDEN</span><small>OPEN WORK · GROWING SYSTEMS</small></div>
      </Html>
    </>
  )
}

function BootLabInteraction({ stage }) {
  const current = bootStages[stage]
  return (
    <group>
      {[0, 1, 2, 3].map((index) => {
        const active = stage > 0 && index < stage + 1
        return (
          <mesh key={index} position={[-9.92 + index * 0.38, 1.84, -16.14]}>
            <boxGeometry args={[0.22, 0.08, 0.08]} />
            <meshStandardMaterial
              color={active ? '#f1a735' : '#26312d'}
              emissive={active ? '#d97c12' : '#000000'}
              emissiveIntensity={active ? 3.4 : 0}
            />
          </mesh>
        )
      })}
      {stage > 0 && <pointLight position={[-9.35, 2.15, -16.4]} color="#eaa03a" intensity={1.8} distance={3.2} />}
      <Html transform position={[-10.95, 2.45, -16.98]} distanceFactor={2.7}>
        <div className="world-boot-terminal">
          <span>XILINX LAB CONSOLE</span>
          <strong>{current.code}</strong>
          <b>{current.title}</b>
          <p>{current.detail}</p>
          <ol>
            {bootStages.slice(1).map((item, index) => (
              <li key={item.code} className={stage > index ? 'is-complete' : ''}>{item.code}</li>
            ))}
          </ol>
        </div>
      </Html>
    </group>
  )
}

function Wayfinding({ position, rotation = 0, title, detail, href }) {
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 3.2, 8]} />
        <meshStandardMaterial color="#252621" metalness={0.65} roughness={0.42} />
      </mesh>
      <mesh position={[0.62, 2.85, 0]} castShadow>
        <boxGeometry args={[1.35, 0.42, 0.08]} />
        <meshStandardMaterial color="#263f45" metalness={0.45} roughness={0.5} />
      </mesh>
      <Html position={[0.62, 2.85, 0.06]} center distanceFactor={7}>
        <a className="world-sign" href={href} target={href.startsWith('mailto:') ? undefined : '_blank'} rel="noreferrer">
          <strong>{title}</strong><span>{detail}</span>
        </a>
      </Html>
    </group>
  )
}

function Player({ initialHeading = Math.PI, position, setLocation, setNearbyStation, setPerspective }) {
  const group = useRef()
  const leftArm = useRef()
  const rightArm = useRef()
  const leftLeg = useRef()
  const rightLeg = useRef()
  const heading = useRef(initialHeading)
  const speed = useRef(0)
  const walkPhase = useRef(0)
  const firstPerson = useRef(startsInWorkshop)
  const nearbyStation = useRef(null)
  const cameraBlockers = useRef([])
  const forward = useMemo(() => new THREE.Vector3(0, 0, -1), [])
  const next = useMemo(() => new THREE.Vector3(), [])
  const desiredCamera = useMemo(() => new THREE.Vector3(), [])
  const cameraTarget = useMemo(() => new THREE.Vector3(), [])
  const cameraLift = useMemo(() => new THREE.Vector3(0, 4.4, 0), [])
  const cameraRay = useMemo(() => new THREE.Raycaster(), [])
  const cameraDirection = useMemo(() => new THREE.Vector3(), [])
  const { camera, scene } = useThree()

  useFrame((_, delta) => {
    if (!group.current) return
    const step = Math.min(delta, 1 / 15)
    const turn = Number(keys.has('ArrowLeft') || keys.has('KeyA')) - Number(keys.has('ArrowRight') || keys.has('KeyD'))
    const drive = Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'))
    heading.current += turn * 2.15 * step
    forward.set(Math.sin(heading.current), 0, Math.cos(heading.current))
    const targetSpeed = drive * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7.4 : 4.4)
    speed.current = THREE.MathUtils.damp(speed.current, targetSpeed, 9, step)

    const currentX = group.current.position.x
    const currentZ = group.current.position.z
    next.copy(group.current.position).addScaledVector(forward, speed.current * step)
    next.z = THREE.MathUtils.clamp(next.z, -103, 5)
    const inGarden = next.z < GARDEN_START
    const inWorkshop = currentX < WORKSHOP_MAX_X && currentZ > WORKSHOP_MIN_Z && currentZ < WORKSHOP_MAX_Z
    const atWorkshopDoor = next.z > DOOR_MIN_Z && next.z < DOOR_MAX_Z
    const minX = inGarden ? -24 : (inWorkshop || atWorkshopDoor) ? WORKSHOP_MIN_X : -STREET_HALF_WIDTH
    const maxX = inGarden ? 24 : STREET_HALF_WIDTH
    next.x = THREE.MathUtils.clamp(next.x, minX, maxX)

    if (inWorkshop) {
      next.z = THREE.MathUtils.clamp(next.z, WORKSHOP_MIN_Z, WORKSHOP_MAX_Z)
      if (!atWorkshopDoor) next.x = Math.min(next.x, WORKSHOP_MAX_X)
    }

    const nearWorkshop = inWorkshop || next.x < WORKSHOP_MAX_X
    if (nearWorkshop) {
      if (hitsWorkshopObstacle(next.x, currentZ)) next.x = currentX
      if (hitsWorkshopObstacle(next.x, next.z)) next.z = currentZ
    }

    group.current.position.copy(next)
    group.current.rotation.y = heading.current

    walkPhase.current += Math.abs(speed.current) * step * 2.2
    const stride = Math.sin(walkPhase.current) * Math.min(1, Math.abs(speed.current) / 3.2) * 0.62
    if (leftArm.current && rightArm.current && leftLeg.current && rightLeg.current) {
      leftArm.current.rotation.x = THREE.MathUtils.damp(leftArm.current.rotation.x, -stride, 12, step)
      rightArm.current.rotation.x = THREE.MathUtils.damp(rightArm.current.rotation.x, stride, 12, step)
      leftLeg.current.rotation.x = THREE.MathUtils.damp(leftLeg.current.rotation.x, stride, 12, step)
      rightLeg.current.rotation.x = THREE.MathUtils.damp(rightLeg.current.rotation.x, -stride, 12, step)
    }

    const nowFirstPerson = next.x < WORKSHOP_MAX_X && next.z > WORKSHOP_MIN_Z && next.z < WORKSHOP_MAX_Z
    if (nowFirstPerson !== firstPerson.current) {
      firstPerson.current = nowFirstPerson
      setPerspective(nowFirstPerson ? 'first' : 'third')
    }
    group.current.visible = !nowFirstPerson
    let cameraObstructed = false
    if (nowFirstPerson) {
      desiredCamera.copy(group.current.position).setY(group.current.position.y + FIRST_PERSON_EYE_HEIGHT)
      cameraTarget.copy(desiredCamera).addScaledVector(forward, 3.5)
    } else {
      desiredCamera.copy(group.current.position).addScaledVector(forward, -6.8).add(cameraLift)
      cameraTarget.copy(group.current.position).setY(group.current.position.y + 1.25).addScaledVector(forward, 1.7)
      if (cameraBlockers.current.length === 0) {
        scene.traverse((object) => {
          if (object.isMesh && object.userData.cameraBlocker) cameraBlockers.current.push(object)
        })
      }
      cameraDirection.copy(desiredCamera).sub(cameraTarget)
      const desiredDistance = cameraDirection.length()
      cameraRay.set(cameraTarget, cameraDirection.normalize())
      cameraRay.far = desiredDistance
      const obstruction = cameraRay.intersectObjects(cameraBlockers.current, false)[0]
      if (obstruction) {
        desiredCamera.copy(cameraTarget).addScaledVector(cameraDirection, Math.max(0.7, obstruction.distance - 0.35))
        cameraObstructed = true
      }
    }
    if (cameraObstructed) camera.position.copy(desiredCamera)
    else camera.position.lerp(desiredCamera, 1 - Math.exp(-step * (nowFirstPerson ? 8 : 5.5)))
    camera.fov = THREE.MathUtils.damp(camera.fov, nowFirstPerson ? FIRST_PERSON_FOV : 46, 7, step)
    camera.updateProjectionMatrix()
    camera.lookAt(cameraTarget)

    const nearBootLab = nowFirstPerson && Math.hypot(next.x + 10.2, next.z + 16.6) < 3.25
    const station = nearBootLab ? 'boot' : null
    if (station !== nearbyStation.current) {
      nearbyStation.current = station
      setNearbyStation(station)
    }
    const area = next.z < GARDEN_START ? 'MRP Garden' : next.x < -6 ? 'Collabera / Xilinx workshop' : 'Career Street'
    setLocation((current) => current === area ? current : area)
  })

  return (
    <group ref={group} position={position} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 1.28, 0]} castShadow>
        <boxGeometry args={[0.62, 0.84, 0.34]} />
        <meshStandardMaterial color="#242725" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.92, 0]} castShadow>
        <sphereGeometry args={[0.28, 18, 14]} />
        <meshStandardMaterial color="#b58b68" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.91, 0.255]} castShadow>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color="#a97959" roughness={0.92} />
      </mesh>
      <group ref={leftArm} position={[-0.41, 1.6, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <capsuleGeometry args={[0.105, 0.5, 4, 8]} />
          <meshStandardMaterial color="#252826" roughness={0.82} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.41, 1.6, 0]}>
        <mesh position={[0, -0.34, 0]} castShadow>
          <capsuleGeometry args={[0.105, 0.5, 4, 8]} />
          <meshStandardMaterial color="#252826" roughness={0.82} />
        </mesh>
      </group>
      <group ref={leftLeg} position={[-0.18, 0.92, 0]}>
        <mesh position={[0, -0.43, 0]} castShadow>
          <capsuleGeometry args={[0.13, 0.62, 4, 8]} />
          <meshStandardMaterial color="#171918" roughness={0.9} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.18, 0.92, 0]}>
        <mesh position={[0, -0.43, 0]} castShadow>
          <capsuleGeometry args={[0.13, 0.62, 4, 8]} />
          <meshStandardMaterial color="#171918" roughness={0.9} />
        </mesh>
      </group>
    </group>
  )
}

function World({ bootStage, location, nearbyStation, setLocation, setNearbyStation, setPerspective, setWebGLLost }) {
  return (
    <>
      <color attach="background" args={['#817c6f']} />
      <fog attach="fog" args={['#817c6f', 58, 142]} />
      <ambientLight intensity={0.32} color="#bfd0d2" />
      <hemisphereLight args={['#ffe7bd', '#23312d', 1.25]} />
      <directionalLight position={[-18, 31, -35]} intensity={3.4} color="#ffd79c" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0002} />

      <RendererHealth onContextLost={setWebGLLost} />
      <CareerStreetModel />
      <WorkshopLabels hiddenZone={nearbyStation === 'boot' ? '01' : null} showZones={location === 'Collabera / Xilinx workshop'} />
      <BootLabInteraction stage={bootStage} />

      <Wayfinding position={[-4.55, 0, -62.5]} rotation={0.12} title="SOURCE / GITHUB ↗" detail="@AsimMerchant" href="https://github.com/AsimMerchant" />
      <Wayfinding position={[4.55, 0, -65]} rotation={-0.12} title="NETWORK / LINKEDIN ←" detail="/in/asimmerchant" href="https://www.linkedin.com/in/asimmerchant/" />
      <Wayfinding position={[-4.55, 0, -67.2]} rotation={0.12} title="WRITE TO ASIM →" detail="asimthatsme@gmail.com" href="mailto:asimthatsme@gmail.com" />

      <Player
        position={initialPlayerPosition}
        initialHeading={initialHeading}
        setLocation={setLocation}
        setNearbyStation={setNearbyStation}
        setPerspective={setPerspective}
      />
    </>
  )
}

export default function CareerStreetPrototype() {
  const [location, setLocation] = useState(startsInWorkshop ? 'Collabera / Xilinx workshop' : 'Arrival Plaza')
  const [perspective, setPerspective] = useState(startsInWorkshop ? 'first' : 'third')
  const [webGLLost, setWebGLLost] = useState(false)
  const [nearbyStation, setNearbyStation] = useState(null)
  const [bootStage, setBootStage] = useState(0)

  useEffect(() => {
    const down = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault()
      keys.add(event.code)
    }
    const up = (event) => keys.delete(event.code)
    const clear = () => keys.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      keys.clear()
    }
  }, [])

  useEffect(() => {
    const interact = (event) => {
      if (event.code === 'KeyE' && !event.repeat && nearbyStation === 'boot') {
        setBootStage((current) => (current + 1) % bootStages.length)
      }
    }
    window.addEventListener('keydown', interact)
    return () => window.removeEventListener('keydown', interact)
  }, [nearbyStation])

  return (
    <main className="world-prototype">
      <Canvas camera={{ position: startsAtBootLab ? [-9.35, FIRST_PERSON_EYE_HEIGHT, -14.9] : startsInWorkshop ? [-10, FIRST_PERSON_EYE_HEIGHT, -13.5] : [0, 4.4, 10], fov: startsInWorkshop ? FIRST_PERSON_FOV : 46, near: 0.1, far: 180 }} shadows dpr={1} frameloop="always" gl={{ antialias: true, powerPreference: 'high-performance', toneMappingExposure: 1.05 }}>
        <World
          bootStage={bootStage}
          location={location}
          nearbyStation={nearbyStation}
          setLocation={setLocation}
          setNearbyStation={setNearbyStation}
          setPerspective={setPerspective}
          setWebGLLost={setWebGLLost}
        />
      </Canvas>
      {webGLLost && (
        <div className="world-renderer-error" role="alert">
          <strong>3D renderer interrupted</strong>
          <span>Your browser lost its WebGL context. Reload this page to restore the world.</span>
          <button type="button" onClick={() => window.location.reload()}>Reload world</button>
        </div>
      )}
      <header className="world-prototype__header">
        <a href="/" aria-label="Return to portfolio">AM</a>
        <div><span>CAREER STREET · {perspective === 'first' ? 'FIRST PERSON' : 'THIRD PERSON'}</span><strong>{location}</strong></div>
      </header>
      <aside className="world-prototype__controls">
        <span>MOVE / TURN</span><strong>W/S · A/D</strong><small>Arrow keys also work · Shift runs</small>
      </aside>
      {nearbyStation === 'boot' && (
        <div className="world-interaction-prompt"><kbd>E</kbd><span>Advance boot sequence</span></div>
      )}
      {location === 'Collabera / Xilinx workshop' ? (
        <aside className="world-workshop-guide">
          <span>2018 — 2021 · EMBEDDED FOUNDATIONS</span>
          <strong>COLLABERA · CLIENT: XILINX</strong>
          <p>Training labs and automation across ARM SoCs, Linux, bare metal, FreeRTOS, device peripherals, boot flows, and platform-management firmware.</p>
          <ol>
            {workshopZones.map((zone) => <li key={zone.id}><b>{zone.id}</b><span>{zone.title}</span></li>)}
          </ol>
        </aside>
      ) : (
        <p className="world-prototype__note">Turn toward the amber Collabera / Xilinx doorway, then walk forward. Contact signs wait at the garden threshold.</p>
      )}
    </main>
  )
}

useGLTF.preload('/models/career-street-lookdev.glb')
