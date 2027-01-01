/** Options communes aux projets unit/integration. */
const shared = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  clearMocks: true,
  setupFiles: ['<rootDir>/src/tests/setupEnv.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/tests/setupTimeout.ts'],
};

/** @type {import('jest').Config} */
module.exports = {
  projects: [
    {
      ...shared,
      displayName: 'unit',
      roots: ['<rootDir>/src/tests/unit'],
    },
    {
      ...shared,
      displayName: 'integration',
      roots: ['<rootDir>/src/tests/integration'],
      globalSetup: '<rootDir>/src/tests/globalSetupIntegration.ts',
    },
  ],
  coverageDirectory: '<rootDir>/coverage',
  coverageProvider: 'v8',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/scripts/**',
    '!src/tests/**',
    '!src/types/**',
    '!src/index.ts',
  ],
};
