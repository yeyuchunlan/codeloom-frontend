<script setup lang="ts">
import { computed } from 'vue'
import { Send, Square } from 'lucide-vue-next'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchTextarea from '@/components/ui/SketchTextarea.vue'
import { useIsMobile } from '@/composables/useIsMobile'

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

const MAX_MESSAGE_LENGTH = 5000
const MOBILE_COUNT_THRESHOLD = MAX_MESSAGE_LENGTH * 0.8

const isMobile = useIsMobile()
const AUTO_SIZE = { minRows: 3, maxRows: 6 }
const autoSize = computed(() => (isMobile.value ? { minRows: 1, maxRows: 5 } : AUTO_SIZE))

const onKeydown = (event: KeyboardEvent) => {
  if (isMobile.value || event.isComposing || event.shiftKey) return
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
          :rows="isMobile ? 1 : 3"
          :maxlength="MAX_MESSAGE_LENGTH"
          :auto-size="autoSize"
          resize="none"
          :disabled="disabled"
          aria-label="发送给 AI 的消息"
          class="composer-input"
          @update:value="emit('update:value', $event)"
          @keydown.enter="onKeydown"
        />
      </a-tooltip>
      <div class="composer-footer">
        <span v-if="!isMobile" class="composer-shortcut">
          {{ isCooling ? '正在停止上一轮…' : 'Enter 发送 / Shift+Enter 换行' }}
        </span>
        <span
          v-if="!isMobile || value.length > MOBILE_COUNT_THRESHOLD"
          class="composer-count"
          aria-hidden="true"
        >
          {{ value.length }}/{{ MAX_MESSAGE_LENGTH }}
        </span>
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
    padding: 6px 10px calc(8px + var(--cl-safe-bottom));
    border-top: 0;
    background: var(--cl-bg);
  }

  .input-wrapper {
    gap: 2px;
    padding: 4px 4px 4px 10px;
    border: 1px solid var(--cl-border);
    border-radius: 24px;
    background: var(--cl-surface);
    box-shadow: 0 2px 10px rgba(34, 34, 34, 0.06);
  }

  .input-wrapper:focus-within {
    border-color: var(--cl-ink);
    box-shadow: 0 0 0 3px var(--cl-focus-ring);
  }

  .input-wrapper .composer-input {
    border: 0;
    border-radius: 20px;
    background: transparent;
  }

  .input-wrapper .composer-input:focus-within {
    box-shadow: none;
  }

  .composer-input :deep(.sketch-textarea__control) {
    padding: 10px 8px 4px 4px;
    font-size: 16px;
    line-height: 1.5;
    max-height: 132px;
  }

  .composer-footer {
    min-height: 48px;
    gap: 8px;
    padding: 0 0 0 4px;
  }

  .composer-count {
    margin-left: auto;
    font-size: 11px;
  }

  .input-actions {
    margin-left: auto;
  }

  .input-actions :deep(.sketch-button) {
    width: 44px;
    height: 44px;
    min-width: 44px;
    min-height: 44px;
    padding: 0;
    border-radius: 50%;
  }
}
</style>
