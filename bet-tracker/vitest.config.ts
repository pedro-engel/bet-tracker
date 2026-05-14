import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['test/unit/**/*.test.ts'],
    hookTimeout: 60000,
    testTimeout: 30000,
    env: {
      CDS_TYPESCRIPT: 'true',
      NODE_OPTIONS: '--import tsx',
    },
  },
})
