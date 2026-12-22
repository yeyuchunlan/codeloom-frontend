<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { FileText } from 'lucide-vue-next'
import { getFileContent } from '@/api/appFileController'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'

const props = defineProps<{
  appId: string | number
}>()

const currentPath = ref('')
const displayText = ref('')
const loading = ref(false)
const isPlaying = ref(false)

let batchTimer: number | null = null
let pendingPath: string | null = null
let controller: AbortController | null = null
let fetchToken = 0
let rafId: number | null = null
let idleWaiters: Array<() => void> = []
let liveStream: { id: string; path: string; text: string } | null = null

const isIdle = () => batchTimer === null && pendingPath === null && !loading.value && !isPlaying.value

const checkIdle = () => {
  if (!isIdle()) return
  const waiters = idleWaiters
  idleWaiters = []
  waiters.forEach((resolve) => resolve())
}

const whenIdle = (): Promise<void> => {
  if (isIdle()) return Promise.resolve()
  return new Promise((resolve) => idleWaiters.push(resolve))
}

const stopAnimation = () => {
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
  isPlaying.value = false
}

const cancelAuto = () => {
  if (batchTimer !== null) {
    clearTimeout(batchTimer)
    batchTimer = null
  }
  pendingPath = null
  controller?.abort()
  controller = null
  checkIdle()
}

const haltPlayback = () => {
  cancelAuto()
  stopAnimation()
  checkIdle()
}

const clearViewer = () => {
  cancelAuto()
  stopAnimation()
  liveStream = null
  currentPath.value = ''
  displayText.value = ''
  checkIdle()
}

const clearIfPath = (path: string) => {
  if (liveStream?.path === path) liveStream = null
  if (currentPath.value === path) {
    clearViewer()
  }
}

const isShowing = (path: string) => currentPath.value === path

interface FileContentBody {
  code: number
  message?: string
  data?: { content?: string }
}

const fetchContent = async (path: string): Promise<string | null> => {
  controller?.abort()
  const localController = new AbortController()
  controller = localController
  const token = ++fetchToken
  loading.value = true
  try {
    const res = await getFileContent(
      { appId: props.appId as unknown as number, path },
      { signal: localController.signal },
    )
    if (token !== fetchToken) return null
    const body = res.data as FileContentBody
    if (body.code !== 0 || !body.data) {
      message.error(body.message || '读取文件失败')
      return null
    }
    return String(body.data.content ?? '')
  } catch (error) {
    const info = error as { code?: string; name?: string } | null
    if (info?.code === 'ERR_CANCELED' || info?.name === 'CanceledError') {
      return null
    }
    if (token === fetchToken) {
      message.error('读取文件失败')
    }
    return null
  } finally {
    if (token === fetchToken) {
      loading.value = false
      controller = null
    }
    checkIdle()
  }
}

const openFile = async (path: string) => {
  cancelAuto()
  stopAnimation()
  if (liveStream && liveStream.path === path) {
    currentPath.value = path
    displayText.value = liveStream.text
    loading.value = false
    return
  }
  const text = await fetchContent(path)
  if (text === null) return
  currentPath.value = path
  displayText.value = text
}

// 模型正在生成的 writeFile 参数增量：直接累积成编辑器内容（不落盘、不占 fetch）
const applyFileStream = (id: string, path: string, data: string) => {
  if (!id || !path) return
  if (!liveStream || liveStream.id !== id) {
    cancelAuto()
    stopAnimation()
    loading.value = false
    liveStream = { id, path, text: '' }
    currentPath.value = path
  }
  liveStream.text += data
  displayText.value = liveStream.text
}

const hasLiveStream = (id?: string) => liveStream !== null && (id === undefined || liveStream.id === id)

// 工具执行完成后用服务端文件内容校准流式结果
const settleFileStream = async (id: string) => {
  if (!liveStream || liveStream.id !== id) return
  const targetPath = liveStream.path
  liveStream = null
  if (currentPath.value !== targetPath) return
  const text = await fetchContent(targetPath)
  if (text !== null && currentPath.value === targetPath) {
    displayText.value = text
  }
}

const settleActiveFileStream = async () => {
  if (liveStream) await settleFileStream(liveStream.id)
}

