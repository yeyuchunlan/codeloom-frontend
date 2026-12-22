<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowLeft, ChevronRight, Copy, RefreshCw, Search } from 'lucide-vue-next'
import {
  getEventById,
  listAppSummaryByPage,
  listTurnEvents,
  listTurnSummaryByPage,
} from '@/api/chatEventLogController'
import { formatTime } from '@/utils/time'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { shortId } from '@/utils/id'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

const route = useRoute()
const router = useRouter()

const appIdQuery = computed(() => (route.query.appId ? String(route.query.appId) : ''))
const turnIdQuery = computed(() => (route.query.turnId ? String(route.query.turnId) : ''))
const eventIdQuery = computed(() => (route.query.eventId ? String(route.query.eventId) : ''))

const appQuery = reactive({ keyword: '', pageNum: 1, pageSize: 10 })
const apps = ref<API.ChatEventAppSummaryVO[]>([])
const appTotal = ref(0)
const appLoading = ref(false)

const turnPage = reactive({ pageNum: 1, pageSize: 8 })
const turns = ref<API.ChatTurnSummaryVO[]>([])
const turnTotal = ref(0)
const turnLoading = ref(false)

const events = ref<API.ChatEventSummaryVO[]>([])
const eventLoading = ref(false)

const eventDetail = ref<API.ChatEventLog>()
const eventDetailLoading = ref(false)

const selectedApp = computed(() =>
  apps.value.find((item) => String(item.appId) === appIdQuery.value),
)
const selectedTurn = computed(() =>
  turns.value.find((item) => item.turnId === turnIdQuery.value),
)

const appPagination = computed(() => ({
  current: appQuery.pageNum,
  pageSize: appQuery.pageSize,
  total: appTotal.value,
  showSizeChanger: true,
  showTotal: (total: number) => `共 ${total} 个应用`,
}))

const EVENT_LABELS: Record<string, string> = {
  USER_MESSAGE: '用户消息',
  ASSISTANT_TOOL_ROUND: 'AI 工具调用',
  TOOL_RESULT: '工具结果',
  ASSISTANT_FINAL: 'AI 回复',
  ERROR: '失败',
  CONTEXT_SUMMARY: '上下文摘要',
}

const EVENT_VARIANTS: Record<string, 'outline' | 'solid' | 'dashed' | 'muted'> = {
  USER_MESSAGE: 'outline',
  ASSISTANT_TOOL_ROUND: 'solid',
  TOOL_RESULT: 'dashed',
  ASSISTANT_FINAL: 'solid',
  ERROR: 'solid',
  CONTEXT_SUMMARY: 'outline',
}

const STATUS_LABELS: Record<string, string> = {
  completed: '完成',
  stopped: '已停止',
  failed: '失败',
  summary: '摘要',
}

const statusVariant = (status?: string) => {
  if (status === 'failed') return 'solid'
  if (status === 'stopped') return 'muted'
  if (status === 'summary') return 'outline'
  return 'dashed'
}

const eventLabel = (type?: string) => EVENT_LABELS[type || ''] || type || '事件'
const eventVariant = (type?: string) => EVENT_VARIANTS[type || ''] || 'outline'

const eventGroups = computed(() => {
  // 按 seq 顺序切段：用户消息 / 每轮工具 / 最终回复，避免 round=0 的最终回复被排到工具轮之前
  const groups: { key: string; label: string; events: API.ChatEventSummaryVO[] }[] = []
  for (const event of events.value) {
    let key: string
    let label: string
    if (event.eventType === 'USER_MESSAGE') {
      key = 'user'
      label = '对话'
    } else if (event.eventType === 'CONTEXT_SUMMARY') {
      key = 'summary'
      label = '上下文摘要'
    } else if (event.eventType === 'ASSISTANT_FINAL' || event.eventType === 'ERROR') {
      key = 'final'
      label = event.eventType === 'ERROR' ? '失败' : '最终回复'
    } else {
      const round = event.round ?? 0
      key = `round-${round}`
      label = `第 ${round} 轮工具`
    }
    const last = groups[groups.length - 1]
    if (!last || last.key !== key) {
      groups.push({ key, label, events: [] })
    }
    groups[groups.length - 1].events.push(event)
  }
  return groups
})

