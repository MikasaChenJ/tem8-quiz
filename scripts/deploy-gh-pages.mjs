import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const cwd = process.cwd();
const distDir = path.join(cwd, 'dist');

function run(cmd, options = {}) {
  execSync(cmd, { stdio: 'inherit', ...options });
}

// 1. 先执行词库校验、单元测试与生产构建
run('npm run validate:words -- --strict', { cwd });
run('npm test', { cwd });
run('npm run build', { cwd });

// 2. 获取主仓库 origin 远程地址
const remoteUrl = execSync('git remote get-url origin', { cwd })
  .toString()
  .trim();

if (!remoteUrl) {
  console.error('错误：未配置 git remote origin');
  process.exit(1);
}

// 3. 复制 dist 到临时目录并推送到 gh-pages 分支
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tem8-gh-pages-'));
try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '', 'utf-8');

  run('git init -b gh-pages', { cwd: tmpDir });
  run('git config user.name "MikasaChenJ"', { cwd: tmpDir });
  run('git config user.email "MikasaChenJ@users.noreply.github.com"', {
    cwd: tmpDir,
  });
  run('git add -A', { cwd: tmpDir });
  run('git commit -m "部署专八单词小测到 GitHub Pages"', { cwd: tmpDir });
  run(`git push -f "${remoteUrl}" gh-pages:gh-pages`, { cwd: tmpDir });
  console.log('已成功将 dist/ 推送到 gh-pages 分支！');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
