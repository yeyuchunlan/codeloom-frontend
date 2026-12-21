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
 * 读取分页大小 query，并限制不超过 max。
 */
export const readQueryPageSize = (value: unknown, fallback = 10, max = 50): number => {
  const size = readQueryInt(value, fallback)
  return Math.min(size, max)
}

/**
 * 读取 ID query（雪花 ID 超出 JS 安全整数范围，保持字符串）。
 */
export const readQueryId = (value: unknown): string | undefined => {
  const raw = readQueryString(value).trim()
  return /^[1-9]\d*$/.test(raw) ? raw : undefined
}
