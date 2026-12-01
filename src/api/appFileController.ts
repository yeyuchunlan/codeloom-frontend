// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 此处后端没有提供注释 GET /app/files/content */
export async function getFileContent(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getFileContentParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseFileContent>('/app/files/content', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 GET /app/files/tree */
export async function getFileTree(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getFileTreeParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseListFileNode>('/app/files/tree', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}
