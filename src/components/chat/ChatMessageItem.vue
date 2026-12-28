<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Check,
  ChevronRight,
  CircleStop,
  FilePlus2,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Lightbulb,
  Link,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  TriangleAlert,
  Wrench,
} from 'lucide-vue-next'
import AiAvatar from '@/components/AiAvatar.vue'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import type {
  ChatActionPart,
  ChatMessage,
  ChatPart,
  ChatTextPart,
  ChatThinkingPart,
  ChatTurnUsage,
} from './chatTypes'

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
    .join('\n'),
)

const ACTION_ICONS: Record<string, unknown> = {
  write: FilePlus2,
  modify: Pencil,
  delete: Trash2,
  read: FileText,
  list: FolderOpen,
  image: ImageIcon,
  generate: Sparkles,
  search: Search,
  fetch: Link,
  other: Wrench,
}

const actionTypeFor = (part: ChatActionPart) =>
  part.name === 'generateImage' ? 'generate' : part.action

const iconFor = (part: ChatActionPart) => ACTION_ICONS[actionTypeFor(part)] || Wrench

const ACTION_LABELS: Record<string, string> = {
  write: '写入文件',
  modify: '修改文件',
  delete: '删除文件',
  read: '读取文件',
  list: '查看目录',
  image: '搜索图片',
  generate: '生成图片',
  search: '搜索文件',
  fetch: '读取网页',
  other: '工具操作',
}

const actionLabelFor = (part: ChatActionPart) =>
  ACTION_LABELS[actionTypeFor(part)] || part.name || '工具操作'

const actionStateLabel = (state: ChatActionPart['state']) => {
  if (state === 'pending') return '执行中'
  if (state === 'failed') return '执行失败'
  return '已完成'
}

