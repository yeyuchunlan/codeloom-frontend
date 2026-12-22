<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { Search } from 'lucide-vue-next'
import { getChatHistoryById, listAllChatHistoryByPageForAdmin } from '@/api/chatHistoryController'
import { DATE_RANGE_PRESETS, formatTime } from '@/utils/time'
import { shortId } from '@/utils/id'
import {
  readQueryId,
  readQueryInt,
  readQueryPageSize,
  readQueryString,
} from '@/utils/query'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

const route = useRoute()
const router = useRouter()

const columns = [
  {
    title: '时间',
    dataIndex: 'createTime',
    width: 170,
  },
  {
    title: '应用',
    dataIndex: 'appId',
    width: 170,
  },
  {
    title: '用户',
    dataIndex: 'userId',
    width: 150,
  },
  {
    title: '类型',
    dataIndex: 'messageType',
    width: 100,
  },
  {
    title: '消息预览',
    dataIndex: 'messagePreview',
  },
  {
    title: '操作',
    key: 'action',
    width: 200,
    fixed: 'right',
  },
]

const data = ref<API.ChatHistoryAdminVO[]>([])
const total = ref(0)
const loading = ref(false)

const readRouteFilters = () => ({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryPageSize(route.query.pageSize, 10, 50),
  message: readQueryString(route.query.message) || undefined,
  messageType: readQueryString(route.query.messageType) || undefined,
  appId: readQueryId(route.query.appId),
  userId: readQueryId(route.query.userId),
  startDate: readQueryString(route.query.startDate) || undefined,
  endDate: readQueryString(route.query.endDate) || undefined,
})

const searchParams = reactive(readRouteFilters())

const snapshotFilters = () => ({
  pageNum: searchParams.pageNum,
  pageSize: searchParams.pageSize,
  message: searchParams.message || undefined,
  messageType: searchParams.messageType || undefined,
  appId: searchParams.appId || undefined,
  userId: searchParams.userId || undefined,
  startDate: searchParams.startDate || undefined,
  endDate: searchParams.endDate || undefined,
})

let lastAppliedFilterKey = JSON.stringify(snapshotFilters())

const dateRange = computed<[string, string] | null | undefined>({
  get: () =>
    searchParams.startDate && searchParams.endDate
      ? ([searchParams.startDate, searchParams.endDate] as [string, string])
      : undefined,
  set: (value: [string, string] | null | undefined) => {
    searchParams.startDate = value?.[0] || undefined
    searchParams.endDate = value?.[1] || undefined
  },
})

const drawerHistoryId = computed(() => readQueryId(route.query.historyId))

const hasAppId = computed(() => /^[1-9]\d*$/.test(String(searchParams.appId ?? '').trim()))

const messageSearchBlocked = computed(
  () => Boolean((searchParams.message || '').trim()) && !hasAppId.value && !searchParams.startDate,
)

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
  if (searchParams.startDate) query.startDate = searchParams.startDate
  if (searchParams.endDate) query.endDate = searchParams.endDate
  if (drawerHistoryId.value) query.historyId = String(drawerHistoryId.value)
  return query
}

const syncRouteQuery = () => {
  lastAppliedFilterKey = JSON.stringify(snapshotFilters())
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listAllChatHistoryByPageForAdmin({
      pageNum: searchParams.pageNum,
      pageSize: searchParams.pageSize,
      message: searchParams.message || undefined,
      messageType: searchParams.messageType || undefined,
      appId: searchParams.appId as unknown as number,
      userId: searchParams.userId as unknown as number,
      startTime: searchParams.startDate ? `${searchParams.startDate}T00:00:00` : undefined,
      endTime: searchParams.endDate ? `${searchParams.endDate}T23:59:59` : undefined,
    })
    if (res.data.code === 0 && res.data.data) {
      data.value = res.data.data.records ?? []
      total.value = Number(res.data.data.totalRow) || 0
    } else {
      message.error('获取数据失败：' + res.data.message)
    }
  } catch (error) {
    console.error('获取数据失败：', error)
    message.error('获取数据失败')
  } finally {
    loading.value = false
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
    pageSizeOptions: ['10', '20', '50'],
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
    if (!/^[1-9]\d*$/.test(raw)) {
      message.warning(key === 'appId' ? '应用 ID 需为正整数' : '用户 ID 需为正整数')
      return
    }
    searchParams[key] = raw
  }
  if (messageSearchBlocked.value) {
    message.warning('搜索消息内容需先指定应用或时间范围')
    return
  }
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/admin/chatManage') return
    const next = readRouteFilters()
    const key = JSON.stringify(next)
    if (key === lastAppliedFilterKey) return
    lastAppliedFilterKey = key
    Object.assign(searchParams, next)
    fetchData()
  },
)

