<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Modal, message } from 'ant-design-vue'
import dayjs from 'dayjs'
import { Plus, Search } from 'lucide-vue-next'
import { listAppVoByPageByAdmin } from '@/api/appController'
import { listAllChatHistoryByPageForAdmin } from '@/api/chatHistoryController'
import { addUser, deleteUser, listUserVoByPage, updateUser } from '@/api/userController.ts'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { DATE_RANGE_PRESETS } from '@/utils/time'
import { shortId } from '@/utils/id'
import {
  readQueryId,
  readQueryInt,
  readQueryPageSize,
  readQueryString,
} from '@/utils/query'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const columns = [
  {
    title: '用户',
    dataIndex: 'user',
    key: 'user',
    width: 280,
  },
  {
    title: '角色',
    dataIndex: 'userRole',
    width: 100,
  },
  {
    title: '应用数',
    dataIndex: 'appCount',
    width: 90,
  },
  {
    title: '轮次数',
    dataIndex: 'turnCount',
    width: 90,
  },
  {
    title: '最近活跃',
    dataIndex: 'lastActiveTime',
    width: 170,
  },
  {
    title: '操作',
    key: 'action',
    width: 210,
    fixed: 'right',
  },
]

const roleOptions = [
  { label: '普通用户', value: 'user' },
  { label: '管理员', value: 'admin' },
]

const route = useRoute()
const router = useRouter()

const data = ref<API.UserVO[]>([])
const total = ref(0)
const loading = ref(false)

const readRouteFilters = () => ({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryPageSize(route.query.pageSize, 10, 50),
  userAccount: readQueryString(route.query.userAccount) || undefined,
  userName: readQueryString(route.query.userName) || undefined,
  userRole: readQueryString(route.query.userRole) || undefined,
  startDate: readQueryString(route.query.startDate) || undefined,
  endDate: readQueryString(route.query.endDate) || undefined,
})

const searchParams = reactive(readRouteFilters())

const snapshotFilters = () => ({
  pageNum: searchParams.pageNum,
  pageSize: searchParams.pageSize,
  userAccount: searchParams.userAccount || undefined,
  userName: searchParams.userName || undefined,
  userRole: searchParams.userRole || undefined,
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

const drawerUserId = computed(() => readQueryId(route.query.userId))

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1) query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 10) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.userAccount) query.userAccount = searchParams.userAccount
  if (searchParams.userName) query.userName = searchParams.userName
  if (searchParams.userRole) query.userRole = searchParams.userRole
  if (searchParams.startDate) query.startDate = searchParams.startDate
  if (searchParams.endDate) query.endDate = searchParams.endDate
  if (drawerUserId.value) query.userId = String(drawerUserId.value)
  return query
}

const syncRouteQuery = () => {
  lastAppliedFilterKey = JSON.stringify(snapshotFilters())
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listUserVoByPage({
      pageNum: searchParams.pageNum,
      pageSize: searchParams.pageSize,
      userAccount: searchParams.userAccount || undefined,
      userName: searchParams.userName || undefined,
      userRole: searchParams.userRole || undefined,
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
    message.error('获取数据失败，请检查网络后重试')
  } finally {
    loading.value = false
  }
}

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
  searchParams.userAccount = (searchParams.userAccount || '').trim()
  searchParams.userName = (searchParams.userName || '').trim()
  searchParams.pageNum = 1
  syncRouteQuery()
  fetchData()
}

watch(
  () => route.fullPath,
  () => {
    if (route.path !== '/admin/userManage') return
    const next = readRouteFilters()
    const key = JSON.stringify(next)
    if (key === lastAppliedFilterKey) return
    lastAppliedFilterKey = key
    Object.assign(searchParams, next)
    fetchData()
  },
)

// ---------- 用户详情抽屉 ----------

const drawerUser = ref<API.UserVO>()
const drawerUserLoading = ref(false)
const drawerApps = ref<API.AppVO[]>([])
const drawerAppsLoading = ref(false)
const drawerMessages = ref<API.ChatHistoryAdminVO[]>([])
const drawerMessagesLoading = ref(false)
let drawerToken = 0

