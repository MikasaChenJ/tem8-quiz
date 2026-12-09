/**
 * Fisher-Yates 洗牌算法（不修改原数组）
 * 严格避免分布不均的 sort(() => Math.random() - 0.5)
 */
export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
