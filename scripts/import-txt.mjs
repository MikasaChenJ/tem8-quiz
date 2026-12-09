import fs from 'node:fs';
import path from 'node:path';

const txtPath = path.resolve(process.cwd(), '专八阅读词汇2016-2026.txt');
const outPath = path.resolve(process.cwd(), 'src/data/words.json');

if (!fs.existsSync(txtPath)) {
  console.error(`错误：找不到源文件 ${txtPath}`);
  process.exit(1);
}

const rawLines = fs.readFileSync(txtPath, 'utf-8').split(/\r?\n/);
const passages = [];
let currentPassage = null;

for (let i = 0; i < rawLines.length; i++) {
  const line = rawLines[i].trim();
  if (!line) continue;

  // 跳过文件头信息行
  if (line.startsWith('专八阅读词汇') || line.startsWith('共 ')) {
    continue;
  }

  // 匹配篇目标题行，例如：2016 Passage One（100词）
  const headerMatch = line.match(/^(20\d{2}\s+.+?)（\d+词）$/);
  if (headerMatch) {
    currentPassage = {
      passage: headerMatch[1].trim(),
      words: [],
    };
    passages.push(currentPassage);
    continue;
  }

  // 匹配词条行：序号. 单词 /音标/ 释义
  const wordWithPhonetic = line.match(/^(\d+)\.\s+(.+?)\s+(\/[^\/]+\/)\s+(.+)$/);
  if (wordWithPhonetic) {
    if (!currentPassage) {
      console.error(`错误：第 ${i + 1} 行词条出现在篇目标题之前：${line}`);
      process.exit(1);
    }
    currentPassage.words.push({
      n: Number(wordWithPhonetic[1]),
      word: wordWithPhonetic[2].trim(),
      meaning: wordWithPhonetic[4].trim(),
      phonetic: wordWithPhonetic[3].trim(),
    });
    continue;
  }

  // 兜底匹配无音标词条行：序号. 单词/词组 (词性) 释义
  const wordWithoutPhonetic = line.match(
    /^(\d+)\.\s+([A-Za-z0-9\s'\-\.,\/()]+?)\s+(\([a-zA-Z.\/]+\)\s*.+)$/,
  );
  if (wordWithoutPhonetic) {
    if (!currentPassage) {
      console.error(`错误：第 ${i + 1} 行词条出现在篇目标题之前：${line}`);
      process.exit(1);
    }
    currentPassage.words.push({
      n: Number(wordWithoutPhonetic[1]),
      word: wordWithoutPhonetic[2].trim(),
      meaning: wordWithoutPhonetic[3].trim(),
      phonetic: '',
    });
    continue;
  }

  console.error(`错误：第 ${i + 1} 行无法识别：${line}`);
  process.exit(1);
}

fs.writeFileSync(outPath, JSON.stringify(passages, null, 2) + '\n', 'utf-8');
const totalWords = passages.reduce((sum, p) => sum + p.words.length, 0);
console.log(`导入完成：共 ${passages.length} 篇、${totalWords} 词 -> ${outPath}`);
