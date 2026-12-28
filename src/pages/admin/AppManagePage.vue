<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { Search } from 'lucide-vue-next'
import { listAppVoByPageByAdmin, deleteAppByAdmin, updateAppByAdmin } from '@/api/appController'
import { listTurnSummaryByPage } from '@/api/chatEventLogController'
import { CODE_GEN_TYPE_OPTIONS, formatCodeGenType } from '@/utils/codeGenTypes'
import { FEATURED_PRIORITY, isFeaturedPriority } from '@/utils/appPriority'
import { DATE_RANGE_PRESETS, formatTime } from '@/utils/time'
import { shortId } from '@/utils/id'
import { readQueryId, readQueryInt, readQueryPageSize, readQueryString } from '@/utils/query'
import UserInfo from '@/components/UserInfo.vue'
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
    title: '封面',
    dataIndex: 'cover',
    width: 84,
  },
  {
    title: '应用',
    dataIndex: 'appName',
    width: 260,
  },
  {
    title: '部署状态',
    dataIndex: 'deployStatus',
    width: 100,
  },
  {
    title: '轮次数',
    dataIndex: 'turnCount',
    width: 90,
  },
  {
    title: '近期失败',
    dataIndex: 'errorCount',
    width: 100,
  },
  {
    title: '最近生成',
    dataIndex: 'lastGenTime',
    width: 160,
  },
  {
    title: '操作',
    key: 'action',
    width: 290,
    fixed: 'right',
  },
]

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

const data = ref<API.AppVO[]>([])
const total = ref(0)
const loading = ref(false)

const readRouteFilters = () => ({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryPageSize(route.query.pageSize, 10, 50),
  id: readQueryId(route.query.id),
  appName: readQueryString(route.query.appName) || undefined,
  userId: readQueryId(route.query.userId),
  codeGenType: readQueryString(route.query.codeGenType) || undefined,
  startDate: readQueryString(route.query.startDate) || undefined,
  endDate: readQueryString(route.query.endDate) || undefined,
})

const searchParams = reactive(readRouteFilters())

const snapshotFilters = () => ({
  pageNum: searchParams.pageNum,
  pageSize: searchParams.pageSize,
  id: searchParams.id || undefined,
  appName: searchParams.appName || undefined,
  userId: searchParams.userId || undefined,
  codeGenType: searchParams.codeGenType || undefined,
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

const drawerAppId = computed(() => readQueryId(route.query.appId))

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1)
    query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 10) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.id) query.id = String(searchParams.id)
  if (searchParams.appName) query.appName = searchParams.appName
  if (searchParams.userId) query.userId = String(searchParams.userId)
  if (searchParams.codeGenType) query.codeGenType = searchParams.codeGenType
  if (searchParams.startDate) query.startDate = searchParams.startDate
  if (searchParams.endDate) query.endDate = searchParams.endDate
  if (drawerAppId.value) query.appId = String(drawerAppId.value)
  return query
}

const syncRouteQuery = () => {
  lastAppliedFilterKey = JSON.stringify(snapshotFilters())
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listAppVoByPageByAdmin({
      pageNum: searchParams.pageNum,
      pageSize: searchParams.pageSize,
      id: searchParams.id as unknown as number,
      appName: searchParams.appName || undefined,
      userId: searchParams.userId as unknown as number,
      codeGenType: searchParams.codeGenType || undefined,
      startTime: searchParams.startDate ? `${searchParams.startDate}T00:00:00` : undefined,
      endTime: searchParams.endDate ? `${searchParams.endDate}T23:59:59` : undefined,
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
  searchParams.appName = (searchParams.appName || '').trim()
  const rawUserId = String(searchParams.userId ?? '').trim()
  if (rawUserId) {
    if (!/^[1-9]\d*$/.test(rawUserId)) {
      message.warning('创建者用户 ID 需为正整数')
      return
    }
    searchParams.userId = rawUserId
  } else {
    searchParams.userId = undefined
  }
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

const clearIdFilter = () => {
  searchParams.id = undefined
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/admin/appManage') return
    const next = readRouteFilters()
    const key = JSON.stringify(next)
    if (key === lastAppliedFilterKey) return
    lastAppliedFilterKey = key
    Object.assign(searchParams, next)
    fetchData()
  },
)

// ---------- 应用详情抽屉 ----------
const drawerApp = ref<API.AppVO>()
const drawerAppLoading = ref(false)
const drawerTurns = ref<API.ChatTurnSummaryVO[]>([])
const drawerTurnsLoading = ref(false)
let drawerToken = 0

const updateDrawerQuery = (appId?: string) => {
  const next: Record<string, string> = {}
  Object.entries({ ...route.query, appId: appId || undefined }).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      next[key] = String(value)
    }
  })
  return router.replace({ path: '/admin/appManage', query: next }).catch(() => undefined)
}

