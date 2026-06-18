import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { Avatar } from './Avatar'
import { EMPTY_EQUIPPED } from '../lib/cosmetics'

describe('Avatar косметика', () => {
  it('без cosmetics рисует чистого героя (рамки/питомца нет)', () => {
    const { container } = render(<Avatar mood="neutral" />)
    // рамка — единственный rect со stroke-фильтром свечения; без косметики её нет
    const glow = container.querySelector('rect[stroke][style*="drop-shadow"]')
    expect(glow).toBeNull()
  })

  it('пустой EquippedCosmetics ничего не надевает', () => {
    const { container } = render(<Avatar mood="neutral" cosmetics={EMPTY_EQUIPPED} />)
    const glow = container.querySelector('rect[stroke][style*="drop-shadow"]')
    expect(glow).toBeNull()
  })

  it('надетая рамка добавляет слой свечения', () => {
    const { container } = render(
      <Avatar mood="neutral" cosmetics={{ ...EMPTY_EQUIPPED, frame: 'frame-neon' }} />,
    )
    const glow = container.querySelector('rect[style*="drop-shadow"]')
    expect(glow).not.toBeNull()
  })

  it('неизвестный id предмета не падает и не рисует слой', () => {
    const { container } = render(
      <Avatar mood="neutral" cosmetics={{ ...EMPTY_EQUIPPED, frame: 'frame-bogus' }} />,
    )
    const glow = container.querySelector('rect[style*="drop-shadow"]')
    expect(glow).toBeNull()
  })

  it('питомец рисует группу-компаньона', () => {
    const { container } = render(
      <Avatar mood="happy" cosmetics={{ ...EMPTY_EQUIPPED, pet: 'pet-dragon' }} />,
    )
    // у дракончика есть эллипс-тело; в базовом аватаре эллипсы — только кроссовки (2)
    const ellipses = container.querySelectorAll('ellipse')
    expect(ellipses.length).toBeGreaterThan(2)
  })
})
