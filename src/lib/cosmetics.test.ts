import { describe, it, expect } from 'vitest'
import {
  EMPTY_EQUIPPED,
  autoEquipNewlyUnlocked,
  cosmeticById,
  cosmeticRewards,
  equip,
  sanitizeEquipped,
  unequip,
  unlockedCosmetics,
} from './cosmetics'

describe('cosmeticRewards', () => {
  it('включает только награды со слотом (без stickers/titles)', () => {
    const ids = cosmeticRewards().map((r) => r.id)
    expect(ids).toContain('frame-neon') // косметика
    expect(ids).toContain('pet-dragon') // питомец
    // у каждой косметики есть и id, и slot
    for (const r of cosmeticRewards()) {
      expect(r.id).toBeTruthy()
      expect(r.slot).toBeTruthy()
    }
  })
})

describe('unlockedCosmetics', () => {
  it('на 1 уровне — ничего не открыто', () => {
    expect(unlockedCosmetics(1)).toEqual([])
  })

  it('кепка (ур.3) открывается ровно на 3-м, не на 2-м', () => {
    expect(unlockedCosmetics(2).map((r) => r.id)).not.toContain('outfit-cap')
    expect(unlockedCosmetics(3).map((r) => r.id)).toContain('outfit-cap')
  })

  it('на высоком уровне открыта вся косметика', () => {
    expect(unlockedCosmetics(30).length).toBe(cosmeticRewards().length)
  })
})

describe('equip / unequip', () => {
  it('надевает награду в её слот', () => {
    const cap = cosmeticById('outfit-cap')!
    const next = equip(EMPTY_EQUIPPED, cap)
    expect(next.outfit).toBe('outfit-cap')
    expect(next.frame).toBeNull()
  })

  it('в одном слоте — один предмет: новый вытесняет старый', () => {
    const cap = cosmeticById('outfit-cap')!
    const hoodie = cosmeticById('outfit-hoodie')!
    const next = equip(equip(EMPTY_EQUIPPED, cap), hoodie)
    expect(next.outfit).toBe('outfit-hoodie')
  })

  it('разные слоты независимы', () => {
    const cap = cosmeticById('outfit-cap')!
    const frame = cosmeticById('frame-neon')!
    const next = equip(equip(EMPTY_EQUIPPED, cap), frame)
    expect(next.outfit).toBe('outfit-cap')
    expect(next.frame).toBe('frame-neon')
  })

  it('unequip снимает слот, не трогая остальные', () => {
    const cap = cosmeticById('outfit-cap')!
    const frame = cosmeticById('frame-neon')!
    const both = equip(equip(EMPTY_EQUIPPED, cap), frame)
    const next = unequip(both, 'frame')
    expect(next.frame).toBeNull()
    expect(next.outfit).toBe('outfit-cap')
  })
})

describe('autoEquipNewlyUnlocked', () => {
  it('надевает свежеоткрытую косметику в пустой слот при апе уровня', () => {
    // кепка открывается на 3 — ап со 2 на 3 надевает её
    const next = autoEquipNewlyUnlocked(EMPTY_EQUIPPED, 2, 3)
    expect(next.outfit).toBe('outfit-cap')
  })

  it('не надевает то, что было открыто раньше прежнего уровня', () => {
    // ап с 3 на 4: кепку (ур.3) не трогаем, надеваем рамку (ур.4)
    const next = autoEquipNewlyUnlocked(EMPTY_EQUIPPED, 3, 4)
    expect(next.outfit).toBeNull()
    expect(next.frame).toBe('frame-neon')
  })

  it('не перетирает ручной выбор игрока в занятом слоте', () => {
    // игрок носит худи (outfit); ап до 30 открывает кепку в тот же слот — оставляем худи
    const worn = { ...EMPTY_EQUIPPED, outfit: 'outfit-hoodie' }
    const next = autoEquipNewlyUnlocked(worn, 7, 30)
    expect(next.outfit).toBe('outfit-hoodie')
  })

  it('при нескольких наградах на слот берёт самую старшую открытую', () => {
    // ап с 1 до 30 открывает все рамки (frame-neon 4, frame-gold 16, frame-aura 25)
    const next = autoEquipNewlyUnlocked(EMPTY_EQUIPPED, 1, 30)
    expect(next.frame).toBe('frame-aura')
  })

  it('одним апом наполняет все свободные слоты', () => {
    const next = autoEquipNewlyUnlocked(EMPTY_EQUIPPED, 1, 30)
    expect(next.frame).toBeTruthy()
    expect(next.outfit).toBeTruthy()
    expect(next.background).toBeTruthy()
    expect(next.pet).toBe('pet-dragon')
  })

  it('без апа уровня ничего не меняет', () => {
    const worn = { ...EMPTY_EQUIPPED, frame: 'frame-neon' }
    expect(autoEquipNewlyUnlocked(worn, 5, 5)).toBe(worn)
    expect(autoEquipNewlyUnlocked(worn, 8, 5)).toBe(worn)
  })
})

describe('sanitizeEquipped', () => {
  it('битый/непонятный вход → пусто', () => {
    expect(sanitizeEquipped(null, 30)).toEqual(EMPTY_EQUIPPED)
    expect(sanitizeEquipped('nonsense', 30)).toEqual(EMPTY_EQUIPPED)
    expect(sanitizeEquipped(42, 30)).toEqual(EMPTY_EQUIPPED)
  })

  it('снимает то, что не открыто по уровню', () => {
    // дракончик открыт на 18; на 5 уровне его носить нельзя
    const raw = { ...EMPTY_EQUIPPED, pet: 'pet-dragon' }
    expect(sanitizeEquipped(raw, 5).pet).toBeNull()
    expect(sanitizeEquipped(raw, 18).pet).toBe('pet-dragon')
  })

  it('оставляет валидное открытое надетое', () => {
    const raw = { frame: 'frame-neon', background: null, outfit: 'outfit-cap', pet: null }
    expect(sanitizeEquipped(raw, 30)).toEqual({
      frame: 'frame-neon',
      background: null,
      outfit: 'outfit-cap',
      pet: null,
    })
  })

  it('игнорирует предмет в чужом слоте', () => {
    // рамку записали в слот outfit — невалидно, должно отвалиться
    const raw = { ...EMPTY_EQUIPPED, outfit: 'frame-neon' }
    expect(sanitizeEquipped(raw, 30).outfit).toBeNull()
  })

  it('игнорирует несуществующий id', () => {
    const raw = { ...EMPTY_EQUIPPED, frame: 'frame-does-not-exist' }
    expect(sanitizeEquipped(raw, 30).frame).toBeNull()
  })
})
