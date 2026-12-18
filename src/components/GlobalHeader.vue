<script setup lang="ts">
import { computed, h, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { type MenuProps } from 'ant-design-vue'
import { Activity, LayoutDashboard, Menu, MessageSquare, PanelsTopLeft, Users } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser.ts'
import BrandLogo from '@/components/BrandLogo.vue'
import UserMenu from '@/components/UserMenu.vue'

const loginUserStore = useLoginUserStore()
const router = useRouter()
const route = useRoute()
const selectedKeys = ref<string[]>(['/'])
const menuOpen = ref(false)

watch(
  () => route.path,
  (path) => {
    selectedKeys.value = [path]
    menuOpen.value = false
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
    icon: () => h(PanelsTopLeft),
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

const onDrawerMenuClick: MenuProps['onClick'] = (event) => {
  menuOpen.value = false
  handleMenuClick(event)
}

const goToLogin = () => {
  router.push({ path: '/user/login', query: { redirect: route.fullPath } })
}
</script>

<template>
  <header class="site-header">
    <div class="site-header__inner cl-container">
      <button
        type="button"
        class="site-menu-toggle"
        aria-label="打开导航菜单"
        :aria-expanded="menuOpen"
        @click="menuOpen = true"
      >
        <Menu />
      </button>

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

    <a-drawer
      v-model:open="menuOpen"
      placement="left"
      :width="260"
      title="导航"
    >
      <a-menu
        v-model:selectedKeys="selectedKeys"
        mode="inline"
        :items="menuItems"
        class="site-drawer-menu"
        @click="onDrawerMenuClick"
      />
    </a-drawer>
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
  font-weight: 600;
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
  font-weight: 600;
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

.site-menu-toggle {
  display: none;
}

.site-drawer-menu {
  border-inline-end: 0 !important;
  background: transparent;
}

.site-drawer-menu :deep(.ant-menu-item) {
  height: 44px;
  line-height: 44px;
}

@media (max-width: 768px) {
  .site-header {
    padding-top: var(--cl-safe-top);
  }

  .site-header__inner {
    flex-wrap: nowrap;
    gap: 8px;
    min-height: 56px;
  }

  .site-menu-toggle {
    display: inline-flex;
    width: 44px;
    height: 44px;
    flex: none;
    align-items: center;
    justify-content: center;
    border: 1px solid transparent;
    border-radius: var(--cl-radius-sm);
    background: transparent;
    color: var(--cl-ink);
    cursor: pointer;
  }

  .site-menu-toggle svg {
    width: 20px;
    height: 20px;
    stroke-width: 1.7;
  }

  .site-nav {
    display: none;
  }

  .site-actions {
    margin-left: auto;
  }
}
</style>