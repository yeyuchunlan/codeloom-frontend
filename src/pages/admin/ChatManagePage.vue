<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { Search } from 'lucide-vue-next'
import { listAllChatHistoryByPageForAdmin } from '@/api/chatHistoryController'
import { formatTime } from '@/utils/time'
import { stripActionMarker } from '@/utils/chatActionMarker'
import {
  readQueryInt,
  readQueryPositiveNumber,
  readQueryString,
} from '@/utils/query'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

const route = useRoute()
const router = useRouter()

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
    width: 170,
  },
  {
    title: '消息内容',
    dataIndex: 'message',
  },
  {
    title: '消息类型',
    dataIndex: 'messageType',
    width: 100,
  },
  {
    title: '应用ID',
    dataIndex: 'appId',
    width: 170,
  },
  {
    title: '用户ID',
    dataIndex: 'userId',
    width: 170,
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
    width: 160,
  },
  {
    title: '操作',
    key: 'action',
    width: 190,
  },
]

const data = ref<API.ChatHistory[]>([])
const total = ref(0)
const loading = ref(false)
// 消息内容默认折叠 3 行：记录展开的行，以及实际超出 3 行的行
const expandedMessageIds = ref<Set<string>>(new Set())
const overflowMessageIds = ref<Set<string>>(new Set())

// 对话历史消息可能带动作行机器标记，管理端只展示人类文案
const displayMessage = (record: API.ChatHistory) => stripActionMarker(record.message || '')

const isMessageExpanded = (id: number | undefined) => expandedMessageIds.value.has(String(id))

const canToggleMessage = (id: number | undefined) =>
  isMessageExpanded(id) || overflowMessageIds.value.has(String(id))

const toggleMessage = (id: number | undefined) => {
  const key = String(id)
  const next = new Set(expandedMessageIds.value)
  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }
  expandedMessageIds.value = next
}

const measureMessageOverflow = () => {
  const overflow = new Set<string>()
  document.querySelectorAll<HTMLElement>('.message-text[data-msg-id]').forEach((el) => {
    const id = el.dataset.msgId
    // 已展开的行隐藏了 max-height，跳过测量；按钮仍由 canToggleMessage 保留
    if (!id || expandedMessageIds.value.has(id)) return
    if (el.scrollHeight > el.clientHeight + 1) {
      overflow.add(id)
    }
  })
  overflowMessageIds.value = overflow
}

const searchParams = reactive<API.ChatHistoryQueryRequest>({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryInt(route.query.pageSize, 10),
  message: readQueryString(route.query.message) || undefined,
  messageType: readQueryString(route.query.messageType) || undefined,
  appId: readQueryPositiveNumber(route.query.appId),
  userId: readQueryPositiveNumber(route.query.userId),
})

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1) query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 10) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.message) query.message = searchParams.message
  if (searchParams.messageType) query.messageType = searchParams.messageType
  if (searchParams.appId) query.appId = String(searchParams.appId)
  if (searchParams.userId) query.userId = String(searchParams.userId)
  return query
}

const syncRouteQuery = () => {
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  // 翻页/搜索后恢复折叠，避免展开状态串页
  expandedMessageIds.value = new Set()
  overflowMessageIds.value = new Set()
  try {
    const res = await listAllChatHistoryByPageForAdmin({
      ...searchParams,
    })
    if (res.data.data) {
      data.value = res.data.data.records ?? []
      total.value = Number(res.data.data.totalRow) || 0
    } else {
      message.error('获取数据失败，' + res.data.message)
    }
  } catch (error) {
    console.error('获取数据失败：', error)
    message.error('获取数据失败')
  } finally {
    loading.value = false
    await nextTick()
    measureMessageOverflow()
  }
}

onMounted(() => {
  fetchData()
})

const pagination = computed(() => {
  return {
    current: searchParams.pageNum ?? 1,
    pageSize: searchParams.pageSize ?? 10,
    total: total.value,
    showSizeChanger: true,
    showTotal: (total: number) => `共 ${total} 条`,
  }
})

const doTableChange = (page: { current: number; pageSize: number }) => {
  searchParams.pageNum = page.current
  searchParams.pageSize = page.pageSize
  syncRouteQuery()
  fetchData()
}

