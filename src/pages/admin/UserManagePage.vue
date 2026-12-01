<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import dayjs from 'dayjs'
import { Search } from 'lucide-vue-next'
import { deleteUser, listUserVoByPage } from '@/api/userController.ts'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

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
  },
]

const data = ref<API.UserVO[]>([])
const total = ref(0)
const loading = ref(false)

const searchParams = reactive<API.UserQueryRequest>({
  pageNum: 1,
  pageSize: 10,
})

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
  fetchData()
}

const doSearch = () => {
  searchParams.pageNum = 1
  fetchData()
}

const doDelete = async (id: string) => {
  if (!id) {
    return
  }
  const res = await deleteUser({ id: id as unknown as number })
  if (res.data.code === 0) {
    message.success('删除成功')
    fetchData()
  } else {
    message.error('删除失败')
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
      <div class="admin-toolbar">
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
              <SketchButton variant="danger" size="small" @click="doDelete(record.id)">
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
        <span>用户数据来自现有管理接口，仅展示维护所需字段。</span>
        <span>{{ total }} records</span>
      </div>
    </SketchCard>
  </div>
</template>

<style scoped>
.empty-cell {
  color: var(--cl-muted);
  font-size: 12px;
}

:deep(.user-table-avatar img) {
  border-radius: var(--cl-radius-sm);
  object-fit: cover;
}
</style>