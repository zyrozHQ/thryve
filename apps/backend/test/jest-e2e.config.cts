module.exports = {
  displayName: 'backend-e2e',
  preset: '../../jest.preset.js',
  rootDir: '..',
  testEnvironment: 'node',
  testMatch: ['<rootDir>/test/**/*.e2e-spec.ts'],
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