const previewText = (record: API.ChatHistoryAdminVO) => {
  return record.messagePreview || '—'
}

// ---------- 消息全文抽屉 ----------

const detail = ref<API.ChatHistoryVO>()
const detailLoading = ref(false)
let detailToken = 0

const detailReasoning = computed(() =>
  (detail.value?.segments ?? [])
    .filter((segment) => segment.kind === 'thinking')
    .map((segment) => segment.text ?? '')
    .join(''),
)

const updateDrawerQuery = (historyId?: string) => {
  const next: Record<string, string> = {}
  Object.entries({ ...route.query, historyId: historyId || undefined }).forEach(
    ([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        next[key] = String(value)
      }
    },
  )
  return router.replace({ path: '/admin/chatManage', query: next }).catch(() => undefined)
}

const openDetail = (record: API.ChatHistoryAdminVO) => {
  if (!record.id) return
  void updateDrawerQuery(String(record.id))
}

const closeDrawer = () => {
  void updateDrawerQuery(undefined)
}

const fetchDetail = async (historyId: string) => {
  const token = ++detailToken
  detailLoading.value = true
  detail.value = undefined
  try {
    const res = await getChatHistoryById({ id: historyId as unknown as number })
    if (token !== detailToken) return
    if (res.data.code === 0 && res.data.data) {
      detail.value = res.data.data
    } else {
      message.error('加载消息详情失败：' + res.data.message)
    }
  } catch (error) {
    if (token !== detailToken) return
    console.error('加载消息详情失败：', error)
    message.error('加载消息详情失败')
  } finally {
    if (token === detailToken) detailLoading.value = false
  }
}

watch(
  drawerHistoryId,
  (historyId) => {
    if (historyId) {
      void fetchDetail(historyId)
      return
    }
    detailToken += 1
    detail.value = undefined
    detailLoading.value = false
  },
  { immediate: true },
)

const goEventManage = (appId?: string | number) => {
  if (!appId) return
  void router.push({ path: '/admin/eventManage', query: { appId: String(appId) } })
}

