import type { CosmeticSlot, Reward } from './rewards'
import { REWARDS, rewardsWithState } from './rewards'

export type { CosmeticSlot } from './rewards'

/** Что надето в каждом слоте: id косметической награды или null (слот пуст). */
export interface EquippedCosmetics {
  frame: string | null
  background: string | null
  outfit: string | null
  pet: string | null
}

export const COSMETIC_SLOTS: CosmeticSlot[] = ['frame', 'background', 'outfit', 'pet']

export const EMPTY_EQUIPPED: EquippedCosmetics = {
  frame: null,
  background: null,
  outfit: null,
  pet: null,
}

/** Косметическая награда: гарантированно есть id и slot (сужаем тип Reward). */
export type CosmeticReward = Reward & { id: string; slot: CosmeticSlot }

/** Награда косметическая, если у неё есть и id, и слот. */
export function isCosmetic(r: Reward): r is CosmeticReward {
  return r.id != null && r.slot != null
}

/** Все косметические награды трека (без stickers/titles). */
export function cosmeticRewards(): CosmeticReward[] {
  return REWARDS.filter(isCosmetic)
}

/** Косметика, открытая по текущему уровню. */
export function unlockedCosmetics(level: number): CosmeticReward[] {
  return rewardsWithState(level).rewards.filter(
    (r): r is CosmeticReward & { unlocked: true } => r.unlocked && isCosmetic(r),
  )
}

/** Найти косметическую награду по id (null/неизвестный → undefined). */
export function cosmeticById(id: string | null): CosmeticReward | undefined {
  if (!id) return undefined
  return cosmeticRewards().find((r) => r.id === id)
}

/** Надеть награду в её слот — заменяет то, что было в этом слоте (один предмет в слоте). */
export function equip(equipped: EquippedCosmetics, reward: CosmeticReward): EquippedCosmetics {
  return { ...equipped, [reward.slot]: reward.id }
}

/** Снять косметику со слота. */
export function unequip(equipped: EquippedCosmetics, slot: CosmeticSlot): EquippedCosmetics {
  return { ...equipped, [slot]: null }
}

/**
 * Привести «надетое» из БД к чистому виду: оставить только то, что реально
 * открыто по уровню и стоит в правильном слоте. Защита от рассинхрона — битый
 * jsonb, чужой/устаревший id, предмет не в своём слоте. Никогда не падает.
 */
export function sanitizeEquipped(raw: unknown, level: number): EquippedCosmetics {
  const result: EquippedCosmetics = { ...EMPTY_EQUIPPED }
  if (!raw || typeof raw !== 'object') return result

  const unlocked = new Set(unlockedCosmetics(level).map((r) => r.id))
  const src = raw as Record<string, unknown>

  for (const slot of COSMETIC_SLOTS) {
    const id = src[slot]
    if (typeof id !== 'string') continue
    const reward = cosmeticById(id)
    /* предмет должен существовать, стоять в своём слоте и быть открыт по уровню */
    if (reward && reward.slot === slot && unlocked.has(id)) {
      result[slot] = id
    }
  }
  return result
}
