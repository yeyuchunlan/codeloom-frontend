<script setup lang="ts">
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ChevronDown, FolderOpen, LogOut, UserRound } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser.ts'
import { userLogout } from '@/api/userController.ts'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'

withDefaults(
  defineProps<{
    showName?: boolean
  }>(),
  {
    showName: true,
  },
)

const loginUserStore = useLoginUserStore()
const router = useRouter()

const doLogout = async () => {
  try {
    const res = await userLogout()
    if (res.data.code === 0) {
      loginUserStore.setLoginUser({
        userName: '未登录',
      })
      message.success('退出登录成功')
      await router.push('/user/login')
    } else {
      message.error('退出登录失败，' + res.data.message)
    }
  } catch (error) {
    console.error('退出登录失败：', error)
    message.error('退出登录失败，请检查网络后重试')
  }
}
</script>

<template>
  <a-dropdown :trigger="['click']" placement="bottomRight">
    <button type="button" class="user-menu-trigger">
      <SketchAvatar
        :src="loginUserStore.loginUser.userAvatar"
        :name="loginUserStore.loginUser.userName || '用户'"
        size="small"
      />
      <span v-if="showName" class="user-menu-trigger__name">
        {{ loginUserStore.loginUser.userName ?? '无名' }}
      </span>
      <ChevronDown class="user-menu-trigger__chevron" aria-hidden="true" />
    </button>
    <template #overlay>
      <a-menu>
        <a-menu-item key="my-apps" @click="router.push('/my/apps')">
          <FolderOpen aria-hidden="true" class="user-menu-logout-icon" />
          我的应用
        </a-menu-item>
        <a-menu-item key="profile" @click="router.push('/user/profile')">
          <UserRound aria-hidden="true" class="user-menu-logout-icon" />
          个人中心
        </a-menu-item>
        <a-menu-item key="logout" @click="doLogout">
          <LogOut aria-hidden="true" class="user-menu-logout-icon" />
          退出登录
        </a-menu-item>
      </a-menu>
    </template>
  </a-dropdown>
</template>

<style scoped>
.user-menu-trigger {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 3px 7px 3px 3px;
  border: 1px solid transparent;
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    background-color var(--cl-duration-fast) var(--cl-ease),
    border-color var(--cl-duration-fast) var(--cl-ease);
}

.user-menu-trigger:hover {
  border-color: var(--cl-border);
  background: rgba(255, 255, 255, 0.55);
}

.user-menu-trigger__name {
  max-width: 92px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-menu-trigger__chevron {
  width: 13px;
  height: 13px;
  color: var(--cl-muted-strong);
}

.user-menu-logout-icon {
  width: 15px;
  height: 15px;
  margin-right: 7px;
  vertical-align: -3px;
}

@media (max-width: 768px) {
  .user-menu-trigger {
    min-height: 44px;
  }
}

@media (max-width: 768px) {
  .user-menu-trigger__name {
    display: none;
  }
}
</style>