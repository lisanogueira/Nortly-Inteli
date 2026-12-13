import { fileURLToPath } from 'node:url';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { stripMockWorker } from '../scripts/vite-strip-mock-worker.ts';

const directory = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig(({ command, mode }) => {
  const mock = loadEnv(mode, directory, 'VITE_')['VITE_API_MOCK'] === 'true';
  if (command === 'build' && mock && mode !== 'mock') {
    throw new Error('VITE_API_MOCK=true is only allowed in the mock build (build:admin:mock)');
  }
  return {
    root: directory,
    define: { __ADMIN_API_MOCK__: JSON.stringify(mock) },
    publicDir: fileURLToPath(new URL('../public', import.meta.url)),
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
        routesDirectory: `${directory}/src/routes`,
        generatedRouteTree: `${directory}/src/app/route-tree.gen.ts`,
      }),
      react(),
      babel({
        include: /\/src\/.+\.tsx?$/,
        exclude: /node_modules/,
        presets: [reactCompilerPreset()],
      }),
      tailwindcss(),
      stripMockWorker(mock),
    ],
    resolve: {
      alias: {
        '@admin': fileURLToPath(new URL('./src', import.meta.url)),
        '@': fileURLToPath(new URL('../src', import.meta.url)),
      },
    },
    build: { outDir: fileURLToPath(new URL('../dist-admin', import.meta.url)), emptyOutDir: true },
    server: {
      host: '127.0.0.1',
      port: 5181,
      strictPort: true,
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:3333',
          changeOrigin: false,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
      fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] },
    },
  };
});
