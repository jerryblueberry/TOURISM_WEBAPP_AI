import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 20000, // photo tests are slow on a busy machine
    include: ['src/**/*.test.js', 'eval/**/*.test.js'],
  },
});
