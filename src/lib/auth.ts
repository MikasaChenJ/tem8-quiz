/**
 * 前端静态密码门禁工具
 * 说明：
 * 1. 页面源码中不保存明文密码，仅保存去首尾空格后的 SHA-256 哈希值（区分大小写）。
 * 2. 如需修改密码或新增多个口令，可用 Node 生成新哈希并替换下方数组：
 *    node -e "console.log(require('crypto').createHash('sha256').update('你的新密码'.trim()).digest('hex'))"
 */

export const STORAGE_UNLOCK_KEY = 'tem8_quiz_unlocked_v1';

/** 允许通过的静态密码 SHA-256 哈希集合 */
export const ALLOWED_PASSWORD_HASHES: readonly string[] = [
  '19f3770d68ff0769324d35e826e3ff0f122b30610505763fd4bc3a25a6f65320',
];

export interface UnlockRecord {
  unlockedAt: string;
  deviceId: string;
}

/**
 * 纯 JS 实现标准 SHA-256（UTF-8 编码），兼容非 HTTPS 的本地局域网 HTTP 手机调试场景
 */
export function sha256Hex(input: string): string {
  const bytes = new TextEncoder().encode(input);

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H)
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

/** 归一化密码：忽略首尾空格，严格区分大小写 */
export function normalizePassword(raw: string): string {
  return raw.trim();
}

/** 校验输入密码是否匹配内置哈希列表 */
export function verifyPassword(
  rawInput: string,
  allowedHashes: readonly string[] = ALLOWED_PASSWORD_HASHES,
): boolean {
  const normalized = normalizePassword(rawInput);
  if (!normalized) return false;
  const hash = sha256Hex(normalized);
  return allowedHashes.includes(hash);
}

/** 读取本地解锁状态 */
export function isUnlockedInStorage(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_UNLOCK_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<UnlockRecord>;
    return Boolean(parsed.deviceId && parsed.unlockedAt);
  } catch {
    return false;
  }
}

/** 写入本地解锁状态（记住本设备浏览器） */
export function markUnlockedInStorage(): void {
  try {
    const deviceId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const record: UnlockRecord = {
      deviceId,
      unlockedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_UNLOCK_KEY, JSON.stringify(record));
  } catch {
    // 隐私模式禁用 localStorage 时降级为本次会话有效
  }
}

/** 清除本地解锁状态（恢复锁屏） */
export function clearUnlockedInStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_UNLOCK_KEY);
  } catch {
    // 忽略存储异常
  }
}
