module.exports = {
  testEnvironment: 'jsdom',
  resetMocks: true,
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/test/styleMock.cjs',
    // viteEnv.ts uses import.meta.env, which only exists under Vite
    '^(\\.{1,2}/)+viteEnv$': '<rootDir>/test/viteEnvMock.ts',
  },
};