const openDetail = (record: API.AppVO) => {
  if (!record.id) return
  void updateDrawerQuery(String(record.id))
}

const closeDrawer = () => {
  void updateDrawerQuery(undefined)
}

const fetchDrawerTurns = async (appId: string, token: number) => {
  drawerTurnsLoading.value = true
  try {
    const res = await listTurnSummaryByPage({
      appId: appId as unknown as number,
      pageNum: 1,
      pageSize: 5,
    })
    if (token !== drawerToken) return
    if (res.data.code === 0 && res.data.data) {
      drawerTurns.value = res.data.data.records ?? []
    } else {
      drawerTurns.value = []
    }
  } catch (error) {
    if (token !== drawerToken) return
    console.error('加载最近轮次失败：', error)
    drawerTurns.value = []
  } finally {
    if (token === drawerToken) drawerTurnsLoading.value = false
  }
}

const loadDrawer = async (appId: string) => {
  const token = ++drawerToken
  drawerApp.value = data.value.find((item) => String(item.id) === appId)
  drawerTurns.value = []
  drawerAppLoading.value = !drawerApp.value
  if (!drawerApp.value) {
    try {
      const res = await listAppVoByPageByAdmin({
        id: appId as unknown as number,
        pageNum: 1,
        pageSize: 1,
      })
      if (token !== drawerToken) return
      if (res.data.code === 0 && res.data.data?.records?.length) {
        drawerApp.value = res.data.data.records[0]
      }
    } catch (error) {
      if (token !== drawerToken) return
      console.error('加载应用详情失败：', error)
    } finally {
      if (token === drawerToken) drawerAppLoading.value = false
    }
  }
  void fetchDrawerTurns(appId, token)
}

watch(
  drawerAppId,
  (appId) => {
    if (appId) {
      void loadDrawer(appId)
      return
    }
    drawerToken += 1
    drawerApp.value = undefined
    drawerTurns.value = []
    drawerAppLoading.value = false
    drawerTurnsLoading.value = false
  },
  { immediate: true },
)

const goEventManage = (appId?: string | number, turnId?: string) => {
  if (!appId) return
  const query: Record<string, string> = { appId: String(appId) }
  if (turnId) query.turnId = turnId
  void router.push({ path: '/admin/eventManage', query })
}

const goChatManage = (appId?: string | number) => {
  if (!appId) return
  void router.push({ path: '/admin/chatManage', query: { appId: String(appId) } })
}

const goEditApp = (appId?: string | number) => {
  if (!appId) return
  void router.push(`/app/edit/${appId}`)
}

// ---------- 行操作 ----------

const editApp = (app: API.AppVO) => {
  router.push(`/app/edit/${app.id}`)
}

const toggleFeatured = async (app: API.AppVO) => {
  if (!app.id) return

  const isFeatured = isFeaturedPriority(app.priority)
  const newPriority = isFeatured ? 0 : FEATURED_PRIORITY

  try {
    const res = await updateAppByAdmin({
      id: app.id,
      priority: newPriority,
    })

    if (res.data.code === 0) {
      message.success(isFeatured ? '已取消精选' : '已设为精选')
      fetchData()
    } else {
      message.error('操作失败：' + res.data.message)
    }
  } catch (error) {
    console.error('操作失败：', error)
    message.error('操作失败')
  }
}

const deleteApp = async (id: number | undefined) => {
  if (!id) return

  try {
    const res = await deleteAppByAdmin({ id })
    if (res.data.code === 0) {
      message.success('删除成功')
      fetchData()
    } else {
      message.error('删除失败：' + res.data.message)
    }
  } catch (error) {
    console.error('删除失败：', error)
    message.error('删除失败')
  }
}
</script>

