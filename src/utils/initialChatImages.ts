const INITIAL_CHAT_IMAGES_PREFIX = 'codeloom:initial-chat-images:'

export function saveInitialChatImages(appId: string | number, imageUrls: string[]) {
  if (!imageUrls.length) return
  sessionStorage.setItem(`${INITIAL_CHAT_IMAGES_PREFIX}${appId}`, JSON.stringify(imageUrls))
}

export function takeInitialChatImages(appId: string | number): string[] {
  const key = `${INITIAL_CHAT_IMAGES_PREFIX}${appId}`
  const raw = sessionStorage.getItem(key)
  if (!raw) return []
  sessionStorage.removeItem(key)
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.filter((url): url is string => typeof url === 'string' && url.length > 0)
      : []
  } catch {
    return []
  }
}
