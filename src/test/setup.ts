import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

/* RTL не чистит DOM между тестами в Vitest автоматически */
afterEach(() => cleanup())
