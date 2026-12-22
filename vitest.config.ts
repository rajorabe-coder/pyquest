import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/{contenu,progression}/**/*.test.ts'], testTimeout: 30_000 },
});
