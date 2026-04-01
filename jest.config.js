/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  // Run all test files serially to avoid race conditions on shared DB state
  runInBand: true,
  // Give each test file up to 30 s to finish (includes login + requests)
  testTimeout: 30000,
  // Collect coverage when the --coverage flag is passed
  collectCoverageFrom: ['src/**/*.js', '!src/server.js'],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  // Suppress verbose SQL noise from mysql2 during tests
  silent: false,
  // Module name mapper — none needed (no aliases)
  verbose: true,
};

module.exports = config;
