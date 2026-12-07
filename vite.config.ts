import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, /api is forwarded to the API gateway of the backend (docker compose, port 8080).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.API_GATEWAY ?? 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
});
