import { defineConfig } from 'vitest/config'

// Pure-function unit tests run in Node — no DOM required
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
