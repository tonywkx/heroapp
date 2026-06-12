import { Card } from './ui/Card'
import { Avatar } from './Avatar'

/** Показывается, пока в .env.local нет ключей Supabase */
export function SetupGuide() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-4 py-10">
      <div className="text-center">
        <Avatar mood="neutral" size={130} />
        <h1 className="mt-3 font-display text-xl font-black uppercase">
          Осталось подключить облако
        </h1>
      </div>
      <Card>
        <ol className="flex list-none flex-col gap-4">
          {[
            <>
              Создай бесплатный проект на{' '}
              <a href="https://supabase.com" target="_blank" rel="noreferrer" className="font-extrabold text-sky underline">
                supabase.com
              </a>
            </>,
            <>
              Открой <b>SQL Editor</b>, вставь содержимое файла{' '}
              <code className="rounded bg-ink/60 px-1.5 py-0.5 text-volt">supabase/schema.sql</code>{' '}
              и нажми Run
            </>,
            <>
              Скопируй <b>Project URL</b> и <b>anon key</b> (Settings → API) в файл{' '}
              <code className="rounded bg-ink/60 px-1.5 py-0.5 text-volt">.env.local</code> по
              образцу из <code className="rounded bg-ink/60 px-1.5 py-0.5 text-volt">.env.example</code>
            </>,
            <>
              Для разработки можно выключить подтверждение почты: Authentication →
              Sign In / Up → Email → <b>Confirm email off</b>
            </>,
            <>
              Перезапусти <code className="rounded bg-ink/60 px-1.5 py-0.5 text-volt">npm run dev</code>
            </>,
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="sticker-sm grid size-8 shrink-0 place-items-center bg-sunburst font-display text-sm font-black text-ink">
                {i + 1}
              </span>
              <p className="font-bold text-frost">{step}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}
