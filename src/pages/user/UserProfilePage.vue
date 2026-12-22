<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { Camera, KeyRound, Save } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser'
import { updatePassword, updateSelf } from '@/api/userController'
import { listMyTurns } from '@/api/chatHistoryController'
import { uploadAvatar } from '@/api/manual/upload'
import { formatTime } from '@/utils/time'
import { useIsMobile } from '@/composables/useIsMobile'
import MobileTopBar from '@/components/mobile/MobileTopBar.vue'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchPasswordInput from '@/components/ui/SketchPasswordInput.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const loginUserStore = useLoginUserStore()
const router = useRouter()
const isMobile = useIsMobile()

const profileForm = reactive({
  userName: '',
  userProfile: '',
})
const avatarInput = ref<HTMLInputElement>()
const avatarFile = ref<File>()
const avatarPreview = ref('')
const savingProfile = ref(false)

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  checkPassword: '',
})
const savingPassword = ref(false)

// ---------- 生成历史 ----------

const HISTORY_PAGE_SIZE = 10
const turns = ref<API.MyTurnVO[]>([])
const historyLoading = ref(true)
const historyLoadingMore = ref(false)
const historyError = ref(false)
const historyHasMore = ref(false)

const loadTurns = async (append = false) => {
  if (append && (historyLoadingMore.value || !historyHasMore.value)) return
  const lastCreateTime = append ? turns.value[turns.value.length - 1]?.createTime : undefined
  if (append) {
    historyLoadingMore.value = true
  } else {
    historyLoading.value = true
  }
  historyError.value = false
  try {
    const res = await listMyTurns({ pageSize: HISTORY_PAGE_SIZE, lastCreateTime })
    if (res.data.code === 0 && res.data.data) {
      const records = res.data.data.records ?? []
      turns.value = append ? [...turns.value, ...records] : records
      historyHasMore.value = records.length === HISTORY_PAGE_SIZE
    } else if (append) {
      message.error('加载更多失败：' + res.data.message)
    } else {
      historyError.value = true
    }
  } catch (error) {
    console.error('加载生成历史失败：', error)
    if (append) {
      message.error('加载更多失败，请重试')
    } else {
      historyError.value = true
    }
  } finally {
    historyLoading.value = false
    historyLoadingMore.value = false
  }
}

const openTurn = (turn: API.MyTurnVO) => {
  if (turn.appId) {
    void router.push(`/app/chat/${turn.appId}`)
  }
}

const fillFromLoginUser = () => {
  profileForm.userName = loginUserStore.loginUser.userName || ''
  profileForm.userProfile = loginUserStore.loginUser.userProfile || ''
}

onMounted(async () => {
  if (!loginUserStore.loginUser.id) {
    await loginUserStore.fetchLoginUser().catch(() => undefined)
  }
  fillFromLoginUser()
  void loadTurns()
})

onBeforeUnmount(() => {
  if (avatarPreview.value) {
    URL.revokeObjectURL(avatarPreview.value)
  }
})

const pickAvatar = () => {
  avatarInput.value?.click()
}

const onAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!AVATAR_TYPES.includes(file.type)) {
    message.warning('仅支持 jpg/png/webp/gif 图片')
    return
  }
  if (file.size > AVATAR_MAX_BYTES) {
    message.warning('头像大小不能超过 2MB')
    return
  }
  if (avatarPreview.value) {
    URL.revokeObjectURL(avatarPreview.value)
  }
  avatarFile.value = file
  avatarPreview.value = URL.createObjectURL(file)
}

const saveProfile = async () => {
  const userName = profileForm.userName.trim()
  if (!userName) {
    message.warning('昵称不能为空')
    return
  }
  savingProfile.value = true
  try {
    let avatarUrl = loginUserStore.loginUser.userAvatar
    if (avatarFile.value) {
      const uploadRes = await uploadAvatar(avatarFile.value)
      if (uploadRes.data.code !== 0 || !uploadRes.data.data) {
        message.error('头像上传失败：' + uploadRes.data.message)
        return
      }
      avatarUrl = uploadRes.data.data
    }
    const res = await updateSelf({
      userName,
      userProfile: profileForm.userProfile.trim(),
      userAvatar: avatarUrl || undefined,
    })
    if (res.data.code === 0) {
      message.success('资料已保存')
      await loginUserStore.fetchLoginUser()
      fillFromLoginUser()
      avatarFile.value = undefined
      if (avatarPreview.value) {
        URL.revokeObjectURL(avatarPreview.value)
        avatarPreview.value = ''
      }
    } else {
      message.error('保存失败：' + res.data.message)
    }
  } catch (error) {
    console.error('保存资料失败：', error)
    message.error('保存失败，请重试')
  } finally {
    savingProfile.value = false
  }
}