const formatFileSize = (size: number) => {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

type ProcessState = 'running' | 'failed' | 'done'

interface ActionSection {
  kind: 'actions'
  key: string
  parts: ChatActionPart[]
  state: ProcessState
  headline: string
  step: number | null
  statusText: string
  ariaLabel: string
}

type MessageSection =
  | { kind: 'thinking'; key: string; part: ChatThinkingPart }
  | { kind: 'text'; key: string; part: ChatTextPart }
  | ActionSection

const countActions = (parts: ChatActionPart[], actions: string[]) => {
  const paths = new Set<string>()
  let pathless = 0
  for (const part of parts) {
    if (!actions.includes(actionTypeFor(part))) continue
    if (part.path) {
      paths.add(part.path)
    } else {
      pathless += 1
    }
  }
  return paths.size + pathless
}

const summarizeActionParts = (parts: ChatActionPart[]) => {
  const summaries: string[] = []
  const readCount = countActions(parts, ['read'])
  if (readCount > 0) summaries.push(`读取 ${readCount} 个文件`)

  const writeCount = countActions(parts, ['write'])
  if (writeCount > 0) summaries.push(`写入 ${writeCount} 个文件`)

  const modifyCount = countActions(parts, ['modify'])
  if (modifyCount > 0) summaries.push(`修改 ${modifyCount} 个文件`)

  const deleteCount = countActions(parts, ['delete'])
  if (deleteCount > 0) summaries.push(`删除 ${deleteCount} 个文件`)

  const listCount = countActions(parts, ['list'])
  if (listCount > 0) summaries.push(`查看 ${listCount} 个目录`)

  const searchCount = countActions(parts, ['search'])
  if (searchCount > 0) summaries.push(`搜索 ${searchCount} 次`)

  const imageCount = countActions(parts, ['image'])
  if (imageCount > 0) summaries.push(`搜索图片 ${imageCount} 次`)

  const generateCount = countActions(parts, ['generate'])
  if (generateCount > 0) summaries.push(`生成 ${generateCount} 张图片`)

  const fetchCount = countActions(parts, ['fetch'])
  if (fetchCount > 0) summaries.push(`读取 ${fetchCount} 个网页`)

  const otherCount = countActions(parts, ['other'])
  if (otherCount > 0) summaries.push(`执行 ${otherCount} 次其他操作`)

  if (summaries.length === 0) return `执行 ${parts.length} 项操作`
  if (summaries.length <= 3) return summaries.join('，')
  return `${summaries.slice(0, 2).join('，')}，另 ${summaries.length - 2} 项`
}

const createActionSection = (parts: ChatActionPart[], key: string): ActionSection => {
  let pendingIndex = -1
  for (let index = parts.length - 1; index >= 0; index -= 1) {
    if (parts[index].state === 'pending') {
      pendingIndex = index
      break
    }
  }

  let pending: ChatActionPart | undefined
  if (pendingIndex >= 0) {
    pending = parts[pendingIndex]
  }

  let state: ProcessState = 'done'
  if (pending) {
    state = 'running'
  } else if (parts.some((part) => part.state === 'failed')) {
    state = 'failed'
  }

  let headline: string
  if (pending) {
    headline = pending.summary || '正在执行工具'
  } else if (state === 'failed') {
    const failedCount = parts.filter((part) => part.state === 'failed').length
    headline = `执行过程 ${parts.length} 步 · ${failedCount} 步失败`
  } else {
    headline = summarizeActionParts(parts)
  }

  let step: number | null = null
  if (pendingIndex >= 0) {
    step = pendingIndex + 1
  }

  let statusText = '已完成'
  if (state === 'running') {
    statusText = '进行中'
  } else if (state === 'failed') {
    statusText = '有失败'
  }

  let ariaLabel = `${headline}，${statusText}，点击查看执行步骤`
  if (pending) {
    ariaLabel = `${headline}，第 ${step} 步，点击查看执行步骤`
  }

  return { kind: 'actions', key, parts, state, headline, step, statusText, ariaLabel }
}

const messagePartSplit = computed(() => {
  const parts = props.message.parts
  let finalStart = parts.length
  while (finalStart > 0 && parts[finalStart - 1].kind === 'text') {
    finalStart -= 1
  }
  if (props.message.streaming && finalStart > 0) {
    return {
      processParts: parts,
      finalTextParts: [] as ChatTextPart[],
    }
  }
  return {
    processParts: parts.slice(0, finalStart),
    finalTextParts: parts
      .slice(finalStart)
      .filter((part): part is ChatTextPart => part.kind === 'text' && Boolean(part.text.trim())),
  }
})

const processSections = computed<MessageSection[]>(() => {
  const sections: MessageSection[] = []
  const parts: ChatPart[] = messagePartSplit.value.processParts
  let index = 0

  while (index < parts.length) {
    const part = parts[index]
    if (part.kind === 'thinking') {
      if (part.text) {
        sections.push({ kind: 'thinking', key: `thinking-${index}`, part })
      }
      index += 1
      continue
    }
    if (part.kind === 'text') {
      if (part.text) {
        sections.push({ kind: 'text', key: `text-${index}`, part })
      }
      index += 1
      continue
    }

    const startIndex = index
    const actions: ChatActionPart[] = []
    while (index < parts.length && parts[index].kind === 'action') {
      actions.push(parts[index] as ChatActionPart)
      index += 1
    }
    sections.push(createActionSection(actions, `actions-${startIndex}`))
  }

  return sections
})

const hasProcess = computed(() => processSections.value.length > 0)

const isClickable = (part: ChatActionPart) => {
  if (part.state === 'failed' || !part.path) return false
  return ['write', 'modify', 'read', 'list'].includes(part.action)
}

const isTailStreamingText = (part: ChatTextPart) => {
  return (
    props.message.streaming === true && props.message.parts[props.message.parts.length - 1] === part
  )
}

const isTailThinking = (part: ChatThinkingPart) => {
  return (
    props.message.streaming === true && props.message.parts[props.message.parts.length - 1] === part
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

const rootEl = ref<HTMLElement>()
const entering = ref(Boolean(props.message.entering))
const expandedKeys = ref<Record<string, boolean>>({})
const usageOpen = ref(false)

const isExpanded = (key: string, defaultOpen = false) => expandedKeys.value[key] ?? defaultOpen

const toggleExpanded = (key: string, defaultOpen = false) => {
  expandedKeys.value = {
    ...expandedKeys.value,
    [key]: !isExpanded(key, defaultOpen),
  }
}

const actionDetailKey = (sectionKey: string, index: number, part: ChatActionPart) =>
  `${sectionKey}:action:${part.id || index}`

const onAnimationEnd = (event: AnimationEvent) => {
  if (event.target === rootEl.value) {
    entering.value = false
  }
}

const formatTokenCount = (value?: number | string | null) => {
  if (value === null || value === undefined) return '不可用'
  const count = Number(value)
  if (!Number.isFinite(count)) return '不可用'
  if (count < 1000) return String(count)
  if (count < 1_000_000) return `${(count / 1000).toFixed(1)}K`
  return `${(count / 1_000_000).toFixed(1)}M`
}

const formatExactCount = (value?: number | string | null) => {
  if (value === null || value === undefined) return '—'
  const count = Number(value)
  return Number.isFinite(count) ? count.toLocaleString('zh-CN') : '—'
}

const formatDuration = (value?: number | string) => {
  if (value === undefined) return '不可用'
  const duration = Number(value)
  if (!Number.isFinite(duration)) return '不可用'
  if (duration < 1000) return `${duration} ms`
  return `${(duration / 1000).toFixed(1)} 秒`
}

const formatProcessDuration = (value?: number | string) => {
  if (value === undefined) return ''
  const duration = Number(value)
  if (!Number.isFinite(duration) || duration < 0) return ''
  if (duration < 1000) return `${Math.round(duration)} 毫秒`
  const totalSeconds = Math.round(duration / 1000)
  if (totalSeconds < 60) return `${totalSeconds} 秒`
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return seconds > 0 ? `${minutes} 分 ${seconds} 秒` : `${minutes} 分钟`
}

const usageStatusLabel = (status?: ChatTurnUsage['status']) => {
  switch (status) {
    case 'cancelled':
      return '已停止'
    case 'failed':
      return '生成失败'
    case 'incomplete':
      return '记录不完整'
    default:
      return '已完成'
  }
}

const usageStatusIcon = computed(() => {
  switch (props.message.usage?.status) {
    case 'cancelled':
      return CircleStop
    case 'failed':
    case 'incomplete':
      return TriangleAlert
    default:
      return Check
  }
})

const usageTotalCount = computed(() => {
  const usage = props.message.usage
  if (!usage) return null
  if (usage.totalTokens != null) {
    const total = Number(usage.totalTokens)
    return Number.isFinite(total) ? total : null
  }
  const input = usage.inputTokens == null ? null : Number(usage.inputTokens)
  const output = usage.outputTokens == null ? null : Number(usage.outputTokens)
  let total: number | null = null
  if (input !== null && Number.isFinite(input)) total = (total ?? 0) + input
  if (output !== null && Number.isFinite(output)) total = (total ?? 0) + output
  return total
})

const usageTokenOverview = computed(() =>
  usageTotalCount.value == null ? '用量不可用' : `${formatTokenCount(usageTotalCount.value)} Token`,
)

const usageToolOverview = computed(() => {
  const count = props.message.usage?.toolCallCount ?? 0
  return count > 0 ? `${count} 次工具` : ''
})

const usageDurationOverview = computed(() =>
  hasProcess.value ? '' : formatDuration(props.message.usage?.durationMs),
)

const usageTriggerAriaLabel = computed(() => {
  const overview = ['本轮用量', usageTokenOverview.value]
  if (usageToolOverview.value) overview.push(usageToolOverview.value)
  if (usageDurationOverview.value) overview.push(usageDurationOverview.value)
  overview.push('点击查看明细')
  return overview.join('，')
})

const usageStatusText = computed(() => {
  const status = props.message.usage?.status
  return status && status !== 'success' ? usageStatusLabel(status) : ''
})

const usageIntegrityNote = computed(() => {
  const status = props.message.usage?.status
  return status && status !== 'success' ? '本轮未正常完成，Token 用量可能不完整。' : ''
})

const showTurnUsage = computed(
  () => Boolean(props.message.usage) && !props.message.streaming && !props.message.loading,
)

const processState = computed<ProcessState>(() => {
  if (props.message.loading || props.message.streaming) return 'running'
  if (props.message.usage?.status === 'failed' || props.message.usage?.status === 'incomplete') {
    return 'failed'
  }
  return 'done'
})

const processDefaultOpen = computed(
  () =>
    props.message.loading === true ||
    props.message.streaming === true ||
    processState.value === 'failed' ||
    props.message.usage?.status === 'cancelled' ||
    messagePartSplit.value.finalTextParts.length === 0,
)

const processDurationText = computed(() => formatProcessDuration(props.message.usage?.durationMs))

const processSummary = computed(() => {
  if (props.message.loading || props.message.streaming) return '正在生成'
  const duration = processDurationText.value
  return duration ? `用时 ${duration}` : '生成过程'
})

const processStatusDescription = computed(() => {
  if (props.message.loading || props.message.streaming) return ''
  switch (props.message.usage?.status) {
    case 'cancelled':
      return '已停止'
    case 'failed':
      return '生成失败'
    case 'incomplete':
      return '记录不完整'
    default:
      return ''
  }
})

const processTriggerAriaLabel = computed(() => {
  const parts = [processSummary.value]
  if (processStatusDescription.value) parts.push(processStatusDescription.value)
  parts.push(
    isExpanded('process', processDefaultOpen.value) ? '点击收起生成过程' : '点击展开生成过程',
  )
  return parts.join('，')
})
</script>

<template>
  <div
    ref="rootEl"
    class="message-item"
    :class="{ 'is-entering': entering }"
    @animationend="onAnimationEnd"
  >
    <div v-if="message.type === 'user'" class="user-message">
      <div class="message-content user-message__content">
        <div v-if="message.images && message.images.length" class="user-message__images">
          <a-image
            v-for="(img, index) in message.images"
            :key="index"
            :src="img"
            :width="132"
            class="user-message__image"
          />
        </div>
        <template v-if="userText">{{ userText }}</template>
      </div>
      <div class="message-avatar">
        <SketchAvatar :src="userAvatar" :name="userName || '你'" size="small" />
      </div>
    </div>
    <div v-else class="ai-message">
      <div class="message-avatar">
        <AiAvatar :size="34" />
      </div>
      <div class="message-content ai-message__content">
        <div v-if="hasProcess" class="turn-process">
          <button
            type="button"
            class="turn-process__disclosure"
            :aria-expanded="isExpanded('process', processDefaultOpen)"
            :aria-label="processTriggerAriaLabel"
            @click="toggleExpanded('process', processDefaultOpen)"
          >
            <SketchSpinner v-if="processState === 'running'" :size="12" label="正在生成" />
            <span class="turn-process__summary">{{ processSummary }}</span>
            <ChevronRight
              class="process-chevron"
              :class="{ 'is-open': isExpanded('process', processDefaultOpen) }"
              aria-hidden="true"
            />
          </button>
          <div v-if="isExpanded('process', processDefaultOpen)" class="turn-process__body">
            <template v-for="section in processSections" :key="section.key">
              <div v-if="section.kind === 'thinking'" class="process-section">
                <button
                  type="button"
                  class="process-disclosure"
                  :aria-expanded="isExpanded(section.key)"
                  :aria-label="`${isTailThinking(section.part) ? '正在思考' : '思考过程'}，点击${isExpanded(section.key) ? '收起' : '展开'}`"
                  @click="toggleExpanded(section.key)"
                >
                  <Lightbulb class="process-disclosure__icon" aria-hidden="true" />
                  <span class="process-disclosure__label">
                    {{ isTailThinking(section.part) ? '正在思考…' : '思考过程' }}
                  </span>
                  <SketchSpinner v-if="isTailThinking(section.part)" :size="12" label="正在思考" />
                  <ChevronRight
                    class="process-chevron"
                    :class="{ 'is-open': isExpanded(section.key) }"
                    aria-hidden="true"
                  />
                </button>
                <div v-if="isExpanded(section.key)" class="thinking-detail">
                  {{ section.part.text }}
                </div>
              </div>

              <MarkdownRenderer
                v-else-if="section.kind === 'text'"
                :content="section.part.text"
                :streaming="isTailStreamingText(section.part)"
              />

              <div
                v-else
                class="assistant-process"
                :class="{
                  'assistant-process--running': section.state === 'running',
                  'assistant-process--failed': section.state === 'failed',
                }"
              >
                <template v-if="section.parts.length === 1">
                  <button
                    type="button"
                    class="process-disclosure"
                    :aria-expanded="isExpanded(section.key, section.parts[0].state === 'failed')"
                    :aria-label="`${section.parts[0].summary || actionLabelFor(section.parts[0])}，${actionStateLabel(section.parts[0].state)}，点击${isExpanded(section.key, section.parts[0].state === 'failed') ? '收起' : '展开'}详情`"
                    @click="toggleExpanded(section.key, section.parts[0].state === 'failed')"
                  >
                    <SketchSpinner
                      v-if="section.parts[0].state === 'pending'"
                      :size="12"
                      label="正在执行"
                    />
                    <component
                      :is="iconFor(section.parts[0])"
                      v-else
                      class="process-disclosure__icon"
                      aria-hidden="true"
                    />
                    <span class="process-disclosure__label">
                      {{ section.parts[0].summary || actionLabelFor(section.parts[0]) }}
                    </span>
                    <ChevronRight
                      class="process-chevron"
                      :class="{
                        'is-open': isExpanded(section.key, section.parts[0].state === 'failed'),
                      }"
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    v-if="isExpanded(section.key, section.parts[0].state === 'failed')"
                    class="process-step-detail process-step-detail--direct"
                  >
                    <dl>
                      <div>
                        <dt>操作</dt>
                        <dd>{{ actionLabelFor(section.parts[0]) }}</dd>
                      </div>
                      <div v-if="section.parts[0].path">
                        <dt>路径</dt>
                        <dd>
                          <button
                            v-if="isClickable(section.parts[0])"
                            type="button"
                            class="process-path"
                            @click="onChipClick(section.parts[0])"
                          >
                            {{ section.parts[0].path }}
                          </button>
                          <code v-else>{{ section.parts[0].path }}</code>
                        </dd>
                      </div>
                      <div v-if="section.parts[0].size != null">
                        <dt>大小</dt>
                        <dd>{{ formatFileSize(section.parts[0].size) }}</dd>
                      </div>
                      <div>
                        <dt>状态</dt>
                        <dd>{{ actionStateLabel(section.parts[0].state) }}</dd>
                      </div>
                    </dl>
                  </div>
                </template>

                <template v-else>
                  <button
                    type="button"
                    class="process-disclosure"
                    :aria-expanded="isExpanded(section.key, section.state === 'failed')"
                    :aria-label="section.ariaLabel"
                    @click="toggleExpanded(section.key, section.state === 'failed')"
                  >
                    <SketchSpinner v-if="section.state === 'running'" :size="12" label="正在执行" />
                    <component
                      :is="section.parts[0] ? iconFor(section.parts[0]) : Wrench"
                      v-else
                      class="process-disclosure__icon"
                      aria-hidden="true"
                    />
                    <span class="process-disclosure__label">{{ section.headline }}</span>
                    <ChevronRight
                      class="process-chevron"
                      :class="{ 'is-open': isExpanded(section.key, section.state === 'failed') }"
                      aria-hidden="true"
                    />
                  </button>

                  <div
                    v-if="isExpanded(section.key, section.state === 'failed')"
                    class="process-children"
                  >
                    <div
                      v-for="(part, index) in section.parts"
                      :key="part.id || index"
                      class="process-child"
                    >
                      <button
                        type="button"
                        class="process-step-row"
                        :class="`process-step-row--${part.state}`"
                        :aria-expanded="
                          isExpanded(
                            actionDetailKey(section.key, index, part),
                            part.state === 'failed',
                          )
                        "
                        :aria-label="`${part.summary}，${actionStateLabel(part.state)}，点击${isExpanded(actionDetailKey(section.key, index, part), part.state === 'failed') ? '收起' : '展开'}详情`"
                        @click="
                          toggleExpanded(
                            actionDetailKey(section.key, index, part),
                            part.state === 'failed',
                          )
                        "
                      >
                        <span class="process-step-row__icon" aria-hidden="true">
                          <component :is="iconFor(part)" />
                        </span>
                        <span class="process-step-row__label">{{ part.summary }}</span>
                        <SketchSpinner v-if="part.state === 'pending'" :size="12" label="执行中" />
                        <TriangleAlert
                          v-else-if="part.state === 'failed'"
                          class="process-step-row__failed"
                          aria-label="执行失败"
                        />
                        <ChevronRight
                          class="process-chevron"
                          :class="{
                            'is-open': isExpanded(
                              actionDetailKey(section.key, index, part),
                              part.state === 'failed',
                            ),
                          }"
                          aria-hidden="true"
                        />
                      </button>

                      <div
                        v-if="
                          isExpanded(
                            actionDetailKey(section.key, index, part),
                            part.state === 'failed',
                          )
                        "
                        class="process-step-detail"
                      >
                        <dl>
                          <div>
                            <dt>操作</dt>
                            <dd>{{ actionLabelFor(part) }}</dd>
                          </div>
                          <div v-if="part.path">
                            <dt>路径</dt>
                            <dd>
                              <button
                                v-if="isClickable(part)"
                                type="button"
                                class="process-path"
                                @click="onChipClick(part)"
                              >
                                {{ part.path }}
                              </button>
                              <code v-else>{{ part.path }}</code>
                            </dd>
                          </div>
                          <div v-if="part.size != null">
                            <dt>大小</dt>
                            <dd>{{ formatFileSize(part.size) }}</dd>
                          </div>
                          <div>
                            <dt>状态</dt>
                            <dd>{{ actionStateLabel(part.state) }}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </template>
          </div>
        </div>

        <MarkdownRenderer
          v-for="(part, index) in messagePartSplit.finalTextParts"
          :key="`final-${index}`"
          :content="part.text"
          :streaming="isTailStreamingText(part)"
        />

        <div v-if="message.loading && !hasProcess" class="loading-indicator">
          <SketchSpinner :size="14" label="AI 正在思考" />
          <span>AI 正在思考...</span>
        </div>

        <div v-if="showTurnUsage" class="turn-usage">
          <a-popover
            v-model:open="usageOpen"
            trigger="click"
            placement="topRight"
            :overlay-style="{ width: '340px', maxWidth: 'calc(100vw - 24px)' }"
          >
            <template #content>
              <div class="usage-panel">
                <header class="usage-panel__header">
                  <span class="usage-panel__status">
                    <component :is="usageStatusIcon" aria-hidden="true" />
                    {{ usageStatusLabel(message.usage?.status) }}
                  </span>
                </header>

                <div class="usage-total">
                  <span>合计</span>
                  <strong>{{ formatExactCount(usageTotalCount) }}</strong>
                  <small>Token</small>
                </div>

                <div class="usage-breakdown">
                  <div>
                    <span>输入</span>
                    <strong>{{ formatExactCount(message.usage?.inputTokens) }}</strong>
                  </div>
                  <div>
                    <span>输出</span>
                    <strong>{{ formatExactCount(message.usage?.outputTokens) }}</strong>
                  </div>
                  <div v-if="message.usage?.cachedInputTokens != null">
                    <span>缓存输入</span>
                    <strong>{{ formatExactCount(message.usage.cachedInputTokens) }}</strong>
                  </div>
                </div>

                <p v-if="usageIntegrityNote" class="usage-integrity-note">
                  {{ usageIntegrityNote }}
                </p>

                <dl class="usage-meta">
                  <div>
                    <dt>模型调用</dt>
                    <dd>{{ message.usage?.modelCallCount ?? 0 }} 次</dd>
                  </div>
                  <div>
                    <dt>工具调用</dt>
                    <dd>{{ message.usage?.toolCallCount ?? 0 }} 次</dd>
                  </div>
                  <div>
                    <dt>耗时</dt>
                    <dd>{{ formatDuration(message.usage?.durationMs) }}</dd>
                  </div>
                </dl>

                <div v-if="message.usage?.modelName" class="usage-model">
                  <span>模型</span>
                  <code>{{ message.usage.modelName }}</code>
                </div>
              </div>
            </template>

            <button
              type="button"
              class="turn-usage__trigger"
              :class="`turn-usage__trigger--${message.usage?.status || 'success'}`"
              aria-haspopup="dialog"
              :aria-expanded="usageOpen"
              :aria-label="usageTriggerAriaLabel"
            >
              <component :is="usageStatusIcon" class="turn-usage__icon" aria-hidden="true" />
              <span class="turn-usage__label">本轮用量</span>
              <span class="turn-usage__summary">
                <template v-if="usageStatusText">{{ usageStatusText }} · </template>
                {{ usageTokenOverview }}
                <template v-if="usageToolOverview"> · {{ usageToolOverview }}</template>
                <template v-if="usageDurationOverview"> · {{ usageDurationOverview }}</template>
              </span>
            </button>
          </a-popover>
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

