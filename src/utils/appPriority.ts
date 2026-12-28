export const FEATURED_PRIORITY = 99

export function isFeaturedPriority(priority?: number) {
  return (priority ?? 0) >= FEATURED_PRIORITY
}
