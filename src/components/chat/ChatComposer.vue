<script setup lang="ts">
import { Send, Square } from 'lucide-vue-next'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'

defineProps<{
  value: string
  placeholder: string
  disabled: boolean
  isOwner: boolean
  isGenerating: boolean
  isCooling: boolean
}>()

const emit = defineEmits<{
  (event: 'update:value', value: string): void
  (event: 'send'): void
  (event: 'stop'): void
}>()

const onKeydown = (event: KeyboardEvent) => {
  if (event.isComposing || event.shiftKey) return
  event.preventDefault()
  emit('send')
}
</script>

<template>
  <div class="input-container">
    <div class="input-wrapper">
      <a-tooltip :title="isOwner ? undefined : '无法在别人的应用下对话哦~'" placement="top">
        <SketchTextarea
          :value="value"
          :placeholder="placeholder"
          :rows="3"
          :maxlength="1000"
          show-count
          resize="none"
          :disabled="disabled"
          aria-label="发送给 AI 的消息"
          class="composer-input"
          @update:value="emit('update:value', $event)"
          @keydown.enter="onKeydown"
        />
      </a-tooltip>
      <div class="input-actions">
        <SketchButton
          variant="primary"
          size="small"
          icon-only
          :aria-label="isCooling ? '正在停止上一轮' : isGenerating ? '停止生成' : '发送消息'"
          :title="isCooling ? '正在停止上一轮，请稍候' : isGenerating ? '停止生成' : '发送消息'"
          :disabled="isGenerating ? !isOwner : disabled"
          @click="isGenerating ? emit('stop') : emit('send')"
        >
          <template #icon>
            <Square v-if="isGenerating" />
            <Send v-else />
          </template>
        </SketchButton>
      </div>
      <span class="composer-shortcut">
        {{ isCooling ? '正在停止上一轮…' : 'Enter 发送 / Shift+Enter 换行' }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.input-container {
  flex: none;
  padding: 13px 17px 16px;
  border-top: 1px dashed var(--cl-border);
  background: var(--cl-surface);
}

.input-wrapper {
  position: relative;
}

.composer-input :deep(.sketch-textarea__control) {
  padding: 10px 46px 30px 12px;
  font-size: 14px;
}

.composer-input :deep(.sketch-textarea__count) {
  right: 50px;
  bottom: 10px;
  color: var(--cl-muted-strong);
  font-size: 11px;
}

.input-actions {
  position: absolute;
  right: 8px;
  bottom: 8px;
}

.composer-shortcut {
  position: absolute;
  bottom: 10px;
  left: 12px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 10px;
  letter-spacing: 0.02em;
}

@media (max-width: 680px) {
  .input-container {
    padding: 11px 14px 14px;
  }

  .composer-shortcut {
    display: none;
  }
}

@media (max-width: 768px) {
  .input-container {
    padding: 10px 12px calc(12px + var(--cl-safe-bottom));
  }

  .composer-input :deep(.sketch-textarea__control) {
    padding: 10px 52px 26px 12px;
    font-size: 16px;
  }

  .input-actions {
    right: 6px;
    bottom: 6px;
  }

  .input-actions :deep(.sketch-button) {
    min-width: 44px;
    min-height: 44px;
  }
}
</style>