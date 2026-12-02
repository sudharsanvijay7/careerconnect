
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig(({ mode, command }) => {
  if (command === 'build' && mode === 'production') {
    const api = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL ?? '';
    const onCI = process.env.NETLIFY === 'true' || process.env.CI === 'true';
    const problems: string[] = [];

    if (!api) problems.push('VITE_API_URL is not set');
    else if (!/^https:\/\//.test(api))
      problems.push(`VITE_API_URL must be an https:// URL (got "${api}")`);
    else if (/localhost|127\.0\.0\.1/.test(api))
      problems.push('VITE_API_URL must not point to localhost');
    else if (!/\/api\/?$/.test(api))
      problems.push(`VITE_API_URL must end with /api (got "${api}")`);

    if (problems.length) {
      const msg = `Frontend production build misconfigured:\n - ${problems.join('\n - ')}`;

      if (onCI) throw new Error(msg);
      console.warn(`\n[warn] ${msg}\n`);
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    server: { port: 5173 },
    build: {
      sourcemap: false,
      chunkSizeWarningLimit: 700,
    },
  };
});
