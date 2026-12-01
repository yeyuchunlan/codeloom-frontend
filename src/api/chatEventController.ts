// @ts-ignore
/* eslint-disable */
import request from '@/request'

/** 应用层：按应用聚合的事件摘要分页 POST /chatEvent/admin/app/list/page/vo */
export async function listEventApps(
  body: API.ChatEventAppQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponsePageChatEventAppSummary>('/chatEvent/admin/app/list/page/vo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 轮次层：按 turnId 聚合的轮次摘要分页 POST /chatEvent/admin/turn/list/page/vo */
export async function listEventTurns(
  body: API.ChatTurnQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponsePageChatTurnSummary>('/chatEvent/admin/turn/list/page/vo', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 事件层：某轮的事件时间线摘要 POST /chatEvent/admin/turn/event/list */
export async function listTurnEvents(
  body: API.ChatEventQueryRequest,
  options?: { [key: string]: any }
) {
  return request<API.BaseResponseListChatEventSummary>('/chatEvent/admin/turn/event/list', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    data: body,
    ...(options || {}),
  })
}

/** 获取单条事件完整内容 GET /chatEvent/admin/get */
export async function getEventById(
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