const savePassword = async () => {
  const { oldPassword, newPassword, checkPassword } = passwordForm
  if (!oldPassword || !newPassword || !checkPassword) {
    message.warning('请填写完整的密码信息')
    return
  }
  if (newPassword.length < 8) {
    message.warning('新密码至少 8 位')
    return
  }
  if (newPassword !== checkPassword) {
    message.warning('两次输入的新密码不一致')
    return
  }
  savingPassword.value = true
  try {
    const res = await updatePassword({ oldPassword, newPassword, checkPassword })
    if (res.data.code === 0) {
      message.success('密码已修改')
      passwordForm.oldPassword = ''
      passwordForm.newPassword = ''
      passwordForm.checkPassword = ''
    } else {
      message.error('修改失败：' + res.data.message)
    }
  } catch (error) {
    console.error('修改密码失败：', error)
    message.error('修改失败，请重试')
  } finally {
    savingPassword.value = false
  }
}
</script>

<template>
  <MobileTopBar
    v-if="isMobile"
    title="个人中心"
    @back="router.push('/')"
  />
  <div id="userProfilePage" class="cl-container">
    <header class="profile-header">
      <span class="cl-eyebrow">Account / 04</span>
      <h1 class="profile-title">个人中心</h1>
      <p class="profile-description">
        管理你的头像、昵称与简介；修改密码时需要先验证旧密码。
      </p>
    </header>

    <div class="profile-grid">
      <SketchCard title="基本资料">
        <div class="avatar-row">
          <SketchAvatar
            :src="avatarPreview || loginUserStore.loginUser.userAvatar"
            :name="profileForm.userName || '用户'"
            :size="72"
          />
          <div class="avatar-actions">
            <SketchButton size="small" @click="pickAvatar">
              <template #icon>
                <Camera />
              </template>
              选择头像
            </SketchButton>
            <span class="avatar-hint">jpg / png / webp / gif，最大 2MB；保存时上传</span>
          </div>
          <input
            ref="avatarInput"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            class="avatar-input"
            @change="onAvatarChange"
          />
        </div>

        <label class="profile-field">
          <span class="profile-field__label">昵称</span>
          <SketchInput
            v-model:value="profileForm.userName"
            :maxlength="20"
            show-count
            placeholder="输入昵称"
            aria-label="昵称"
          />
        </label>

        <label class="profile-field">
          <span class="profile-field__label">简介</span>
          <SketchTextarea
            v-model:value="profileForm.userProfile"
            :rows="4"
            :maxlength="200"
            show-count
            resize="none"
            placeholder="介绍一下自己（选填）"
            aria-label="个人简介"
          />
        </label>

        <div class="profile-actions">
          <SketchButton variant="primary" :loading="savingProfile" @click="saveProfile">
            <template #icon>
              <Save />
            </template>
            保存资料
          </SketchButton>
        </div>
      </SketchCard>

      <SketchCard title="修改密码">
        <div class="password-note">
          <KeyRound aria-hidden="true" />
          <span>新密码至少 8 位，修改后请使用新密码重新登录。</span>
        </div>

        <label class="profile-field">
          <span class="profile-field__label">旧密码</span>
          <SketchPasswordInput
            v-model:value="passwordForm.oldPassword"
            placeholder="输入当前密码"
            autocomplete="current-password"
            aria-label="旧密码"
          />
        </label>
        <label class="profile-field">
          <span class="profile-field__label">新密码</span>
          <SketchPasswordInput
            v-model:value="passwordForm.newPassword"
            placeholder="至少 8 位"
            autocomplete="new-password"
            aria-label="新密码"
          />
        </label>
        <label class="profile-field">
          <span class="profile-field__label">确认新密码</span>
          <SketchPasswordInput
            v-model:value="passwordForm.checkPassword"
            placeholder="再次输入新密码"
            autocomplete="new-password"
            aria-label="确认新密码"
          />
        </label>

        <div class="profile-actions">
          <SketchButton :loading="savingPassword" @click="savePassword">
            修改密码
          </SketchButton>
        </div>
      </SketchCard>
    </div>

    <SketchCard title="生成历史" class="history-card">
      <template #extra>
        <span class="history-hint">按时间倒序 · 仅展示当前账号的提示词</span>
      </template>

      <div v-if="historyLoading" class="history-state">加载生成历史中…</div>
      <SketchEmptyState
        v-else-if="historyError"
        compact
        title="生成历史加载失败"
        description="网络或服务异常，请稍后重试。"
      >
        <template #actions>
          <SketchButton variant="secondary" @click="loadTurns(false)">重新加载</SketchButton>
        </template>
      </SketchEmptyState>
      <SketchEmptyState
        v-else-if="turns.length === 0"
        compact
        title="还没有生成记录"
        description="还没有生成记录，去工作台创建第一个应用吧"
      >
        <template #actions>
          <SketchButton variant="primary" @click="router.push('/')">去工作台</SketchButton>
        </template>
      </SketchEmptyState>
      <template v-else>
        <ul class="history-list">
          <li v-for="turn in turns" :key="turn.id">
            <button type="button" class="history-item" @click="openTurn(turn)">
              <div class="history-item__top">
                <span class="history-item__app">{{ turn.appName || '未命名应用' }}</span>
                <span class="history-item__time">
                  {{ formatTime(turn.createTime, 'YYYY-MM-DD HH:mm') }}
                </span>
              </div>
              <p class="history-item__preview">
                {{ turn.messagePreview || '—' }}
              </p>
            </button>
          </li>
        </ul>
        <div class="history-more">
          <SketchButton
            v-if="historyHasMore"
            variant="secondary"
            :loading="historyLoadingMore"
            @click="loadTurns(true)"
          >
            加载更多
          </SketchButton>
          <span v-else class="history-end">已展示全部记录</span>
        </div>
      </template>
    </SketchCard>
  </div>