@keyframes message-enter {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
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
  border-radius: var(--cl-radius-md) var(--cl-radius-xs) var(--cl-radius-md) var(--cl-radius-md);
  background: var(--cl-subtle);
  white-space: pre-wrap;
}

.user-message__images {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
}

.user-message__image {
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--cl-border);
}

.ai-message__content {
  min-width: 0;
  flex: 1;
  padding-top: 3px;
}

.turn-process {
  margin: 0 0 10px;
}

.turn-process__disclosure {
  display: inline-flex;
  min-height: 30px;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted);
  cursor: pointer;
  font: inherit;
  transition: color var(--cl-duration-fast) var(--cl-ease);
}

.turn-process__disclosure:hover,
.turn-process__disclosure:focus-visible {
  color: var(--cl-ink-strong);
}

.turn-process__disclosure:focus-visible {
  outline: 2px solid var(--cl-ink);
  outline-offset: 2px;
}

.turn-process__disclosure .sketch-spinner {
  color: var(--cl-tool-icon);
}

.turn-process__disclosure .process-chevron {
  color: currentColor;
  opacity: 1;
}

.turn-process__summary {
  font-size: 13px;
  line-height: 1.4;
}

.turn-process__body {
  margin: 4px 0;
}

.process-section,
.assistant-process {
  margin: 0 0 8px;
}

