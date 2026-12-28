<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { ArrowLeft, ExternalLink, MessageSquare, RotateCcw, Save } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser'
import { getAppVoById, updateApp, updateAppByAdmin } from '@/api/appController'
import { FEATURED_PRIORITY, isFeaturedPriority } from '@/utils/appPriority'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { formatTime } from '@/utils/time'
import { useIsMobile } from '@/composables/useIsMobile'
import MobileTopBar from '@/components/mobile/MobileTopBar.vue'
import UserInfo from '@/components/UserInfo.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'
import { getStaticPreviewUrl } from '@/config/env'
import type { FormInstance } from 'ant-design-vue'

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()
const isMobile = useIsMobile()

const appInfo = ref<API.AppVO>()
const loading = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()

const formData = reactive({
  appName: '',
  cover: '',
  priority: 0,
  initPrompt: '',
  codeGenType: '',
  deployKey: '',
})

const isAdmin = computed(() => {
  return loginUserStore.loginUser.userRole === 'admin'
})

const rules = {
  appName: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { min: 1, max: 50, message: '应用名称长度在1-50个字符', trigger: 'blur' },
  ],
  cover: [{ type: 'url', message: '请输入有效的URL', trigger: 'blur' }],
  priority: [
    {
      type: 'number',
      min: FEATURED_PRIORITY,
      message: '精选度不能小于 99',
      trigger: 'blur',
    },
  ],
}

const fetchAppInfo = async () => {
  const id = route.params.id as string
  if (!id) {
    message.error('应用ID不存在')
    router.push('/')
    return
  }

  loading.value = true
  try {
    const res = await getAppVoById({ id: id as unknown as number })
    if (res.data.code === 0 && res.data.data) {
      appInfo.value = res.data.data

      if (!isAdmin.value && appInfo.value.userId !== loginUserStore.loginUser.id) {
        message.error('您没有权限编辑此应用')
        router.push('/')
        return
      }

      formData.appName = appInfo.value.appName || ''
      formData.cover = appInfo.value.cover || ''
      formData.priority = isFeaturedPriority(appInfo.value.priority)
        ? (appInfo.value.priority ?? FEATURED_PRIORITY)
        : 0
      formData.initPrompt = appInfo.value.initPrompt || ''
      formData.codeGenType = appInfo.value.codeGenType || ''
      formData.deployKey = appInfo.value.deployKey || ''
    } else {
      message.error('获取应用信息失败')
      router.push('/')
    }
  } catch (error) {
    console.error('获取应用信息失败：', error)
    message.error('获取应用信息失败')
    router.push('/')
  } finally {
    loading.value = false
  }
}

const handleSubmit = async () => {
  if (!appInfo.value?.id) return

  submitting.value = true
  try {
    let res
    if (isAdmin.value) {
      res = await updateAppByAdmin({
        id: appInfo.value.id,
        appName: formData.appName,
        cover: formData.cover,
        priority: formData.priority,
      })
    } else {
      res = await updateApp({
        id: appInfo.value.id,
        appName: formData.appName,
      })
    }

    if (res.data.code === 0) {
      message.success('修改成功')
      await fetchAppInfo()
    } else {
      message.error('修改失败：' + res.data.message)
    }
  } catch (error) {
    console.error('修改失败：', error)
    message.error('修改失败')
  } finally {
    submitting.value = false
  }
}

const resetForm = () => {
  if (appInfo.value) {
    formData.appName = appInfo.value.appName || ''
    formData.cover = appInfo.value.cover || ''
    formData.priority = isFeaturedPriority(appInfo.value.priority)
      ? (appInfo.value.priority ?? FEATURED_PRIORITY)
      : 0
  }
  formRef.value?.clearValidate()
}

const goToChat = () => {
  if (appInfo.value?.id) {
    router.push(`/app/chat/${appInfo.value.id}`)
  }
}

