import { fileURLToPath } from 'node:url';
import vue from '@vitejs/plugin-vue';
import { defineConfig, loadEnv } from 'vite';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export default defineConfig(({ mode }) => {
  const { API_PORT = '3000' } = loadEnv(mode, projectRoot, 'API_');
  return {
    plugins: [vue()],
    server: { proxy: { '/api': { target: `http://127.0.0.1:${API_PORT}` } } },
  };
});
