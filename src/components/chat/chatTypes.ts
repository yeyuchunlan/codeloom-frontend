export type ChatActionState = 'pending' | 'done' | 'failed'

export interface ChatTextPart {
  kind: 'text'
  text: string
}

export interface ChatThinkingPart {
  kind: 'thinking'
  text: string
}

export interface ChatActionPart {
  kind: 'action'
  /** 动作类型：write / modify / delete / read / list / image / generate / search / fetch / other */
  action: string
  summary: string
  path?: string
  size?: number
  /** 动作状态 */
  state: ChatActionState
  /** 用于 pending→done 原位替换 */
  id?: string
  name?: string
}

export type ChatPart = ChatTextPart | ChatThinkingPart | ChatActionPart

export interface ChatTurnUsage {
  turnId?: string
  inputTokens?: number | string | null
  outputTokens?: number | string | null
  totalTokens?: number | string | null
  cachedInputTokens?: number | string | null
  modelCallCount?: number
  toolCallCount?: number
  modelName?: string
  durationMs?: number | string
  status?: 'success' | 'cancelled' | 'failed' | 'incomplete'
}

export interface ChatMessage {
  key: string
  type: 'user' | 'ai'
  parts: ChatPart[]
  /** 用户附带图片 URL */
  images?: string[]
  loading?: boolean
  streaming?: boolean
  createTime?: string
  /** 本会话实时创建：仅用于首挂载入场动画，历史回放不置位 */
  entering?: boolean
  /** AI 回复结束后展示的本轮实际用量 */
  usage?: ChatTurnUsage
}

/** 输入框待发送/已上传的附带图片 */
export interface ComposerImage {
  url?: string
  name: string
  uploading?: boolean
}
