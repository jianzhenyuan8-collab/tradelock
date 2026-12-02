import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev-only proxy: public RPCs may not send CORS headers, and the browser wallet
// is not available during a plain page review. Production should set absolute
// VITE_SEPOLIA_RPC / VITE_LASNA_RPC values.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    strictPort: true,
    proxy: {
      '/rpc/sepolia': {
        target: 'https://ethereum-sepolia-rpc.publicnode.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rpc\/sepolia/, ''),
      },
      '/rpc/lasna': {
        target: 'https://lasna-rpc.rnk.dev',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rpc\/lasna/, ''),
      },
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4174,
    strictPort: true,
    proxy: {
      '/rpc/sepolia': {
        target: 'https://ethereum-sepolia-rpc.publicnode.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rpc\/sepolia/, ''),
      },
      '/rpc/lasna': {
        target: 'https://lasna-rpc.rnk.dev',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rpc\/lasna/, ''),
      },
    },
  },
});