const updateDrawerQuery = (userId?: string) => {
  const next: Record<string, string> = {}
  Object.entries({ ...route.query, userId: userId || undefined }).forEach(
    ([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        next[key] = String(value)
      }
    },
  )
  return router.replace({ path: '/admin/userManage', query: next }).catch(() => undefined)
}

const openDetail = (record: API.UserVO) => {
  if (!record.id) return
  void updateDrawerQuery(String(record.id))
}

const closeDrawer = () => {
  void updateDrawerQuery(undefined)
}

const fetchDrawerApps = async (userId: string, token: number) => {
  drawerAppsLoading.value = true
  try {
    const res = await listAppVoByPageByAdmin({
      userId: userId as unknown as number,
      pageNum: 1,
      pageSize: 50,
    })
    if (token !== drawerToken) return
    if (res.data.code === 0 && res.data.data) {
      drawerApps.value = res.data.data.records ?? []
    } else {
      drawerApps.value = []
    }
  } catch (error) {
    if (token !== drawerToken) return
    console.error('加载用户应用失败：', error)
    drawerApps.value = []
  } finally {
    if (token === drawerToken) drawerAppsLoading.value = false
  }
}

const fetchDrawerMessages = async (userId: string, token: number) => {
  drawerMessagesLoading.value = true
  try {
    const res = await listAllChatHistoryByPageForAdmin({
      userId: userId as unknown as number,
      pageNum: 1,
      pageSize: 10,
    })
    if (token !== drawerToken) return
    if (res.data.code === 0 && res.data.data) {
      drawerMessages.value = res.data.data.records ?? []
    } else {
      drawerMessages.value = []
    }
  } catch (error) {
    if (token !== drawerToken) return
    console.error('加载用户最近消息失败：', error)
    drawerMessages.value = []
  } finally {
    if (token === drawerToken) drawerMessagesLoading.value = false
  }
}

const loadDrawer = async (userId: string) => {
  const token = ++drawerToken
  drawerUser.value = data.value.find((item) => String(item.id) === userId)
  drawerApps.value = []
  drawerMessages.value = []
  drawerUserLoading.value = !drawerUser.value
  if (!drawerUser.value) {
    try {
      const res = await listUserVoByPage({
        id: userId as unknown as number,
        pageNum: 1,
        pageSize: 1,
      })
      if (token !== drawerToken) return
      if (res.data.code === 0 && res.data.data?.records?.length) {
        drawerUser.value = res.data.data.records[0]
      }
    } catch (error) {
      if (token !== drawerToken) return
      console.error('加载用户详情失败：', error)
    } finally {
      if (token === drawerToken) drawerUserLoading.value = false
    }
  }
  void fetchDrawerApps(userId, token)
  void fetchDrawerMessages(userId, token)
}

watch(
  drawerUserId,
  (userId) => {
    if (userId) {
      void loadDrawer(userId)
      return
    }
    drawerToken += 1
    drawerUser.value = undefined
    drawerApps.value = []
    drawerMessages.value = []
    drawerUserLoading.value = false
    drawerAppsLoading.value = false
    drawerMessagesLoading.value = false
  },
  { immediate: true },
)

const goAppManageAll = (userId?: string | number) => {
  if (!userId) return
  void router.push({ path: '/admin/appManage', query: { userId: String(userId) } })
}

const goAppManageApp = (appId?: string | number) => {
  if (!appId) return
  void router.push({ path: '/admin/appManage', query: { id: String(appId) } })
}

const goChatManage = (userId?: string | number) => {
  if (!userId) return
  void router.push({ path: '/admin/chatManage', query: { userId: String(userId) } })
}

// ---------- 删除用户 ----------

