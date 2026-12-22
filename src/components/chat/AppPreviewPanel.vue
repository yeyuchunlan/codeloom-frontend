<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ExternalLink, FolderTree, Pencil } from 'lucide-vue-next'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import AppFileTree from '@/components/chat/AppFileTree.vue'
import AppCodeViewer from '@/components/chat/AppCodeViewer.vue'
import { formatCodeGenType } from '@/utils/codeGenTypes'

type WorkspaceTab = 'preview' | 'code'

const props = defineProps<{
  appId: string | number
  previewUrl: string
  isGenerating: boolean
  isVueProject: boolean
  isOwner: boolean
  isAdmin: boolean
  isEditMode: boolean
  buildStatus?: API.BuildStatusVO
  codeGenType?: string
  previewUpdated?: boolean
}>()

const emit = defineEmits<{
  (event: 'toggle-edit'): void
  (event: 'open-new'): void
  (event: 'iframe-load'): void
  (event: 'tab-change', tab: WorkspaceTab): void
  (event: 'file-picked', path: string): void
}>()

const TREE_COLLAPSED_KEY = 'codeloom:file-tree-collapsed'

const activeTab = defineModel<WorkspaceTab>('tab', { default: 'preview' })
const treeCollapsed = ref(localStorage.getItem(TREE_COLLAPSED_KEY) === '1')
const treeRef = ref<InstanceType<typeof AppFileTree>>()
const viewerRef = ref<InstanceType<typeof AppCodeViewer>>()

const canViewCode = computed(() => props.isOwner || props.isAdmin)

const applyTab = (tab: WorkspaceTab) => {
  if (tab === 'code' && !canViewCode.value) {
    activeTab.value = 'preview'
    return
  }
  activeTab.value = tab
  if (tab === 'code') {
    void treeRef.value?.load()
    const isPhone = window.matchMedia('(max-width: 768px)').matches
    if (isPhone && treeCollapsed.value && !viewerRef.value?.currentPath) {
      treeCollapsed.value = false
    }
  }
}

const onTabClick = (tab: WorkspaceTab) => {
  applyTab(tab)
  emit('tab-change', tab)
}

const toggleTree = () => {
  treeCollapsed.value = !treeCollapsed.value
  localStorage.setItem(TREE_COLLAPSED_KEY, treeCollapsed.value ? '1' : '0')
}

const onTreeOpen = async (path: string) => {
  emit('file-picked', path)
  await viewerRef.value?.openFile(path)
  if (window.matchMedia('(max-width: 768px)').matches) {
    treeCollapsed.value = true
  }
}

const openFile = async (path: string) => {
  if (!canViewCode.value) return
  applyTab('code')
  await treeRef.value?.load()
  treeRef.value?.expandPath(path)
  treeRef.value?.setActivePath(path)
  await viewerRef.value?.openFile(path)
  if (window.matchMedia('(max-width: 768px)').matches) {
    treeCollapsed.value = true
  }
}

const openDir = async (path: string) => {
  if (!canViewCode.value) return
  applyTab('code')
  await treeRef.value?.load()
  treeRef.value?.expandPath(path)
  treeRef.value?.setActivePath(path)
}

const queuePlay = (path: string) => {
  if (!canViewCode.value || activeTab.value !== 'code') return
  viewerRef.value?.queuePlay(path)
}

const applyFileStream = (id: string, path: string, data: string) => {
  if (!canViewCode.value || activeTab.value !== 'code') return
  viewerRef.value?.applyFileStream(id, path, data)
}

const settleFileStream = (id: string) => viewerRef.value?.settleFileStream(id)

const settleActiveFileStream = () => viewerRef.value?.settleActiveFileStream()

const hasLiveStream = (id?: string) => viewerRef.value?.hasLiveStream(id) ?? false

const abortFileStreams = () => viewerRef.value?.abortFileStreams()

const flushPlayback = () => viewerRef.value?.flushPlayback()

const whenIdle = (): Promise<void> => viewerRef.value?.whenIdle() ?? Promise.resolve()

const clearViewerIfPath = (path: string) => viewerRef.value?.clearIfPath(path)

const isViewerShowing = (path: string) => viewerRef.value?.isShowing(path) ?? false

