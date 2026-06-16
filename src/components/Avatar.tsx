import { motion, useReducedMotion } from 'framer-motion'
import { PALETTE } from '../lib/palette'

/** Настроения от подавленного к восторженному (совпадают со шкалой mood 1–5) */
export type AvatarMood = 'drained' | 'down' | 'neutral' | 'happy' | 'hyped'

/** Пол героя — влияет на причёску, силуэт и одежду */
export type AvatarGender = 'female' | 'male' | 'neutral'

interface AvatarProps {
  mood?: AvatarMood
  gender?: AvatarGender
  size?: number
}

const HAIR = '#2a2240' // тёмные волосы

/* Причёска поверх головы под каждый пол. Голова: cx50 cy38 r26 (макушка ~y12,
   глаза ~y44). Нижний край волос держим выше лба (~y26), чтобы не было «шлема». */
const TOP_HAIR: Record<AvatarGender, string> = {
  // короткие задорные вихры с зубчиками, лоб открыт
  male: 'M 26 31 Q 23 12 38 11 Q 42 5 47 10 Q 50 4 53 10 Q 58 5 62 11 Q 77 12 74 31 Q 70 20 61 22 Q 56 14 50 19 Q 44 14 39 22 Q 30 20 26 31 Z',
  // чёлка с боковым пробором: пряди спадают к вискам, заметный пробор слева
  female:
    'M 24 40 Q 19 14 50 9 Q 81 14 76 40 Q 74 28 67 26 Q 70 18 56 19 Q 54 25 49 21 Q 50 16 45 19 Q 33 20 30 28 Q 27 32 24 40 Z',
  // аккуратная шапка волос с лёгким зубцом-чёлкой
  neutral:
    'M 27 30 Q 25 13 50 11 Q 75 13 73 30 Q 67 21 56 21 Q 53 16 50 20 Q 47 16 44 21 Q 33 21 27 30 Z',
}

/* Форма рта под каждое настроение */
const MOUTHS: Record<AvatarMood, string> = {
  drained: 'M 40 58 Q 50 50 60 58', // грустная дуга
  down: 'M 41 57 Q 50 53 59 57', // лёгкая грусть
  neutral: 'M 42 55 L 58 55', // прямая линия
  happy: 'M 40 53 Q 50 61 60 53', // улыбка
  hyped: 'M 39 52 Q 50 66 61 52 Z', // широкий открытый смех
}

/** Числовой «уровень бодрости» 0..1 — управляет силой реакции-анимации */
const ENERGY: Record<AvatarMood, number> = {
  drained: 0,
  down: 0.25,
  neutral: 0.5,
  happy: 0.8,
  hyped: 1,
}

/**
 * Персонаж игрока — чиби-человечек из SVG-слоёв (волосы, лицо, худи, кроссовки).
 * Интерфейс компонента не меняется при замене внутренностей на 3D (react-three-fiber).
 */
