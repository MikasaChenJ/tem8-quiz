import fs from 'node:fs';
import path from 'node:path';

const STRICT_EXPECTED = new Map([
  ['2016 Passage One', 100],
  ['2016 Passage Two', 64],
  ['2016 Passage Three', 63],
  ['2017 Passage One', 37],
  ['2017 Passage Two', 23],
  ['2017 Passage Three', 42],
  ['2018 Passage One', 36],
  ['2018 Passage Two', 38],
  ['2018 Passage Three', 39],
  ['2019 Passage One', 45],
  ['2019 Passage Two', 46],
  ['2019 Passage Three', 35],
  ['2021 阅读A卷 Passage One', 33],
  ['2021 阅读A卷 Passage Two', 24],
  ['2021 阅读A卷 Passage Three', 39],
  ['2021 阅读补充卷 Passage One', 47],
  ['2021 阅读补充卷 Passage Three', 27],
  ['2022 Passage One', 65],
  ['2022 Passage Two', 40],
  ['2022 Passage Three', 57],
  ['2023 Passage One', 92],
  ['2023 Passage Two', 151],
  ['2023 Passage Three', 70],
  ['2024 Passage One', 39],
  ['2024 Passage Two', 105],
  ['2024 Passage Three', 70],
  ['2025 Passage One', 63],
  ['2025 Passage Two', 62],
  ['2025 Passage Three', 73],
  ['2026 Passage One', 89],
  ['2026 Passage Two', 80],
  ['2026 Passage Three', 110],
]);

const args = process.argv.slice(2);
const isStrict = args.includes('--strict');
const fileArg = args.find((a) => !a.startsWith('--'));
const targetPath = path.resolve(
  process.cwd(),
  fileArg || 'src/data/words.json',
);

if (!fs.existsSync(targetPath)) {
  console.error(`错误：找不到词库文件 ${targetPath}`);
  process.exit(1);
}

let data;
try {
  data = JSON.parse(fs.readFileSync(targetPath, 'utf-8'));
} catch (err) {
  console.error(`错误：JSON 解析失败：${err.message}`);
  process.exit(1);
}

if (!Array.isArray(data) || data.length === 0) {
  console.error('错误：词库顶层必须是非空数组');
  process.exit(1);
}

const errors = [];
let totalWords = 0;

data.forEach((passageObj, pIdx) => {
  if (!passageObj || typeof passageObj.passage !== 'string' || !passageObj.passage.trim()) {
    errors.push(`第 ${pIdx + 1} 篇缺少有效的 passage 名称`);
    return;
  }
  const passageName = passageObj.passage.trim();
  if (!Array.isArray(passageObj.words) || passageObj.words.length === 0) {
    errors.push(`${passageName}: words 必须是非空数组`);
    return;
  }

  passageObj.words.forEach((item, wIdx) => {
    const expectedN = wIdx + 1;
    if (!item || typeof item !== 'object') {
      errors.push(`${passageName} 第 ${expectedN} 词不是对象`);
      return;
    }
    if (item.n !== expectedN) {
      errors.push(`${passageName} 第 ${expectedN} 词序号异常：期望 ${expectedN}，实际 ${item.n}`);
    }
    if (typeof item.word !== 'string' || !item.word.trim()) {
      errors.push(`${passageName} 第 ${expectedN} 词 word 为空`);
    }
    if (typeof item.meaning !== 'string' || !item.meaning.trim()) {
      errors.push(`${passageName} 第 ${expectedN} 词 meaning 为空`);
    }
    if (typeof item.phonetic !== 'string') {
      errors.push(`${passageName} 第 ${expectedN} 词 phonetic 类型必须是 string`);
    }
  });

  totalWords += passageObj.words.length;
});

if (isStrict) {
  if (data.length !== 32) {
    errors.push(`严格模式失败：期望 32 篇，实际 ${data.length} 篇`);
  }
  if (totalWords !== 1904) {
    errors.push(`严格模式失败：期望合计 1904 词，实际 ${totalWords} 词`);
  }
  for (const [name, expectedCount] of STRICT_EXPECTED.entries()) {
    const found = data.find((p) => p.passage === name);
    if (!found) {
      errors.push(`严格模式失败：缺少篇目 "${name}"`);
    } else if (found.words.length !== expectedCount) {
      errors.push(
        `严格模式失败："${name}" 期望 ${expectedCount} 词，实际 ${found.words.length} 词`,
      );
    }
  }
}

if (errors.length > 0) {
  console.error('词库校验未通过：');
  for (const e of errors) {
    console.error(`  - ${e}`);
  }
  process.exit(1);
}

console.log(
  `词库校验通过：${path.basename(targetPath)} 共 ${data.length} 篇、${totalWords} 词${
    isStrict ? '（已通过严格核对 32 篇 / 1904 词）' : ''
  }`,
);
