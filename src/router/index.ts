import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: '主页',
      component: () => import('@/pages/HomePage.vue'),
    },
    {
      path: '/user/login',
      name: '用户登录',
      component: () => import('@/pages/user/UserLoginPage.vue'),
    },
    {
      path: '/user/register',
      name: '用户注册',
      component: () => import('@/pages/user/UserRegisterPage.vue'),
    },
    {
      path: '/user/profile',
      name: '个人中心',
      component: () => import('@/pages/user/UserProfilePage.vue'),
      meta: { auth: true },
    },
    {
      path: '/my/apps',
      name: '我的应用',
      component: () => import('@/pages/user/MyAppsPage.vue'),
      meta: { auth: true },
    },
    {
      path: '/admin/userManage',
      name: '用户管理',
      component: () => import('@/pages/admin/UserManagePage.vue'),
      meta: { admin: true },
    },
    {
      path: '/admin/appManage',
      name: '应用管理',
      component: () => import('@/pages/admin/AppManagePage.vue'),
      meta: { admin: true },
    },
    {
      path: '/admin/chatManage',
      name: '对话管理',
      component: () => import('@/pages/admin/ChatManagePage.vue'),
      meta: { admin: true },
    },
    {
      path: '/admin/eventManage',
      name: '生成事件',
      component: () => import('@/pages/admin/EventManagePage.vue'),
      meta: { admin: true },
    },
    {
      path: '/app/chat/:id',
      name: '应用对话',
      component: () => import('@/pages/app/AppChatPage.vue'),
      meta: { workspace: true },
    },
    {
      path: '/app/edit/:id',
      name: '编辑应用',
      component: () => import('@/pages/app/AppEditPage.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: '页面不存在',
      component: () => import('@/pages/NotFoundPage.vue'),
    },
  ],
})

// 实际滚动容器是 body，window.scrollTo 不生效
router.afterEach((to, from) => {
  nextTick(() => {
    const pathChanged = to.path !== from.path
    // 同页仅 query 变化（事件抽屉开关、轮次切换等）时保留滚动位置
    if (!pathChanged && to.hash === from.hash) return
    if (to.hash) {
      document
        .getElementById(to.hash.slice(1))
        ?.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'start',
        })
      return
    }
    document.body.scrollTop = 0
    document.documentElement.scrollTop = 0
  })
})

export default router
