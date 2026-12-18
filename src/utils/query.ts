export const readQueryString = (value: unknown): string => {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw : ''
}

export const readQueryInt = (value: unknown, fallback: number): number => {
  const num = Number(readQueryString(value))
  return Number.isInteger(num) && num > 0 ? num : fallback
}

export const readQueryPositiveNumber = (value: unknown): number | undefined => {
  const raw = readQueryString(value)
  if (!raw) return undefined
  const num = Number(raw)
  return Number.isFinite(num) && num > 0 ? num : undefined
}
