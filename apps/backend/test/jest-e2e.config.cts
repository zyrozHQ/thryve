module.exports = {
  displayName: 'backend-e2e',
  preset: '../../jest.preset.js',
  rootDir: '..',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/**/*.e2e-spec.ts'],
  // One shared in-memory MongoDB for the whole run (each spec uses its own
  // database on it) — see test/support/global-setup.ts for why.
  globalSetup: '<rootDir>/test/support/global-setup.ts',
  globalTeardown: '<rootDir>/test/support/global-teardown.ts',
  // Headroom for a cold start: Nest app boot + first Mongo connection in
  // `beforeAll` can exceed Jest's 5 s default on a cold machine.
  testTimeout: 30000,
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.e2e.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/backend-e2e',
  // Mirrors tsconfig.base.json's @shared-types path alias — ts-jest resolves
  // paths for type-checking, but Jest's own module resolution at runtime
  // needs this explicitly.
  moduleNameMapper: {
    '^@shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    '^@shared-types/(.*)$': '<rootDir>/../../packages/shared-types/src/$1',
  },
};