</template>

<style scoped>
#userProfilePage {
  padding-block: clamp(40px, 6vw, 72px) clamp(56px, 8vw, 96px);
}

.profile-header {
  max-width: 640px;
  margin-bottom: clamp(24px, 4vw, 40px);
}

.profile-title {
  margin: 10px 0 12px;
  font-size: clamp(30px, 3.6vw, 44px);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.profile-description {
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 14px;
  line-height: 1.75;
}

.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 0.82fr);
  align-items: start;
  gap: 20px;
}

.avatar-row {
  display: flex;
  align-items: center;
  gap: 18px;
  margin-bottom: 22px;
}

.avatar-actions {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 7px;
}

.avatar-hint {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.5;
}

.avatar-input {
  display: none;
}

.profile-field {
  display: block;
  margin-bottom: 16px;
}

.profile-field__label {
  display: block;
  margin-bottom: 6px;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
}

.profile-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 6px;
}

.password-note {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 18px;
  padding: 10px 12px;
  border: 1px dashed var(--cl-border-strong);
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.65;
}

.password-note svg {
  width: 14px;
  height: 14px;
  flex: none;
  margin-top: 1px;
}

.history-card {
  margin-top: 20px;
}

.history-hint {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.history-state {
  padding: 14px 2px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.history-item {
  display: flex;
  width: 100%;
  flex-direction: column;
  gap: 5px;
  padding: 11px 12px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  color: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease);
}

.history-item:hover {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.history-item__top {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.history-item__app {
  color: var(--cl-ink);
  font-size: 13px;
  font-weight: 700;
}

.history-item__time {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.history-item__preview {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow-wrap: anywhere;
}

.history-more {
  display: flex;
  justify-content: center;
  margin-top: 16px;
}

.history-end {
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

@media (max-width: 900px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  #userProfilePage {
    padding-block: 12px calc(48px + var(--cl-safe-bottom));
  }

  .profile-header {
    display: none;
  }

  .profile-grid {
    gap: 12px;
  }

  .profile-field :deep(input),
  .profile-field :deep(textarea) {
    font-size: 16px;
  }

  .avatar-row {
    flex-wrap: wrap;
    gap: 14px;
  }

  .avatar-actions {
    width: 100%;
  }

  .profile-actions {
    justify-content: stretch;
  }

  .profile-actions :deep(.sketch-button) {
    flex: 1;
  }
}
</style>