const updateQuery = (
  patch: Record<string, string | undefined>,
  options?: { push?: boolean },
) => {
  const next: Record<string, string> = {}
  Object.entries({ ...route.query, ...patch }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      next[key] = String(value)
    }
  })
  const navigate = options?.push ? router.push : router.replace
  return navigate({ path: '/admin/eventManage', query: next }).catch(() => undefined)
}

// 事件抽屉通过 push 打开时，关闭走 back 让浏览器返回键与关闭按钮行为一致
let openedEventViaPush = false

// 应用列表与工作区是同一路由的两种视图，切换时仍回到顶部
const resetScrollTop = () => {
  nextTick(() => {
    document.body.scrollTop = 0
    document.documentElement.scrollTop = 0
  })
}

let appsToken = 0
let turnsToken = 0
let eventsToken = 0
let eventDetailToken = 0

const fetchApps = async () => {
  const token = ++appsToken
  appLoading.value = true
  try {
    const res = await listAppSummaryByPage({ ...appQuery })
    if (token !== appsToken) return
    if (res.data.code === 0 && res.data.data) {
      apps.value = res.data.data.records ?? []
      appTotal.value = Number(res.data.data.totalRow) || 0
    } else {
      message.error('加载应用事件失败：' + res.data.message)
    }
  } catch (error) {
    if (token !== appsToken) return
    console.error('加载应用事件失败：', error)
    message.error('加载应用事件失败')
  } finally {
    if (token === appsToken) appLoading.value = false
  }
}

const fetchTurns = async (appId: string) => {
  if (!appId) return
  const token = ++turnsToken
  turnLoading.value = true
  try {
    const res = await listTurnSummaryByPage({
      appId: appId as unknown as number,
      pageNum: turnPage.pageNum,
      pageSize: turnPage.pageSize,
    })
    if (token !== turnsToken) return
    if (res.data.code === 0 && res.data.data) {
      turns.value = res.data.data.records ?? []
      turnTotal.value = Number(res.data.data.totalRow) || 0
    } else {
      message.error('加载轮次失败：' + res.data.message)
    }
  } catch (error) {
    if (token !== turnsToken) return
    console.error('加载轮次失败：', error)
    message.error('加载轮次失败')
  } finally {
    if (token === turnsToken) turnLoading.value = false
  }
}

const fetchEvents = async (appId: string, turnId: string) => {
  if (!appId || !turnId) return
  const token = ++eventsToken
  eventLoading.value = true
  try {
    const res = await listTurnEvents({
      appId: appId as unknown as number,
      turnId,
    })
    if (token !== eventsToken) return
    if (res.data.code === 0) {
      events.value = res.data.data ?? []
    } else {
      message.error('加载事件失败：' + res.data.message)
    }
  } catch (error) {
    if (token !== eventsToken) return
    console.error('加载事件失败：', error)
    message.error('加载事件失败')
  } finally {
    if (token === eventsToken) eventLoading.value = false
  }
}

const fetchEventDetail = async (eventId: string) => {
  const token = ++eventDetailToken
  eventDetailLoading.value = true
  try {
    const res = await getEventById({ id: eventId as unknown as number })
    if (token !== eventDetailToken) return
    if (res.data.code === 0) {
      eventDetail.value = res.data.data
    } else {
      message.error('加载事件详情失败：' + res.data.message)
    }
  } catch (error) {
    if (token !== eventDetailToken) return
    console.error('加载事件详情失败：', error)
    message.error('加载事件详情失败')
  } finally {
    if (token === eventDetailToken) eventDetailLoading.value = false
  }
}

const doAppSearch = () => {
  appQuery.pageNum = 1
  fetchApps()
}