// 停止/失败：文件实际未写入，丢弃流式缓冲并清掉正在展示的半成品
const abortFileStreams = () => {
  if (!liveStream) return
  const targetPath = liveStream.path
  liveStream = null
  if (currentPath.value === targetPath) {
    clearViewer()
  }
}

const runPending = async () => {
  const path = pendingPath
  pendingPath = null
  if (!path) {
    checkIdle()
    return
  }
  const text = await fetchContent(path)
  if (text === null) {
    checkIdle()
    return
  }
  currentPath.value = path
  startPlayback(text)
}

const queuePlay = (path: string) => {
  pendingPath = path
  if (batchTimer !== null) {
    clearTimeout(batchTimer)
  }
  batchTimer = window.setTimeout(() => {
    batchTimer = null
    void runPending()
  }, 300)
}

const flushPlayback = () => {
  if (batchTimer !== null) {
    clearTimeout(batchTimer)
    batchTimer = null
  }
  if (pendingPath) {
    void runPending()
  }
}

const finishPlayback = (text: string) => {
  stopAnimation()
  displayText.value = text
  checkIdle()
}

const startPlayback = (text: string) => {
  stopAnimation()
  displayText.value = ''
  isPlaying.value = true
  const total = text.length
  if (total === 0) {
    finishPlayback(text)
    return
  }
  const startedAt = Date.now()
  const frameInterval = 50
  const chunkSize = Math.max(1, Math.ceil(total / 40))
  let revealed = 0
  let lastPaint = 0
  const tick = (now: number) => {
    rafId = null
    if (!isPlaying.value) return
    if (now - lastPaint < frameInterval && revealed < total) {
      rafId = requestAnimationFrame(tick)
      return
    }
    lastPaint = now
    revealed = Math.min(total, revealed + chunkSize)
    displayText.value = text.slice(0, revealed)
    const overtime = Date.now() - startedAt > 2000
    if (revealed < total && !overtime) {
      rafId = requestAnimationFrame(tick)
    } else {
      finishPlayback(text)
    }
  }
  rafId = requestAnimationFrame(tick)
}

onUnmounted(() => {
  cancelAuto()
  stopAnimation()
})

defineExpose({
  currentPath,
  isPlaying,
  whenIdle,
  openFile,
  queuePlay,
  flushPlayback,
  cancelAuto,
  haltPlayback,
  clearIfPath,
  isShowing,
  hasLiveStream,
  applyFileStream,
  settleFileStream,
  settleActiveFileStream,
  abortFileStreams,
})
</script>

<template>
  <div class="code-viewer">
    <div v-if="!currentPath" class="code-viewer__empty">
      <FileText aria-hidden="true" />
      <p>从文件列表选择文件查看代码</p>
    </div>
    <template v-else>
      <div class="code-viewer__head">
        <span class="code-viewer__path">{{ currentPath }}</span>
        <SketchSpinner v-if="loading" :size="12" label="正在读取文件" />
      </div>
      <pre
        class="code-viewer__body cl-scroll"
        tabindex="0"
        :aria-label="`文件内容：${currentPath}`"
      ><code>{{ displayText }}</code></pre>
    </template>
  </div>
</template>

<style scoped>
.code-viewer {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  background: var(--cl-surface-muted);
}

.code-viewer__empty {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.code-viewer__empty svg {
  width: 26px;
  height: 26px;
  stroke-width: 1.3;
}

.code-viewer__head {
  display: flex;
  min-height: 30px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 4px 10px;
  border-bottom: 1px dashed var(--cl-border);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.code-viewer__path {
  overflow: hidden;
  color: var(--cl-muted-strong);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.code-viewer__body {
  min-height: 0;
  flex: 1;
  margin: 0;
  padding: 10px 12px;
  overflow: auto;
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: 11.5px;
  line-height: 1.6;
  tab-size: 2;
}

.code-viewer__body code {
  font-family: inherit;
  white-space: pre;
}

.code-viewer__body:focus-visible {
  outline-offset: -2px;
}

@media (max-width: 768px) {
  .code-viewer__body {
    font-size: 12px;
    line-height: 1.55;
  }
}
</style>
