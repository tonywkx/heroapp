/**
 * Hex-значения палитры — единственный источник для мест, где tailwind-классы
 * и CSS-токены не работают (SVG fill, inline-стили, framer-motion).
 * Должны совпадать с токенами @theme в src/index.css.
 */
export const PALETTE = {
  void: '#120833',
  panel: '#2c1760',
  panelDeep: '#231250',
  ink: '#0d0526',
  frost: '#f5efff',
  mist: '#a78fd6',
  sunburst: '#ffcf3f',
  sunburstLight: '#ffe79a',
  blaze: '#ff4f7b',
  sky: '#3fc1ff',
  grape: '#c168ff',
  volt: '#2dffb3',
  tang: '#ff9440',
} as const
