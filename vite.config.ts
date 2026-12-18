import fs from 'node:fs';
import { defineConfig } from 'vite';

const hasCustomDomain = fs.existsSync('CNAME');

export default defineConfig({
  base: hasCustomDomain ? '/' : process.env.GITHUB_ACTIONS ? '/Flappy-Bird-game/' : '/',
});
