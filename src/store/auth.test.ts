import { describe, it, expect, beforeEach, vi } from 'vitest'

/* Мокаем supabase.auth — стор тестируем без сети.
   vi.hoisted: моки готовим до фабрики vi.mock */
const { signUp, signInWithOAuth, signInWithPassword } = vi.hoisted(() => ({
  signUp: vi.fn(),
  signInWithOAuth: vi.fn(),
  signInWithPassword: vi.fn(),
}))

vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp,
      signInWithOAuth,
      signInWithPassword,
      // init() трогает getSession/onAuthStateChange, но в этих тестах его не зовём
      getSession: vi.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: vi.fn(),
    },
  },
}))

import { useAuth } from './auth'

beforeEach(() => {
  signUp.mockReset()
  signInWithOAuth.mockReset()
  signInWithPassword.mockReset()
})

describe('signUp', () => {
  it('кладёт onboarded:true в metadata (пол/имя собраны формой)', async () => {
    signUp.mockResolvedValue({ data: { session: {} }, error: null })

    await useAuth.getState().signUp('Артур', 'male', 'a@b.c', 'secret1')

    expect(signUp).toHaveBeenCalledWith({
      email: 'a@b.c',
      password: 'secret1',
      options: { data: { name: 'Артур', gender: 'male', onboarded: true } },
    })
  })

  it('без сессии возвращает confirm (включено подтверждение почты)', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: null })

    const res = await useAuth.getState().signUp('Артур', 'male', 'a@b.c', 'secret1')

    expect(res).toEqual({ kind: 'confirm' })
  })

  it('ошибку провайдера мапит в kind:error', async () => {
    signUp.mockResolvedValue({ data: {}, error: { message: 'занято' } })

    const res = await useAuth.getState().signUp('Артур', 'male', 'a@b.c', 'secret1')

    expect(res).toEqual({ kind: 'error', message: 'занято' })
  })
})

describe('signInWithGoogle', () => {
  it('зовёт signInWithOAuth с provider google', async () => {
    signInWithOAuth.mockResolvedValue({ data: {}, error: null })

    const res = await useAuth.getState().signInWithGoogle()

    expect(signInWithOAuth).toHaveBeenCalledWith(
      expect.objectContaining({ provider: 'google' }),
    )
    expect(res).toEqual({ kind: 'ok' })
  })

  it('ошибку OAuth мапит в kind:error', async () => {
    signInWithOAuth.mockResolvedValue({ data: {}, error: { message: 'нет провайдера' } })

    const res = await useAuth.getState().signInWithGoogle()

    expect(res).toEqual({ kind: 'error', message: 'нет провайдера' })
  })
})