.process-disclosure {
  display: flex;
  width: 100%;
  min-height: 30px;
  align-items: center;
  gap: 8px;
  padding: 5px 3px;
  border: 0;
  border-radius: var(--cl-radius-xs);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 13px;
  line-height: 1.5;
  text-align: left;
  cursor: pointer;
  transition: color var(--cl-duration-fast) var(--cl-ease);
}

.process-disclosure:hover {
  color: var(--cl-ink-strong);
}

.process-disclosure:focus-visible,
.process-step-row:focus-visible,
.process-path:focus-visible {
  outline: 2px solid var(--cl-ink);
  outline-offset: 2px;
}

.process-disclosure__icon {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--cl-tool-icon);
  stroke-width: 1.7;
}

.process-section .process-disclosure__icon {
  color: var(--cl-thinking-icon);
}

.process-section .process-disclosure .sketch-spinner {
  color: var(--cl-thinking-icon);
}

.assistant-process .process-disclosure .sketch-spinner {
  color: var(--cl-tool-icon);
}

.process-disclosure__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.process-disclosure:hover .process-disclosure__label,
.process-disclosure:focus-visible .process-disclosure__label {
  color: var(--cl-ink-strong);
}

.process-chevron {
  width: 14px;
  height: 14px;
  flex: none;
  color: var(--cl-muted-strong);
  opacity: 0;
  stroke-width: 1.7;
  transition:
    opacity var(--cl-duration-fast) var(--cl-ease),
    transform var(--cl-duration-fast) var(--cl-ease);
}

