<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { message } from 'ant-design-vue'
import { Camera, KeyRound, Save } from 'lucide-vue-next'
import { useLoginUserStore } from '@/stores/loginUser'
import { updatePassword, updateSelf } from '@/api/userController'
import { uploadAvatar } from '@/api/manual/upload'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchCard from '@/components/ui/SketchCard.vue'
import SketchInput from '@/components/ui/SketchInput.vue'
import SketchPasswordInput from '@/components/ui/SketchPasswordInput.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

const AVATAR_MAX_BYTES = 2 * 1024 * 1024
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const loginUserStore = useLoginUserStore()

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

const fillFromLoginUser = () => {
  profileForm.userName = loginUserStore.loginUser.userName || ''
  profileForm.userProfile = loginUserStore.loginUser.userProfile || ''
}

onMounted(async () => {
  if (!loginUserStore.loginUser.id) {
    await loginUserStore.fetchLoginUser().catch(() => undefined)
  }
  fillFromLoginUser()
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
          <span>昵称</span>
          <SketchInput
            v-model:value="profileForm.userName"
            :maxlength="20"
            show-count
            placeholder="输入昵称"
            aria-label="昵称"
          />
        </label>

        <label class="profile-field">
          <span>简介</span>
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
          <span>旧密码</span>
          <SketchPasswordInput
            v-model:value="passwordForm.oldPassword"
            placeholder="输入当前密码"
            autocomplete="current-password"
            aria-label="旧密码"
          />
        </label>
        <label class="profile-field">
          <span>新密码</span>
          <SketchPasswordInput
            v-model:value="passwordForm.newPassword"
            placeholder="至少 8 位"
            autocomplete="new-password"
            aria-label="新密码"
          />
        </label>
        <label class="profile-field">
          <span>确认新密码</span>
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
  font-size: clamp(30px, 4vw, 46px);
  font-weight: 700;
  letter-spacing: -0.045em;
}

.profile-description {
  margin: 0;
  color: var(--cl-muted);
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
  font-size: 11px;
  line-height: 1.5;
}

.avatar-input {
  display: none;
}

.profile-field {
  display: block;
  margin-bottom: 16px;
}

.profile-field > span {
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
  font-size: 11px;
  line-height: 1.65;
}

.password-note svg {
  width: 14px;
  height: 14px;
  flex: none;
  margin-top: 1px;
}

@media (max-width: 900px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  #userProfilePage {
    padding-block: 24px 48px;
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
