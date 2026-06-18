import type { MoodEntry } from '../store/mood'
import type { DifficultyId, QuestType } from './quests'
import type { StatId } from './stats'

/* Порог «низкого» настроения: «выжат» (1) и «так себе» (2). */
export const LOW_MOOD = 2
/* Сколько последних подряд низких чек-инов включают режим заботы. */
const CARE_STREAK = 2

/**
 * Режим заботы: 2+ последних чек-ина ПОДРЯД (по дням) с настроением ≤ «так себе».
 * Считаем по фактически сделанным чек-инам (пропущенные дни не учитываем —
 * нет данных = нет сигнала). НЕ наказываем (CLAUDE.md): это забота, не штраф.
 */
export function isCareMode(history: MoodEntry[]): boolean {
  if (history.length < CARE_STREAK) return false
  /* берём последние чек-ины по дате, от свежих к старым */
  const recent = [...history].sort((a, b) => b.day.localeCompare(a.day))
  let low = 0
  for (const e of recent) {
    if (e.mood <= LOW_MOOD) low++
    else break
    if (low >= CARE_STREAK) return true
  }
  return false
}

/** Дни (YYYY-MM-DD) с низким настроением — «честно отмеченный отдых» для стрика. */
export function restDays(history: MoodEntry[]): Set<string> {
  return new Set(history.filter((e) => e.mood <= LOW_MOOD).map((e) => e.day))
}

/** Пресет восстановительного квеста: лёгкий разовый на Гармонию (отдых). */
export interface RecoveryPreset {
  stat: StatId
  difficulty: DifficultyId
  type: QuestType
  /** Подсказка-плейсхолдер для поля «что сделать» */
  placeholder: string
}

export const RECOVERY_PRESET: RecoveryPreset = {
  stat: 'mnd',
  difficulty: 'easy',
  type: 'once',
  placeholder: 'Например: прогулка без телефона',
}

/** Тексты режима заботы — мягкий тон, без канцелярита. */
export const CARE_COPY = {
  title: 'Режим заботы',
  message:
    'Пару дней подряд тебе тяжело. Сегодня без боссов — закрой один лёгкий квест и выдохни 💜',
  cta: 'Квест на отдых',
}
