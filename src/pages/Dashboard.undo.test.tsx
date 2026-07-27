import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

/* Тяжёлые для jsdom куски дашборда заглушаем — проверяем только поток undo */
vi.mock('../components/Avatar', () => ({ Avatar: () => <div /> }))
vi.mock('../components/StatRadar', () => ({ StatRadar: () => <div /> }))
vi.mock('../components/RewardTrack', () => ({ RewardTrack: () => <div /> }))
vi.mock('../components/MoodCheckin', () => ({ MoodCheckin: () => <div /> }))
vi.mock('../components/LobbyBackground', () => ({ LobbyBackground: () => <div /> }))
vi.mock('../components/LevelUpOverlay', () => ({ LevelUpOverlay: () => <div /> }))
vi.mock('../components/XpToast', () => ({ XpToast: () => <div /> }))
vi.mock('../components/AddQuestSheet', () => ({ AddQuestSheet: () => <div /> }))
vi.mock('../store/auth', () => ({
  useAuth: (sel: (s: unknown) => unknown) => sel({ signOut: vi.fn() }),
  currentUserId: () => 'user-1',
}))
vi.mock('../store/mood', () => ({
  useMood: (sel: (s: unknown) => unknown) =>
    sel({ todayMood: null, history: [], error: false }),
}))

import { Dashboard } from './Dashboard'
import { useQuests } from '../store/quests'
import type { Quest } from '../lib/quests'

const quest = (id: string, title: string): Quest => ({
  id,
  title,
  stat: 'str',
  xp: 40,
  type: 'once',
  completedOn: null,
  done: false,
  createdAt: `2026-06-16T00:00:0${id.at(-1)}Z`,
})

/** Мок-реализации стора: тесты подменяют поведение remove/restore */
let removeImpl: (id: string) => Promise<boolean>
let restoreImpl: (q: Quest) => Promise<boolean>

beforeEach(() => {
  removeImpl = async (id) => {
    useQuests.setState((s) => ({ quests: s.quests.filter((q) => q.id !== id) }))
    return true
  }
  restoreImpl = async () => true

  useQuests.setState({
    quests: [quest('q1', 'Первый'), quest('q2', 'Второй')],
    totalXp: 0,
    gold: 0,
    statXp: { str: 0, int: 0, mnd: 0, cha: 0, gld: 0 },
    pending: {},
    streak: 0,
    name: 'Герой',
    gender: 'neutral',
    loading: false,
    error: false,
    removeQuest: (id: string) => removeImpl(id),
    restoreQuest: (q: Quest) => restoreImpl(q),
  })
})

/** Кнопка «✕» у карточки квеста с данным заголовком */
function deleteButtonFor(title: string): HTMLElement {
  const card = screen.getByText(title).closest('div[class*="sticker"]')
  const btn = card?.querySelector('button[aria-label="Удалить квест"]')
  if (!btn) throw new Error(`не нашёл кнопку удаления для «${title}»`)
  return btn as HTMLElement
}

describe('Dashboard: отмена удаления квеста', () => {
  it('после успешного удаления предлагает вернуть', async () => {
    const user = userEvent.setup()
    render(<Dashboard />)

    await user.click(deleteButtonFor('Первый'))

    expect(await screen.findByText('Квест удалён')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Вернуть' })).toBeInTheDocument()
  })

  it('после НЕУДАЧНОГО удаления вернуть не предлагает', async () => {
    /* квест остался в списке — «Вернуть» создало бы его второй экземпляр */
    removeImpl = async () => false
    const user = userEvent.setup()
    render(<Dashboard />)

    await user.click(deleteButtonFor('Первый'))

    await waitFor(() => expect(screen.getByText('Первый')).toBeInTheDocument())
    expect(screen.queryByText('Квест удалён')).not.toBeInTheDocument()
  })

  it('два удаления подряд: возвращаются оба, первый не теряется', async () => {
    const restored: string[] = []
    restoreImpl = async (q) => {
      restored.push(q.title)
      return true
    }
    const user = userEvent.setup()
    render(<Dashboard />)

    await user.click(deleteButtonFor('Первый'))
    await screen.findByText('Квест удалён')
    await user.click(deleteButtonFor('Второй'))

    /* сначала возвращается самый свежий («Второй»), потом остаётся «Первый» */
    await user.click(screen.getByRole('button', { name: 'Вернуть' }))
    await waitFor(() => expect(restored).toEqual(['Второй']))

    /* тост никуда не делся — первый квест всё ещё можно вернуть */
    expect(await screen.findByText('Квест удалён')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Вернуть' }))
    await waitFor(() => expect(restored).toEqual(['Второй', 'Первый']))
  })

  it('провал восстановления оставляет тост с возможностью повторить', async () => {
    restoreImpl = async () => false
    const user = userEvent.setup()
    render(<Dashboard />)

    await user.click(deleteButtonFor('Первый'))
    await user.click(await screen.findByRole('button', { name: 'Вернуть' }))

    expect(await screen.findByText('Не вышло вернуть')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ещё раз' })).toBeInTheDocument()
  })

  it('повторный тап по «✕» не шлёт второй запрос', async () => {
    let calls = 0
    let release: (v: boolean) => void = () => {}
    removeImpl = () => {
      calls++
      return new Promise((r) => (release = r))
    }
    const user = userEvent.setup()
    render(<Dashboard />)

    const btn = deleteButtonFor('Первый')
    await user.click(btn)
    await user.click(btn)

    expect(calls).toBe(1)
    release(true)
  })
})
