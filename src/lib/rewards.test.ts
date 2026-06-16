import { describe, it, expect } from 'vitest'
import { REWARDS, rewardsWithState } from './rewards'

describe('REWARDS', () => {
  it('отсортированы по возрастанию уровня', () => {
    for (let i = 1; i < REWARDS.length; i++) {
      expect(REWARDS[i].level).toBeGreaterThan(REWARDS[i - 1].level)
    }
  })

  it('первая награда не на 1 уровне (1 — стартовый, без награды)', () => {
    expect(REWARDS[0].level).toBeGreaterThan(1)
  })
})

describe('rewardsWithState', () => {
  it('на 1 уровне всё закрыто, nextIndex указывает на первую награду', () => {
    const { rewards, nextIndex } = rewardsWithState(1)
    expect(rewards.every((r) => !r.unlocked)).toBe(true)
    expect(nextIndex).toBe(0)
  })

  it('награда уровня L открыта ровно когда level >= L', () => {
    const target = REWARDS[2] // эпизодически: 4 уровень
    const below = rewardsWithState(target.level - 1).rewards.find((r) => r.level === target.level)
    const at = rewardsWithState(target.level).rewards.find((r) => r.level === target.level)
    expect(below?.unlocked).toBe(false)
    expect(at?.unlocked).toBe(true)
  })

  it('nextIndex — индекс первой ещё закрытой награды', () => {
    const { rewards, nextIndex } = rewardsWithState(5)
    expect(rewards[nextIndex].unlocked).toBe(false)
    // всё до nextIndex открыто
    expect(rewards.slice(0, nextIndex).every((r) => r.unlocked)).toBe(true)
  })

  it('всё собрано — nextIndex = -1', () => {
    const maxLevel = REWARDS[REWARDS.length - 1].level
    const { rewards, nextIndex } = rewardsWithState(maxLevel)
    expect(rewards.every((r) => r.unlocked)).toBe(true)
    expect(nextIndex).toBe(-1)
  })
})