const confirmDelete = async (record: API.UserVO) => {
  if (!record.id) {
    return
  }
  try {
    const res = await listAppVoByPageByAdmin({ pageNum: 1, pageSize: 1, userId: record.id })
    if (res.data.code !== 0) {
      message.error('查询名下应用数量失败')
      return
    }
    const appCount = res.data.data?.totalRow ?? 0
    Modal.confirm({
      title: '删除用户',
      content:
        appCount > 0
          ? `将同时删除该用户名下 ${appCount} 个应用及全部对话、事件记录，确定继续？`
          : '确定删除该用户吗？',
      okText: '删除',
      okButtonProps: { danger: true },
      cancelText: '取消',
      onOk: () => doDelete(String(record.id)),
    })
  } catch (error) {
    console.error('查询名下应用数量失败：', error)
    message.error('查询名下应用数量失败，请检查网络后重试')
  }
}

const doDelete = async (id: string) => {
  if (!id) {
    return
  }
  try {
    const res = await deleteUser({ id: id as unknown as number })
    if (res.data.code === 0) {
      message.success('删除成功')
      fetchData()
    } else {
      message.error('删除失败')
    }
  } catch (error) {
    console.error('删除用户失败：', error)
    message.error('删除失败，请检查网络后重试')
  }
}

// ---------- 新增 / 编辑用户 ----------

const userModalOpen = ref(false)
const savingUser = ref(false)
const editingUserId = ref<string | number>()
const userForm = reactive({
  userAccount: '',
  userName: '',
  userRole: 'user',
  userProfile: '',
  userAvatar: '',
})

const isEditingUser = computed(
  () => editingUserId.value !== undefined && editingUserId.value !== null,
)

const openCreateUser = () => {
  editingUserId.value = undefined
  userForm.userAccount = ''
  userForm.userName = ''
  userForm.userRole = 'user'
  userForm.userProfile = ''
  userForm.userAvatar = ''
  userModalOpen.value = true
}

const openEditUser = (record: API.UserVO) => {
  if (!record.id) return
  editingUserId.value = record.id
  userForm.userAccount = record.userAccount || ''
  userForm.userName = record.userName || ''
  userForm.userRole = record.userRole || 'user'
  userForm.userProfile = record.userProfile || ''
  // 编辑不修改头像，但回传原值，避免后端按 null 覆盖
  userForm.userAvatar = record.userAvatar || ''
  userModalOpen.value = true
}

