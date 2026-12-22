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

const AUTO_SIZE = { minRows: 3, maxRows: 6 }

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
          :auto-size="AUTO_SIZE"
          resize="none"
          :disabled="disabled"
          aria-label="发送给 AI 的消息"
          class="composer-input"
          @update:value="emit('update:value', $event)"
          @keydown.enter="onKeydown"
        />
      </a-tooltip>
      <div class="composer-footer">
        <span class="composer-shortcut">
          {{ isCooling ? '正在停止上一轮…' : 'Enter 发送 / Shift+Enter 换行' }}
        </span>
        <span class="composer-count" aria-hidden="true">{{ value.length }}/1000</span>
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
      </div>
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
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.composer-input :deep(.sketch-textarea__control) {
  padding: 10px 12px;
  font-size: 14px;
}

.composer-footer {
  display: flex;
  min-height: 36px;
  align-items: center;
  gap: 12px;
}

.composer-shortcut {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.02em;
}

.composer-count {
  margin-left: auto;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  font-variant-numeric: tabular-nums;
}

.input-actions {
  flex: none;
}

@media (max-width: 768px) {
  .input-container {
    padding: 10px 12px calc(12px + var(--cl-safe-bottom));
  }

  .composer-shortcut {
    display: none;
  }

  .composer-input :deep(.sketch-textarea__control) {
    font-size: 16px;
  }

  .composer-footer {
    min-height: 44px;
  }

  .input-actions :deep(.sketch-button) {
    min-width: 44px;
    min-height: 44px;
  }
}
</style>