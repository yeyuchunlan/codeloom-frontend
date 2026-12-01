import { nextTick } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import HomePage from '@/pages/HomePage.vue'
import UserLoginPage from '@/pages/user/UserLoginPage.vue'
import UserRegisterPage from '@/pages/user/UserRegisterPage.vue'
import UserManagePage from '@/pages/admin/UserManagePage.vue'
import AppManagePage from '@/pages/admin/AppManagePage.vue'
import AppChatPage from '@/pages/app/AppChatPage.vue'
import AppEditPage from '@/pages/app/AppEditPage.vue'
import ChatManagePage from "@/pages/admin/ChatManagePage.vue";
import EventManagePage from '@/pages/admin/EventManagePage.vue'
import NotFoundPage from '@/pages/NotFoundPage.vue'
import UserProfilePage from '@/pages/user/UserProfilePage.vue'

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: '主页',
      component: HomePage,
    },
    {
      path: '/user/login',
      name: '用户登录',
      component: UserLoginPage,
    },
    {
      path: '/user/register',
      name: '用户注册',
      component: UserRegisterPage,
    },
    {
      path: '/user/profile',
      name: '个人中心',
      component: UserProfilePage,
      meta: { auth: true },
    },
    {
      path: '/admin/userManage',
      name: '用户管理',
      component: UserManagePage,
      meta: { admin: true },
    },
    {
      path: '/admin/appManage',
      name: '应用管理',
      component: AppManagePage,
      meta: { admin: true },
    },
    {
      path: '/admin/chatManage',
      name: '对话管理',
      component: ChatManagePage,
      meta: { admin: true },
    },
    {
      path: '/admin/eventManage',
      name: '生成事件',
      component: EventManagePage,
      meta: { admin: true },
    },
    {
      path: '/app/chat/:id',
      name: '应用对话',
      component: AppChatPage,
      meta: { workspace: true },
    },
    {
      path: '/app/edit/:id',
      name: '编辑应用',
      component: AppEditPage,
    },
    {
      path: '/:pathMatch(.*)*',
      name: '页面不存在',
      component: NotFoundPage,
    },
  ],
})

// 实际滚动容器是 body，window.scrollTo 不生效
router.afterEach((to) => {
  nextTick(() => {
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