const cancelViewerAutoPlay = () => viewerRef.value?.cancelAuto()

const haltViewerPlayback = () => viewerRef.value?.haltPlayback()

const reloadTree = () => treeRef.value?.load(true)

const getActiveTab = () => activeTab.value

const insertTreePath = (path: string) => treeRef.value?.insertPath(path)

const removeTreePath = (path: string) => treeRef.value?.removePath(path)

watch(canViewCode, (allowed) => {
  if (allowed && props.appId) {
    void treeRef.value?.load()
  } else if (!allowed && activeTab.value === 'code') {
    activeTab.value = 'preview'
  }
})

// 路由 appId 晚于子组件挂载就绪：等 id 到位后再拉文件树
watch(
  () => props.appId,
  (id) => {
    if (id && canViewCode.value) {
      void treeRef.value?.load(true)
    }
  },
)

onMounted(() => {
  if (window.matchMedia('(max-width: 768px)').matches) {
    treeCollapsed.value = true
  }
  if (canViewCode.value && props.appId) {
    void treeRef.value?.load()
  }
})

defineExpose({
  setTab: applyTab,
  getActiveTab,
  toggleTree,
  treeCollapsed,
  openFile,
  openDir,
  queuePlay,
  flushPlayback,
  whenIdle,
  clearViewerIfPath,
  isViewerShowing,
  cancelViewerAutoPlay,
  haltViewerPlayback,
  applyFileStream,
  settleFileStream,
  settleActiveFileStream,
  hasLiveStream,
  abortFileStreams,
  reloadTree,
  insertTreePath,
  removeTreePath,
})
</script>

