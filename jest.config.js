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
  testPathIgnorePatterns: ['/node_modules/', '/@cds-models/', '/app/bet-tracker-react/', '/.claude/'],
  modulePathIgnorePatterns: ['/.claude/'],
  testTimeout: 60000,
};