export function Avatar({ mood = 'happy', gender = 'neutral', size = 190 }: AvatarProps) {
  const reduce = useReducedMotion()
  const energy = ENERGY[mood]
  const happy = mood === 'happy' || mood === 'hyped'
  const sad = mood === 'drained' || mood === 'down'

  /* Постоянное парение: бодрый герой подпрыгивает выше и быстрее, выжатый — еле качается */
  const floatY = reduce ? 0 : -3 - energy * 6
  const floatDur = 2.8 - energy * 0.8

  /* key=mood перезапускает анимацию входа при каждой смене настроения — «реакция» */
  return (
    <motion.div
      key={mood}
      initial={reduce ? false : { scale: 0.9, rotate: sad ? -4 : 4 }}
      animate={{
        scale: 1,
        rotate: 0,
        y: reduce ? 0 : [0, floatY, 0],
      }}
      transition={{
        scale: { type: 'spring', stiffness: 320, damping: 12 },
        rotate: { type: 'spring', stiffness: 320, damping: 12 },
        y: { duration: floatDur, repeat: Infinity, ease: 'easeInOut' },
      }}
      style={{ width: size, height: size * 1.32 }}
      className="mx-auto"
    >
      <svg viewBox="0 0 100 132" className="drop-shadow-[0_6px_0_var(--color-ink)]">
        <defs>
          <linearGradient id="hoodie-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={PALETTE.grape} />
            <stop offset="100%" stopColor="#7a3fd4" />
          </linearGradient>
        </defs>

        {/* ноги */}
        <rect x="36" y="96" width="11" height="24" rx="5.5" fill="#3b2a6e" stroke={PALETTE.ink} strokeWidth="3" />
        <rect x="53" y="96" width="11" height="24" rx="5.5" fill="#3b2a6e" stroke={PALETTE.ink} strokeWidth="3" />
        {/* кроссовки */}
        <ellipse cx="41" cy="122" rx="9" ry="5.5" fill={PALETTE.sunburst} stroke={PALETTE.ink} strokeWidth="3" />
        <ellipse cx="59" cy="122" rx="9" ry="5.5" fill={PALETTE.sunburst} stroke={PALETTE.ink} strokeWidth="3" />

        {/* женский силуэт: поверх штанин — юбка-трапеция */}
        {gender === 'female' && (
          <path
            d="M 35 92 L 65 92 L 72 110 Q 50 116 28 110 Z"
            fill="#7a3fd4"
            stroke={PALETTE.ink}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* длинные пряди за головой — только женский силуэт */}
        {gender === 'female' && (
          <path
            d="M 26 30 Q 18 50 24 74 Q 28 64 32 62 Q 28 44 34 30 Z M 74 30 Q 82 50 76 74 Q 72 64 68 62 Q 72 44 66 30 Z"
            fill={HAIR}
            stroke={PALETTE.ink}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* руки: на радости вскинуты вверх, в норме/грусти — опущены */}
        <ArmsAndHoodie raised={mood === 'hyped'} />

        {/* голова */}
        <circle cx="50" cy="38" r="26" fill="#ffd9b3" stroke={PALETTE.ink} strokeWidth="3.5" />
        {/* волосы поверх головы — причёска под пол */}
        <path
          d={TOP_HAIR[gender]}
          fill={HAIR}
          stroke={PALETTE.ink}
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* брови: у грустных — домиком, у заряженных — приподняты */}
        {sad && (
          <>
            <line x1="33" y1="36" x2="45" y2="39" stroke={PALETTE.ink} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="67" y1="36" x2="55" y2="39" stroke={PALETTE.ink} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {mood === 'hyped' && (
          <>
            <line x1="33" y1="34" x2="45" y2="33" stroke={PALETTE.ink} strokeWidth="2.5" strokeLinecap="round" />
            <line x1="67" y1="34" x2="55" y2="33" stroke={PALETTE.ink} strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}

        {/* глаза */}
        <Eyes mood={mood} />

        {/* рот */}
        <path
          d={MOUTHS[mood]}
          fill={mood === 'hyped' ? PALETTE.ink : 'none'}
          stroke={PALETTE.ink}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* щёчки — ярче у радостных */}
        <circle cx="31" cy="51" r="4" fill={PALETTE.blaze} opacity={happy ? 0.6 : 0.35} />
        <circle cx="69" cy="51" r="4" fill={PALETTE.blaze} opacity={happy ? 0.6 : 0.35} />

        {/* искорки восторга у «огонь» */}
        {mood === 'hyped' && !reduce && <Sparkles />}
      </svg>
    </motion.div>
  )
}

/** Руки + худи. При raised руки вскинуты вверх (поза «ура!») */
function ArmsAndHoodie({ raised }: { raised: boolean }) {
  const arm = raised
    ? { l: { x: 24, y: 60 }, r: { x: 76, y: 60 } }
    : { l: { x: 21, y: 91 }, r: { x: 79, y: 91 } }
  const hand = raised
    ? { l: { x: 24, y: 58 }, r: { x: 76, y: 58 } }
    : { l: { x: 20, y: 93 }, r: { x: 80, y: 93 } }
  return (
    <>
      {/* руки (капсулы: внешний ink-контур + заливка худи) */}
      <line x1="29" y1="74" x2={arm.l.x} y2={arm.l.y} stroke={PALETTE.ink} strokeWidth="13" strokeLinecap="round" />
      <line x1="71" y1="74" x2={arm.r.x} y2={arm.r.y} stroke={PALETTE.ink} strokeWidth="13" strokeLinecap="round" />
      <line x1="29" y1="74" x2={arm.l.x} y2={arm.l.y} stroke="url(#hoodie-grad)" strokeWidth="8" strokeLinecap="round" />
      <line x1="71" y1="74" x2={arm.r.x} y2={arm.r.y} stroke="url(#hoodie-grad)" strokeWidth="8" strokeLinecap="round" />
      {/* ладошки */}
      <circle cx={hand.l.x} cy={hand.l.y} r="4.5" fill="#ffd9b3" stroke={PALETTE.ink} strokeWidth="2.5" />
      <circle cx={hand.r.x} cy={hand.r.y} r="4.5" fill="#ffd9b3" stroke={PALETTE.ink} strokeWidth="2.5" />

      {/* худи */}
      <path
        d="M 36 64 L 64 64 Q 71 64 72 71 L 74 93 Q 74 100 67 100 L 33 100 Q 26 100 26 93 L 28 71 Q 29 64 36 64 Z"
        fill="url(#hoodie-grad)"
        stroke={PALETTE.ink}
        strokeWidth="3.5"
      />
      {/* шнурки капюшона */}
      <line x1="46" y1="68" x2="46" y2="76" stroke={PALETTE.ink} strokeWidth="2" strokeLinecap="round" />
      <line x1="54" y1="68" x2="54" y2="76" stroke={PALETTE.ink} strokeWidth="2" strokeLinecap="round" />
    </>
  )
}

/** Глаза: довольные — дуги-полумесяцы, выжатый — прикрытые, остальные — точки */
function Eyes({ mood }: { mood: AvatarMood }) {
  if (mood === 'hyped') {
    return (
      <>
        <path d="M 34 45 Q 40 38 46 45" fill="none" stroke={PALETTE.ink} strokeWidth="3" strokeLinecap="round" />
        <path d="M 54 45 Q 60 38 66 45" fill="none" stroke={PALETTE.ink} strokeWidth="3" strokeLinecap="round" />
      </>
    )
  }
  if (mood === 'drained') {
    return (
      <>
        <path d="M 34 45 L 46 45" stroke={PALETTE.ink} strokeWidth="3" strokeLinecap="round" />
        <path d="M 54 45 L 66 45" stroke={PALETTE.ink} strokeWidth="3" strokeLinecap="round" />
      </>
    )
  }
  /* обычные глаза-бусины; на улыбке зрачок чуть выше (взгляд бодрее) */
  const pupilY = mood === 'happy' ? 43.5 : 45
  return (
    <>
      <circle cx="40" cy="44" r="6" fill="white" stroke={PALETTE.ink} strokeWidth="2.5" />
      <circle cx="60" cy="44" r="6" fill="white" stroke={PALETTE.ink} strokeWidth="2.5" />
      <circle cx="41.5" cy={pupilY} r="2.8" fill={PALETTE.ink} />
      <circle cx="61.5" cy={pupilY} r="2.8" fill={PALETTE.ink} />
    </>
  )
}

/** Мерцающие искорки вокруг головы — фон восторга */
function Sparkles() {
  const dots = [
    { x: 18, y: 22 },
    { x: 82, y: 26 },
    { x: 22, y: 8 },
    { x: 78, y: 10 },
  ]
  return (
    <>
      {dots.map((d, i) => (
        <motion.path
          key={i}
          d={`M ${d.x} ${d.y - 4} L ${d.x + 1.4} ${d.y - 1.4} L ${d.x + 4} ${d.y} L ${d.x + 1.4} ${d.y + 1.4} L ${d.x} ${d.y + 4} L ${d.x - 1.4} ${d.y + 1.4} L ${d.x - 4} ${d.y} L ${d.x - 1.4} ${d.y - 1.4} Z`}
          fill={PALETTE.sunburst}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1, 0], opacity: [0, 1, 0] }}
          transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.35, ease: 'easeInOut' }}
        />
      ))}
    </>
  )
}