const viewAppChat = (appId?: string | number) => {
  if (appId) {
    void router.push(`/app/chat/${appId}`)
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
          按应用、用户、类型与时间范围检索生成对话，查看消息预览并进入全文详情。
        </p>
      </div>
      <span class="admin-page-mark">Table / Messages</span>
    </header>

    <SketchCard flush class="admin-table-card">
      <div class="admin-toolbar">
        <a-form layout="inline" :model="searchParams" class="admin-filter-form" @finish="doSearch">
          <a-form-item label="消息关键词">
            <SketchInput
              v-model:value="searchParams.message"
              class="admin-filter-control"
              placeholder="需配合应用或时间范围"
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
          <a-form-item label="时间范围">
            <a-range-picker
              v-model:value="dateRange"
              value-format="YYYY-MM-DD"
              format="YYYY-MM-DD"
              :placeholder="['开始日期', '结束日期']"
              :presets="DATE_RANGE_PRESETS"
              class="date-range-picker"
              aria-label="消息时间范围"
            />
          </a-form-item>
          <a-form-item class="admin-filter-actions">
            <SketchButton variant="primary" html-type="submit" :disabled="messageSearchBlocked">
              搜索
              <template #icon>
                <Search />
              </template>
            </SketchButton>
          </a-form-item>
        </a-form>
        <p v-if="messageSearchBlocked" class="search-guard-hint">
          仅输入关键词时无法搜索，请先指定应用 ID 或起始时间。
        </p>
      </div>

      <a-table
        :columns="columns"
        :data-source="data"
        :pagination="pagination"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 1280 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'createTime'">
            {{ formatTime(record.createTime) }}
          </template>
          <template v-else-if="column.dataIndex === 'appId'">
            <div class="entity-cell">
              <span class="entity-cell__name">{{ record.appName || '未命名应用' }}</span>
              <code class="entity-cell__id" :title="String(record.appId)">{{ shortId(record.appId) }}</code>
            </div>
          </template>
          <template v-else-if="column.dataIndex === 'userId'">
            <div class="entity-cell">
              <span class="entity-cell__name">{{ record.userName || '未知用户' }}</span>
              <code class="entity-cell__id" :title="String(record.userId)">{{ shortId(record.userId) }}</code>
            </div>
          </template>
          <template v-else-if="column.dataIndex === 'messageType'">
            <SketchTag :variant="record.messageType === 'user' ? 'outline' : 'dashed'" size="small">
              {{ record.messageType === 'user' ? '用户消息' : 'AI消息' }}
            </SketchTag>
          </template>
          <template v-else-if="column.dataIndex === 'messagePreview'">
            <div class="preview-cell" :title="record.messagePreview">
              {{ previewText(record) }}
            </div>
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
              <SketchButton size="small" @click="openDetail(record)">
                详情
              </SketchButton>
              <SketchButton size="small" @click="goEventManage(record.appId)">
                事件页
              </SketchButton>
            </div>
          </template>
        </template>
        <template #emptyText>
          <SketchEmptyState
            compact
            title="没有匹配的对话"
            description="调整关键词、归属或时间条件后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>列表仅返回 200 字符以内的消息预览，全文请在详情抽屉查看。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>

    <a-drawer
      :open="Boolean(drawerHistoryId)"
      placement="right"
      width="min(720px, 100vw)"
      :body-style="{ padding: '16px 20px 24px' }"
      @close="closeDrawer"
    >
      <template #title>
        <div class="drawer-title">
          <span>消息详情</span>
          <span v-if="detail" class="drawer-title__meta">
            {{ detail.messageType === 'user' ? '用户消息' : 'AI消息' }}
          </span>
        </div>
      </template>

      <div v-if="detailLoading" class="drawer-loading cl-loading-inline">
        <SketchSpinner :size="13" label="正在加载消息详情" />
        加载详情中…
      </div>
      <SketchEmptyState
        v-else-if="!detail"
        compact
        title="未找到消息"
        description="该消息可能已被删除，请重新选择。"
      />
      <template v-else>
        <dl class="drawer-meta">
          <div>
            <dt>消息 ID</dt>
            <dd><code>{{ detail.id }}</code></dd>
          </div>
          <div>
            <dt>类型</dt>
            <dd>{{ detail.messageType === 'user' ? '用户消息' : 'AI消息' }}</dd>
          </div>
          <div>
            <dt>应用 ID</dt>
            <dd><code>{{ detail.appId }}</code></dd>
          </div>
          <div>
            <dt>用户 ID</dt>
            <dd><code>{{ detail.userId }}</code></dd>
          </div>
          <div>
            <dt>时间</dt>
            <dd>{{ formatTime(detail.createTime) }}</dd>
          </div>
        </dl>

        <section class="detail-block">
          <span>消息全文</span>
          <pre class="message-full">{{ detail.message }}</pre>
        </section>

        <details v-if="detailReasoning" class="reasoning-fold">
          <summary>深度思考（{{ detailReasoning.length }} 字）</summary>
          <pre>{{ detailReasoning }}</pre>
        </details>

        <div class="drawer-actions">
          <SketchButton variant="primary" size="small" @click="goEventManage(detail.appId)">
            查看事件
          </SketchButton>
          <SketchButton size="small" @click="viewAppChat(detail.appId)">
            打开应用对话
          </SketchButton>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<style scoped>
.admin-table-card :deep(.ant-table-tbody > tr > td) {
  vertical-align: top;
}

.entity-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.entity-cell__name {
  color: var(--cl-ink);
  font-weight: 600;
}

.entity-cell__id {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.preview-cell {
  display: -webkit-box;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow-wrap: anywhere;
}

.date-range-picker {
  width: 260px !important;
}

.search-guard-hint {
  margin: 10px 0 0;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.drawer-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.drawer-title__meta {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.drawer-loading {
  padding: 14px 2px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.drawer-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  margin: 0 0 14px;
  font-size: 12px;
}

.drawer-meta > div {
  display: flex;
  min-width: 0;
  gap: 8px;
}

.drawer-meta dt {
  flex: none;
  color: var(--cl-muted-strong);
}

.drawer-meta dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.drawer-meta code {
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.detail-block {
  margin-bottom: 12px;
}

.detail-block > span {
  display: block;
  margin-bottom: 4px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.message-full {
  max-height: 50vh;
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  font-family: var(--cl-font-sans);
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.reasoning-fold {
  margin-bottom: 14px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-subtle);
}

.reasoning-fold summary {
  padding: 10px 12px;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.reasoning-fold pre {
  max-height: 40vh;
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  border-top: 1px dashed var(--cl-border);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.drawer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 4px;
}

@media (max-width: 900px) {
  .date-range-picker {
    width: 100% !important;
  }
}

@media (max-width: 768px) {
  .drawer-meta {
    grid-template-columns: 1fr;
  }
}
</style>
