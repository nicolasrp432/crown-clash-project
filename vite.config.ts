import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/three/') || id.includes('three-stdlib') || id.includes('@react-three')) return 'three-vendor';
          if (id.includes('/gsap/')) return 'gsap';
          if (id.includes('/chess.js/')) return 'chess';
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/zustand/')) return 'react-vendor';
        },
      },
    },
  },
});