const doSearch = () => {
  searchParams.message = (searchParams.message || '').trim()
  for (const key of ['appId', 'userId'] as const) {
    const raw = String(searchParams[key] ?? '').trim()
    if (!raw) {
      searchParams[key] = undefined
      continue
    }
    const parsed = Number(raw)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      message.warning(key === 'appId' ? '应用 ID 需为正整数' : '用户 ID 需为正整数')
      return
    }
    searchParams[key] = parsed
  }
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/admin/chatManage') return
    const next = {
      pageNum: readQueryInt(route.query.pageNum, 1),
      pageSize: readQueryInt(route.query.pageSize, 10),
      message: readQueryString(route.query.message),
      messageType: readQueryString(route.query.messageType),
      appId: readQueryPositiveNumber(route.query.appId),
      userId: readQueryPositiveNumber(route.query.userId),
    }
    const same =
      next.pageNum === searchParams.pageNum &&
      next.pageSize === searchParams.pageSize &&
      next.message === (searchParams.message || '') &&
      next.messageType === (searchParams.messageType || '') &&
      next.appId === searchParams.appId &&
      next.userId === searchParams.userId
    if (same) return
    Object.assign(searchParams, next)
    fetchData()
  },
)

const viewAppChat = (appId: number | undefined) => {
  if (appId) {
    router.push(`/app/chat/${appId}`)
  }
}
</script>

<template>
  <div id="chatManagePage" class="admin-page">
    <header class="admin-page-header">
      <div>
        <span class="admin-page-kicker">Admin index / 03</span>
        <h1 class="admin-page-title">对话管理</h1>
        <p class="admin-page-description">
          按消息内容、类型和归属筛选生成对话，快速进入对应应用上下文。
        </p>
      </div>
      <span class="admin-page-mark">Table / Messages</span>
    </header>

    <SketchCard flush class="admin-table-card">
      <div class="admin-toolbar">
        <a-form layout="inline" :model="searchParams" class="admin-filter-form" @finish="doSearch">
          <a-form-item label="消息内容">
            <SketchInput
              v-model:value="searchParams.message"
              class="admin-filter-control"
              placeholder="输入消息内容"
              aria-label="按消息内容搜索"
            />
          </a-form-item>
          <a-form-item label="消息类型">
            <a-select
              v-model:value="searchParams.messageType"
              placeholder="选择消息类型"
              class="admin-filter-control"
            >
              <a-select-option value="">全部</a-select-option>
              <a-select-option value="user">用户消息</a-select-option>
              <a-select-option value="ai">AI消息</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="应用ID">
            <SketchInput
              v-model:value="searchParams.appId"
              class="admin-filter-control"
              placeholder="输入应用ID"
              aria-label="按应用 ID 搜索"
            />
          </a-form-item>
          <a-form-item label="用户ID">
            <SketchInput
              v-model:value="searchParams.userId"
              class="admin-filter-control"
              placeholder="输入用户ID"
              aria-label="按用户 ID 搜索"
            />
          </a-form-item>
          <a-form-item class="admin-filter-actions">
            <SketchButton variant="primary" html-type="submit">
              搜索
              <template #icon>
                <Search />
              </template>
            </SketchButton>
          </a-form-item>
        </a-form>
      </div>

      <a-table
        :columns="columns"
        :data-source="data"
        :pagination="pagination"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 1200 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'message'">
            <div class="message-cell">
              <div
                class="message-text"
                :class="{ 'message-text--expanded': isMessageExpanded(record.id) }"
                :data-msg-id="record.id"
              >
                {{ displayMessage(record) }}
              </div>
              <button
                v-if="canToggleMessage(record.id)"
                type="button"
                class="message-toggle"
                @click="toggleMessage(record.id)"
              >
                {{ isMessageExpanded(record.id) ? '收起' : '展开' }}
              </button>
            </div>
          </template>
          <template v-else-if="column.dataIndex === 'messageType'">
            <SketchTag :variant="record.messageType === 'user' ? 'outline' : 'dashed'">
              {{ record.messageType === 'user' ? '用户消息' : 'AI消息' }}
            </SketchTag>
          </template>
          <template v-else-if="column.dataIndex === 'createTime'">
            {{ formatTime(record.createTime) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
              <SketchButton size="small" @click="viewAppChat(record.appId)">
                查看对话
              </SketchButton>
            </div>
          </template>
        </template>
        <template #emptyText>
          <SketchEmptyState
            compact
            title="没有匹配的对话"
            description="调整消息或归属条件后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>对话记录用于排查生成问题，请按需查看。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>
  </div>
</template>

<style scoped>
.admin-table-card :deep(.ant-table-tbody > tr > td) {
  vertical-align: top;
}

.message-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.message-text {
  max-height: calc(1.7em * 3);
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.message-text--expanded {
  max-height: none;
}

.message-toggle {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 11px;
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 3px;
  cursor: pointer;
}

.message-toggle:hover {
  color: var(--cl-ink);
}

@media (max-width: 768px) {
  .message-toggle {
    min-height: 44px;
  }
}

</style>