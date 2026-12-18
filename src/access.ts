import { useLoginUserStore } from '@/stores/loginUser'
import { message } from 'ant-design-vue'
import router from '@/router'

// 是否为首次获取登录用户
let firstFetchLoginUser = true

/**
 * 全局权限校验
 */
router.beforeEach(async (to, from, next) => {
  const loginUserStore = useLoginUserStore()
  let loginUser = loginUserStore.loginUser
  // 确保页面刷新，首次加载时，能够等后端返回用户信息后再校验权限
  if (firstFetchLoginUser) {
    try {
      await loginUserStore.fetchLoginUser()
    } catch (error) {
      console.error('获取登录用户失败：', error)
      message.error('服务暂时不可用，部分功能可能无法使用')
    } finally {
      firstFetchLoginUser = false
    }
    loginUser = loginUserStore.loginUser
  }
  const toUrl = to.fullPath
  if (toUrl.startsWith('/admin')) {
    if (!loginUser || loginUser.userRole !== 'admin') {
      message.error('没有权限')
      next(`/user/login?redirect=${encodeURIComponent(to.fullPath)}`)
      return
    }
  }
  if (to.meta.auth && !loginUser?.id) {
    message.error('请先登录')
    next(`/user/login?redirect=${to.fullPath}`)
    return
  }
  next()
})
