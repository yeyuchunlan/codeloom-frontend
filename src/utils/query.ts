/**
 * 读取路由 query 的单值：同名字段可能是数组，非字符串返回空串。
 */
export const readQueryString = (value: unknown): string => {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : ''
}

/**
 * 读取正整数 query，非法或缺失时返回默认值。
 */
export const readQueryInt = (value: unknown, fallback: number): number => {
  const num = Number(readQueryString(value))
  return Number.isInteger(num) && num > 0 ? num : fallback
}

/**
 * 读取正数 query，非法或缺失时返回 undefined。
 */
export const readQueryPositiveNumber = (value: unknown): number | undefined => {
  const raw = readQueryString(value)
  if (!raw) return undefined
  const num = Number(raw)
  return Number.isFinite(num) && num > 0 ? num : undefined
}
