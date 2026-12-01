// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 此处后端没有提供注释 POST /chatEvent/admin/app/list/page/vo */
export async function listAppSummaryByPage(
  body: API.ChatEventAppQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponsePageChatEventAppSummaryVO>('/chatEvent/admin/app/list/page/vo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 GET /chatEvent/admin/get */
export async function getEventById(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.getEventByIdParams,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseChatEventLog>('/chatEvent/admin/get', {
    method: 'GET',
    params: {
      ...params,
    },
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 POST /chatEvent/admin/turn/event/list */
export async function listTurnEvents(
  body: API.ChatEventQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseListChatEventSummaryVO>('/chatEvent/admin/turn/event/list', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 此处后端没有提供注释 POST /chatEvent/admin/turn/list/page/vo */
export async function listTurnSummaryByPage(
  body: API.ChatTurnQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponsePageChatTurnSummaryVO>('/chatEvent/admin/turn/list/page/vo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}
