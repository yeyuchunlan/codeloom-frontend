import request from '@/request'
import { API_BASE_URL } from '@/config/env'

const resolveBaseURL = () => request.defaults.baseURL || API_BASE_URL

export interface ChatStreamParams {
  appId: string | number
  message: string
  imageUrls?: string[]
}

/**
 * 对话生成 SSE 源的最小接口（与 EventSource 用法兼容，便于 POST 携带图片）。
 */
export interface ChatStreamSource {
  onmessage: ((event: { data: string }) => void) | null
  onerror: ((event?: unknown) => void) | null
  addEventListener: (type: string, listener: (event: { data: string }) => void) => void
  close: () => void
  /** 兼容 EventSource 语义：0=CONNECTING，1=OPEN，2=CLOSED */
  readyState: number
}

/**
 * 打开对话生成 SSE。改用 POST + fetch 流式读取，以携带 imageUrls（EventSource 仅支持 GET）。
 * 返回兼容 EventSource 用法的对象：onmessage / addEventListener / onerror / close。
 */
export function openChatStream({ appId, message, imageUrls }: ChatStreamParams): ChatStreamSource {
  const controller = new AbortController()
  const listeners: Record<string, Array<(event: { data: string }) => void>> = {}
  let sawDone = false
  const source: ChatStreamSource = {
    onmessage: null,
    onerror: null,
    readyState: 0,
    addEventListener(type, listener) {
      ;(listeners[type] ||= []).push(listener)
    },
    close() {
      controller.abort()
      source.readyState = 2
    },
  }
  const emit = (type: string, data: string) => {
    if (type === 'done') sawDone = true
    if (type === 'message') source.onmessage?.({ data })
    ;(listeners[type] || []).forEach((listener) => listener({ data }))
  }
  ;(async () => {
    try {
      const response = await fetch(`${resolveBaseURL()}/app/chat/gen/code`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        // 雪花 ID 超过 JS 安全整数范围，保持字符串传递避免精度丢失
        body: JSON.stringify({ appId: String(appId), message, imageUrls: imageUrls ?? [] }),
        signal: controller.signal,
      })
      if (!response.ok || !response.body) {
        source.readyState = 2
        source.onerror?.(new Error(`HTTP ${response.status}`))
        return
      }
      source.readyState = 1
      const reader = response.body.getReader()
      const decoder = new TextDecoder('utf-8')
      let buffer = ''
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        let sep: number
        while ((sep = buffer.indexOf('\n\n')) >= 0) {
          const rawEvent = buffer.slice(0, sep)
          buffer = buffer.slice(sep + 2)
          let eventType = 'message'
          const dataLines: string[] = []
          for (const line of rawEvent.split('\n')) {
            if (line.startsWith(':')) continue
            if (line.startsWith('event:')) eventType = line.slice(6).trim()
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''))
          }
          if (dataLines.length > 0) emit(eventType, dataLines.join('\n'))
          else if (eventType !== 'message') emit(eventType, '')
        }
      }
      if (sawDone) {
        source.readyState = 2
      } else if (!controller.signal.aborted) {
        source.readyState = 2
        source.onerror?.(new Error('stream closed'))
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        source.readyState = 2
        source.onerror?.(error)
      }
    }
  })()
  return source
}

/**
 * 打开 Vue 构建状态 SSE。
 */
export function openBuildStatusStream(appId: string | number): EventSource {
  const params = new URLSearchParams({ appId: String(appId) })
  return new EventSource(`${resolveBaseURL()}/app/build/status/stream?${params}`, {
    withCredentials: true,
  })
}
