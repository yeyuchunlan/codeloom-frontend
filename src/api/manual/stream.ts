import request from '@/request'
import { API_BASE_URL } from '@/config/env'

const resolveBaseURL = () => request.defaults.baseURL || API_BASE_URL

export interface ChatStreamParams {
  appId: string | number
  message: string
}

/**
 * 打开对话生成 SSE（EventSource 不适合走 Axios 封装）。
 */
export function openChatStream({ appId, message }: ChatStreamParams): EventSource {
  const params = new URLSearchParams({
    appId: String(appId),
    message,
  })
  return new EventSource(`${resolveBaseURL()}/app/chat/gen/code?${params}`, {
    withCredentials: true,
  })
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