const onAppTableChange = (page: { current: number; pageSize: number }) => {
  appQuery.pageNum = page.current
  appQuery.pageSize = page.pageSize
  fetchApps()
}

const onTurnPageChange = (page: number) => {
  turnPage.pageNum = page
  if (appIdQuery.value) {
    fetchTurns(appIdQuery.value)
  }
}

const openApp = (appId?: string | number) => {
  if (!appId) return
  void updateQuery({ appId: String(appId), turnId: undefined, eventId: undefined }).then(
    resetScrollTop,
  )
}

const selectTurn = (turnId?: string) => {
  if (!turnId) return
  updateQuery({ turnId, eventId: undefined })
}

const openEvent = (event: API.ChatEventSummaryVO) => {
  if (!event.id) return
  if (eventIdQuery.value === String(event.id)) return
  openedEventViaPush = true
  void updateQuery({ eventId: String(event.id) }, { push: true })
}

const closeEvent = () => {
  if (openedEventViaPush) {
    openedEventViaPush = false
    router.back()
    return
  }
  updateQuery({ eventId: undefined })
}

const backToApps = () => {
  void updateQuery({ appId: undefined, turnId: undefined, eventId: undefined }).then(resetScrollTop)
}

const copyTurnId = async (turnId?: string) => {
  if (!turnId) return
  try {
    await navigator.clipboard.writeText(turnId)
    message.success('已复制 turnId')
  } catch (error) {
    console.error('复制失败：', error)
    message.error('复制失败')
  }
}

watch(
  appIdQuery,
  (appId) => {
    turnsToken += 1
    turnLoading.value = false
    turnPage.pageNum = 1
    turns.value = []
    turnTotal.value = 0
    if (appId) {
      fetchTurns(appId)
    }
  },
  { immediate: true },
)

watch(
  turnIdQuery,
  (turnId) => {
    eventsToken += 1
    eventLoading.value = false
    events.value = []
    if (turnId && appIdQuery.value) {
      fetchEvents(appIdQuery.value, turnId)
    }
  },
  { immediate: true },
)

watch(
  eventIdQuery,
  (eventId) => {
    eventDetailToken += 1
    eventDetailLoading.value = false
    eventDetail.value = undefined
    if (eventId) {
      fetchEventDetail(eventId)
    } else {
      openedEventViaPush = false
    }
  },
  { immediate: true },
)

onMounted(() => {
  if (appIdQuery.value) {
    appQuery.keyword = appIdQuery.value
  }
  fetchApps()
})
</script>

