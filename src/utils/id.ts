/**
 * 超长雪花 ID 的展示形式：超过 18 位时保留首尾，中间用省略号。
 */
export const shortId = (id?: string | number | null): string => {
  const value = String(id ?? '')
  return value.length > 18 ? `${value.slice(0, 7)}…${value.slice(-6)}` : value || '—'
}