.process-chevron.is-open {
  transform: rotate(90deg);
}

.process-disclosure:hover .process-chevron,
.process-disclosure:focus-visible .process-chevron,
.process-step-row:hover .process-chevron,
.process-step-row:focus-visible .process-chevron {
  opacity: 1;
}

.assistant-process--running .process-disclosure__label,
.assistant-process--failed .process-disclosure__label {
  color: var(--cl-ink);
}

.thinking-detail {
  max-height: 300px;
  margin: 2px 0 10px 3px;
  padding: 9px 11px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface-muted);
  overflow-y: auto;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.65;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  animation: thinking-fade 120ms var(--cl-ease);
}

.process-children {
  display: grid;
  gap: 2px;
  margin: 1px 0 10px 10px;
  padding-left: 16px;
  border-left: 1px solid var(--cl-border);
}

.process-step-row {
  display: flex;
  width: 100%;
  min-height: 32px;
  align-items: center;
  gap: 8px;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--cl-radius-xs);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  line-height: 1.45;
  text-align: left;
  cursor: pointer;
  transition: color var(--cl-duration-fast) var(--cl-ease);
}

.process-step-row:hover {
  color: var(--cl-ink-strong);
}

.process-step-row--pending,
.process-step-row--failed {
  color: var(--cl-ink);
}

