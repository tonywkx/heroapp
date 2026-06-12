import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuests } from '../store/quests'

const TOAST_MS = 1500

interface Toast {
  /** Ключ для AnimatePresence: новый тост заменяет старый */
  id: number
  delta: number
}

/** Тост «+N XP» у нижнего края. Сам следит за totalXp — пропсов нет. */
export function XpToast() {
  const totalXp = useQuests((s) => s.totalXp)
  const loading = useQuests((s) => s.loading)

  const prevXp = useRef<number | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    /* пока стор грузится, totalXp ещё «не настоящий» — сравнивать не с чем */
    if (loading) {
      prevXp.current = null
      return
    }
    /* при падении XP (отмена квеста) тост не показываем */
    if (prevXp.current !== null && totalXp > prevXp.current) {
      setToast({ id: Date.now(), delta: totalXp - prevXp.current })
    }
    prevXp.current = totalXp
  }, [totalXp, loading])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            className="sticker-sm gloss bg-sunburst px-4 py-2 font-display text-base font-black uppercase text-ink"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0, transition: { duration: 0.3 } }}
            transition={{ type: 'spring', stiffness: 400, damping: 22 }}
          >
            +{toast.delta} XP ⚡
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
