import request from '@/request'

/**
 * 下载应用代码 zip（二进制，必须用 blob，不能走普通 JSON 封装）。
 */
export async function downloadAppZip(appId: string | number): Promise<Blob> {
  const res = await request.get(`/app/download/${appId}`, { responseType: 'blob' })
  return res.data as Blob
}
