import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // د frontend غوښتنې موجود backend ته لېږو.
  server: {
    proxy: {
      '/api': process.env.HOSPITAL_RX_TEST_API_URL || 'http://127.0.0.1:5000',
    },
  },
});
