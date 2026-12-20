<script setup lang="ts">
import { computed } from 'vue'
import {
  FilePlus2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Link,
  Palette,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-vue-next'
import AiAvatar from '@/components/AiAvatar.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import type { ChatActionPart, ChatMessage } from './chatTypes'

const props = defineProps<{
  message: ChatMessage
  userAvatar?: string
  userName?: string
}>()

const emit = defineEmits<{
  (event: 'open-file', path: string): void
  (event: 'open-dir', path: string): void
}>()

const userText = computed(() =>
  props.message.parts
    .filter((part) => part.kind === 'text')
    .map((part) => part.text)
    .join('\n')
)

const ACTION_ICONS: Record<string, unknown> = {
  write: FilePlus2,
  modify: Pencil,
  delete: Trash2,
  read: FileText,
  list: FolderOpen,
  image: ImageIcon,
  search: Search,
  fetch: Link,
  // illustration/logo 为旧工具动作，保留供历史事件回放
  illustration: Palette,
  logo: Sparkles,
  other: Wrench,
}

const iconFor = (part: ChatActionPart) => ACTION_ICONS[part.action] || Wrench

const isClickable = (part: ChatActionPart) => {
  if (part.state === 'failed' || !part.path) return false
  return ['write', 'modify', 'read', 'list'].includes(part.action)
}

const isTailStreamingText = (index: number) => {
  return (
    props.message.streaming === true &&
    index === props.message.parts.length - 1 &&
    props.message.parts[index].kind === 'text'
  )
}

const onChipClick = (part: ChatActionPart) => {
  if (!isClickable(part) || !part.path) return
  if (part.action === 'list') {
    emit('open-dir', part.path)
  } else {
    emit('open-file', part.path)
  }
}
</script>

<template>
  <div class="message-item" :class="{ 'is-entering': message.entering }">
    <div v-if="message.type === 'user'" class="user-message">
      <div class="message-content user-message__content">{{ userText }}</div>
      <div class="message-avatar">
        <SketchAvatar :src="userAvatar" :name="userName || '你'" size="small" />
      </div>
    </div>
    <div v-else class="ai-message">
      <div class="message-avatar">
        <AiAvatar :size="34" />
      </div>
      <div class="message-content ai-message__content">
        <template v-for="(part, partIndex) in message.parts" :key="partIndex">
          <details
            v-if="part.kind === 'thinking' && part.text"
            class="thinking-block"
          >
            <summary class="thinking-block__summary">
              {{ message.streaming ? '思考中…' : '思考过程' }}
            </summary>
            <div class="thinking-block__body">{{ part.text }}</div>
          </details>
          <MarkdownRenderer
            v-else-if="part.kind === 'text' && part.text"
            :content="part.text"
            :streaming="isTailStreamingText(partIndex)"
          />
          <button
            v-else-if="part.kind === 'action'"
            type="button"
            class="action-chip"
            :class="[
              `action-chip--${part.state || 'done'}`,
              { 'action-chip--clickable': isClickable(part) },
            ]"
            :disabled="!isClickable(part)"
            :title="part.path || part.summary"
            @click="onChipClick(part)"
          >
            <SketchSpinner v-if="part.state === 'pending'" :size="12" label="执行中" />
            <component :is="iconFor(part)" v-else class="action-chip__icon" aria-hidden="true" />
            <span class="action-chip__label">{{ part.summary }}</span>
          </button>
        </template>

        <div v-if="message.loading" class="loading-indicator">
          <SketchSpinner :size="14" label="AI 正在思考" />
          <span>AI 正在思考...</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.message-item {
  margin-bottom: 22px;
}

.message-item.is-entering {
  animation: message-enter var(--cl-duration-fast) var(--cl-ease) both;
}

.message-item.is-entering .action-chip {
  animation: chip-enter 120ms var(--cl-ease) both;
}

@keyframes message-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
}

@keyframes chip-enter {
  from {
    opacity: 0;
  }
}

.thinking-block {
  margin-bottom: 8px;
  padding: 4px 10px;
  border-left: 2px solid var(--cl-border);
  font-size: 12px;
  line-height: 1.6;
  opacity: 0.72;
}

.thinking-block__summary {
  cursor: pointer;
  user-select: none;
}

.thinking-block__body {
  margin-top: 4px;
  max-height: 220px;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.thinking-block[open] .thinking-block__body {
  animation: thinking-fade 120ms var(--cl-ease);
}

@keyframes thinking-fade {
  from {
    opacity: 0;
  }
}

.user-message {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  gap: 9px;
}

.ai-message {
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 10px;
}

.message-avatar {
  flex: none;
  padding-top: 2px;
}

.message-content {
  min-width: 0;
  color: var(--cl-ink);
  font-size: 14px;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.user-message__content {
  max-width: 80%;
  padding: 10px 13px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md) var(--cl-radius-xs) var(--cl-radius-md)
    var(--cl-radius-md);
  background: var(--cl-subtle);
  white-space: pre-wrap;
}

.ai-message__content {
  min-width: 0;
  flex: 1;
  padding-top: 3px;
}

.action-chip {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 6px;
  margin: 2px 6px 2px 0;
  padding: 3px 9px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: 999px;
  background: #fbfaf7;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  line-height: 1.5;
  text-align: left;
  cursor: default;
}

.action-chip--clickable {
  cursor: pointer;
}

.action-chip--clickable:hover {
  border-style: solid;
  color: var(--cl-ink);
  background: var(--cl-subtle);
}

.action-chip--pending {
  color: var(--cl-muted-strong);
}

.action-chip--failed {
  border-color: var(--cl-border);
  color: var(--cl-muted-strong);
  text-decoration: line-through;
  opacity: 0.7;
}

.action-chip__icon {
  width: 12px;
  height: 12px;
  flex: none;
  stroke-width: 1.7;
}

.action-chip__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

@media (max-width: 680px) {
  .user-message__content {
    max-width: 88%;
  }
}
</style>