<template>
  <section class="preview-section" aria-label="应用工作区">
    <header class="pane-heading">
      <div class="pane-heading__title">
        <span class="pane-index">02 / Workspace</span>
        <h2>{{ activeTab === 'code' ? '代码' : '预览' }}</h2>
      </div>
      <div class="preview-actions">
        <div v-if="canViewCode" class="workspace-tabs" role="tablist" aria-label="工作区视图">
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'code'"
            :class="{ 'workspace-tabs__tab--active': activeTab === 'code' }"
            class="workspace-tabs__tab"
            @click="onTabClick('code')"
          >
            代码
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="activeTab === 'preview'"
            :class="{ 'workspace-tabs__tab--active': activeTab === 'preview' }"
            class="workspace-tabs__tab"
            @click="onTabClick('preview')"
          >
            预览
          </button>
        </div>
        <SketchButton
          v-if="canViewCode && activeTab === 'code'"
          variant="text"
          size="small"
          :aria-label="treeCollapsed ? '展开文件树' : '收起文件树'"
          @click="toggleTree"
        >
          {{ treeCollapsed ? '展开文件树' : '收起文件树' }}
          <template #icon>
            <FolderTree />
          </template>
        </SketchButton>
        <SketchButton
          v-if="activeTab === 'preview' && isOwner && previewUrl"
          :variant="isEditMode ? 'primary' : 'text'"
          size="small"
          class="edit-mode-btn"
          :aria-pressed="isEditMode"
          @click="emit('toggle-edit')"
        >
          {{ isEditMode ? '退出编辑' : '编辑模式' }}
          <template #icon>
            <Pencil />
          </template>
        </SketchButton>
        <SketchButton
          v-if="activeTab === 'preview' && previewUrl"
          variant="text"
          size="small"
          @click="emit('open-new')"
        >
          新窗口
          <template #icon>
            <ExternalLink />
          </template>
        </SketchButton>
      </div>
    </header>

    <div class="preview-content">
      <div v-show="activeTab === 'preview'" class="preview-pane">
        <div v-if="!previewUrl" class="preview-placeholder">
          <svg class="preview-empty-art" viewBox="0 0 220 150" fill="none" aria-hidden="true">
            <path
              d="M31 29c55-4 116-3 158 1 2 27 2 63 0 91-55 3-110 3-158 .6-2-31-2-64 0-92.6Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <path d="M31 47c52-3 110-2 158-1M46 38h.2m9 0h.2m9 0h.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <path d="M62 76c16-22 34-24 51-7 8 8 13 17 17 26 8-14 22-20 38-16 14 4 23 15 27 29" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
            <path d="M62 115c35-2 68-1 95 0" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="4 5" />
            <path d="m169 58 2 5.4 5.6.7-4.4 3.5.4 5.8-4.9-3-5.2 1.2 1.6-5.4-3.1-4.7 5.7.7Z" fill="currentColor" />
            <path d="M102 19c3-12 14-17 24-12" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-dasharray="3 5" />
          </svg>
          <template v-if="isGenerating">
            <SketchSpinner :size="18" label="应用正在生成" />
            <h3>正在生成网站...</h3>
            <p>生成完成后会在右侧自动展示预览。</p>
          </template>
          <template v-else-if="isVueProject && buildStatus">
            <SketchSpinner v-if="buildStatus.status === 'building'" :size="18" label="应用正在构建" />
            <h3 v-if="buildStatus.status === 'building'">
              {{ buildStatus.message || '正在构建应用...' }}
            </h3>
            <h3 v-else-if="buildStatus.status === 'failed'">构建没有完成</h3>
            <h3 v-else-if="buildStatus.status === 'not_built'">项目尚未构建</h3>
            <h3 v-else>等待第一版预览</h3>
            <p v-if="buildStatus.status === 'failed'">{{ buildStatus.message }}</p>
            <p v-else-if="buildStatus.status === 'building'">构建完成后会自动刷新预览。</p>
            <p v-else>网站文件生成完成后将在这里展示。</p>
          </template>
          <template v-else>
            <h3>等待第一版预览</h3>
            <p>网站文件生成完成后将在这里展示。</p>
          </template>
        </div>
        <template v-else>
          <iframe
            :src="previewUrl"
            :class="['preview-iframe', { 'preview-iframe--refreshed': previewUpdated }]"
            title="AI 生成应用的实时预览"
            frameborder="0"
            @load="emit('iframe-load')"
          ></iframe>
          <div v-show="isGenerating" class="preview-overlay">
            <SketchSpinner :size="22" label="正在生成网站" />
            <span>正在生成网站，完成后自动刷新预览</span>
          </div>
          <Transition name="preview-updated">
            <span v-if="previewUpdated" class="preview-updated-tag">预览已更新</span>
          </Transition>
        </template>
      </div>

      <div v-show="activeTab === 'code' && canViewCode" class="code-pane">
        <Transition name="tree-fade">
          <button
            v-if="!treeCollapsed"
            type="button"
            class="code-tree-scrim"
            aria-label="关闭文件树"
            @click="toggleTree"
          ></button>
        </Transition>
        <Transition name="tree-slide">
          <AppFileTree
            v-show="!treeCollapsed"
            ref="treeRef"
            class="code-pane__tree"
            :app-id="appId"
            @open="onTreeOpen"
          />
        </Transition>
        <AppCodeViewer ref="viewerRef" :app-id="appId" />
      </div>
    </div>

    <footer class="preview-footer">
      <span>{{ activeTab === 'code' ? 'Code workspace' : 'Live preview' }}</span>
      <SketchTag v-if="codeGenType" variant="muted" size="small">
        {{ formatCodeGenType(codeGenType) }}
      </SketchTag>
    </footer>
  </section>
</template>

<style scoped>
.preview-section {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  background: var(--cl-surface-sunken);
}

.pane-heading {
  display: flex;
  min-height: 57px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 9px 17px;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-surface);
}

.pane-heading__title {
  min-width: 0;
}

.pane-heading h2 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
}

.pane-index {
  display: block;
  margin-bottom: 1px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.preview-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.workspace-tabs {
  display: flex;
  gap: 2px;
  margin-right: 4px;
  padding: 2px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-xs);
  background: var(--cl-subtle);
}

.workspace-tabs__tab {
  min-height: 26px;
  padding: 2px 10px;
  border: 0;
  border-radius: var(--cl-radius-xs);
  background: transparent;
  color: var(--cl-muted-strong);
  font-family: inherit;
  font-size: 12px;
  cursor: pointer;
}

.workspace-tabs__tab--active {
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-weight: 600;
  box-shadow: var(--cl-shadow-soft);
}