<template>
  <div id="appManagePage" class="admin-page">
    <header class="admin-page-header">
      <div>
        <span class="admin-page-kicker">Admin index / 02</span>
        <h1 class="admin-page-title">应用管理</h1>
        <p class="admin-page-description">
          查看平台应用、生成活动与部署状态，维护精选内容和应用信息。
        </p>
      </div>
      <span class="admin-page-mark">Table / Applications</span>
    </header>

    <SketchCard flush class="admin-table-card">
      <div class="admin-toolbar">
        <div v-if="searchParams.id" class="active-filter">
          <SketchTag variant="solid" size="small">应用 ID：{{ searchParams.id }}</SketchTag>
          <button type="button" class="active-filter__clear" @click="clearIdFilter">
            清除筛选
          </button>
        </div>
        <a-form layout="inline" :model="searchParams" class="admin-filter-form" @finish="doSearch">
          <a-form-item label="应用名称">
            <SketchInput
              v-model:value="searchParams.appName"
              class="admin-filter-control"
              placeholder="输入应用名称"
              aria-label="按应用名称搜索"
            />
          </a-form-item>
          <a-form-item label="创建者">
            <SketchInput
              v-model:value="searchParams.userId"
              class="admin-filter-control"
              placeholder="输入用户ID"
              aria-label="按创建者用户 ID 搜索"
            />
          </a-form-item>
          <a-form-item label="生成类型">
            <a-select
              v-model:value="searchParams.codeGenType"
              placeholder="选择生成类型"
              class="admin-filter-control"
            >
              <a-select-option value="">全部</a-select-option>
              <a-select-option
                v-for="option in CODE_GEN_TYPE_OPTIONS"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="创建时间">
            <a-range-picker
              v-model:value="dateRange"
              value-format="YYYY-MM-DD"
              format="YYYY-MM-DD"
              :placeholder="['开始日期', '结束日期']"
              :presets="DATE_RANGE_PRESETS"
              class="date-range-picker"
              aria-label="创建时间范围"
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
        :scroll="{ x: 1084 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'cover'">
            <a-image
              v-if="record.cover"
              :src="record.cover"
              :width="56"
              :height="38"
              class="cover-image"
            />
            <span v-else class="no-cover">—</span>
          </template>
          <template v-else-if="column.dataIndex === 'appName'">
            <div class="app-cell">
              <span class="app-name-cell" :title="record.appName">
                {{ record.appName || '未命名应用' }}
              </span>
              <div class="app-cell__meta">
                <SketchTag variant="muted" size="small">
                  {{ formatCodeGenType(record.codeGenType) }}
                </SketchTag>
                <SketchTag v-if="isFeaturedPriority(record.priority)" variant="solid" size="small">
                  精选
                </SketchTag>
                <code class="app-cell__id" :title="String(record.id)">{{
                  shortId(record.id)
                }}</code>
              </div>
            </div>
          </template>
          <template v-else-if="column.dataIndex === 'deployStatus'">
            <span :title="record.deployedTime ? formatTime(record.deployedTime) : undefined">
              <SketchTag :variant="record.deployedTime ? 'solid' : 'muted'" size="small">
                {{ record.deployedTime ? '已部署' : '未部署' }}
              </SketchTag>
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'turnCount'">
            {{ record.turnCount ?? 0 }}
          </template>
          <template v-else-if="column.dataIndex === 'errorCount'">
            <span
              class="error-count"
              :class="{ 'error-count--active': Number(record.errorCount) > 0 }"
              title="近期事件口径：保留期内的 ERROR 事件数"
            >
              {{ record.errorCount ?? 0 }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'lastGenTime'">
            <span v-if="record.lastGenTime">
              {{ formatTime(record.lastGenTime, 'YYYY-MM-DD HH:mm') }}
            </span>
            <span v-else class="text-gray">—</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
              <SketchButton size="small" @click="openDetail(record)"> 详情 </SketchButton>
              <SketchButton variant="primary" size="small" @click="editApp(record)">
                编辑
              </SketchButton>
              <SketchButton size="small" @click="toggleFeatured(record)">
                {{ isFeaturedPriority(record.priority) ? '取消精选' : '精选' }}
              </SketchButton>
              <a-popconfirm title="确定要删除这个应用吗？" @confirm="deleteApp(record.id)">
                <SketchButton variant="danger" size="small">删除</SketchButton>
              </a-popconfirm>
            </div>
          </template>
        </template>
        <template #emptyText>
          <SketchEmptyState
            compact
            title="没有匹配的应用"
            description="调整应用名称、创建者、生成类型或创建时间后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span
          >轮次数按对话历史用户消息统计；近期失败为事件保留期内 ERROR 事件数，仅反映近期窗口。</span
        >
        <span>{{ total }} records</span>
      </div>
    </SketchCard>

    <a-drawer
      :open="Boolean(drawerAppId)"
      placement="right"
      width="min(720px, 100vw)"
      :body-style="{ padding: '16px 20px 24px' }"
      @close="closeDrawer"
    >
      <template #title>
        <div class="drawer-title">
          <span>应用详情</span>
          <code v-if="drawerApp" class="drawer-title__meta">{{ shortId(drawerApp.id) }}</code>
        </div>
      </template>

      <div v-if="drawerAppLoading" class="drawer-loading cl-loading-inline">
        <SketchSpinner :size="13" label="正在加载应用详情" />
        加载详情中…
      </div>
      <SketchEmptyState
        v-else-if="!drawerApp"
        compact
        title="未找到应用"
        description="该应用可能已被删除，请刷新列表后重试。"
      />
      <template v-else>
        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3 class="drawer-app-name">{{ drawerApp.appName || '未命名应用' }}</h3>
            <div class="drawer-tags">
              <SketchTag variant="muted" size="small">
                {{ formatCodeGenType(drawerApp.codeGenType) }}
              </SketchTag>
              <SketchTag v-if="isFeaturedPriority(drawerApp.priority)" variant="solid" size="small">
                精选
              </SketchTag>
              <SketchTag :variant="drawerApp.deployedTime ? 'solid' : 'muted'" size="small">
                {{ drawerApp.deployedTime ? '已部署' : '未部署' }}
              </SketchTag>
            </div>
          </header>
          <dl class="drawer-meta">
            <div>
              <dt>应用 ID</dt>
              <dd>
                <code>{{ drawerApp.id }}</code>
              </dd>
            </div>
            <div>
              <dt>创建者</dt>
              <dd><UserInfo :user="drawerApp.user" size="small" /></dd>
            </div>
            <div>
              <dt>部署标识</dt>
              <dd>
                <code>{{ drawerApp.deployKey || '—' }}</code>
              </dd>
            </div>
            <div>
              <dt>部署时间</dt>
              <dd>{{ drawerApp.deployedTime ? formatTime(drawerApp.deployedTime) : '—' }}</dd>
            </div>
            <div>
              <dt>精选度</dt>
              <dd>
                {{
                  isFeaturedPriority(drawerApp.priority)
                    ? `${drawerApp.priority}（精选）`
                    : '未精选'
                }}
              </dd>
            </div>
            <div>
              <dt>创建时间</dt>
              <dd>{{ formatTime(drawerApp.createTime) }}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{{ drawerApp.updateTime ? formatTime(drawerApp.updateTime) : '—' }}</dd>
            </div>
          </dl>
          <div class="drawer-block">
            <span>初始提示词</span>
            <pre>{{ drawerApp.initPrompt || '—' }}</pre>
          </div>
        </section>

        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3>聚合统计</h3>
          </header>
          <div class="drawer-stats">
            <div class="drawer-stat">
              <span>轮次数</span>
              <strong>{{ drawerApp.turnCount ?? 0 }}</strong>
            </div>
            <div class="drawer-stat">
              <span>近期失败</span>
              <strong>{{ drawerApp.errorCount ?? 0 }}</strong>
            </div>
            <div class="drawer-stat">
              <span>最近生成</span>
              <strong class="drawer-stat__time">
                {{
                  drawerApp.lastGenTime
                    ? formatTime(drawerApp.lastGenTime, 'YYYY-MM-DD HH:mm')
                    : '—'
                }}
              </strong>
            </div>
          </div>
          <p class="drawer-hint">近期失败为事件保留期内的 ERROR 事件数，仅反映近期窗口。</p>
        </section>

        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3>最近轮次</h3>
            <span class="drawer-section__count">最近 5 轮</span>
          </header>
          <div v-if="drawerTurnsLoading" class="drawer-state">加载中…</div>
          <div v-else-if="drawerTurns.length === 0" class="drawer-state">暂无轮次记录</div>
          <div v-else class="drawer-list">
            <button
              v-for="turn in drawerTurns"
              :key="turn.turnId"
              type="button"
              class="drawer-item drawer-item--turn"
              @click="goEventManage(drawerApp.id, turn.turnId)"
            >
              <div class="drawer-item__main">
                <SketchTag :variant="statusVariant(turn.status)" size="small">
                  {{ STATUS_LABELS[turn.status || ''] || turn.status || '未知' }}
                </SketchTag>
                <span class="drawer-turn__time">{{
                  formatTime(turn.startTime, 'YYYY-MM-DD HH:mm')
                }}</span>
              </div>
              <p class="drawer-turn__preview">{{ turn.userPreview || '（无用户消息）' }}</p>
              <div class="drawer-item__meta">
                <span>{{ turn.toolRounds ?? 0 }} 轮工具</span>
                <span>{{ turn.eventCount ?? 0 }} 事件</span>
                <code :title="turn.turnId">{{ shortId(turn.turnId) }}</code>
              </div>
            </button>
          </div>
        </section>

        <div class="drawer-actions">
          <SketchButton variant="primary" size="small" @click="goEventManage(drawerApp.id)">
            查看事件
          </SketchButton>
          <SketchButton size="small" @click="goChatManage(drawerApp.id)"> 对话管理 </SketchButton>
          <SketchButton size="small" @click="goEditApp(drawerApp.id)"> 编辑应用 </SketchButton>
        </div>
      </template>
    </a-drawer>
  </div>
</template>

<style scoped>
.app-cell {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}

.app-name-cell {
  display: block;
  overflow: hidden;
  color: var(--cl-ink);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-cell__meta {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
}

.app-cell__id {
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cover-image :deep(img) {
  border-radius: var(--cl-radius-sm);
  object-fit: cover;
}

.no-cover,
.text-gray {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.error-count {
  color: var(--cl-muted-strong);
}

.error-count--active {
  color: var(--cl-ink);
  font-weight: 700;
}

.active-filter {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.active-filter__clear {
  padding: 2px 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 3px;
  cursor: pointer;
}

.active-filter__clear:hover {
  color: var(--cl-ink);
}

.date-range-picker {
  width: 260px !important;
}

.drawer-title {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.drawer-title__meta {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.drawer-loading,
.drawer-state {
  padding: 14px 2px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.drawer-section {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px dashed var(--cl-border);
}

.drawer-section__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}

.drawer-section__head h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
}

.drawer-app-name {
  font-size: 15px !important;
  overflow-wrap: anywhere;
}

.drawer-section__count {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.drawer-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.drawer-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  margin: 0;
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

.drawer-block {
  margin-top: 12px;
}

.drawer-block > span {
  display: block;
  margin-bottom: 4px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.drawer-block pre {
  max-height: 220px;
  margin: 0;
  padding: 10px;
  overflow: auto;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-xs);
  background: var(--cl-surface);
  font-family: var(--cl-font-sans);
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.drawer-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.drawer-stat {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 12px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
}

.drawer-stat span {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.drawer-stat strong {
  font-family: var(--cl-font-mono);
  font-size: 18px;
}

.drawer-stat .drawer-stat__time {
  font-size: 12px;
  font-weight: 600;
}

.drawer-hint {
  margin: 8px 0 0;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.drawer-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.drawer-item {
  display: flex;
  width: 100%;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 10px 12px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease);
}

.drawer-item:hover {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.drawer-item__main {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.drawer-turn__time {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.drawer-turn__preview {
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

.drawer-item__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.drawer-item__meta code {
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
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
  .drawer-meta,
  .drawer-stats {
    grid-template-columns: 1fr;
  }
}
</style>
