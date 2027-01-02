import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    testTimeout: 30000,
    setupFiles: ['./tests/setup-fecha.js'], // reloj fijo a mitad de año: los tests no dependen de la fecha real
    hookTimeout: 120000, // la primera vez mongodb-memory-server descarga el binario de MongoDB
    env: { NODE_ENV: 'test', UPLOADS_DIR: 'tmp-uploads' },
  },
});
