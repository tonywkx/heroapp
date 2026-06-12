import { STAT_LIST } from '../lib/stats'

interface StatRadarProps {
  /** Значения 0..1 в порядке STAT_LIST */
  values: number[]
  size?: number
}

function polar(cx: number, cy: number, r: number, i: number, n: number) {
  const angle = (Math.PI * 2 * i) / n - Math.PI / 2
  return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const
}

/** Пентагон-радар «билда» персонажа */
export function StatRadar({ values, size = 240 }: StatRadarProps) {
  const n = STAT_LIST.length
  const c = size / 2
  const rMax = c - 36

  const ring = (f: number) =>
    Array.from({ length: n }, (_, i) => polar(c, c, rMax * f, i, n).join(',')).join(' ')

  const shape = values
    .map((v, i) => polar(c, c, rMax * Math.max(0.06, v), i, n).join(','))
    .join(' ')

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-xs mx-auto">
      {[1, 0.66, 0.33].map((f) => (
        <polygon
          key={f}
          points={ring(f)}
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth={f === 1 ? 3 : 1.5}
          opacity={f === 1 ? 1 : 0.5}
        />
      ))}
      <polygon
        points={shape}
        fill="url(#radar-fill)"
        stroke="var(--color-frost)"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c168ff" stopOpacity="0.75" />
          <stop offset="100%" stopColor="#3fc1ff" stopOpacity="0.75" />
        </linearGradient>
      </defs>
      {STAT_LIST.map((s, i) => {
        const [x, y] = polar(c, c, rMax + 20, i, n)
        return (
          <g key={s.id} transform={`translate(${x}, ${y})`}>
            <text textAnchor="middle" dy="-2" fontSize="13">
              {s.emoji}
            </text>
            <text
              textAnchor="middle"
              dy="11"
              fontSize="7.5"
              fontWeight="800"
              fill={s.hex}
              fontFamily="Unbounded, sans-serif"
            >
              {s.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
