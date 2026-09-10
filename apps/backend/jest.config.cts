module.exports = {
  displayName: 'backend',
  preset: '../../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  coverageDirectory: '../../coverage/backend',
  // Mirrors tsconfig.base.json's @shared-types path alias — see
  // apps/backend/test/jest-e2e.config.cts for why this is needed at runtime.
  moduleNameMapper: {
    '^@shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    '^@shared-types/(.*)$': '<rootDir>/../../packages/shared-types/src/$1',
  },
};
