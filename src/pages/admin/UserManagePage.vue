<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Modal, message } from 'ant-design-vue'
import dayjs from 'dayjs'
import { Plus, Search } from 'lucide-vue-next'
import { listAppVoByPageByAdmin } from '@/api/appController'
import { addUser, deleteUser, listUserVoByPage, updateUser } from '@/api/userController.ts'
import { readQueryInt, readQueryString } from '@/utils/query'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const columns = [
  {
    title: 'ID',
    dataIndex: 'id',
  },
  {
    title: '账号',
    dataIndex: 'userAccount',
  },
  {
    title: '用户名',
    dataIndex: 'userName',
  },
  {
    title: '头像',
    dataIndex: 'userAvatar',
  },
  {
    title: '简介',
    dataIndex: 'userProfile',
  },
  {
    title: '用户角色',
    dataIndex: 'userRole',
  },
  {
    title: '创建时间',
    dataIndex: 'createTime',
  },
  {
    title: '操作',
    key: 'action',
    width: 150,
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

const searchParams = reactive<API.UserQueryRequest>({
  pageNum: readQueryInt(route.query.pageNum, 1),
  pageSize: readQueryInt(route.query.pageSize, 10),
  userAccount: readQueryString(route.query.userAccount) || undefined,
  userName: readQueryString(route.query.userName) || undefined,
})

const buildRouteQuery = () => {
  const query: Record<string, string> = {}
  if (searchParams.pageNum && searchParams.pageNum !== 1) query.pageNum = String(searchParams.pageNum)
  if (searchParams.pageSize && searchParams.pageSize !== 10) {
    query.pageSize = String(searchParams.pageSize)
  }
  if (searchParams.userAccount) query.userAccount = searchParams.userAccount
  if (searchParams.userName) query.userName = searchParams.userName
  return query
}

const syncRouteQuery = () => {
  void router.replace({ path: route.path, query: buildRouteQuery() }).catch(() => undefined)
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await listUserVoByPage({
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
    const pageNum = readQueryInt(route.query.pageNum, 1)
    const pageSize = readQueryInt(route.query.pageSize, 10)
    const userAccount = readQueryString(route.query.userAccount)
    const userName = readQueryString(route.query.userName)
    const same =
      pageNum === searchParams.pageNum &&
      pageSize === searchParams.pageSize &&
      userAccount === (searchParams.userAccount || '') &&
      userName === (searchParams.userName || '')
    if (same) return
    searchParams.pageNum = pageNum
    searchParams.pageSize = pageSize
    searchParams.userAccount = userAccount
    searchParams.userName = userName
    fetchData()
  },
)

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
          查看平台账号、角色与创建信息，维护异常用户记录。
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
        :scroll="{ x: 980 }"
        @change="doTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'userAvatar'">
            <a-image
              v-if="record.userAvatar"
              :src="record.userAvatar"
              :width="48"
              class="user-table-avatar"
            />
            <span v-else class="empty-cell">未设置</span>
          </template>
          <template v-else-if="column.dataIndex === 'userRole'">
            <SketchTag :variant="record.userRole === 'admin' ? 'solid' : 'outline'">
              {{ record.userRole === 'admin' ? '管理员' : '普通用户' }}
            </SketchTag>
          </template>
          <template v-else-if="column.dataIndex === 'createTime'">
            {{ dayjs(record.createTime).format('YYYY-MM-DD HH:mm:ss') }}
          </template>
          <template v-else-if="column.key === 'action'">
            <div class="admin-table-actions">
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
            description="调整账号或用户名条件后再试一次。"
          />
        </template>
      </a-table>

      <div class="admin-table-note">
        <span class="admin-mobile-hint">表格较宽，建议横屏或桌面端操作。</span>
        <span>用户数据来自现有管理接口，仅展示维护所需字段。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>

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
          <span>账号</span>
          <SketchInput
            v-model:value="userForm.userAccount"
            :disabled="isEditingUser"
            :maxlength="32"
            placeholder="登录账号，至少 4 位"
            aria-label="用户账号"
          />
        </label>
        <label class="user-modal-field">
          <span>用户名</span>
          <SketchInput
            v-model:value="userForm.userName"
            :maxlength="20"
            show-count
            placeholder="展示名称"
            aria-label="用户名"
          />
        </label>
        <label class="user-modal-field">
          <span>角色</span>
          <a-select
            v-model:value="userForm.userRole"
            :options="roleOptions"
            style="width: 100%"
            aria-label="用户角色"
          />
        </label>
        <label class="user-modal-field">
          <span>简介</span>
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

:deep(.user-table-avatar img) {
  border-radius: var(--cl-radius-sm);
  object-fit: cover;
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

.user-modal-field > span {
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
  font-size: 11px;
  line-height: 1.6;
}
</style>