.process-step-row__icon {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex: none;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--cl-border);
  border-radius: 6px;
  background: var(--cl-surface-muted);
  color: var(--cl-tool-icon);
}

.process-step-row__icon svg {
  width: 11px;
  height: 11px;
  stroke-width: 1.7;
}

.process-step-row__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.process-step-row:hover .process-step-row__label,
.process-step-row:focus-visible .process-step-row__label {
  color: var(--cl-ink-strong);
}

.process-step-row__failed {
  width: 12px;
  height: 12px;
  flex: none;
  color: var(--cl-ink);
  stroke-width: 1.8;
}

.process-step-detail {
  margin: 2px 0 8px 6px;
  padding: 8px 10px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface-muted);
}

.process-step-detail--direct {
  margin-left: 3px;
}

.process-step-detail dl {
  display: grid;
  gap: 5px;
  margin: 0;
}

.process-step-detail dl > div {
  display: grid;
  grid-template-columns: 38px minmax(0, 1fr);
  align-items: baseline;
  gap: 8px;
}

.process-step-detail dt {
  color: var(--cl-muted-strong);
  font-size: 10px;
}

.process-step-detail dd {
  min-width: 0;
  margin: 0;
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  overflow-wrap: anywhere;
}

.process-path {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--cl-ink);
  font: inherit;
  text-align: left;
  text-decoration: underline;
  text-decoration-color: var(--cl-border-strong);
  text-underline-offset: 2px;
  cursor: pointer;
}

