import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { CatmullRomCurve3, Group, TubeGeometry, Vector3 } from 'three'
import { PALETTE } from '../lib/palette'
import type { AvatarGender, AvatarMood, AvatarProps } from './avatar-shared'
import { ENERGY } from './avatar-shared'

const SKIN = '#ffd9b3'
const HAIR = '#2a2240'

/** Изгиб рта по настроению: >0 улыбка, 0 прямой, <0 грусть */
const SMILE: Record<AvatarMood, number> = {
  drained: -0.6,
  down: -0.3,
  neutral: 0,
  happy: 0.55,
  hyped: 0.9,
}

/** Рот как изогнутая трубка: центр опускается/поднимается по curve (−вниз грусть, +вверх улыбка) */
function Mouth({ curve }: { curve: number }) {
  const geom = useMemo(() => {
    const w = 0.18
    const path = new CatmullRomCurve3([
      new Vector3(-w, 0, 0),
      new Vector3(0, curve * 0.18, 0.02),
      new Vector3(w, 0, 0),
    ])
    return new TubeGeometry(path, 20, 0.028, 8, false)
  }, [curve])
  return (
    <mesh position={[0, 0.4, 0.55]} geometry={geom}>
      <meshStandardMaterial color={PALETTE.ink} />
    </mesh>
  )
}

/** Бровь-полоска; angle наклоняет (домиком у грусти, ровно у радости) */
function Brow({ x, angle }: { x: number; angle: number }) {
  return (
    <mesh position={[x, 0.78, 0.5]} rotation={[0, 0, angle]}>
      <boxGeometry args={[0.16, 0.035, 0.04]} />
      <meshStandardMaterial color={HAIR} />
    </mesh>
  )
}

/** Вся фигура: лёгкое вращение + парение/реакция по настроению */
function Hero({ mood, gender }: { mood: AvatarMood; gender: AvatarGender }) {
  const root = useRef<Group>(null)
  const energy = ENERGY[mood]

  useFrame((state) => {
    const g = root.current
    if (!g) return
    const t = state.clock.elapsedTime
    // только мягкое покачивание вокруг оси — без подпрыгивания на месте
    g.rotation.y = Math.sin(t * 0.6) * 0.5
    // грустный чуть склонён вперёд, бодрый — прямой
    g.rotation.x = (0.5 - energy) * 0.18
  })

  const smile = SMILE[mood]
  const cheek = mood === 'happy' || mood === 'hyped' ? 0.6 : 0.3
  /* грусть → брови домиком (внутренние края вверх), радость → лёгкий подъём наружу */
  const browAngle = mood === 'drained' || mood === 'down' ? 0.4 : mood === 'hyped' ? -0.2 : 0

  return (
    <group ref={root}>
      {/* голова */}
      <mesh position={[0, 0.55, 0]}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>

      {/* волосы — шапка-полусфера, сдвинута вверх, открывает лоб */}
      <mesh position={[0, 0.78, -0.02]} scale={[1.04, 0.85, 1.04]}>
        <sphereGeometry args={[0.6, 32, 32, 0, Math.PI * 2, 0, Math.PI / 1.7]} />
        <meshStandardMaterial color={HAIR} />
      </mesh>
      {/* длинные пряди — только женский силуэт */}
      {gender === 'female' && (
        <>
          <mesh position={[-0.5, 0.3, -0.05]}>
            <capsuleGeometry args={[0.13, 0.5, 8, 16]} />
            <meshStandardMaterial color={HAIR} />
          </mesh>
          <mesh position={[0.5, 0.3, -0.05]}>
            <capsuleGeometry args={[0.13, 0.5, 8, 16]} />
            <meshStandardMaterial color={HAIR} />
          </mesh>
        </>
      )}

      {/* глаза: у выжатого прикрыты (сплюснуты по вертикали) */}
      <mesh position={[-0.22, 0.6, 0.52]} scale={[1, mood === 'drained' ? 0.3 : 1, 1]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color={PALETTE.ink} />
      </mesh>
      <mesh position={[0.22, 0.6, 0.52]} scale={[1, mood === 'drained' ? 0.3 : 1, 1]}>
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshStandardMaterial color={PALETTE.ink} />
      </mesh>

      {/* брови: домиком у грусти, ровно-приподняты у радости */}
      <Brow x={-0.22} angle={browAngle} />
      <Brow x={0.22} angle={-browAngle} />

      {/* рот */}
      <Mouth curve={smile} />

      {/* щёчки */}
      <mesh position={[-0.38, 0.45, 0.42]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color={PALETTE.blaze} transparent opacity={cheek} />
      </mesh>
      <mesh position={[0.38, 0.45, 0.42]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color={PALETTE.blaze} transparent opacity={cheek} />
      </mesh>

      {/* тело-худи: капсула, у женского силуэта расширено книзу (юбка) */}
      <mesh position={[0, -0.45, 0]} scale={gender === 'female' ? [1.15, 1, 1] : [1, 1, 1]}>
        <capsuleGeometry args={[0.45, 0.5, 8, 24]} />
        <meshStandardMaterial color={PALETTE.grape} />
      </mesh>

      {/* руки */}
      <mesh position={[-0.55, -0.35, 0]} rotation={[0, 0, mood === 'hyped' ? 1.1 : 0.3]}>
        <capsuleGeometry args={[0.13, 0.4, 8, 16]} />
        <meshStandardMaterial color={PALETTE.grape} />
      </mesh>
      <mesh position={[0.55, -0.35, 0]} rotation={[0, 0, mood === 'hyped' ? -1.1 : -0.3]}>
        <capsuleGeometry args={[0.13, 0.4, 8, 16]} />
        <meshStandardMaterial color={PALETTE.grape} />
      </mesh>
    </group>
  )
}

/** 3D-персонаж на react-three-fiber. Тот же интерфейс, что у Avatar2D. */
export default function Avatar3D({ mood = 'happy', gender = 'neutral', size = 190 }: AvatarProps) {
  return (
    <div style={{ width: size, height: size * 1.32 }} className="mx-auto">
      <Canvas camera={{ position: [0, 0, 3.2], fov: 40 }} dpr={[1, 2]}>
        <ambientLight intensity={0.8} />
        <directionalLight position={[2, 3, 4]} intensity={1.2} />
        <directionalLight position={[-3, 1, -2]} intensity={0.4} color={PALETTE.sky} />
        <Hero mood={mood} gender={gender} />
      </Canvas>
    </div>
  )
}
