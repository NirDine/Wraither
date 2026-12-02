import { defineConfig } from 'vite';

// Tauri expects a fixed port and doesn't want Vite clearing its output.
export default defineConfig({
  clearScreen: false,
  server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  build: { target: 'chrome120', outDir: 'dist', emptyOutDir: true }
});
