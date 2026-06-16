import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = dirname(fileURLToPath(import.meta.url))
const src = readFileSync(join(dir, 'icon-source.svg'))
const out = join(dir, '..', 'public')

// Обычные иконки + apple-touch (на тёмном фоне, скруглённый квадрат уже в SVG)
const sizes = [
  ['pwa-192.png', 192],
  ['pwa-512.png', 512],
  ['apple-touch-icon.png', 180],
]

for (const [name, size] of sizes) {
  await sharp(src).resize(size, size).png().toFile(join(out, name))
  console.log('✓', name)
}

// Maskable: контент с запасом (safe zone), фон заливаем void на случай обрезки в круг
await sharp(src)
  .resize(410, 410)
  .extend({ top: 51, bottom: 51, left: 51, right: 51, background: '#120833' })
  .png()
  .toFile(join(out, 'pwa-maskable-512.png'))
console.log('✓ pwa-maskable-512.png')
