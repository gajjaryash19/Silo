import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (path) => `/mobile-store${path}`,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router') || id.includes('react-dom') || /node_modules[\\/]react[\\/]/.test(id)) {
              return 'vendor-react';
            }
            if (id.includes('gsap') || id.includes('lenis')) {
              return 'vendor-gsap';
            }
            if (id.includes('framer-motion') || id.includes('node_modules/motion') || id.includes('node_modules\\motion')) {
              return 'vendor-motion';
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('@lucasmarkes/hairline')) {
              return 'vendor-hairline';
            }
          }
          return undefined;
        },
      },
    },
  },
});