<template>
  <div id="eventManagePage" class="admin-page">
    <header class="admin-page-header">
      <div>
        <span class="admin-page-kicker">Admin index / 04</span>
        <h1 class="admin-page-title">生成事件</h1>
        <p class="admin-page-description">
          按应用、轮次、事件逐层查看 AI 生成过程与工具调用轨迹。
        </p>
      </div>
      <span class="admin-page-mark">Trace / Events</span>
    </header>

    <nav class="event-breadcrumb" aria-label="事件层级">
      <button type="button" class="event-breadcrumb__link" @click="backToApps">全部应用</button>
      <template v-if="appIdQuery">
        <ChevronRight class="event-breadcrumb__sep" aria-hidden="true" />
        <button
          type="button"
          class="event-breadcrumb__link"
          :class="{ 'event-breadcrumb__link--current': !turnIdQuery }"
          @click="openApp(appIdQuery)"
        >
          {{ selectedApp?.appName || `应用 ${shortId(appIdQuery)}` }}
        </button>
      </template>
      <template v-if="turnIdQuery">
        <ChevronRight class="event-breadcrumb__sep" aria-hidden="true" />
        <span class="event-breadcrumb__current">轮次 {{ shortId(turnIdQuery) }}</span>
      </template>
    </nav>

    <SketchCard v-if="!appIdQuery" flush class="admin-table-card">
      <div class="admin-toolbar">
        <a-form layout="inline" class="admin-filter-form" @submit.prevent="doAppSearch">
          <a-form-item label="应用">
            <SketchInput
              v-model:value="appQuery.keyword"
              class="admin-filter-control"
              placeholder="应用 ID 或名称"
              aria-label="按应用 ID 或名称搜索"
            />
          </a-form-item>
          <a-form-item class="admin-filter-actions">
            <SketchButton variant="primary" html-type="submit">
              搜索
              <template #icon>
                <Search />
              </template>
            </SketchButton>
            <SketchButton variant="secondary" :loading="appLoading" @click="fetchApps">
              刷新
              <template #icon>
                <RefreshCw />
              </template>
            </SketchButton>
          </a-form-item>
        </a-form>
      </div>

      <a-table
        :data-source="apps"
        :loading="appLoading"
        :pagination="appPagination"
        row-key="appId"
        :scroll="{ x: 960 }"
        @change="onAppTableChange"
      >
        <template #headerCell="{ column }">
          {{ column.title }}
        </template>
        <a-table-column title="应用" data-index="appName">
          <template #default="{ record }">
            <div class="event-app-cell">
              <span class="event-app-cell__name">{{ record.appName || '未命名应用' }}</span>
              <code class="event-app-cell__id" :title="record.appId">{{ shortId(record.appId) }}</code>
            </div>
          </template>
        </a-table-column>
        <a-table-column title="类型" data-index="codeGenType">
          <template #default="{ record }">
            <SketchTag variant="dashed" size="small">{{ formatCodeGenType(record.codeGenType) }}</SketchTag>
          </template>
        </a-table-column>
        <a-table-column title="轮次" data-index="turnCount" width="90" />
        <a-table-column title="事件" data-index="eventCount" width="90" />
        <a-table-column title="失败" data-index="errorCount" width="90">
          <template #default="{ record }">
            <span :class="{ 'event-error-count': Number(record.errorCount) > 0 }">
              {{ record.errorCount ?? 0 }}
            </span>
          </template>
        </a-table-column>
        <a-table-column title="最近生成" data-index="lastEventTime" width="170">
          <template #default="{ record }">{{ formatTime(record.lastEventTime) }}</template>
        </a-table-column>
        <a-table-column title="操作" key="action" width="120">
          <template #default="{ record }">
            <SketchButton size="small" @click="openApp(record.appId)">查看轮次</SketchButton>
          </template>
        </a-table-column>
        <template #emptyText>
          <SketchEmptyState
            compact
            title="还没有生成事件"
            description="生成过内容的应用会出现在这里。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>只展示保留期内的事件，较早记录会被自动清理。</span>
        <span>{{ appTotal }} apps</span>
      </div>
    </SketchCard>

    <section v-else class="event-workspace">
      <header class="event-app-head">
        <button type="button" class="event-back" @click="backToApps">
          <ArrowLeft aria-hidden="true" />
          返回应用列表
        </button>
        <div class="event-app-head__main">
          <strong>{{ selectedApp?.appName || `应用 ${shortId(appIdQuery)}` }}</strong>
          <code>{{ appIdQuery }}</code>
        </div>
        <div class="event-app-head__stats">
          <span>{{ selectedApp?.turnCount ?? turnTotal }} 轮</span>
          <span>{{ selectedApp?.eventCount ?? 0 }} 事件</span>
          <span>失败 {{ selectedApp?.errorCount ?? 0 }}</span>
        </div>
      </header>

      <div class="event-workspace__grid">
        <aside class="event-turns" aria-label="轮次列表">
          <header class="event-panel-head">
            <span>轮次</span>
            <span class="event-panel-head__meta">{{ turnTotal }} total</span>
          </header>
          <div v-if="turnLoading" class="event-panel-empty">加载中…</div>
          <div v-else-if="turns.length === 0" class="event-panel-empty">暂无轮次记录</div>
          <div v-else class="event-turn-list cl-scroll">
            <button
              v-for="turn in turns"
              :key="turn.turnId"
              type="button"
              class="event-turn-card"
              :class="{ 'event-turn-card--active': turn.turnId === turnIdQuery }"
              @click="selectTurn(turn.turnId)"
            >
              <div class="event-turn-card__top">
                <SketchTag :variant="statusVariant(turn.status)" size="small">
                  {{ STATUS_LABELS[turn.status || ''] || turn.status }}
                </SketchTag>
                <span class="event-turn-card__time">{{ formatTime(turn.startTime) }}</span>
              </div>
              <p class="event-turn-card__preview">
                {{ turn.userPreview || '（无用户消息）' }}
              </p>
              <div class="event-turn-card__meta">
                <span>{{ turn.toolRounds ?? 0 }} 轮工具</span>
                <span>{{ turn.toolCount ?? 0 }} 次工具</span>
                <span>{{ turn.eventCount ?? 0 }} 事件</span>
              </div>
            </button>
          </div>
          <div v-if="turnTotal > turnPage.pageSize" class="event-turn-pager">
            <a-pagination
              size="small"
              :current="turnPage.pageNum"
              :page-size="turnPage.pageSize"
              :total="turnTotal"
              :show-size-changer="false"
              @change="onTurnPageChange"
            />
          </div>
        </aside>

        <section class="event-detail-pane" aria-label="轮次事件">
          <SketchEmptyState
            v-if="!turnIdQuery"
            title="选择一个轮次"
            description="左侧每一轮对应一次用户消息触发的完整生成过程。"
          />
          <template v-else>
            <header class="event-panel-head event-panel-head--detail">
              <div class="event-panel-head__title">
                <span>事件时间线</span>
                <code>{{ turnIdQuery }}</code>
                <button
                  type="button"
                  class="event-copy"
                  title="复制 turnId"
                  @click="copyTurnId(turnIdQuery)"
                >
                  <Copy aria-hidden="true" />
                </button>
              </div>
              <div class="event-panel-head__meta">
                <template v-if="selectedTurn">
                  <SketchTag :variant="statusVariant(selectedTurn.status)" size="small">
                    {{ STATUS_LABELS[selectedTurn.status || ''] || selectedTurn.status }}
                  </SketchTag>
                  <span>{{ formatTime(selectedTurn.startTime) }}</span>
                </template>
              </div>
            </header>

            <div v-if="eventLoading" class="event-panel-empty">加载事件中…</div>
            <div v-else-if="events.length === 0" class="event-panel-empty">本轮暂无事件</div>
            <div v-else class="event-timeline cl-scroll">
              <section v-for="group in eventGroups" :key="group.key" class="event-round">
                <header class="event-round__head">
                  <span class="event-round__index">{{ group.label }}</span>
                  <span class="event-round__count">{{ group.events.length }} 事件</span>
                </header>
                <button
                  v-for="event in group.events"
                  :key="event.id"
                  type="button"
                  class="event-item"
                  :class="{
                    'event-item--active': String(event.id) === eventIdQuery,
                    'event-item--ERROR': event.eventType === 'ERROR',
                  }"
                  @click="openEvent(event)"
                >
                  <div class="event-item__top">
                    <SketchTag :variant="eventVariant(event.eventType)" size="small">
                      {{ eventLabel(event.eventType) }}
                    </SketchTag>
                    <code v-if="event.toolName" class="event-item__tool">{{ event.toolName }}</code>
                    <span class="event-item__seq">#{{ event.seq }}</span>
                    <span class="event-item__time">{{ formatTime(event.createTime) }}</span>
                  </div>
                  <p v-if="event.contentPreview" class="event-item__preview">
                    {{ event.contentPreview }}
                  </p>
                  <p
                    v-else-if="event.eventType === 'TOOL_RESULT'"
                    class="event-item__preview event-item__preview--muted"
                  >
                    工具结果 · {{ event.toolResultLength ?? 0 }} 字，点击查看完整内容
                  </p>
                  <p
                    v-else-if="event.reasoningLength"
                    class="event-item__preview event-item__preview--muted"
                  >
                    思考内容 · {{ event.reasoningLength }} 字
                  </p>
                </button>
              </section>
            </div>
          </template>
        </section>
      </div>
    </section>

    <a-drawer
      :open="Boolean(eventIdQuery)"
      placement="right"
      width="min(720px, 100vw)"
      :body-style="{ padding: '16px 20px 24px' }"
      @close="closeEvent"
    >
      <template #title>
        <div class="event-drawer-title">
          <span>事件详情</span>
          <code v-if="eventDetail" class="event-drawer-title__meta">
            {{ eventLabel(eventDetail.eventType) }} · #{{ eventDetail.seq }}
          </code>
        </div>
      </template>

      <div v-if="eventDetailLoading" class="event-panel-empty">加载详情中…</div>
      <template v-else-if="eventDetail">
        <dl class="event-detail-meta">
          <div>
            <dt>turnId</dt>
            <dd><code>{{ eventDetail.turnId }}</code></dd>
          </div>
          <div>
            <dt>seq / round</dt>
            <dd>{{ eventDetail.seq }} / {{ eventDetail.round }}</dd>
          </div>
          <div>
            <dt>类型</dt>
            <dd>{{ eventLabel(eventDetail.eventType) }}（{{ eventDetail.eventType }}）</dd>
          </div>
          <div>
            <dt>角色</dt>
            <dd>{{ eventDetail.role }}</dd>
          </div>
          <div v-if="eventDetail.toolName">
            <dt>工具</dt>
            <dd>{{ eventDetail.toolName }}</dd>
          </div>
          <div v-if="eventDetail.toolCallId">
            <dt>toolCallId</dt>
            <dd><code>{{ eventDetail.toolCallId }}</code></dd>
          </div>
          <div>
            <dt>时间</dt>
            <dd>{{ formatTime(eventDetail.createTime) }}</dd>
          </div>
        </dl>

        <div v-if="eventDetail.content" class="event-detail-block">
          <span>content</span>
          <pre>{{ eventDetail.content }}</pre>
        </div>
        <div v-if="eventDetail.reasoningContent" class="event-detail-block">
          <span>reasoningContent</span>
          <pre>{{ eventDetail.reasoningContent }}</pre>
        </div>
        <div v-if="eventDetail.toolCalls" class="event-detail-block">
          <span>toolCalls</span>
          <pre>{{ eventDetail.toolCalls }}</pre>
        </div>
        <div v-if="eventDetail.toolResult" class="event-detail-block">
          <span>toolResult</span>
          <pre>{{ eventDetail.toolResult }}</pre>
        </div>
      </template>
      <SketchEmptyState v-else compact title="未找到事件" description="请重新选择一条事件。" />
    </a-drawer>
  </div>
