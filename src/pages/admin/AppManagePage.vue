<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { Search } from 'lucide-vue-next'
import { listAppVoByPageByAdmin, deleteAppByAdmin, updateAppByAdmin } from '@/api/appController'
import { CODE_GEN_TYPE_OPTIONS, formatCodeGenType } from '@/utils/codeGenTypes'
import { formatTime } from '@/utils/time'
import { shortId } from '@/utils/id'
import {
  readQueryInt,
  readQueryPositiveNumber,
  readQueryString,
} from '@/utils/query'
import UserInfo from '@/components/UserInfo.vue'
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
    width: 140,
    fixed: 'left',
  },
  {
    title: '应用名称',
    dataIndex: 'appName',
    width: 140,
  },
  {
    title: '封面',
    dataIndex: 'cover',
    width: 100,
  },
  {
    title: '初始提示词',
    dataIndex: 'initPrompt',
    width: 120,
  },
  {
    title: '生成类型',
    dataIndex: 'codeGenType',
    width: 100,
  },
  {
    title: '优先级',
    dataIndex: 'priority',
    width: 80,
  },
  {
    title: '部署时间',
    dataIndex: 'deployedTime',
    width: 160,
  },
  {
    title: '创建者',
    dataIndex: 'user',
    width: 120,
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
    width: 160,
  },
  {
    title: '操作',
    key: 'action',
    width: 230,
    fixed: 'right',
  },
]

const data = ref<API.AppVO[]>([])
const total = ref(0)
const loading = ref(false)

const searchParams = reactive<API.AppQueryRequest>({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryInt(route.query.pageSize, 10),
  appName: readQueryString(route.query.appName) || undefined,
  userId: readQueryPositiveNumber(route.query.userId),
  codeGenType: readQueryString(route.query.codeGenType) || undefined,
})

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1) query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 10) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.appName) query.appName = searchParams.appName
  if (searchParams.userId) query.userId = String(searchParams.userId)
  if (searchParams.codeGenType) query.codeGenType = searchParams.codeGenType
  return query
}

const syncRouteQuery = () => {
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listAppVoByPageByAdmin({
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
  searchParams.appName = (searchParams.appName || '').trim()
  const rawUserId = String(searchParams.userId ?? '').trim()
  if (rawUserId) {
    const parsed = Number(rawUserId)
    if (!Number.isInteger(parsed) || parsed <= 0) {
      message.warning('创建者用户 ID 需为正整数')
      return
    }
    searchParams.userId = parsed
  } else {
    searchParams.userId = undefined
  }
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/admin/appManage') return
    const next = {
      pageNum: readQueryInt(route.query.pageNum, 1),
      pageSize: readQueryInt(route.query.pageSize, 10),
      appName: readQueryString(route.query.appName),
      userId: readQueryPositiveNumber(route.query.userId),
      codeGenType: readQueryString(route.query.codeGenType),
    }
    const same =
      next.pageNum === searchParams.pageNum &&
      next.pageSize === searchParams.pageSize &&
      next.appName === (searchParams.appName || '') &&
      next.userId === searchParams.userId &&
      next.codeGenType === (searchParams.codeGenType || '')
    if (same) return
    Object.assign(searchParams, next)
    fetchData()
  },
)

const editApp = (app: API.AppVO) => {
  router.push(`/app/edit/${app.id}`)
}

const toggleFeatured = async (app: API.AppVO) => {
  if (!app.id) return

  const newPriority = app.priority === 99 ? 0 : 99

  try {
    const res = await updateAppByAdmin({
      id: app.id,
      priority: newPriority,
    })

    if (res.data.code === 0) {
      message.success(newPriority === 99 ? '已设为精选' : '已取消精选')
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
          查看平台应用、生成类型与部署状态，维护精选内容和应用信息。
        </p>
      </div>
      <span class="admin-page-mark">Table / Applications</span>
    </header>

    <SketchCard flush class="admin-table-card">
      <div class="admin-toolbar">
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
        :scroll="{ x: 1350 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'id'">
            <span class="mono-id" :title="record.id">{{ shortId(record.id) }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'appName'">
            <span class="app-name-cell" :title="record.appName">
              {{ record.appName || '未命名应用' }}
            </span>
          </template>
          <template v-else-if="column.dataIndex === 'cover'">
            <a-image
              v-if="record.cover"
              :src="record.cover"
              :width="64"
              :height="44"
              class="cover-image"
            />
            <span v-else class="no-cover">无封面</span>
          </template>
          <template v-else-if="column.dataIndex === 'initPrompt'">
            <a-tooltip :title="record.initPrompt">
              <div class="prompt-text">{{ record.initPrompt }}</div>
            </a-tooltip>
          </template>
          <template v-else-if="column.dataIndex === 'codeGenType'">
            <SketchTag variant="muted" size="small">
              {{ formatCodeGenType(record.codeGenType) }}
            </SketchTag>
          </template>
          <template v-else-if="column.dataIndex === 'priority'">
            <SketchTag v-if="record.priority === 99" variant="solid" size="small">精选</SketchTag>
            <span v-else class="priority-value">{{ record.priority || 0 }}</span>
          </template>
          <template v-else-if="column.dataIndex === 'deployedTime'">
            <span v-if="record.deployedTime">
              {{ formatTime(record.deployedTime, 'YYYY-MM-DD HH:mm') }}
            </span>
            <span v-else class="text-gray">未部署</span>
          </template>
          <template v-else-if="column.dataIndex === 'createTime'">
            {{ formatTime(record.createTime, 'YYYY-MM-DD HH:mm') }}
          </template>
          <template v-else-if="column.dataIndex === 'user'">
            <UserInfo :user="record.user" size="small" />
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
              <SketchButton variant="primary" size="small" @click="editApp(record)">
                编辑
              </SketchButton>
              <SketchButton size="small" @click="toggleFeatured(record)">
                {{ record.priority === 99 ? '取消精选' : '精选' }}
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
            description="调整应用名称、创建者或生成类型后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>精选状态对应优先级 99，操作沿用现有管理接口。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>
  </div>
</template>

<style scoped>
.app-name-cell {
  display: block;
  overflow: hidden;
  color: var(--cl-ink);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mono-id {
  display: block;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cover-image :deep(img) {
  border-radius: var(--cl-radius-sm);
  object-fit: cover;
}

.no-cover,
.text-gray,
.priority-value {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.prompt-text {
  max-width: 100%;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>