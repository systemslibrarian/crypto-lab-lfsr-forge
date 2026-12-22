import { defineConfig } from 'vitest/config'
import pyodideAssets from 'crypto-lab-hidden-bit/vite-pyodide';
import pythonKit from 'crypto-lab-hidden-bit/vite-python-kit';

export default defineConfig({
  worker: { format: 'es' as const },
  plugins: [
    pyodideAssets(),
    pythonKit({ directory: 'python', fileName: 'lfsr-forge-python-kit.zip', prefix: 'lfsr-forge-python-kit' }),
  ],
  base: '/crypto-lab-lfsr-forge/',
  build: { target: 'es2022' },
  test: { include: ['src/**/*.test.ts'] },
})