const openPreview = () => {
  if (appInfo.value?.codeGenType && appInfo.value?.id) {
    const url = getStaticPreviewUrl(appInfo.value.codeGenType, String(appInfo.value.id))
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

const goBack = () => {
  if (window.history.state?.back) {
    router.back()
    return
  }
  router.push('/')
}

onMounted(() => {
  fetchAppInfo()
})
</script>

<template>
  <MobileTopBar v-if="isMobile" title="编辑应用" @back="goBack" />
  <div id="appEditPage" class="edit-page cl-container">
    <header v-if="!isMobile" class="edit-header">
      <div>
        <button type="button" class="back-link" @click="goBack">
          <ArrowLeft aria-hidden="true" />
          返回上一页
        </button>
        <span class="cl-eyebrow edit-eyebrow">Application / Settings</span>
        <h1 class="edit-title">编辑应用信息</h1>
        <p class="edit-description">
          调整应用名称{{ isAdmin ? '、封面和精选度' : '' }}，生成内容与对话记录不会被修改。
        </p>
      </div>
      <SketchTag v-if="appInfo?.codeGenType" variant="dashed">
        {{ formatCodeGenType(appInfo.codeGenType) }}
      </SketchTag>
    </header>

    <div class="edit-layout">
      <SketchCard title="基本信息" :loading="loading" class="edit-form-card">
        <a-form
          ref="formRef"
          :model="formData"
          :rules="rules"
          layout="vertical"
          class="edit-form"
          @finish="handleSubmit"
        >
          <a-form-item label="应用名称" name="appName">
            <SketchInput
              v-model:value="formData.appName"
              placeholder="请输入应用名称"
              :maxlength="50"
              show-count
              aria-label="应用名称"
            />
          </a-form-item>

          <a-form-item
            v-if="isAdmin && !isMobile"
            label="应用封面"
            name="cover"
            extra="支持图片链接，建议尺寸：400 × 300"
          >
            <SketchInput
              v-model:value="formData.cover"
              placeholder="请输入封面图片链接"
              aria-label="应用封面图片链接"
            />
            <div v-if="formData.cover" class="cover-preview">
              <a-image
                :src="formData.cover"
                :width="220"
                :height="150"
                fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
              />
              <span>封面只影响展示，不改变应用实际页面。</span>
            </div>
          </a-form-item>

          <a-form-item
            v-if="isAdmin && !isMobile && isFeaturedPriority(formData.priority)"
            label="精选度"
            name="priority"
            extra="仅精选应用可调整，数字越大越靠前；取消精选请到应用管理页操作"
          >
            <a-input-number
              v-model:value="formData.priority"
              :min="FEATURED_PRIORITY"
              :max="2147483647"
              :precision="0"
              :step="1"
              class="priority-input"
            />
          </a-form-item>
          <a-form-item v-else-if="isAdmin && !isMobile" label="精选度">
            <span>未精选，请先在应用管理页设为精选后再调整。</span>
          </a-form-item>

          <div v-if="!isMobile" class="form-divider" aria-hidden="true">
            <span>只读信息</span>
          </div>

          <a-form-item v-if="!isMobile" label="初始提示词" name="initPrompt">
            <SketchTextarea
              v-model:value="formData.initPrompt"
              :rows="4"
              :maxlength="1000"
              show-count
              disabled
              aria-label="初始提示词，不可修改"
            />
            <div class="form-tip">初始提示词不可修改</div>
          </a-form-item>

          <div v-if="!isMobile" class="form-pair">
            <a-form-item label="生成类型" name="codeGenType">
              <SketchInput
                :value="formatCodeGenType(formData.codeGenType)"
                disabled
                aria-label="生成类型，不可修改"
              />
            </a-form-item>
            <a-form-item v-if="formData.deployKey" label="部署密钥" name="deployKey">
              <SketchInput :value="formData.deployKey" disabled aria-label="部署密钥，不可修改" />
            </a-form-item>
          </div>

          <div class="edit-actions">
            <SketchButton variant="primary" html-type="submit" :loading="submitting">
              保存修改
              <template #icon>
                <Save />
              </template>
            </SketchButton>
            <SketchButton variant="secondary" @click="resetForm">
              重置
              <template #icon>
                <RotateCcw />
              </template>
            </SketchButton>
            <SketchButton variant="text" @click="goToChat">
              进入对话
              <template #icon>
                <MessageSquare />
              </template>
            </SketchButton>
          </div>
        </a-form>
      </SketchCard>

      <aside v-if="!isMobile" class="edit-aside">
        <SketchCard title="应用信息">
          <dl class="info-list">
            <div class="info-row">
              <dt>应用 ID</dt>
              <dd class="mono-value">{{ appInfo?.id ?? '—' }}</dd>
            </div>
            <div class="info-row">
              <dt>创建者</dt>
              <dd><UserInfo :user="appInfo?.user" size="small" /></dd>
            </div>
            <div class="info-row">
              <dt>创建时间</dt>
              <dd>{{ formatTime(appInfo?.createTime) }}</dd>
            </div>
            <div class="info-row">
              <dt>更新时间</dt>
              <dd>{{ formatTime(appInfo?.updateTime) }}</dd>
            </div>
            <div class="info-row">
              <dt>部署时间</dt>
              <dd>{{ appInfo?.deployedTime ? formatTime(appInfo.deployedTime) : '未部署' }}</dd>
            </div>
            <div class="info-row">
              <dt>访问链接</dt>
              <dd>
                <SketchButton
                  v-if="appInfo?.deployKey"
                  variant="link"
                  size="small"
                  @click="openPreview"
                >
                  查看预览
                  <template #icon>
                    <ExternalLink />
                  </template>
                </SketchButton>
                <span v-else class="muted-value">未部署</span>
              </dd>
            </div>
          </dl>
        </SketchCard>

        <div class="aside-note">
          <span aria-hidden="true">IDEA / INFO</span>
          <p>应用信息只影响展示。页面内容仍在 AI 对话工作台中继续修改。</p>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.edit-page {
  padding-block: 38px 76px;
}

.edit-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 30px;
  padding-bottom: 24px;
  border-bottom: 1px dashed var(--cl-border);
}

.back-link {
  display: flex;
  width: max-content;
  min-height: 34px;
  align-items: center;
  gap: 6px;
  margin-bottom: 20px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  cursor: pointer;
}

.back-link:hover {
  color: var(--cl-ink);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.back-link svg {
  width: 14px;
  height: 14px;
}

.edit-eyebrow {
  display: flex;
  margin-bottom: 8px;
}

.edit-title {
  margin: 0 0 9px;
  font-size: clamp(30px, 3.6vw, 44px);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.edit-description {
  max-width: 640px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 14px;
}

.edit-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(280px, 0.8fr);
  align-items: start;
  gap: 24px;
}

.edit-form {
  display: grid;
  gap: 2px;
}

.edit-form :deep(.ant-form-item) {
  margin-bottom: 20px;
}

.edit-form :deep(.ant-form-item-label > label) {
  height: auto;
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 600;
}

.edit-form :deep(.ant-form-item-extra) {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.form-tip {
  margin-top: 6px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.form-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
}

.form-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 3px 0 22px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.form-divider::after {
  height: 1px;
  flex: 1;
  content: '';
  background: repeating-linear-gradient(90deg, var(--cl-border) 0 4px, transparent 4px 8px);
}

.priority-input {
  width: 200px;
}

.cover-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 12px;
  margin-top: 12px;
}

.cover-preview span {
  max-width: 220px;
  padding-bottom: 4px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.edit-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 4px;
  padding-top: 20px;
  border-top: 1px dashed var(--cl-border);
}

.edit-aside {
  display: grid;
  gap: 18px;
}

.info-list {
  display: grid;
  margin: 0;
}

.info-row {
  display: grid;
  grid-template-columns: 86px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  padding-block: 12px;
  border-bottom: 1px dashed var(--cl-border);
  font-size: 12px;
}

.info-row:first-child {
  padding-top: 0;
}

.info-row:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.info-row dt {
  color: var(--cl-muted-strong);
}

.info-row dd {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
  color: var(--cl-ink);
}

.mono-value {
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.muted-value {
  color: var(--cl-muted-strong);
}

.aside-note {
  padding: 16px 18px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-sm);
}

.aside-note span {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.08em;
}

.aside-note p {
  margin: 7px 0 0;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 900px) {
  .edit-layout {
    grid-template-columns: 1fr;
  }

  .edit-header {
    align-items: flex-start;
    flex-direction: column;
  }
}

@media (max-width: 768px) {
  .edit-page {
    padding-block: 26px 56px;
  }

  .form-pair {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .priority-input {
    width: 100%;
  }

  .edit-actions > * {
    flex: 1 1 140px;
  }

  .back-link {
    min-height: 44px;
  }
}

@media (max-width: 768px) {
  .edit-page {
    padding-block: 12px calc(48px + var(--cl-safe-bottom));
  }

  .edit-form :deep(input),
  .edit-form :deep(textarea) {
    font-size: 16px;
  }

  .edit-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .edit-actions > * {
    width: 100%;
    flex: none;
  }
}
</style>
