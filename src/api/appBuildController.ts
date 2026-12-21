// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 此处后端没有提供注释 POST /app/build */
export async function rebuildApp(body: API.AppBuildRequest, options?: { [key: string]: any }) {
  return request<API.BaseResponseBuildStatusVO>('/app/build', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 GET /app/build/status */
export async function getBuildStatus(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getBuildStatusParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseBuildStatusVO>('/app/build/status', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 POST /app/deploy */
export async function deployApp(body: API.AppDeployRequest, options?: { [key: string]: any }) {
  return request<API.BaseResponseString>('/app/deploy', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}
