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
  /** 动作类型：write / modify / delete / read / list / image / search / fetch / other（illustration / logo 为旧动作，仅历史回放） */
  action: string
  summary: string
  path?: string
  size?: number
  /** live 消息才有；历史解析出来的为 undefined（视为已完成） */
  state?: ChatActionState
  /** live 消息才有，用于 pending→done 原位替换 */
  id?: string
  name?: string
}

export type ChatPart = ChatTextPart | ChatThinkingPart | ChatActionPart

export interface ChatMessage {
  key: string
  type: 'user' | 'ai'
  parts: ChatPart[]
  loading?: boolean
  streaming?: boolean
  createTime?: string
  /** 本会话实时创建：仅用于首挂载入场动画，历史回放不置位 */
  entering?: boolean
}