.preview-content {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  padding: 12px;
  overflow: hidden;
}

.preview-pane {
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.preview-placeholder {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface-muted);
  text-align: center;
}

.preview-empty-art {
  width: min(220px, 60%);
  margin-bottom: 18px;
  color: var(--cl-border-strong);
}

.preview-placeholder h3 {
  margin: 8px 0 4px;
  font-size: 15px;
  font-weight: 700;
}

.preview-placeholder p {
  max-width: 340px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.preview-placeholder :deep(.sketch-spinner) {
  margin-bottom: 4px;
  color: var(--cl-ink);
}

.preview-iframe {
  width: 100%;
  height: 100%;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: #ffffff;
}

.preview-iframe--refreshed {
  animation: preview-refresh var(--cl-duration-fast) var(--cl-ease);
}

@keyframes preview-refresh {
  from {
    opacity: 0;
  }
}

.preview-updated-tag {
  position: absolute;
  bottom: 10px;
  left: 10px;
  z-index: 3;
  padding: 4px 10px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface-muted);
  color: var(--cl-muted-strong);
  font-size: 12px;
  pointer-events: none;
}

.preview-updated-enter-active,
.preview-updated-leave-active {
  transition: opacity var(--cl-duration-fast) var(--cl-ease);
}

.preview-updated-enter-from,
.preview-updated-leave-to {
  opacity: 0;
}

.preview-overlay {
  position: absolute;
  right: 10px;
  bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-xs);
  background: var(--cl-surface-muted);
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.code-pane {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex: 1;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface-muted);
}

.code-pane__tree {
  width: 220px;
  flex: none;
}

.preview-footer {
  display: flex;
  min-height: 36px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 14px;
  border-top: 1px solid var(--cl-border);
  background: var(--cl-surface);
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.code-tree-scrim {
  display: none;
}

@media (max-width: 900px) {
  .preview-section {
    height: min(72dvh, 680px);
    min-height: 480px;
  }
}

@media (max-width: 768px) {
  .preview-section {
    height: auto;
    min-height: 0;
    flex: 1;
  }

  .preview-actions {
    gap: 1px;
  }

  .preview-actions :deep(.sketch-button__label) {
    display: none;
  }

  .pane-heading {
    min-height: 48px;
    justify-content: flex-end;
    padding: 4px 12px;
  }

  .pane-heading__title {
    display: none;
  }

  .workspace-tabs__tab {
    min-height: 40px;
    padding: 4px 14px;
  }

  .preview-content {
    padding: 0;
  }

  .preview-footer {
    display: none;
  }

  .preview-pane {
    background: var(--cl-surface);
  }

  .preview-placeholder {
    border: 0;
    border-radius: 0;
  }

  .preview-iframe {
    border: 0;
    border-radius: 0;
  }

  .code-pane {
    position: relative;
    border: 0;
    border-radius: 0;
  }

  .code-tree-scrim {
    position: absolute;
    z-index: 2;
    inset: 0;
    display: block;
    padding: 0;
    border: 0;
    background: rgba(34, 34, 34, 0.28);
    cursor: pointer;
  }

  .code-tree-scrim-enter-active,
  .code-tree-scrim-leave-active {
    transition: opacity var(--cl-duration) var(--cl-ease);
  }

  .code-tree-scrim-enter-from,
  .code-tree-scrim-leave-to {
    opacity: 0;
  }

  .code-pane__tree {
    position: absolute;
    z-index: 3;
    right: 0;
    bottom: 0;
    left: 0;
    width: auto;
    max-height: min(62%, 460px);
    border-top: 1px solid var(--cl-border);
    border-right: 0;
    border-radius: 16px 16px 0 0;
    background: var(--cl-surface-muted);
    box-shadow: 0 -10px 34px rgba(34, 34, 34, 0.16);
    padding-bottom: var(--cl-safe-bottom);
  }

  .tree-slide-enter-active,
  .tree-slide-leave-active {
    transition:
      transform var(--cl-duration) var(--cl-ease),
      opacity var(--cl-duration) var(--cl-ease);
  }

  .tree-slide-enter-from,
  .tree-slide-leave-to {
    transform: translateY(100%);
    opacity: 0;
  }
}
</style>