.process-path:hover {
  text-decoration-color: var(--cl-ink);
}

.loading-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.turn-usage {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--cl-border);
  animation: usage-enter 140ms var(--cl-ease) both;
}

@keyframes usage-enter {
  from {
    opacity: 0;
    transform: translateY(3px);
  }
}

.turn-usage__trigger {
  display: inline-flex;
  max-width: 100%;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface-muted);
  color: var(--cl-muted-strong);
  font-size: 11px;
  line-height: 1.4;
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease);
}

.turn-usage__trigger:hover,
.turn-usage__trigger[aria-expanded='true'] {
  border-color: var(--cl-border-strong);
  background: var(--cl-subtle);
  color: var(--cl-ink-strong);
}

.turn-usage__trigger:focus-visible {
  outline: 2px solid var(--cl-ink);
  outline-offset: 2px;
}

.turn-usage__icon {
  width: 13px;
  height: 13px;
  flex: none;
  color: var(--cl-ink-strong);
  stroke-width: 1.8;
}

.turn-usage__label {
  flex: none;
  color: var(--cl-ink-strong);
  font-weight: 500;
}

.turn-usage__summary {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.turn-usage__trigger--failed .turn-usage__summary,
.turn-usage__trigger--incomplete .turn-usage__summary,
.turn-usage__trigger--cancelled .turn-usage__summary {
  color: var(--cl-ink-strong);
}

.usage-panel {
  width: 100%;
  color: var(--cl-ink);
}

.usage-panel__header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 0 9px;
}

