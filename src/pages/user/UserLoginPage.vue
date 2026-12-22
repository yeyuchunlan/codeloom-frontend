<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowRight } from 'lucide-vue-next'
import { userLogin } from '@/api/userController.ts'
import { useLoginUserStore } from '@/stores/loginUser.ts'
import AuthShell from '@/components/AuthShell.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchPasswordInput from '@/components/ui/SketchPasswordInput.vue'

const formState = reactive<API.UserLoginRequest>({
  userAccount: '',
  userPassword: '',
})

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()
const submitting = ref(false)

const resolveRedirect = (redirect: unknown) => {
  if (typeof redirect !== 'string' || !redirect) return '/'
  if (/^https?:\/\//i.test(redirect)) {
    try {
      const url = new URL(redirect)
      return `${url.pathname}${url.search}${url.hash}`
    } catch {
      return '/'
    }
  }
  return redirect.startsWith('/') ? redirect : '/'
}

const handleSubmit = async (values: API.UserLoginRequest) => {
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await userLogin(values)
    if (res.data.code === 0 && res.data.data) {
      await loginUserStore.fetchLoginUser()
      message.success('登录成功')
      // replace 传完整字符串以保留 redirect 里的 query / hash
      await router.replace(resolveRedirect(route.query.redirect))
    } else {
      message.error('登录失败，' + res.data.message)
    }
  } catch {
    message.error('登录请求失败，请检查网络或清除本站 Cookie 后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthShell
    kicker="CodeLoom / Welcome back"
    title="回到你的创作现场"
    description="继续完善应用、预览生成结果，或者从一个全新的想法重新开始。"
    mobile-title="登录"
  >
    <template #panel-title>
      <div>
        <h2 class="form-title">登录</h2>
        <p class="form-caption">使用你的 CodeLoom 账号继续</p>
      </div>
    </template>

    <a-form
      :model="formState"
      name="login"
      layout="vertical"
      autocomplete="on"
      class="auth-form"
      @finish="handleSubmit"
    >
      <a-form-item
        label="账号"
        name="userAccount"
        :rules="[{ required: true, message: '请输入账号' }]"
      >
        <SketchInput
          id="login-account"
          v-model:value="formState.userAccount"
          name="userAccount"
          autocomplete="username"
          placeholder="请输入账号"
          aria-label="账号"
        />
      </a-form-item>

      <a-form-item
        label="密码"
        name="userPassword"
        :rules="[
          { required: true, message: '请输入密码' },
          { min: 8, message: '密码长度不能小于 8 位' },
        ]"
      >
        <SketchPasswordInput
          id="login-password"
          v-model:value="formState.userPassword"
          name="userPassword"
          autocomplete="current-password"
          placeholder="请输入密码"
          aria-label="密码"
        />
      </a-form-item>

      <div class="form-tools">
        <span class="form-hint">登录即代表你同意合理使用平台能力</span>
      </div>

      <a-form-item class="form-submit">
        <SketchButton variant="primary" size="large" html-type="submit" block :loading="submitting">
          登录
          <template #icon>
            <ArrowRight />
          </template>
        </SketchButton>
      </a-form-item>
    </a-form>

    <div class="auth-switch">
      <span>还没有账号？</span>
      <RouterLink to="/user/register" class="auth-switch__link">
        创建账号
        <ArrowRight aria-hidden="true" />
      </RouterLink>
    </div>
  </AuthShell>
</template>

<style scoped>
.form-title {
  margin: 0 0 3px;
  font-size: 25px;
  letter-spacing: -0.03em;
}

.form-caption {
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 13px;
}

.auth-form {
  margin-top: 2px;
}

.auth-form :deep(.ant-form-item) {
  margin-bottom: 20px;
}

.auth-form :deep(.ant-form-item-label > label) {
  height: auto;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
}

.form-tools {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 8px 16px;
  margin: -4px 0 20px;
}

.form-hint {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.form-submit {
  margin-bottom: 0 !important;
}

.auth-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px dashed var(--cl-border);
  color: var(--cl-muted-strong);
  font-size: 13px;
}

.auth-switch__link {
  display: inline-flex;
  min-height: 40px;
  align-items: center;
  gap: 6px;
  color: var(--cl-ink);
  font-weight: 700;
  text-decoration: none;
  text-underline-offset: 4px;
}

.auth-switch__link:hover {
  text-decoration: underline;
}

.auth-switch__link svg {
  width: 15px;
  height: 15px;
  transition: transform var(--cl-duration-fast) var(--cl-ease);
}

.auth-switch__link:hover svg {
  transform: translateX(3px);
}

@media (max-width: 768px) {
  .auth-switch__link {
    min-height: 44px;
  }
}
</style>
