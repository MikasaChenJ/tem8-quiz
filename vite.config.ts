import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 使用相对路径 './' 以适配任意 GitHub Pages 仓库子路径
export default defineConfig({
  plugins: [react()],
  base: './',
});