.usage-panel__status {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--cl-muted-strong);
  font-size: 11px;
}

.usage-panel__status svg {
  width: 12px;
  height: 12px;
  stroke-width: 1.8;
}

.usage-total {
  display: flex;
  align-items: baseline;
  gap: 7px;
  padding: 13px 14px 11px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface-muted);
}

.usage-total span {
  color: var(--cl-muted-strong);
  font-size: 11px;
}

.usage-total strong {
  font-family: var(--cl-font-mono);
  font-size: 24px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  line-height: 1;
}

.usage-total small {
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 10px;
}

.usage-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 18px;
  padding: 11px 2px 10px;
  border-bottom: 1px dashed var(--cl-border);
  color: var(--cl-muted-strong);
  font-size: 11px;
}

.usage-breakdown div {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
}

.usage-breakdown strong {
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

.usage-integrity-note {
  margin: 10px 0 0;
  padding: 8px 9px;
  border-left: 2px solid var(--cl-border-strong);
  background: var(--cl-surface-muted);
  color: var(--cl-muted-strong);
  font-size: 11px;
  line-height: 1.55;
}

.usage-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 11px 0 0;
}

.usage-meta div {
  min-width: 0;
}

.usage-meta dt {
  margin-bottom: 2px;
  color: var(--cl-muted-strong);
  font-size: 10px;
}

.usage-meta dd {
  margin: 0;
  overflow: hidden;
  font-family: var(--cl-font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.usage-model {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 11px;
  padding-top: 9px;
  border-top: 1px dashed var(--cl-border);
  color: var(--cl-muted-strong);
  font-size: 10px;
}

.usage-model code {
  min-width: 0;
  overflow: hidden;
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .message-item {
    margin-bottom: 20px;
  }

  .message-avatar {
    display: none;
  }

  .message-content {
    font-size: 15.5px;
    line-height: 1.7;
  }

  .user-message__content {
    max-width: 86%;
    padding: 10px 14px;
    border-color: transparent;
    border-radius: 18px 18px 6px 18px;
    background: var(--cl-subtle);
  }

  .ai-message__content {
    padding-top: 0;
  }

  .process-disclosure {
    min-height: 40px;
  }

  .turn-usage__summary {
    font-size: 10px;
  }
}

@media (hover: none) {
  .process-disclosure .process-chevron,
  .process-step-row .process-chevron {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .turn-usage {
    animation: none;
  }

  .process-chevron {
    transition: none;
  }
}
</style>
