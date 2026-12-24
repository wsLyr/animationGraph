/** 简易表达式：仅支持 context 字段比较，生产环境可换 expr 引擎 */
export function evaluateBranchWhen(
  when: string,
  context: { winMultiplier: number; vars: Record<string, unknown> },
): boolean {
  const trimmed = when.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;

  const m = trimmed.match(/^winMultiplier\s*([<>=!]+)\s*(-?\d+(?:\.\d+)?)$/);
  if (m) {
    const op = m[1];
    const rhs = Number(m[2]);
    const lhs = context.winMultiplier;
    switch (op) {
      case '>=':
        return lhs >= rhs;
      case '<=':
        return lhs <= rhs;
      case '>':
        return lhs > rhs;
      case '<':
        return lhs < rhs;
      case '==':
      case '===':
        return lhs === rhs;
      case '!=':
      case '!==':
        return lhs !== rhs;
      default:
        return false;
    }
  }

  return false;
}