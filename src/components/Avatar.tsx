import { motion } from 'framer-motion'

export type AvatarMood = 'happy' | 'neutral' | 'tired'

interface AvatarProps {
  mood?: AvatarMood
  size?: number
}

/**
 * Персонаж игрока — чиби-человечек из SVG-слоёв (волосы, лицо, худи, кроссовки).
 * Интерфейс компонента не меняется при замене внутренностей на 3D (react-three-fiber).
 */
export function Avatar({ mood = 'happy', size = 190 }: AvatarProps) {
  const mouth = {
    happy: 'M 40 52 Q 50 62 60 52',
    neutral: 'M 42 55 L 58 55',
    tired: 'M 41 58 Q 50 51 59 58',
  }[mood]

  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
      style={{ width: size, height: size * 1.32 }}
      className="mx-auto"
    >
      <svg viewBox="0 0 100 132" className="drop-shadow-[0_6px_0_var(--color-ink)]">
        <defs>
          <linearGradient id="hoodie-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#c168ff" />
            <stop offset="100%" stopColor="#7a3fd4" />
          </linearGradient>
        </defs>

        {/* ноги */}
        <rect x="36" y="96" width="11" height="24" rx="5.5" fill="#3b2a6e" stroke="#0d0526" strokeWidth="3" />
        <rect x="53" y="96" width="11" height="24" rx="5.5" fill="#3b2a6e" stroke="#0d0526" strokeWidth="3" />
        {/* кроссовки */}
        <ellipse cx="41" cy="122" rx="9" ry="5.5" fill="#ffcf3f" stroke="#0d0526" strokeWidth="3" />
        <ellipse cx="59" cy="122" rx="9" ry="5.5" fill="#ffcf3f" stroke="#0d0526" strokeWidth="3" />

        {/* руки (капсулы: внешний ink-контур + заливка худи) */}
        <line x1="29" y1="74" x2="21" y2="91" stroke="#0d0526" strokeWidth="13" strokeLinecap="round" />
        <line x1="71" y1="74" x2="79" y2="91" stroke="#0d0526" strokeWidth="13" strokeLinecap="round" />
        <line x1="29" y1="74" x2="21" y2="91" stroke="url(#hoodie-grad)" strokeWidth="8" strokeLinecap="round" />
        <line x1="71" y1="74" x2="79" y2="91" stroke="url(#hoodie-grad)" strokeWidth="8" strokeLinecap="round" />
        {/* ладошки */}
        <circle cx="20" cy="93" r="4.5" fill="#ffd9b3" stroke="#0d0526" strokeWidth="2.5" />
        <circle cx="80" cy="93" r="4.5" fill="#ffd9b3" stroke="#0d0526" strokeWidth="2.5" />

        {/* худи */}
        <path
          d="M 36 64 L 64 64 Q 71 64 72 71 L 74 93 Q 74 100 67 100 L 33 100 Q 26 100 26 93 L 28 71 Q 29 64 36 64 Z"
          fill="url(#hoodie-grad)"
          stroke="#0d0526"
          strokeWidth="3.5"
        />
        {/* шнурки капюшона */}
        <line x1="46" y1="68" x2="46" y2="76" stroke="#0d0526" strokeWidth="2" strokeLinecap="round" />
        <line x1="54" y1="68" x2="54" y2="76" stroke="#0d0526" strokeWidth="2" strokeLinecap="round" />

        {/* голова */}
        <circle cx="50" cy="38" r="26" fill="#ffd9b3" stroke="#0d0526" strokeWidth="3.5" />
        {/* волосы — задорные вихры */}
        <path
          d="M 25 36 Q 22 14 38 10 Q 43 3 50 8 Q 57 1 63 8 Q 78 13 75 36 Q 68 24 59 25 Q 50 15 42 25 Q 32 23 25 36 Z"
          fill="#ff9440"
          stroke="#0d0526"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* брови усталости */}
        {mood === 'tired' && (
          <>
            <line x1="33" y1="36" x2="45" y2="39" stroke="#0d0526" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="67" y1="36" x2="55" y2="39" stroke="#0d0526" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {/* глаза */}
        <circle cx="40" cy="44" r="6" fill="white" stroke="#0d0526" strokeWidth="2.5" />
        <circle cx="60" cy="44" r="6" fill="white" stroke="#0d0526" strokeWidth="2.5" />
        <circle cx="41.5" cy="45" r="2.8" fill="#0d0526" />
        <circle cx="61.5" cy="45" r="2.8" fill="#0d0526" />
        {/* рот */}
        <path d={mouth} fill="none" stroke="#0d0526" strokeWidth="3" strokeLinecap="round" />
        {/* щёчки */}
        <circle cx="31" cy="51" r="4" fill="#ff4f7b" opacity="0.45" />
        <circle cx="69" cy="51" r="4" fill="#ff4f7b" opacity="0.45" />
      </svg>
    </motion.div>
  )
}