</template>

<style scoped>
#eventManagePage {
  padding-bottom: 40px;
}

.event-breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 16px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.event-breadcrumb__link {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  cursor: pointer;
}

.event-breadcrumb__link:hover {
  color: var(--cl-ink);
}

.event-breadcrumb__link--current,
.event-breadcrumb__current {
  color: var(--cl-ink);
  font-weight: 600;
}

.event-breadcrumb__sep {
  width: 12px;
  height: 12px;
}

.event-app-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.event-app-cell__name {
  color: var(--cl-ink);
  font-weight: 600;
}

.event-app-cell__id {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-error-count {
  color: var(--cl-muted-strong);
}

.event-error-count.event-error-count {
  color: var(--cl-ink);
  font-weight: 700;
}

.event-workspace {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.event-app-head {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 16px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
}

.event-back {
  display: inline-flex;
  min-height: 36px;
  align-items: center;
  gap: 4px;
  padding: 4px 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  cursor: pointer;
}

.event-back:hover {
  color: var(--cl-ink);
}

.event-back svg {
  width: 14px;
  height: 14px;
}

.event-app-head__main {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}

.event-app-head__main strong {
  overflow: hidden;
  font-size: 14px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.event-app-head__main code {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-app-head__stats {
  display: flex;
  flex: none;
  gap: 14px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.event-workspace__grid {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  align-items: stretch;
  gap: 12px;
  min-height: 540px;
}

.event-turns,
.event-detail-pane {
  display: flex;
  min-width: 0;
  min-height: 0;
  max-height: 68vh;
  flex-direction: column;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
}

.event-panel-head {
  display: flex;
  min-height: 44px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px dashed var(--cl-border);
  font-size: 12px;
  font-weight: 700;
}

.event-panel-head__meta {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  font-weight: 400;
}

.event-panel-head--detail {
  justify-content: space-between;
}

.event-panel-head__title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.event-panel-head__title code {
  overflow: hidden;
  max-width: 320px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.event-copy {
  display: inline-flex;
  min-width: 32px;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  padding: 2px;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  cursor: pointer;
}

.event-copy:hover {
  color: var(--cl-ink);
}

.event-copy svg {
  width: 12px;
  height: 12px;
}

.event-panel-empty {
  padding: 18px 14px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.event-turn-list {
  min-height: 0;
  flex: 1;
  padding: 8px;
  overflow-y: auto;
}

.event-turn-card {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 6px;
  padding: 10px;
  border: 1px solid transparent;
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease);
}

.event-turn-card:hover {
  border-color: var(--cl-border);
  background: var(--cl-subtle);
}

.event-turn-card--active {
  border-color: var(--cl-ink);
  background: var(--cl-surface);
}

.event-turn-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.event-turn-card__time {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-turn-card__preview {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}

.event-turn-card__meta {
  display: flex;
  gap: 10px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.event-turn-pager {
  display: flex;
  flex: none;
  justify-content: center;
  padding: 8px 0;
  border-top: 1px dashed var(--cl-border);
}

.event-timeline {
  min-height: 0;
  flex: 1;
  padding: 12px 14px 20px;
  overflow-y: auto;
}

.event-round {
  margin-bottom: 16px;
}

.event-round__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.event-round__count {
  font-weight: 400;
}

.event-item {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 5px;
  margin-bottom: 6px;
  padding: 9px 11px;
  border: 1px solid var(--cl-border);
  border-left: 2px solid var(--cl-border-strong);
  border-radius: var(--cl-radius-xs);
  background: var(--cl-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease);
}

.event-item:hover,
.event-item--active {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.event-item--ERROR {
  border-left-color: var(--cl-ink);
}

.event-item__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.event-item__tool {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-item__seq {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-item__time {
  margin-left: auto;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-item__preview {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow-wrap: anywhere;
}

.event-item__preview--muted {
  color: var(--cl-muted-strong);
}

.event-drawer-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.event-drawer-title__meta {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.event-detail-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  margin: 0 0 12px;
  font-size: 12px;
}

.event-detail-meta > div {
  display: flex;
  min-width: 0;
  gap: 8px;
}

.event-detail-meta dt {
  flex: none;
  color: var(--cl-muted-strong);
}

.event-detail-meta dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.event-detail-block {
  margin-top: 10px;
}

.event-detail-block > span {
  display: block;
  margin-bottom: 3px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.event-detail-block pre {
  max-height: 300px;
  margin: 0;
  padding: 9px;
  overflow: auto;
  border: 1px solid var(--cl-border);
  background: var(--cl-surface);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  line-height: 1.6;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (max-width: 1180px) {
  .event-workspace__grid {
    grid-template-columns: 1fr;
  }

  .event-turns {
    max-height: none;
  }

  .event-turn-list {
    max-height: 320px;
  }
}

@media (max-width: 768px) {
  .event-breadcrumb__link,
  .event-back {
    min-height: 44px;
  }

  .event-copy {
    min-width: 44px;
    min-height: 44px;
  }
}
</style>
