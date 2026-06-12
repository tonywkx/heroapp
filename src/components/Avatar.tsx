import { motion } from 'framer-motion'

export type AvatarMood = 'happy' | 'neutral' | 'tired'

interface AvatarProps {
  mood?: AvatarMood
  size?: number
}

/**
 * Персонаж игрока. Сейчас — 2D-маскот «Блоби» из SVG-слоёв;
 * интерфейс компонента не меняется при замене на 3D (react-three-fiber).
 */
export function Avatar({ mood = 'happy', size = 180 }: AvatarProps) {
  const mouth = {
    happy: 'M 38 64 Q 50 76 62 64',
    neutral: 'M 40 68 L 60 68',
    tired: 'M 38 70 Q 50 62 62 70',
  }[mood]

  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      style={{ width: size, height: size }}
      className="mx-auto"
    >
      <svg viewBox="0 0 100 110" className="drop-shadow-[0_6px_0_var(--color-ink)]">
        {/* антенна */}
        <line x1="50" y1="14" x2="50" y2="4" stroke="#120a26" strokeWidth="3.5" />
        <circle cx="50" cy="4" r="4" fill="#ffc93c" stroke="#120a26" strokeWidth="2.5" />
        {/* тело-капля */}
        <path
          d="M 50 12 C 78 12 90 38 90 62 C 90 88 72 102 50 102 C 28 102 10 88 10 62 C 10 38 22 12 50 12 Z"
          fill="url(#blob-grad)"
          stroke="#120a26"
          strokeWidth="4"
        />
        <defs>
          <linearGradient id="blob-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#b96bff" />
            <stop offset="100%" stopColor="#7a3fd4" />
          </linearGradient>
        </defs>
        {/* блик */}
        <ellipse cx="36" cy="30" rx="12" ry="7" fill="white" opacity="0.35" transform="rotate(-20 36 30)" />
        {/* глаза */}
        <g>
          <circle cx="38" cy="50" r="7" fill="white" stroke="#120a26" strokeWidth="2.5" />
          <circle cx="62" cy="50" r="7" fill="white" stroke="#120a26" strokeWidth="2.5" />
          <circle cx="39.5" cy="51" r="3" fill="#120a26" />
          <circle cx="63.5" cy="51" r="3" fill="#120a26" />
        </g>
        {mood === 'tired' && (
          <>
            <line x1="30" y1="41" x2="45" y2="45" stroke="#120a26" strokeWidth="2.5" />
            <line x1="70" y1="41" x2="55" y2="45" stroke="#120a26" strokeWidth="2.5" />
          </>
        )}
        {/* рот */}
        <path d={mouth} fill="none" stroke="#120a26" strokeWidth="3" strokeLinecap="round" />
        {/* щёчки */}
        <circle cx="28" cy="62" r="4.5" fill="#ff5e7e" opacity="0.55" />
        <circle cx="72" cy="62" r="4.5" fill="#ff5e7e" opacity="0.55" />
      </svg>
    </motion.div>
  )
}
