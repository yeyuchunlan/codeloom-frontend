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

/** 上传对话图片（仅本人应用），返回 COS 地址 POST /app/chat/image */
export async function uploadChatImage(
  appId: number | string,
  file: File,
  options?: { [key: string]: any }
) {
  const formData = new FormData()
  formData.append('file', file)
  return request<API.BaseResponseString>(`/app/chat/image?appId=${appId}`, {
    method: 'POST',
    data: formData,
    ...(options || {}),
  })
}
