<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { MessageSquare, PanelsTopLeft, Pencil, Plus, Search, Trash2 } from 'lucide-vue-next'
import { deleteApp, listMyAppVoByPage, updateApp } from '@/api/appController'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { formatTime } from '@/utils/time'
import { readQueryInt, readQueryPageSize, readQueryString } from '@/utils/query'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

type TagVariant = 'outline' | 'solid' | 'dashed' | 'muted'

const TURN_STATUS_MAP: Record<string, { label: string; variant: TagVariant }> = {
  completed: { label: '成功', variant: 'outline' },
  failed: { label: '失败', variant: 'solid' },
  stopped: { label: '已停止', variant: 'muted' },
  summary: { label: '压缩中', variant: 'dashed' },
}

const statusInfo = (status?: string) =>
  TURN_STATUS_MAP[status || ''] || { label: '无记录', variant: 'muted' as TagVariant }

const route = useRoute()
const router = useRouter()

const apps = ref<API.AppVO[]>([])
const total = ref(0)
const loading = ref(true)
const error = ref(false)
const deletingId = ref<number>()

const searchParams = reactive({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryPageSize(route.query.pageSize, 9, 20),
  appName: readQueryString(route.query.appName) || undefined,
})

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1) query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 9) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.appName) query.appName = searchParams.appName
  return query
}

const syncRouteQuery = () => {
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  error.value = false
  try {
    const res = await listMyAppVoByPage({
      pageNum: searchParams.pageNum,
      pageSize: searchParams.pageSize,
      appName: searchParams.appName || undefined,
    })
    if (res.data.code === 0 && res.data.data) {
      apps.value = res.data.data.records ?? []
      total.value = Number(res.data.data.totalRow) || 0
    } else {
      error.value = true
    }
  } catch (err) {
    console.error('加载我的应用失败：', err)
    error.value = true
  } finally {
    loading.value = false
  }
}

