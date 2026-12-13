import { rmSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

export function stripMockWorker(keep: boolean): Plugin {
  let outDir = '';
  return {
    name: 'strip-mock-worker',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    closeBundle() {
      if (!keep) rmSync(join(outDir, 'mockServiceWorker.js'), { force: true });
    },
  };
}
