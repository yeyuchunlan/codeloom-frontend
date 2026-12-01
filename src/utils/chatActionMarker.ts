import type { ChatActionPart, ChatPart, ChatTextPart } from '@/components/chat/chatTypes'

const ACTION_MARKER_RE = /\s*⟦([a-z]+)(?::([^⟧]+))?⟧\s*$/

export interface ActionMarker {
  action: string
  path?: string
}

/** 匹配"行尾机器标记"，只认整行结尾 */
export function matchActionMarker(line: string): ActionMarker | null {
  const matched = ACTION_MARKER_RE.exec(line)
  if (!matched) {
    return null
  }
  return { action: matched[1], path: matched[2] }
}

/** 去掉行尾标记（管理端等只展示文本的场景用） */
export function stripActionMarker(text: string): string {
  if (!text) {
    return ''
  }
  return text
    .split('\n')
    .map((line) => line.replace(ACTION_MARKER_RE, ''))
    .join('\n')
}

/**
 * 历史 message 字符串 → parts。
 * 只拦截整行命中标记的行；其余行（含空行）保留，文本段 flush 时仅修剪首尾空行，内部空行不动。
 */
export function historyTextToParts(text: string): ChatPart[] {
  const parts: ChatPart[] = []
  let buffer: string[] = []

  const flush = () => {
    while (buffer.length > 0 && buffer[0].trim() === '') {
      buffer.shift()
    }
    while (buffer.length > 0 && buffer[buffer.length - 1].trim() === '') {
      buffer.pop()
    }
    const joined = buffer.join('\n')
    if (joined.trim() !== '') {
      parts.push({ kind: 'text', text: joined } as ChatTextPart)
    }
    buffer = []
  }

  for (const line of (text || '').split('\n')) {
    const marker = matchActionMarker(line)
    if (marker) {
      flush()
      const summary = line.replace(ACTION_MARKER_RE, '').trim()
      parts.push({
        kind: 'action',
        action: marker.action,
        path: marker.path,
        summary,
      } as ChatActionPart)
    } else {
      buffer.push(line)
    }
  }
  flush()
  return parts
}
