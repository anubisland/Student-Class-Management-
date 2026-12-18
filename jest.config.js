module.exports = {
  testEnvironment: 'jsdom',
  testMatch: ['<rootDir>/__tests__/**/*.test.js'],
  testPathIgnorePatterns: ['/node_modules/', '/mobile-app/', '/react-native-app/'],
  collectCoverageFrom: ['script.js', 'sanitize.js'],
  // Ratchet: set to measured coverage (Dec 2026) so the gate catches regressions; raise as tests grow.
  coverageThreshold: {
    global: {
      statements: 40,
      branches: 35,
      functions: 50,
      lines: 40,
    },
  },
  coverageReporters: ['text', 'text-summary', 'lcov', 'json-summary'],
  coverageDirectory: '<rootDir>/coverage',
  verbose: true,
};
