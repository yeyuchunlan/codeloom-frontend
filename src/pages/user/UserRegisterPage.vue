<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowRight } from 'lucide-vue-next'
import { userRegister } from '@/api/userController.ts'
import AuthShell from '@/components/AuthShell.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchPasswordInput from '@/components/ui/SketchPasswordInput.vue'

const router = useRouter()
const submitting = ref(false)

const formState = reactive<API.UserRegisterRequest>({
  userAccount: '',
  userPassword: '',
  checkPassword: '',
})

const validateCheckPassword = async (_rule: unknown, value: string) => {
  if (value && value !== formState.userPassword) {
    throw new Error('两次输入密码不一致')
  }
}

const handleSubmit = async (values: API.UserRegisterRequest) => {
  if (submitting.value) return
  submitting.value = true
  try {
    const res = await userRegister(values)
    if (res.data.code === 0) {
      message.success('注册成功')
      router.push({
        path: '/user/login',
        replace: true,
      })
    } else {
      message.error('注册失败，' + res.data.message)
    }
  } catch (error) {
    console.error('注册失败：', error)
    message.error('注册失败，请检查网络后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <AuthShell
    kicker="CodeLoom / New app"
    title="给想法一个起点"
    description="创建账号，用一句话描述你想要的应用，然后和 AI 一起把它做出来。"
    mobile-title="创建账号"
  >
    <template #panel-title>
      <div>
        <h2 class="form-title">创建账号</h2>
        <p class="form-caption">从第一张草图到可部署应用</p>
      </div>
    </template>

    <a-form
      :model="formState"
      name="register"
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
          id="register-account"
          v-model:value="formState.userAccount"
          name="userAccount"
          autocomplete="username"
          placeholder="设置你的账号"
          aria-label="账号"
        />
      </a-form-item>

      <a-form-item
        label="密码"
        name="userPassword"
        :rules="[
          { required: true, message: '请输入密码' },
          { min: 8, message: '密码不能小于 8 位' },
        ]"
      >
        <SketchPasswordInput
          id="register-password"
          v-model:value="formState.userPassword"
          name="userPassword"
          autocomplete="new-password"
          placeholder="至少 8 位字符"
          aria-label="密码"
        />
      </a-form-item>

      <a-form-item
        label="确认密码"
        name="checkPassword"
        :rules="[
          { required: true, message: '请确认密码' },
          { min: 8, message: '密码不能小于 8 位' },
          { validator: validateCheckPassword },
        ]"
      >
        <SketchPasswordInput
          id="register-password-confirm"
          v-model:value="formState.checkPassword"
          name="checkPassword"
          autocomplete="new-password"
          placeholder="再次输入密码"
          aria-label="确认密码"
        />
      </a-form-item>

      <a-form-item class="form-submit">
        <SketchButton variant="primary" size="large" html-type="submit" block :loading="submitting">
          创建账号
          <template #icon>
            <ArrowRight />
          </template>
        </SketchButton>
      </a-form-item>
    </a-form>

    <p class="form-note">账号信息只用于登录和保存你的应用项目。</p>

    <div class="auth-switch">
      <span>已经有账号？</span>
      <RouterLink to="/user/login" class="auth-switch__link">
        返回登录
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
  margin-bottom: 18px;
}

.auth-form :deep(.ant-form-item-label > label) {
  height: auto;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
}

.form-submit {
  margin-top: 24px;
  margin-bottom: 0 !important;
}

.form-note {
  margin: 14px 0 0;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.auth-switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 24px;
  padding-top: 18px;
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
