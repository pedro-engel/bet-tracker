const { createDefaultPreset } = require('ts-jest');

const tsJestTransformCfg = createDefaultPreset().transform;

/** @type {import("jest").Config} **/
module.exports = {
  testEnvironment: 'node',
  transform: {
    ...tsJestTransformCfg,
  },
  preset: 'ts-jest',
  globalSetup: './test/setup.ts',
  setupFiles: ['./test/setup-after.ts'],
  testMatch: [
    '<rootDir>/test/**/__tests__/**/*.?([mc])[jt]s?(x)',
    '<rootDir>/test/**/*.{spec,test}.?([mc])[jt]s?(x)',
  ],
  testPathIgnorePatterns: ['/node_modules/', '/@cds-models/', '/app/bet-tracker-react/', '/.claude/'],
  modulePathIgnorePatterns: ['/.claude/'],
  testTimeout: 60000,
  // Measure coverage of the application source explicitly, so the denominator
  // is the real backend code (not generated models or test helpers).
  collectCoverageFrom: [
    'srv/**/*.ts',
    '!srv/**/*.d.ts',
  ],
  coveragePathIgnorePatterns: ['/node_modules/', '/@cds-models/'],
};
