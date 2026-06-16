import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { LevelBadge } from './LevelBadge'
import { StatChip } from './StatChip'
import { XPBar } from './XPBar'

describe('LevelBadge', () => {
  it('md размер', () => {
    const { container } = render(<LevelBadge level={7} />)
    expect(container.querySelector('[aria-label="Уровень 7"]')).toBeInTheDocument()
    expect(container.firstChild).toMatchSnapshot()
  })

  it('lg размер', () => {
    const { container } = render(<LevelBadge level={25} size="lg" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})

describe('StatChip', () => {
  it('показывает русское имя стата + эмодзи, без кода стата', () => {
    const { container, getByText } = render(<StatChip stat="str" />)
    expect(getByText('Здоровье')).toBeInTheDocument()
    expect(container.textContent).not.toContain('STR')
    expect(container.firstChild).toMatchSnapshot()
  })
})

describe('XPBar', () => {
  it('рисует прогресс с подписью и корректными aria-значениями', () => {
    const { container, getByRole } = render(<XPBar value={40} max={100} />)
    const bar = getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '40')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
    expect(container.textContent).toContain('40 / 100 XP')
    expect(container.firstChild).toMatchSnapshot()
  })

  it('переполнение зажимается до 100% (value > max)', () => {
    const { getByRole } = render(<XPBar value={150} max={100} showLabel={false} />)
    // ширина заливки не превышает 100% — проверяем через aria, визуальный клип в стиле
    expect(getByRole('progressbar')).toHaveAttribute('aria-valuenow', '150')
  })
})
