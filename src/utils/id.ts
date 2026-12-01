export const shortId = (id?: string | number | null): string => {
  const value = String(id ?? '')
  return value.length > 18 ? `${value.slice(0, 7)}…${value.slice(-6)}` : value || '—'
}
