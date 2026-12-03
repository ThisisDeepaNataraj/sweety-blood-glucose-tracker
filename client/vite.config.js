import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('error', (_err, _req, res) => {
            if (!res.headersSent) {
              res.writeHead(503, { 'Content-Type': 'application/json' });
            }
            res.end(
              JSON.stringify({
                status: 'error',
                message:
                  'Cannot reach the Sweety API server. Please make sure the backend is running on port 5000.',
              })
            );
          });
        },
      },
    },
  },
});
