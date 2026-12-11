import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({ plugins: [react()], root: 'client', server: { port: 5173, strictPort: true, proxy: { '/api': 'http://localhost:4179' } }, build: { outDir: '../dist', emptyOutDir: true } });
