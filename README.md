# 专八单词小测（TEM-8 Vocabulary Quiz）

基于 2016–2026 年专八真题阅读词汇的网页端与手机端双适配学习工具，内置前端静态密码锁屏，支持部署到 GitHub Pages。

## 功能特性

- **前端静态密码门禁**：采用 SHA-256 哈希比对，页面代码不留明文密码；验证后在当前设备浏览器 `localStorage` 记住解锁状态，顶部支持随时点击「锁定」。
- **手机端优先 + 桌面端窄栏适配**：`< 640px` 单列拇指可达布局；`>= 640px` 居中窄栏（最大 `540px`），支持键盘快捷键（闪卡：空格翻卡、`←`/`→` 切卡；测验：`1–4` 作答、`Enter` 下一题）。
- **闪卡背词**：3D 翻转查看英式音标与中文释义（无音标词组自动隐藏音标行），切卡自动回正面。
- **四选一测验**：基于 Fisher-Yates 洗牌算法，同组随机抽取 3 个不重复干扰项，点选即时反馈并锁定，测完生成正确率与错词清单。
- **本地记忆进度**：纯前端 `localStorage` 自动保存闪卡/测验断点续学进度、篇目历史最近正确率，以及自动收录错词的「本地错词本」（支持专项闪卡与四选一复习，答对自动移出）。
- **个性化字体设置**：顶部「设置」入口支持将**单词字体大小**与**其他字体大小（释义、选项、界面）**分开独立调节，实时预览并保存在本地浏览器。

## 本地开发与验证

```bash
# 安装依赖
npm install

# 启动本地开发服务器（手机与电脑同一局域网可通过 --host 访问）
npm run dev -- --host

# 校验词库格式（替换真实 1904 词库后可加 --strict 核对全部 32 篇与 1904 词）
npm run validate:words
npm run validate:words -- --strict

# 运行单元测试
npm test

# 构建生产静态文件（输出到 dist/）
npm run build
```

## 替换完整词库

将正式词库文件（如 `tem8-all-words.json`）直接覆盖保存到 `src/data/words.json`，要求格式与文档一致：

```json
[
  {
    "passage": "2016 Passage One",
    "words": [
      {
        "n": 1,
        "word": "admission",
        "meaning": "(n.) 入场许可；准入",
        "phonetic": "/ədˈmɪʃn/"
      }
    ]
  }
]
```

替换后运行 `npm run validate:words -- --strict` 检查篇数与词数是否完全吻合。

## 修改前端静态密码

密码门禁采用 SHA-256 哈希校验（区分大小写，自动忽略首尾空格），仓库代码不保存明文密码。

如需更改密码，用 Node 计算新密码的 SHA-256 哈希：

```bash
node -e "console.log(require('crypto').createHash('sha256').update('你的新密码'.trim()).digest('hex'))"
```

将输出的哈希字符串替换到 [src/lib/auth.ts](src/lib/auth.ts) 中的 `ALLOWED_PASSWORD_HASHES` 数组即可（支持同时保留多个密码哈希）。

## 部署到 GitHub Pages

本项目通过 `gh-pages` 分支托管到 GitHub Pages（线上链接：`https://mikasachenj.github.io/tem8-quiz/`）。

后续修改词库或密码后，只需执行：

```bash
# 1. 提交源码改动到 main 分支
git add . && git commit -m "更新内容" && git push

# 2. 一键校验、测试、构建并推送 dist/ 到 gh-pages 分支
npm run deploy
```