const doSearch = () => {
  searchParams.appName = (searchParams.appName || '').trim() || undefined
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

const clearSearch = () => {
  searchParams.appName = undefined
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

const pagination = computed(() => ({
  current: searchParams.pageNum ?? 1,
  pageSize: searchParams.pageSize ?? 9,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['6', '9', '12', '20'],
  showTotal: (count: number) => `共 ${count} 个应用`,
}))

const onPageChange = (page: number, pageSize: number) => {
  searchParams.pageNum = page
  searchParams.pageSize = pageSize
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/my/apps') return
    const next = {
      pageNum: readQueryInt(route.query.pageNum, 1),
      pageSize: readQueryPageSize(route.query.pageSize, 9, 20),
      appName: readQueryString(route.query.appName) || undefined,
    }
    const same =
      next.pageNum === searchParams.pageNum &&
      next.pageSize === searchParams.pageSize &&
      (next.appName || '') === (searchParams.appName || '')
    if (same) return
    Object.assign(searchParams, next)
    fetchData()
  },
)

const continueGen = (app: API.AppVO) => {
  if (app.id) {
    void router.push(`/app/chat/${app.id}`)
  }
}

// ---------- 改名 ----------

const renameOpen = ref(false)
const renamingApp = ref<API.AppVO>()
const renameValue = ref('')
const savingRename = ref(false)

const openRename = (app: API.AppVO) => {
  renamingApp.value = app
  renameValue.value = app.appName || ''
  renameOpen.value = true
}

const submitRename = async () => {
  const name = renameValue.value.trim()
  if (!name) {
    message.warning('应用名称不能为空')
    return
  }
  if (!renamingApp.value?.id) return
  savingRename.value = true
  try {
    const res = await updateApp({ id: renamingApp.value.id, appName: name })
    if (res.data.code === 0) {
      message.success('应用名称已更新')
      renameOpen.value = false
      fetchData()
    } else {
      message.error('改名失败：' + res.data.message)
    }
  } catch (err) {
    console.error('改名失败：', err)
    message.error('改名失败，请重试')
  } finally {
    savingRename.value = false
  }
}

// ---------- 删除 ----------

const doDelete = async (app: API.AppVO) => {
  if (!app.id) return
  deletingId.value = app.id
  try {
    const res = await deleteApp({ id: app.id })
    if (res.data.code === 0) {
      message.success('应用已删除')
      if (apps.value.length === 1 && searchParams.pageNum > 1) {
        searchParams.pageNum -= 1
        syncRouteQuery()
      }
      fetchData()
    } else {
      message.error('删除失败：' + res.data.message)
    }
  } catch (err) {
    console.error('删除应用失败：', err)
    message.error('删除失败，请重试')
  } finally {
    deletingId.value = undefined
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div id="myAppsPage" class="cl-container my-apps-page">
    <header class="my-apps-header">
      <div class="my-apps-header__copy">
        <span class="cl-eyebrow">Workspace / My apps</span>
        <h1 class="my-apps-title">我的应用</h1>
        <p class="my-apps-description">
          管理你创建的全部应用：查看生成状态与部署情况，继续生成、改名或删除。
        </p>
      </div>
      <div class="my-apps-tools">
        <span class="my-apps-count">共 {{ total }} 个应用</span>
        <form class="my-apps-search" @submit.prevent="doSearch">
          <SketchInput
            v-model:value="searchParams.appName"
            placeholder="搜索应用名称"
            aria-label="搜索应用名称"
            class="my-apps-search__input"
          />
          <SketchButton variant="primary" html-type="submit">
            搜索
            <template #icon>
              <Search />
            </template>
          </SketchButton>
          <SketchButton
            v-if="searchParams.appName"
            variant="ghost"
            html-type="button"
            @click="clearSearch"
          >
            清除
          </SketchButton>
        </form>
      </div>
    </header>

    <div
      v-if="loading"
      class="my-apps-grid cl-reveal"
      aria-label="正在加载我的应用"
    >
      <div v-for="index in 6" :key="index" class="my-app-skeleton cl-skeleton-surface">
        <span class="my-app-skeleton__preview" />
        <span class="my-app-skeleton__line" />
        <span class="my-app-skeleton__line my-app-skeleton__line--short" />
      </div>
    </div>

    <SketchEmptyState
      v-else-if="error"
      title="我的应用加载失败"
      description="网络或服务异常，请稍后重试。"
    >
      <template #actions>
        <SketchButton variant="primary" @click="fetchData">重新加载</SketchButton>
      </template>
    </SketchEmptyState>

    <SketchEmptyState
      v-else-if="apps.length === 0 && searchParams.appName"
      title="没有匹配的应用"
      description="换个名称关键词再试一次，或清除搜索查看全部应用。"
    >
      <template #actions>
        <SketchButton variant="secondary" @click="clearSearch">清除搜索</SketchButton>
      </template>
    </SketchEmptyState>

    <SketchEmptyState
      v-else-if="apps.length === 0"
      title="还没有应用"
      description="去工作台描述一个想法，创建你的第一个应用。"
    >
      <template #actions>
        <SketchButton variant="primary" @click="router.push('/')">
          <template #icon>
            <Plus />
          </template>
          去工作台创建
        </SketchButton>
      </template>
    </SketchEmptyState>

    <template v-else>
      <div class="my-apps-grid cl-reveal">
        <SketchCard v-for="app in apps" :key="app.id" flush class="my-app-card">
          <article class="my-app-card__inner">
            <div class="my-app-card__preview">
              <img
                v-if="app.cover"
                :src="app.cover"
                :alt="`${app.appName || '未命名应用'}的预览封面`"
                loading="lazy"
                decoding="async"
              />
              <div v-else class="my-app-card__placeholder" aria-hidden="true">
                <PanelsTopLeft />
              </div>
              <SketchTag
                :variant="app.deployedTime ? 'solid' : 'muted'"
                size="small"
                class="my-app-card__deploy"
              >
                {{ app.deployedTime ? '已部署' : '未部署' }}
              </SketchTag>
            </div>

            <div class="my-app-card__body">
              <div class="my-app-card__head">
                <h2 class="my-app-card__title" :title="app.appName">
                  {{ app.appName || '未命名应用' }}
                </h2>
                <SketchTag variant="muted" size="small">
                  {{ formatCodeGenType(app.codeGenType) }}
                </SketchTag>
              </div>

              <dl class="my-app-card__meta">
                <div>
                  <dt>轮次</dt>
                  <dd>{{ app.turnCount ?? 0 }} 轮</dd>
                </div>
                <div>
                  <dt>最近生成</dt>
                  <dd class="my-app-card__gen">
                    <span>{{ app.lastGenTime ? formatTime(app.lastGenTime, 'YYYY-MM-DD HH:mm') : '—' }}</span>
                    <SketchTag :variant="statusInfo(app.lastTurnStatus).variant" size="small">
                      {{ statusInfo(app.lastTurnStatus).label }}
                    </SketchTag>
                  </dd>
                </div>
              </dl>

              <div class="my-app-card__actions">
                <SketchButton variant="primary" size="small" @click="continueGen(app)">
                  <template #icon>
                    <MessageSquare />
                  </template>
                  继续生成
                </SketchButton>
                <SketchButton size="small" @click="openRename(app)">
                  <template #icon>
                    <Pencil />
                  </template>
                  改名
                </SketchButton>
                <a-popconfirm
                  title="删除后将同时删除该应用的对话历史，且无法恢复，确定继续？"
                  ok-text="删除"
                  cancel-text="取消"
                  :ok-button-props="{ danger: true }"
                  @confirm="doDelete(app)"
                >
                  <SketchButton
                    variant="danger"
                    size="small"
                    :loading="deletingId === app.id"
                  >
                    <template #icon>
                      <Trash2 />
                    </template>
                    删除
                  </SketchButton>
                </a-popconfirm>
              </div>
            </div>
          </article>
        </SketchCard>
      </div>

      <div v-if="total > (searchParams.pageSize ?? 9)" class="my-apps-pagination">
        <a-pagination
          :current="pagination.current"
          :page-size="pagination.pageSize"
          :total="pagination.total"
          :show-size-changer="pagination.showSizeChanger"
          :page-size-options="pagination.pageSizeOptions"
          :show-total="pagination.showTotal"
          @change="onPageChange"
        />
      </div>
    </template>

    <a-modal
      v-model:open="renameOpen"
      title="修改应用名称"
      :confirm-loading="savingRename"
      ok-text="保存"
      cancel-text="取消"
      @ok="submitRename"
    >
      <div class="rename-form">
        <label class="rename-field">
          <span class="rename-field__label">应用名称</span>
          <SketchInput
            v-model:value="renameValue"
            :maxlength="64"
            show-count
            placeholder="输入新的应用名称"
            aria-label="应用名称"
          />
        </label>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.my-apps-page {
  padding-block: clamp(36px, 5vw, 64px) clamp(56px, 8vw, 96px);
}

.my-apps-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 28px;
}

.my-apps-title {
  margin: 10px 0 10px;
  font-size: clamp(30px, 3.6vw, 44px);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.my-apps-description {
  max-width: 560px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 14px;
  line-height: 1.7;
}

.my-apps-tools {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.my-apps-count {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.my-apps-search {
  display: flex;
  align-items: center;
  gap: 8px;
}

.my-apps-search__input {
  width: 220px;
}

.my-apps-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.my-app-card {
  transition:
    transform var(--cl-duration) var(--cl-ease-out),
    border-color var(--cl-duration) var(--cl-ease);
}

.my-app-card__inner {
  display: flex;
  height: 100%;
  flex-direction: column;
}

.my-app-card__preview {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-bottom: 1px solid var(--cl-border);
  background-color: var(--cl-surface-sunken);
}

.my-app-card__preview > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--cl-duration-slow) var(--cl-ease-out);
}

.my-app-card__placeholder {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  color: var(--cl-border-strong);
}

.my-app-card__placeholder svg {
  width: 42px;
  height: 42px;
  stroke-width: 1.3;
}

.my-app-card__deploy {
  position: absolute;
  top: 10px;
  right: 10px;
}

.my-app-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  padding: 14px 16px 16px;
}

.my-app-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.my-app-card__title {
  overflow: hidden;
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.my-app-card__meta {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  font-size: 12px;
}

.my-app-card__meta > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.my-app-card__meta dt {
  color: var(--cl-muted-strong);
}

.my-app-card__meta dd {
  margin: 0;
  color: var(--cl-ink);
  font-weight: 600;
}

.my-app-card__gen {
  display: flex;
  align-items: center;
  gap: 6px;
}

.my-app-card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px dashed var(--cl-border);
}

.my-apps-pagination {
  display: flex;
  justify-content: center;
  margin-top: 28px;
}

.my-app-skeleton {
  overflow: hidden;
  min-height: 280px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface);
}

.my-app-skeleton__preview,
.my-app-skeleton__line {
  display: block;
  background: var(--cl-subtle);
}

.my-app-skeleton__preview {
  aspect-ratio: 16 / 9;
  border-bottom: 1px solid var(--cl-border);
}

.my-app-skeleton__line {
  width: 60%;
  height: 12px;
  margin: 20px 16px 0;
  border-radius: var(--cl-radius-pill);
}

.my-app-skeleton__line--short {
  width: 36%;
  height: 8px;
  margin-top: 10px;
}

.rename-form {
  padding-top: 4px;
}

.rename-field {
  display: block;
}

.rename-field__label {
  display: block;
  margin-bottom: 6px;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
}

@media (max-width: 1180px) {
  .my-apps-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .my-apps-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 16px;
  }

  .my-apps-tools {
    width: 100%;
    align-items: flex-start;
  }

  .my-apps-search {
    width: 100%;
  }

  .my-apps-search__input {
    min-width: 0;
    flex: 1;
  }
}

@media (max-width: 768px) {
  .my-apps-grid {
    grid-template-columns: 1fr;
  }

  .my-apps-header {
    margin-bottom: 20px;
  }

  .my-apps-search {
    flex-wrap: wrap;
  }

  .my-apps-search__input {
    flex: 1 1 140px;
    width: auto;
  }
}

@media (hover: hover) {
  .my-app-card:hover {
    border-color: var(--cl-border-strong);
    transform: translateY(-2px);
  }

  .my-app-card:hover .my-app-card__preview > img {
    transform: scale(1.025);
  }
}
</style>
