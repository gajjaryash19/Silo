import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_API_TARGET || 'http://localhost',
        changeOrigin: true,
        rewrite: process.env.VITE_API_TARGET
          ? (reqPath) => reqPath
          : (reqPath) => `/Silo${reqPath}`,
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
            if (id.includes('node_modules/three') || id.includes('node_modules\\three')) {
              return 'vendor-three';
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
