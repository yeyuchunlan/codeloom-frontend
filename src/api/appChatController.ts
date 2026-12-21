// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 此处后端没有提供注释 POST /app/chat/cancel */
export async function cancelChatToGenCode(
  body: API.AppChatCancelRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBoolean>('/app/chat/cancel', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}