const submitUser = async () => {
  const userName = userForm.userName.trim()
  const userAccount = userForm.userAccount.trim()
  if (!isEditingUser.value && userAccount.length < 4) {
    message.warning('账号长度至少 4 位')
    return
  }
  if (!userName) {
    message.warning('用户名不能为空')
    return
  }
  savingUser.value = true
  try {
    const res = isEditingUser.value
      ? await updateUser({
          id: editingUserId.value as unknown as number,
          userName,
          userRole: userForm.userRole,
          userProfile: userForm.userProfile.trim(),
          userAvatar: userForm.userAvatar || undefined,
        })
      : await addUser({
          userAccount,
          userName,
          userRole: userForm.userRole,
          userProfile: userForm.userProfile.trim(),
        })
    if (res.data.code === 0) {
      message.success(isEditingUser.value ? '用户已更新' : '用户已创建')
      userModalOpen.value = false
      if (!isEditingUser.value) {
        searchParams.pageNum = 1
      }
      fetchData()
    } else {
      message.error((isEditingUser.value ? '更新失败：' : '创建失败：') + res.data.message)
    }
  } catch (error) {
    console.error('保存用户失败：', error)
    message.error('保存失败，请重试')
  } finally {
    savingUser.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <div id="userManagePage" class="admin-page">
    <header class="admin-page-header">
      <div>
        <span class="admin-page-kicker">Admin index / 01</span>
        <h1 class="admin-page-title">用户管理</h1>
        <p class="admin-page-description">
          查看平台账号、角色与创建信息，按应用数与活跃度定位用户，维护异常用户记录。
        </p>
      </div>
      <span class="admin-page-mark">Table / Users</span>
    </header>

    <SketchCard flush class="admin-table-card">
      <div class="admin-toolbar user-toolbar">
        <a-form layout="inline" :model="searchParams" class="admin-filter-form" @finish="doSearch">
          <a-form-item label="账号">
            <SketchInput
              v-model:value="searchParams.userAccount"
              class="admin-filter-control"
              placeholder="输入账号"
              aria-label="按账号搜索"
            />
          </a-form-item>
          <a-form-item label="用户名">
            <SketchInput
              v-model:value="searchParams.userName"
              class="admin-filter-control"
              placeholder="输入用户名"
              aria-label="按用户名搜索"
            />
          </a-form-item>
          <a-form-item label="角色">
            <a-select
              v-model:value="searchParams.userRole"
              placeholder="全部角色"
              class="admin-filter-control"
              aria-label="按角色筛选"
            >
              <a-select-option value="">全部</a-select-option>
              <a-select-option
                v-for="option in roleOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="注册时间">
            <a-range-picker
              v-model:value="dateRange"
              value-format="YYYY-MM-DD"
              format="YYYY-MM-DD"
              :placeholder="['开始日期', '结束日期']"
              :presets="DATE_RANGE_PRESETS"
              class="date-range-picker"
              aria-label="注册时间范围"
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
        <SketchButton
          class="user-toolbar__create"
          variant="secondary"
          html-type="button"
          @click="openCreateUser"
        >
          <template #icon>
            <Plus />
          </template>
          新增用户
        </SketchButton>
      </div>

      <a-table
        :columns="columns"
        :data-source="data"
        :pagination="pagination"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 940 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'user'">
            <div class="user-cell">
              <SketchAvatar
                :src="record.userAvatar"
                :name="record.userName || record.userAccount || '用户'"
                size="small"
              />
              <div class="user-cell__text">
                <span class="user-cell__name" :title="record.userName">
                  {{ record.userName || '无名' }}
                </span>
                <span class="user-cell__sub" :title="record.userAccount">
                  {{ record.userAccount }}
                </span>
              </div>
            </div>
          </template>
          <template v-else-if="column.dataIndex === 'userRole'">
            <SketchTag :variant="record.userRole === 'admin' ? 'solid' : 'outline'">
              {{ record.userRole === 'admin' ? '管理员' : '普通用户' }}
            </SketchTag>
          </template>
          <template v-else-if="column.dataIndex === 'appCount'">
            {{ record.appCount ?? 0 }}
          </template>
          <template v-else-if="column.dataIndex === 'turnCount'">
            {{ record.turnCount ?? 0 }}
          </template>
          <template v-else-if="column.dataIndex === 'lastActiveTime'">
            <span v-if="record.lastActiveTime">{{ dayjs(record.lastActiveTime).format('YYYY-MM-DD HH:mm') }}</span>
            <span v-else class="empty-cell">—</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
              <SketchButton size="small" @click="openDetail(record)">
                详情
              </SketchButton>
              <SketchButton size="small" @click="openEditUser(record)">
                编辑
              </SketchButton>
              <SketchButton variant="danger" size="small" @click="confirmDelete(record)">
                删除
              </SketchButton>
            </div>
          </template>
        </template>
        <template #emptyText>
          <SketchEmptyState
            compact
            title="没有匹配的用户"
            description="调整账号、角色或注册时间条件后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>轮次数按对话历史用户消息统计；最近活跃取用户全部应用中最后一条消息时间。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>

    <a-drawer
      :open="Boolean(drawerUserId)"
      placement="right"
      width="min(680px, 100vw)"
      :body-style="{ padding: '16px 20px 24px' }"
      @close="closeDrawer"
    >
      <template #title>
        <div class="drawer-title">
          <span>用户详情</span>
          <span v-if="drawerUser" class="drawer-title__meta">{{ drawerUser.userAccount }}</span>
        </div>
      </template>

      <div v-if="drawerUserLoading" class="drawer-loading cl-loading-inline">
        <SketchSpinner :size="13" label="正在加载用户详情" />
        加载详情中…
      </div>
      <SketchEmptyState
        v-else-if="!drawerUser"
        compact
        title="未找到用户"
        description="该用户可能已被删除，请刷新列表后重试。"
      />
      <template v-else>
        <section class="drawer-section">
          <header class="drawer-section__head">
            <div class="drawer-profile">
              <SketchAvatar
                :src="drawerUser.userAvatar"
                :name="drawerUser.userName || '用户'"
                size="large"
              />
              <div>
                <div class="drawer-profile__name">{{ drawerUser.userName || '无名' }}</div>
                <SketchTag :variant="drawerUser.userRole === 'admin' ? 'solid' : 'outline'" size="small">
                  {{ drawerUser.userRole === 'admin' ? '管理员' : '普通用户' }}
                </SketchTag>
              </div>
            </div>
          </header>
          <dl class="drawer-meta">
            <div>
              <dt>用户 ID</dt>
              <dd><code>{{ drawerUser.id }}</code></dd>
            </div>
            <div>
              <dt>账号</dt>
              <dd>{{ drawerUser.userAccount }}</dd>
            </div>
            <div>
              <dt>注册时间</dt>
              <dd>{{ dayjs(drawerUser.createTime).format('YYYY-MM-DD HH:mm:ss') }}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{{ drawerUser.updateTime ? dayjs(drawerUser.updateTime).format('YYYY-MM-DD HH:mm:ss') : '—' }}</dd>
            </div>
            <div class="drawer-meta__full">
              <dt>简介</dt>
              <dd>{{ drawerUser.userProfile || '—' }}</dd>
            </div>
          </dl>
        </section>

        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3>聚合统计</h3>
          </header>
          <div class="drawer-stats">
            <div class="drawer-stat">
              <span>应用数</span>
              <strong>{{ drawerUser.appCount ?? 0 }}</strong>
            </div>
            <div class="drawer-stat">
              <span>轮次数</span>
              <strong>{{ drawerUser.turnCount ?? 0 }}</strong>
            </div>
            <div class="drawer-stat">
              <span>最近活跃</span>
              <strong class="drawer-stat__time">
                {{ drawerUser.lastActiveTime ? dayjs(drawerUser.lastActiveTime).format('YYYY-MM-DD HH:mm') : '—' }}
              </strong>
            </div>
          </div>
        </section>

        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3>名下应用</h3>
            <SketchButton size="small" @click="goAppManageAll(drawerUser.id)">
              查看全部
            </SketchButton>
          </header>
          <div v-if="drawerAppsLoading" class="drawer-state">加载中…</div>
          <div v-else-if="drawerApps.length === 0" class="drawer-state">该用户暂无应用</div>
          <div v-else class="drawer-list">
            <button
              v-for="app in drawerApps"
              :key="app.id"
              type="button"
              class="drawer-item"
              @click="goAppManageApp(app.id)"
            >
              <div class="drawer-item__main">
                <span class="drawer-item__title">{{ app.appName || '未命名应用' }}</span>
                <SketchTag variant="muted" size="small">
                  {{ formatCodeGenType(app.codeGenType) }}
                </SketchTag>
              </div>
              <div class="drawer-item__meta">
                <span>{{ app.turnCount ?? 0 }} 轮</span>
                <code :title="String(app.id)">{{ shortId(app.id) }}</code>
              </div>
            </button>
          </div>
        </section>

        <section class="drawer-section">
          <header class="drawer-section__head">
            <h3>最近消息</h3>
            <SketchButton size="small" @click="goChatManage(drawerUser.id)">
              查看全部
            </SketchButton>
          </header>
          <div v-if="drawerMessagesLoading" class="drawer-state">加载中…</div>
          <div v-else-if="drawerMessages.length === 0" class="drawer-state">该用户暂无消息</div>
          <div v-else class="drawer-list">
            <button
              v-for="msg in drawerMessages"
              :key="msg.id"
              type="button"
              class="drawer-item drawer-item--message"
              @click="goChatManage(drawerUser.id)"
            >
              <p class="drawer-message__preview">
                {{ msg.messagePreview || '' }}
              </p>
              <div class="drawer-item__meta">
                <SketchTag :variant="msg.messageType === 'user' ? 'outline' : 'dashed'" size="small">
                  {{ msg.messageType === 'user' ? '用户消息' : 'AI消息' }}
                </SketchTag>
                <span>{{ msg.appName || '未命名应用' }}</span>
                <code>{{ dayjs(msg.createTime).format('MM-DD HH:mm') }}</code>
              </div>
            </button>
          </div>
        </section>
      </template>
    </a-drawer>

    <a-modal
      v-model:open="userModalOpen"
      :title="isEditingUser ? '编辑用户' : '新增用户'"
      :confirm-loading="savingUser"
      :ok-text="isEditingUser ? '保存' : '创建'"
      cancel-text="取消"
      @ok="submitUser"
    >
      <div class="user-modal-form">
        <label class="user-modal-field">
          <span class="user-modal-field__label">账号</span>
          <SketchInput
            v-model:value="userForm.userAccount"
            :disabled="isEditingUser"
            :maxlength="32"
            placeholder="登录账号，至少 4 位"
            aria-label="用户账号"
          />
        </label>
        <label class="user-modal-field">
          <span class="user-modal-field__label">用户名</span>
          <SketchInput
            v-model:value="userForm.userName"
            :maxlength="20"
            show-count
            placeholder="展示名称"
            aria-label="用户名"
          />
        </label>
        <label class="user-modal-field">
          <span class="user-modal-field__label">角色</span>
          <a-select
            v-model:value="userForm.userRole"
            :options="roleOptions"
            style="width: 100%"
            aria-label="用户角色"
          />
        </label>
        <label class="user-modal-field">
          <span class="user-modal-field__label">简介</span>
          <SketchTextarea
            v-model:value="userForm.userProfile"
            :rows="3"
            :maxlength="200"
            show-count
            resize="none"
            placeholder="选填"
            aria-label="用户简介"
          />
        </label>
        <p v-if="!isEditingUser" class="user-modal-hint">
          新用户默认密码为 12345678，请提醒用户登录后尽快修改。
        </p>
      </div>
    </a-modal>
  </div>
</template>

<style scoped>
.empty-cell {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.user-cell {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.user-cell__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 1px;
}

.user-cell__name,
.user-cell__sub {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-cell__name {
  color: var(--cl-ink);
  font-weight: 600;
}

.user-cell__sub {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

#userManagePage :deep(.user-toolbar) {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

#userManagePage :deep(.user-toolbar .admin-filter-form) {
  min-width: 0;
  flex: 1;
}

.date-range-picker {
  width: 260px !important;
}

.user-modal-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 4px;
}

.user-modal-field {
  display: block;
}

.user-modal-field__label {
  display: block;
  margin-bottom: 6px;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
}

.user-modal-hint {
  margin: 0;
  padding: 9px 11px;
  border: 1px dashed var(--cl-border-strong);
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.6;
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

.drawer-section:last-child {
  margin-bottom: 0;
  border-bottom: 0;
}

.drawer-section__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.drawer-section__head h3 {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
}

.drawer-profile {
  display: flex;
  align-items: center;
  gap: 12px;
}

.drawer-profile__name {
  margin-bottom: 4px;
  font-size: 15px;
  font-weight: 700;
}

.drawer-meta {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  margin: 12px 0 0;
  font-size: 12px;
}

.drawer-meta > div {
  display: flex;
  min-width: 0;
  gap: 8px;
}

.drawer-meta__full {
  grid-column: 1 / -1;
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

.drawer-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.drawer-item {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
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
  align-items: center;
  gap: 8px;
}

.drawer-item__title {
  overflow: hidden;
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer-item__meta {
  display: flex;
  flex: none;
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

.drawer-item--message {
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
}

.drawer-message__preview {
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
