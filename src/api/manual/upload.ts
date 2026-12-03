import request from '@/request'

/**
 * 上传本人头像（multipart，不能走 OpenAPI 生成的 JSON 封装）。
 */
export async function uploadAvatar(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return request<API.BaseResponseString>('/user/avatar', {
    method: 'POST',
    data: formData,
  })
}
