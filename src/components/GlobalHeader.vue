<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Activity, LayoutDashboard, Menu, MessageSquare, PanelsTopLeft, Users } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser.ts'
import BrandLogo from '@/components/BrandLogo.vue'
import UserMenu from '@/components/UserMenu.vue'

const loginUserStore = useLoginUserStore()
const router = useRouter()
const route = useRoute()
const menuOpen = ref(false)

watch(
  () => route.path,
  () => {
    menuOpen.value = false
  },
)

const originItems = [
  {
    key: '/',
    icon: LayoutDashboard,
    label: '工作台',
    title: '工作台',
  },
  {
    key: '/admin/userManage',
    icon: Users,
    label: '用户管理',
    title: '用户管理',
  },
  {
    key: '/admin/appManage',
    icon: PanelsTopLeft,
    label: '应用管理',
    title: '应用管理',
  },
  {
    key: '/admin/chatManage',
    icon: MessageSquare,
    label: '对话管理',
    title: '对话管理',
  },
  {
    key: '/admin/eventManage',
    icon: Activity,
    label: '生成事件',
    title: '生成事件',
  },
]

const navItems = computed(() =>
  originItems.filter((item) => {
    if (item.key.startsWith('/admin')) {
      const loginUser = loginUserStore.loginUser
      return Boolean(loginUser?.id && loginUser.userRole === 'admin')
    }
    return true
  }),
)

const isActive = (key: string) =>
  route.path === key || (key !== '/' && route.path.startsWith(`${key}/`))

const goTo = (key: string) => {
  menuOpen.value = false
  if (route.path !== key) {
    void router.push(key)
  }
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
        <div class="site-nav__list">
          <button
            v-for="item in navItems"
            :key="item.key"
            type="button"
            class="site-nav__item"
            :class="{ 'site-nav__item--active': isActive(item.key) }"
            :aria-current="isActive(item.key) ? 'page' : undefined"
            :title="item.title"
            @click="goTo(item.key)"
          >
            <component :is="item.icon" class="site-nav__icon" aria-hidden="true" />
            <span>{{ item.label }}</span>
          </button>
        </div>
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
      <nav class="drawer-nav" aria-label="移动端导航">
        <button
          v-for="item in navItems"
          :key="item.key"
          type="button"
          class="drawer-nav__item"
          :class="{ 'drawer-nav__item--active': isActive(item.key) }"
          :aria-current="isActive(item.key) ? 'page' : undefined"
          @click="goTo(item.key)"
        >
          <component :is="item.icon" class="drawer-nav__icon" aria-hidden="true" />
          <span>{{ item.label }}</span>
        </button>
      </nav>
    </a-drawer>
  </header>
</template>

<style scoped>
.site-header {
  position: sticky;
  z-index: 50;
  top: 0;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-bg);
}

.site-header__inner {
  display: flex;
  min-height: var(--cl-header-height);
  align-items: center;
  gap: 20px;
}

.site-brand {
  flex: none;
  color: var(--cl-ink);
  text-decoration: none;
}

.site-nav {
  min-width: 0;
  flex: 1;
  overflow-x: auto;
  scrollbar-width: none;
}

.site-nav::-webkit-scrollbar {
  display: none;
}

.site-nav__list {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 4px;
}

.site-nav__item {
  display: inline-flex;
  min-height: 38px;
  flex: none;
  align-items: center;
  gap: 7px;
  padding: 7px 12px;
  border: 1px solid transparent;
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--cl-duration-fast) var(--cl-ease),
    border-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease);
}

.site-nav__item:hover {
  background: var(--cl-subtle);
  color: var(--cl-ink);
}

.site-nav__item--active,
.site-nav__item--active:hover {
  border-color: var(--cl-ink);
  background: var(--cl-ink);
  color: var(--cl-surface);
}

.site-nav__icon {
  width: 15px;
  height: 15px;
  flex: none;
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
    background-color var(--cl-duration-fast) var(--cl-ease),
    border-color var(--cl-duration-fast) var(--cl-ease);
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
  }

  .site-nav__item {
    min-height: 44px;
  }

  .site-actions {
    margin-left: auto;
  }

  .header-login {
    min-height: 44px;
  }
}

@media (max-width: 768px) {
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

.drawer-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.drawer-nav__item {
  display: flex;
  width: 100%;
  min-height: 44px;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1px solid transparent;
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 14px;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--cl-duration-fast) var(--cl-ease),
    border-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease);
}

.drawer-nav__item:hover {
  background: var(--cl-subtle);
  color: var(--cl-ink);
}

.drawer-nav__item--active,
.drawer-nav__item--active:hover {
  border-color: var(--cl-ink);
  background: var(--cl-ink);
  color: var(--cl-surface);
}

.drawer-nav__icon {
  width: 18px;
  height: 18px;
  flex: none;
  stroke-width: 1.7;
}
</style>
