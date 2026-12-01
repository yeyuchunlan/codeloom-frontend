<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { type MenuProps } from 'ant-design-vue'
import { Activity, LayoutDashboard, MessageSquare, Users } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser.ts'
import BrandLogo from '@/components/BrandLogo.vue'
import UserMenu from '@/components/UserMenu.vue'

const loginUserStore = useLoginUserStore()
const router = useRouter()
const route = useRoute()
const selectedKeys = ref<string[]>(['/'])
const isAdmin = computed(() => Boolean(route.meta.admin))

watch(
  () => route.path,
  (path) => {
    selectedKeys.value = [path]
  },
  { immediate: true },
)

const originItems = [
  {
    key: '/',
    icon: () => h(LayoutDashboard),
    label: '工作台',
    title: '工作台',
  },
  {
    key: '/admin/userManage',
    icon: () => h(Users),
    label: '用户管理',
    title: '用户管理',
  },
  {
    key: '/admin/appManage',
    icon: () => h(LayoutDashboard),
    label: '应用管理',
    title: '应用管理',
  },
  {
    key: '/admin/chatManage',
    icon: () => h(MessageSquare),
    label: '对话管理',
    title: '对话管理',
  },
  {
    key: '/admin/eventManage',
    icon: () => h(Activity),
    label: '生成事件',
    title: '生成事件',
  },
]

const filterMenus = (menus = [] as MenuProps['items']) => {
  return menus?.filter((menu) => {
    const menuKey = menu?.key as string
    if (menuKey?.startsWith('/admin')) {
      const loginUser = loginUserStore.loginUser
      return Boolean(loginUser?.id && loginUser.userRole === 'admin')
    }
    return true
  })
}

const menuItems = computed<MenuProps['items']>(() => filterMenus(originItems))

const handleMenuClick: MenuProps['onClick'] = (event) => {
  const key = event.key as string
  if (key.startsWith('/')) {
    router.push(key)
  }
}

const goToLogin = () => {
  router.push({ path: '/user/login', query: { redirect: route.fullPath } })
}
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner cl-container" :class="{ 'site-header__inner--wide': isAdmin }">
      <RouterLink to="/" class="site-brand" aria-label="CodeLoom 首页">
        <BrandLogo />
      </RouterLink>

      <nav class="site-nav" aria-label="主导航">
        <a-menu
          v-model:selectedKeys="selectedKeys"
          mode="horizontal"
          :items="menuItems"
          class="site-menu"
          @click="handleMenuClick"
        />
      </nav>

      <div class="site-actions">
        <UserMenu v-if="loginUserStore.loginUser.id" />
        <button v-else type="button" class="header-login" @click="goToLogin">登录</button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  z-index: 50;
  top: 0;
  border-bottom: 1px solid var(--cl-border);
  background: rgba(248, 247, 242, 0.96);
}

.site-header__inner {
  display: flex;
  min-height: var(--cl-header-height);
  align-items: center;
  gap: 24px;
}

.site-header__inner--wide {
  width: min(calc(100% - 64px), 1680px);
}

.site-brand {
  flex: none;
  color: var(--cl-ink);
  text-decoration: none;
}

.site-nav {
  min-width: 0;
  flex: 1;
}

.site-menu {
  min-width: 0;
  justify-content: center;
  border-bottom: 0 !important;
  background: transparent;
  font-size: 13px;
  font-weight: 560;
}

.site-menu :deep(.ant-menu-item) {
  height: var(--cl-header-height);
  padding-inline: 12px;
  line-height: var(--cl-header-height);
}

.site-menu :deep(.ant-menu-item::after) {
  display: none;
}

.site-menu :deep(.ant-menu-item .anticon),
.site-menu :deep(.ant-menu-item svg) {
  width: 15px;
  height: 15px;
  stroke-width: 1.7;
}

.site-actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 10px;
}

.header-login {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  padding: 8px 15px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 620;
  cursor: pointer;
  transition:
    background-color var(--cl-duration) var(--cl-ease),
    border-color var(--cl-duration) var(--cl-ease);
}

.header-login:hover {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

@media (max-width: 900px) {
  .site-header__inner {
    flex-wrap: wrap;
    gap: 10px;
    padding-block: 10px;
  }

  .site-nav {
    order: 3;
    width: 100%;
    flex: 1 1 100%;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .site-nav::-webkit-scrollbar {
    display: none;
  }

  .site-menu {
    justify-content: flex-start;
  }

  .site-menu :deep(.ant-menu-item) {
    height: 44px;
    line-height: 44px;
  }

  .site-actions {
    margin-left: auto;
  }

  .header-login {
    min-height: 44px;
  }
}

@media (max-width: 520px) {
  .site-header__inner {
    width: calc(100% - 24px);
  }

  .site-brand {
    display: inline-flex;
    min-height: 44px;
    align-items: center;
  }

  .site-brand :deep(.brand-logo__wordmark) {
    display: none;
  }
}
</style>