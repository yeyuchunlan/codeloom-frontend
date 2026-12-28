<template>
  <div id="appChatPage" :class="{ 'is-mobile': isMobile }">
    <template v-if="isMobile">
      <header class="m-chat-bar">
        <button type="button" class="m-chat-bar__back" aria-label="返回" @click="onMobileBack">
          <ArrowLeft aria-hidden="true" />
        </button>
        <div class="m-chat-bar__title">
          <span class="m-chat-bar__name">{{ appInfo?.appName || '应用' }}</span>
          <span v-if="isGenerating || isBuilding" class="m-chat-bar__state">
            <span class="m-chat-bar__dot" aria-hidden="true"></span>
            {{ isGenerating ? '生成中' : '构建中' }}
          </span>
        </div>
        <button
          type="button"
          class="m-chat-bar__preview"
          :disabled="!previewUrl"
          aria-label="查看应用预览"
          @click="openMobileWorkspace('preview')"
        >
          <PanelsTopLeft aria-hidden="true" />
          <span>预览</span>
          <span v-if="previewUnseen" class="m-chat-bar__badge" aria-hidden="true"></span>
        </button>
        <button
          type="button"
          class="m-icon-btn"
          aria-label="更多操作"
          @click="mobileSheetOpen = true"
        >
          <MoreHorizontal aria-hidden="true" />
        </button>
      </header>

      <div class="m-chat">
        <div class="messages-wrap">
          <div
            ref="messagesContainer"
            class="messages-container cl-scroll"
            aria-label="对话消息列表"
          >
            <div
              v-if="!historyLoaded && loadingHistory"
              class="chat-history-loading cl-loading-inline"
            >
              <SketchSpinner :size="14" label="正在加载对话历史" />
              正在加载对话历史…
            </div>
            <div v-if="hasMoreHistory" class="load-more-container">
              <SketchButton
                variant="link"
                size="small"
                :loading="loadingHistory"
                @click="loadMoreHistory"
              >
                加载更多历史消息
              </SketchButton>
            </div>
            <div v-if="historyLoaded && messages.length === 0" class="chat-empty">
              <SketchEmptyState
                compact
                title="开始描述你的应用"
                description="描述你想生成的页面，AI 会在这里回复。"
              />
            </div>
            <ChatMessageItem
              v-for="message in messages"
              :key="message.key"
              :message="message"
              :user-avatar="loginUserStore.loginUser.userAvatar"
              :user-name="loginUserStore.loginUser.userName"
              @open-file="onOpenFile"
              @open-dir="onOpenDir"
            />
            <button
              v-if="previewUrl && !isGenerating"
              type="button"
              class="m-preview-card"
              @click="openMobileWorkspace('preview')"
            >
              <span class="m-preview-card__icon" aria-hidden="true">
                <PanelsTopLeft />
              </span>
              <span class="m-preview-card__text">
                <strong>查看应用预览</strong>
                <small>最新效果已准备好</small>
              </span>
              <ChevronRight class="m-preview-card__arrow" aria-hidden="true" />
            </button>
            <div ref="messagesEnd" class="messages-end" aria-hidden="true"></div>
          </div>
          <Transition name="scroll-latest">
            <button
              v-if="showScrollLatest"
              type="button"
              class="scroll-latest-btn"
              @click="scrollToBottom"
            >
              <ArrowDown class="scroll-latest-btn__icon" aria-hidden="true" />
              回到最新
            </button>
          </Transition>
        </div>

        <ChatComposer
          v-model:value="userInput"
          :placeholder="getInputPlaceholder()"
          :disabled="isGenerating || coolingDown || !isOwner"
          :is-owner="isOwner"
          :is-generating="isGenerating"
          :is-cooling="coolingDown"
          :images="chatImages"
          @send="sendMessage"
          @stop="stopGeneration"
          @upload-images="handleUploadImages"
          @remove-image="removeImage"
        />
      </div>

      <Transition name="m-layer">
        <section v-show="mobileLayer === 'workspace'" class="m-workspace" aria-label="应用工作区">
          <header class="m-workspace__bar">
            <button
              type="button"
              class="m-chat-bar__back"
              aria-label="返回对话"
              @click="closeMobileWorkspace"
            >
              <ArrowLeft aria-hidden="true" />
            </button>
            <div class="m-segmented" role="tablist" aria-label="工作区视图">
              <button
                type="button"
                role="tab"
                :aria-selected="mobileTab === 'preview'"
                :class="{ 'is-active': mobileTab === 'preview' }"
                @click="previewPanel?.setTab('preview')"
              >
                预览
              </button>
              <button
                v-if="isOwner || isAdmin"
                type="button"
                role="tab"
                :aria-selected="mobileTab === 'code'"
                :class="{ 'is-active': mobileTab === 'code' }"
                @click="previewPanel?.setTab('code')"
              >
                代码
              </button>
            </div>
            <div class="m-workspace__actions">
              <button
                v-if="mobileTab === 'code' && (isOwner || isAdmin)"
                type="button"
                class="m-icon-btn"
                aria-label="文件列表"
                @click="previewPanel?.toggleTree()"
              >
                <FolderTree aria-hidden="true" />
              </button>
              <button
                v-if="mobileTab === 'preview'"
                type="button"
                class="m-icon-btn"
                aria-label="在浏览器打开预览"
                :disabled="!previewUrl"
                @click="openInNewTab"
              >
                <ExternalLink aria-hidden="true" />
              </button>
            </div>
          </header>
          <AppPreviewPanel
            ref="previewPanel"
            v-model:tab="mobileTab"
            class="m-workspace__panel"
            :app-id="appId ?? ''"
            :preview-url="previewUrl"
            :is-generating="isGenerating"
            :is-vue-project="isVueProject"
            :is-owner="isOwner"
            :is-admin="isAdmin"
            :is-edit-mode="isEditMode"
            :build-status="buildStatus"
            :code-gen-type="appInfo?.codeGenType"
            :preview-updated="previewUpdated"
            @toggle-edit="toggleEditMode"
            @open-new="openInNewTab"
            @iframe-load="onIframeLoad"
            @tab-change="onTabChanged"
            @file-picked="onFilePicked"
          />
        </section>
      </Transition>

      <MobileSheet v-model:open="mobileSheetOpen" :title="appInfo?.appName || '应用操作'">
        <div class="m-sheet-list">
          <button type="button" @click="runMobileSheetAction(showAppDetail)">
            <Info aria-hidden="true" />
            <span>应用详情</span>
            <ChevronRight class="m-sheet-list__chevron" aria-hidden="true" />
          </button>
          <button
            v-if="isOwner"
            type="button"
            :disabled="isBuilding || deploying"
            @click="runMobileSheetAction(deployApp)"
          >
            <CloudUpload aria-hidden="true" />
            <span>{{ deploying ? '正在部署…' : '部署 / 分享' }}</span>
            <ChevronRight class="m-sheet-list__chevron" aria-hidden="true" />
          </button>
          <button v-if="canMobileRebuild" type="button" @click="runMobileSheetAction(rebuildApp)">
            <RefreshCw aria-hidden="true" />
            <span>重新构建</span>
            <ChevronRight class="m-sheet-list__chevron" aria-hidden="true" />
          </button>
          <button
            v-if="isOwner"
            type="button"
            :disabled="downloading"
            @click="runMobileSheetAction(downloadCode)"
          >
            <Download aria-hidden="true" />
            <span>{{ downloading ? '正在下载…' : '下载代码' }}</span>
            <ChevronRight class="m-sheet-list__chevron" aria-hidden="true" />
          </button>
        </div>
      </MobileSheet>
    </template>

    <template v-else>
      <AppChatToolbar
        :app="appInfo"
        :is-owner="isOwner"
        :is-vue-project="isVueProject"
        :is-generating="isGenerating"
        :build-status-status="buildStatus?.status"
        :downloading="downloading"
        :deploying="deploying"
        :is-building="isBuilding"
        :inspector-collapsed="inspectorCollapsed"
        @show-detail="showAppDetail"
        @download="downloadCode"
        @rebuild="rebuildApp"
        @deploy="deployApp"
        @toggle-inspector="toggleInspector"
      />

      <div class="main-content">
        <section class="chat-section" aria-label="AI 对话">
          <header class="pane-heading">
            <div class="pane-heading__title">
              <span class="pane-index">01 / Conversation</span>
              <h2>AI 助手</h2>
            </div>
            <span class="pane-state" :class="{ 'pane-state--active': isGenerating }">
              <span class="pane-state__dot" aria-hidden="true"></span>
              {{ isGenerating ? '生成中' : '就绪' }}
            </span>
          </header>

          <div class="messages-wrap">
            <div
              ref="messagesContainer"
              class="messages-container cl-scroll"
              aria-label="对话消息列表"
            >
              <div
                v-if="!historyLoaded && loadingHistory"
                class="chat-history-loading cl-loading-inline"
              >
                <SketchSpinner :size="14" label="正在加载对话历史" />
                正在加载对话历史…
              </div>
              <div v-if="hasMoreHistory" class="load-more-container">
                <SketchButton
                  variant="link"
                  size="small"
                  :loading="loadingHistory"
                  @click="loadMoreHistory"
                >
                  加载更多历史消息
                </SketchButton>
              </div>
              <div v-if="historyLoaded && messages.length === 0" class="chat-empty">
                <SketchEmptyState
                  compact
                  title="开始描述你的应用"
                  description="描述你想生成的页面，AI 会在这里回复。"
                />
              </div>
              <ChatMessageItem
                v-for="message in messages"
                :key="message.key"
                :message="message"
                :user-avatar="loginUserStore.loginUser.userAvatar"
                :user-name="loginUserStore.loginUser.userName"
                @open-file="onOpenFile"
                @open-dir="onOpenDir"
              />
              <div ref="messagesEnd" class="messages-end" aria-hidden="true"></div>
            </div>
            <Transition name="scroll-latest">
              <button
                v-if="showScrollLatest"
                type="button"
                class="scroll-latest-btn"
                @click="scrollToBottom"
              >
                <ArrowDown class="scroll-latest-btn__icon" aria-hidden="true" />
                回到最新
              </button>
            </Transition>
          </div>

          <ChatComposer
            v-model:value="userInput"
            :placeholder="getInputPlaceholder()"
            :disabled="isGenerating || coolingDown || !isOwner"
            :is-owner="isOwner"
            :is-generating="isGenerating"
            :is-cooling="coolingDown"
            :images="chatImages"
            @send="sendMessage"
            @stop="stopGeneration"
            @upload-images="handleUploadImages"
            @remove-image="removeImage"
          />
        </section>
        <AppPreviewPanel
          ref="previewPanel"
          :app-id="appId ?? ''"
          :preview-url="previewUrl"
          :is-generating="isGenerating"
          :is-vue-project="isVueProject"
          :is-owner="isOwner"
          :is-admin="isAdmin"
          :is-edit-mode="isEditMode"
          :build-status="buildStatus"
          :code-gen-type="appInfo?.codeGenType"
          :preview-updated="previewUpdated"
          @toggle-edit="toggleEditMode"
          @open-new="openInNewTab"
          @iframe-load="onIframeLoad"
          @tab-change="onTabChanged"
          @file-picked="onFilePicked"
        />

        <Transition name="inspector-scrim">
          <button
            v-if="!inspectorCollapsed"
            type="button"
            class="inspector-scrim"
            aria-label="关闭检查器"
            @click="toggleInspector"
          ></button>
        </Transition>

        <aside
          class="inspector-section"
          :class="{ 'inspector-section--collapsed': inspectorCollapsed }"
          :inert="inspectorCollapsed"
          aria-label="应用检查器"
        >
          <header class="inspector-header">
            <div>
              <span class="pane-index">03 / Inspector</span>
              <h2>检查器</h2>
            </div>
            <SketchButton
              variant="ghost"
              size="small"
              icon-only
              aria-label="收起检查器"
              @click="toggleInspector"
            >
              <template #icon>
                <X />
              </template>
            </SketchButton>
          </header>

          <div class="inspector-scroll cl-scroll">
            <section class="inspector-group">
              <h3 class="inspector-group__title">应用信息</h3>
              <dl class="inspector-meta">
                <div>
                  <dt>应用</dt>
                  <dd>{{ appInfo?.appName || '未命名应用' }}</dd>
                </div>
                <div>
                  <dt>应用 ID</dt>
                  <dd class="inspector-code">{{ appId || '—' }}</dd>
                </div>
                <div>
                  <dt>创建者</dt>
                  <dd>{{ appInfo?.user?.userName || '未知用户' }}</dd>
                </div>
                <div>
                  <dt>构建</dt>
                  <dd>
                    <SketchTag
                      :variant="buildStatus?.status === 'failed' ? 'solid' : 'dashed'"
                      size="small"
                    >
                      {{ isVueProject ? buildStatusLabel : '静态站点' }}
                    </SketchTag>
                  </dd>
                </div>
              </dl>
              <p v-if="buildStatus?.message" class="inspector-build-message">
                {{ buildStatus.message }}
              </p>
            </section>

            <section class="inspector-group">
              <div class="inspector-group__heading">
                <h3 class="inspector-group__title">选中元素</h3>
                <button
                  v-if="selectedElementInfo"
                  type="button"
                  class="inspector-clear"
                  @click="clearSelectedElement"
                >
                  清除
                </button>
              </div>

              <div v-if="selectedElementInfo" class="element-info">
                <div class="element-tag-row">
                  <code class="element-tag">
                    {{ selectedElementInfo.tagName.toLowerCase() }}
                  </code>
                  <code v-if="selectedElementInfo.id" class="element-id">
                    #{{ selectedElementInfo.id }}
                  </code>
                  <code v-if="selectedElementInfo.className" class="element-class">
                    .{{ selectedElementInfo.className.split(' ').join('.') }}
                  </code>
                </div>
                <div v-if="selectedElementInfo.textContent" class="element-item">
                  <span>内容</span>
                  <p>{{ selectedElementInfo.textContent }}</p>
                </div>
                <div v-if="selectedElementInfo.pagePath" class="element-item">
                  <span>页面路径</span>
                  <p>{{ selectedElementInfo.pagePath }}</p>
                </div>
                <div class="element-item">
                  <span>选择器</span>
                  <code class="element-selector-code">{{ selectedElementInfo.selector }}</code>
                </div>
              </div>

              <div v-else class="inspector-empty">
                <svg viewBox="0 0 100 80" fill="none" aria-hidden="true">
                  <path
                    d="M21 24c19-2 39-1 56 1M21 33c13-1 25-1 34 0"
                    stroke="currentColor"
                    stroke-width="1.4"
                    stroke-linecap="round"
                  />
                  <path
                    d="m64 38-9 30 7-9 10 5-8-26Z"
                    stroke="currentColor"
                    stroke-width="1.5"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M34 58c9-1 17-.6 23 .2"
                    stroke="currentColor"
                    stroke-width="1.2"
                    stroke-linecap="round"
                    stroke-dasharray="3 4"
                  />
                </svg>
                <p>在预览中开启编辑模式，点选页面元素后可在这里查看选择器。</p>
              </div>
            </section>

            <div class="inspector-hint">
              <Pencil aria-hidden="true" />
              <p>
                {{
                  isOwner
                    ? '编辑模式只会在预览中注入临时选中样式，不会修改生成应用的设计体系。'
                    : '你不是该应用的创建者，当前只能查看应用和预览。'
                }}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </template>

    <AppDetailModal
      v-model:open="appDetailVisible"
      :app="appInfo"
      :show-actions="isOwner || isAdmin"
      @edit="editApp"
      @delete="deleteApp"
    />

    <DeploySuccessModal
      v-model:open="deployModalVisible"
      :deploy-url="deployUrl"
      @open-site="openDeployedSite"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { message } from 'ant-design-vue'
import { useLoginUserStore } from '@/stores/loginUser'
import { getAppVoById, deleteApp as deleteAppApi } from '@/api/appController'
import {
  deployApp as deployAppApi,
  getBuildStatus,
  rebuildApp as rebuildAppApi,
} from '@/api/appBuildController'
import { cancelChatToGenCode, uploadChatImage } from '@/api/appChatController'
import { listAppChatHistory } from '@/api/chatHistoryController'
import { downloadAppZip } from '@/api/manual/download'
import { openBuildStatusStream, openChatStream, type ChatStreamSource } from '@/api/manual/stream'
import { CodeGenTypeEnum } from '@/utils/codeGenTypes'

import AppDetailModal from '@/components/AppDetailModal.vue'
import DeploySuccessModal from '@/components/DeploySuccessModal.vue'
import AppChatToolbar from '@/components/chat/AppChatToolbar.vue'
import AppPreviewPanel from '@/components/chat/AppPreviewPanel.vue'
import ChatComposer from '@/components/chat/ChatComposer.vue'
import ChatMessageItem from '@/components/chat/ChatMessageItem.vue'
import type {
  ChatActionState,
  ChatActionPart,
  ChatMessage,
  ChatPart,
  ChatTextPart,
  ChatThinkingPart,
  ComposerImage,
} from '@/components/chat/chatTypes'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchEmptyState from '@/components/ui/SketchEmptyState.vue'
import SketchSpinner from '@/components/ui/SketchSpinner.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import MobileSheet from '@/components/mobile/MobileSheet.vue'
import { useIsMobile } from '@/composables/useIsMobile'
import { getStaticPreviewUrl } from '@/config/env'
import { VisualEditor, type ElementInfo } from '@/utils/visualEditor'
import { takeInitialChatImages } from '@/utils/initialChatImages'

import {
  ArrowDown,
  ArrowLeft,
  ChevronRight,
  CloudUpload,
  Download,
  ExternalLink,
  FolderTree,
  Info,
  MoreHorizontal,
  PanelsTopLeft,
  Pencil,
  RefreshCw,
  X,
} from 'lucide-vue-next'

const route = useRoute()
const router = useRouter()
const loginUserStore = useLoginUserStore()
const isMobile = useIsMobile()

const appInfo = ref<API.AppVO>()
const appId = ref<string | number>()

const messages = ref<ChatMessage[]>([])
const userInput = ref('')
const isGenerating = ref(false)
// 停止后短暂冷却，避免旧轮工具批次还在写目录时立刻重发
const coolingDown = ref(false)
let coolingTimer: number | null = null
let stopRequested = false
let stopFallbackTimer: number | null = null
let stopFinalizedRound = 0
let currentChatSource: ChatStreamSource | null = null
let activeRoundAiIndex: number | null = null
const messagesContainer = ref<HTMLElement>()
const messagesEnd = ref<HTMLElement>()
const atMessagesBottom = ref(true)
const showScrollLatest = computed(() => historyLoaded.value && !atMessagesBottom.value)
let messagesEndObserver: IntersectionObserver | null = null

const loadingHistory = ref(false)
const hasMoreHistory = ref(false)
const lastCreateTime = ref<string>()
const historyLoaded = ref(false)

const previewUrl = ref('')
const previewReady = ref(false)
const previewPanel = ref<InstanceType<typeof AppPreviewPanel>>()
const previewUpdated = ref(false)
let pendingPreviewRefresh = false
let previewUpdatedTimer: number | null = null

// 移动端：对话为主屏，预览/代码为全屏层
const mobileLayer = ref<'workspace' | null>(null)
const mobileTab = ref<'preview' | 'code'>('preview')
const mobileSheetOpen = ref(false)
const previewUnseen = ref(false)
let viewportCleanup: (() => void) | null = null

const openMobileWorkspace = (tab: 'preview' | 'code' = 'preview') => {
  previewUnseen.value = false
  mobileSheetOpen.value = false
  mobileTab.value = tab
  mobileLayer.value = 'workspace'
  void nextTick(() => previewPanel.value?.setTab(tab))
}

const closeMobileWorkspace = () => {
  mobileLayer.value = null
}

const onMobileBack = () => {
  if (window.history.state?.back) {
    router.back()
    return
  }
  void router.push('/')
}

const runMobileSheetAction = async (action: () => void | Promise<void>) => {
  mobileSheetOpen.value = false
  await nextTick()
  void action()
}

const canMobileRebuild = computed(
  () =>
    isOwner.value &&
    isVueProject.value &&
    !isGenerating.value &&
    ['failed', 'not_built'].includes(buildStatus.value?.status || ''),
)

// 预览层关闭时出现新预览，在顶栏按钮上给出提示
watch(previewUrl, (url, prev) => {
  if (!isMobile.value || mobileLayer.value === 'workspace') return
  if (url && url !== prev && historyLoaded.value) {
    previewUnseen.value = true
  }
})

interface SwitchIntent {
  round: number
  used: boolean
}

interface TypingController {
  append(chunk: string): void
  seal(): void
  end(after: () => void): void
  stop(): void
}

let localMessageSeq = 0
const nextLocalMessageKey = () => `local-${++localMessageSeq}`
let roundSeq = 0
let currentRound = 0
let userPickedTab = false
let roundCodeChanged = false
let pendingSwitch: SwitchIntent | null = null
let buildReady = false
let baselineUpdatedTime: number | null = null
let sawBuildingForSwitch = false
let buildFallbackTimer: number | null = null
let chatTypingIdle = true
let chatTypingWaiters: Array<() => void> = []
let activeTyping: TypingController | null = null
// 已收到实时文件流的工具调用 ID，用于 done 时区分走流式校准还是现有回放
const liveStreamIds = new Set<string>()

const deploying = ref(false)
const deployModalVisible = ref(false)
const deployUrl = ref('')

const buildStatus = ref<API.BuildStatusVO>()
let buildEventSource: EventSource | null = null
let buildWatchdog: number | null = null

const isVueProject = computed(() => appInfo.value?.codeGenType === CodeGenTypeEnum.VUE_PROJECT)
const isBuilding = computed(() => buildStatus.value?.status === 'building')

const downloading = ref(false)

const isEditMode = ref(false)
const selectedElementInfo = ref<ElementInfo | null>(null)
const visualEditor = new VisualEditor({
  onElementSelected: (elementInfo) => {
    selectedElementInfo.value = elementInfo
  },
})

const isOwner = computed(() => {
  return appInfo.value?.userId === loginUserStore.loginUser.id
})

const isAdmin = computed(() => {
  return loginUserStore.loginUser.userRole === 'admin'
})

const appDetailVisible = ref(false)

// 右侧检查器只承载现有应用信息、构建状态和选中元素，不新增业务数据；默认收起为覆盖层
const inspectorCollapsed = ref(true)

const buildStatusLabel = computed(() => {
  switch (buildStatus.value?.status) {
    case 'building':
      return '构建中'
    case 'failed':
      return '构建失败'
    case 'not_built':
      return '尚未构建'
    case 'success':
      return '构建完成'
    default:
      return '等待生成'
  }
})

const showAppDetail = () => {
  appDetailVisible.value = true
}

const toggleInspector = () => {
  inspectorCollapsed.value = !inspectorCollapsed.value
}

const loadChatHistory = async (isLoadMore = false) => {
  if (!appId.value || loadingHistory.value) return
  loadingHistory.value = true
  try {
    const params: API.listAppChatHistoryParams = {
      appId: appId.value as unknown as number,
      pageSize: 10,
    }
    if (isLoadMore && lastCreateTime.value) {
      params.lastCreateTime = lastCreateTime.value
    }
    const res = await listAppChatHistory(params)
    if (res.data.code === 0 && res.data.data) {
      const chatHistories = res.data.data.records || []
      if (chatHistories.length > 0) {
        const historyMessages: ChatMessage[] = chatHistories
          .map((chat, index) => {
            const isAi = chat.messageType === 'ai'
            const parts: ChatPart[] = isAi
              ? (chat.segments ?? []).flatMap((segment): ChatPart[] => {
                  if (segment.kind === 'thinking') {
                    return segment.text ? [{ kind: 'thinking', text: segment.text }] : []
                  }
                  if (segment.kind === 'text') {
                    return segment.text ? [{ kind: 'text', text: segment.text }] : []
                  }
                  if (segment.kind === 'action') {
                    return [
                      {
                        kind: 'action',
                        action: segment.action || 'other',
                        summary: segment.summary || '',
                        path: segment.path,
                        size: segment.size,
                        state: segment.state as ChatActionState,
                        id: segment.id,
                        name: segment.name,
                      },
                    ]
                  }
                  return []
                })
              : [{ kind: 'text', text: chat.message || '' }]
            return {
              key:
                chat.id !== undefined && chat.id !== null
                  ? String(chat.id)
                  : `history-${chat.createTime ?? 'na'}-${index}`,
              type: (isAi ? 'ai' : 'user') as 'user' | 'ai',
              parts,
              createTime: chat.createTime,
              usage: isAi ? chat.turnUsage : undefined,
              images: chat.images,
            }
          })
          .reverse() // 接口按新→旧返回，反转为老消息在前
        if (isLoadMore) {
          messages.value.unshift(...historyMessages)
        } else {
          messages.value = historyMessages
        }
        lastCreateTime.value = chatHistories[chatHistories.length - 1]?.createTime
        hasMoreHistory.value = chatHistories.length === 10
      } else {
        hasMoreHistory.value = false
      }
      historyLoaded.value = true
    }
  } catch (error) {
    console.error('加载对话历史失败：', error)
    message.error('加载对话历史失败')
  } finally {
    loadingHistory.value = false
  }
}

const loadMoreHistory = async () => {
  const el = messagesContainer.value
  const prevHeight = el?.scrollHeight ?? 0
  const prevTop = el?.scrollTop ?? 0
  await loadChatHistory(true)
  await nextTick()
  if (el) {
    el.scrollTop = el.scrollHeight - prevHeight + prevTop
  }
}

const fetchAppInfo = async (scrollToLatest = true) => {
  const id = route.params.id as string
  if (!id) {
    message.error('应用ID不存在')
    router.push('/')
    return
  }

  appId.value = id

  try {
    const res = await getAppVoById({ id: id as unknown as number })
    if (res.data.code === 0 && res.data.data) {
      appInfo.value = res.data.data

      await loadChatHistory()
      if (scrollToLatest && messages.value.length > 0) {
        await nextTick()
        scrollToBottom()
      }
      // 如果有至少2条对话记录，展示对应的网站
      if (messages.value.length >= 2) {
        updatePreview()
        if (scrollToLatest) {
          await nextTick()
          scrollToBottom()
        }
      }
      // Vue 项目加载构建状态，构建中会自动订阅 SSE
      if (isVueProject.value) {
        await loadBuildStatus()
      }
      // 只有在是自己的应用且没有对话历史时才自动发送
      if (
        appInfo.value.initPrompt &&
        isOwner.value &&
        messages.value.length === 0 &&
        historyLoaded.value
      ) {
        await sendInitialMessage(appInfo.value.initPrompt, takeInitialChatImages(id))
      }
    } else {
      message.error('获取应用信息失败')
      router.push('/')
    }
  } catch (error) {
    console.error('获取应用信息失败：', error)
    message.error('获取应用信息失败')
    router.push('/')
  }
}

const sendInitialMessage = async (prompt: string, imageUrls: string[] = []) => {
  messages.value.push({
    key: nextLocalMessageKey(),
    type: 'user',
    entering: true,
    parts: [{ kind: 'text', text: prompt }],
    images: imageUrls.length ? imageUrls : undefined,
  })

  const aiMessageIndex = messages.value.length
  messages.value.push({
    key: nextLocalMessageKey(),
    type: 'ai',
    entering: true,
    parts: [],
    loading: true,
    streaming: true,
  })

  await nextTick()
  scrollToBottom()

  beginRound()
  isGenerating.value = true
  await generateCode(prompt, aiMessageIndex, imageUrls)
}

const chatImages = ref<ComposerImage[]>([])
const MAX_CHAT_IMAGES = 4
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']

const removeImage = (index: number) => {
  chatImages.value.splice(index, 1)
}

const handleUploadImages = async (files: File[]) => {
  if (!appId.value) return
  const remaining = MAX_CHAT_IMAGES - chatImages.value.length
  const accepted = files
    .filter((file) => ALLOWED_IMAGE_TYPES.includes(file.type) && file.size <= 2 * 1024 * 1024)
    .slice(0, Math.max(0, remaining))
  if (accepted.length < files.length) {
    message.warning('仅支持 jpg/png/webp，单张不超过 2MB，最多 4 张')
  }
  const pending = accepted.map((file) => ({
    file,
    placeholder: { name: file.name, uploading: true } as ComposerImage,
  }))
  chatImages.value.push(...pending.map(({ placeholder }) => placeholder))
  for (const { file, placeholder } of pending) {
    const dropPlaceholder = () => {
      const idx = chatImages.value.indexOf(placeholder)
      if (idx >= 0) chatImages.value.splice(idx, 1)
    }
    try {
      const res = await uploadChatImage(appId.value, file)
      if (res.data.code === 0 && res.data.data) {
        const idx = chatImages.value.indexOf(placeholder)
        if (idx >= 0) chatImages.value.splice(idx, 1, { url: res.data.data, name: file.name })
      } else {
        dropPlaceholder()
        message.error(res.data.message || '图片上传失败')
      }
    } catch {
      dropPlaceholder()
      message.error('图片上传失败')
    }
  }
}

const sendMessage = async () => {
  if ((!userInput.value.trim() && chatImages.value.length === 0) || isGenerating.value) {
    return
  }
  if (coolingDown.value) {
    message.info('正在停止上一轮生成，请稍候再发送')
    return
  }
  if (chatImages.value.some((img) => img.uploading)) {
    message.info('图片上传中，请稍候再发送')
    return
  }

  let finalMessage = userInput.value.trim()
  // 选中元素时把元素定位信息拼进提示词，AI 才知道要改哪一块
  if (selectedElementInfo.value) {
    const info = selectedElementInfo.value
    finalMessage += `\n\n选中元素信息：`
    if (info.pagePath) {
      finalMessage += `\n- 页面路径: ${info.pagePath}`
    }
    finalMessage += `\n- 标签: ${info.tagName.toLowerCase()}\n- 选择器: ${info.selector}`
    if (info.textContent) {
      finalMessage += `\n- 当前内容: ${info.textContent}`
    }
  }
  const imageUrls = chatImages.value.filter((img) => img.url).map((img) => img.url as string)
  userInput.value = ''
  chatImages.value = []

  messages.value.push({
    key: nextLocalMessageKey(),
    type: 'user',
    entering: true,
    parts: [{ kind: 'text', text: finalMessage }],
    images: imageUrls.length ? imageUrls : undefined,
  })

  if (selectedElementInfo.value) {
    clearSelectedElement()
    if (isEditMode.value) {
      toggleEditMode()
    }
  }

  const aiMessageIndex = messages.value.length
  messages.value.push({
    key: nextLocalMessageKey(),
    type: 'ai',
    entering: true,
    parts: [],
    loading: true,
    streaming: true,
  })

  await nextTick()
  scrollToBottom()

  beginRound()
  isGenerating.value = true
  await generateCode(finalMessage, aiMessageIndex, imageUrls)
}

// ---------- 回合状态、自动切换与打字机 ----------

const delay = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

const withTimeout = async (promise: Promise<unknown>, ms: number): Promise<boolean> => {
  return Promise.race([promise.then(() => true), delay(ms).then(() => false)])
}

const notifyChatTypingIdle = () => {
  chatTypingIdle = true
  const waiters = chatTypingWaiters
  chatTypingWaiters = []
  waiters.forEach((resolve) => resolve())
}

const whenChatTypingIdle = (): Promise<void> => {
  if (chatTypingIdle) return Promise.resolve()
  return new Promise((resolve) => chatTypingWaiters.push(resolve))
}

const clearBuildFallback = () => {
  if (buildFallbackTimer !== null) {
    clearTimeout(buildFallbackTimer)
    buildFallbackTimer = null
  }
}

const beginRound = () => {
  roundSeq += 1
  currentRound = roundSeq
  userPickedTab = false
  roundCodeChanged = false
  pendingSwitch = null
  buildReady = false
  baselineUpdatedTime = null
  sawBuildingForSwitch = false
  chatTypingIdle = false
  activeTyping = null
  stopRequested = false
  if (stopFallbackTimer !== null) {
    clearTimeout(stopFallbackTimer)
    stopFallbackTimer = null
  }
  clearBuildFallback()
  liveStreamIds.clear()
  previewPanel.value?.abortFileStreams()
  previewPanel.value?.haltViewerPlayback()
  if (isOwner.value || isAdmin.value) {
    previewPanel.value?.setTab('code')
  }
}

const markPendingFailed = (index: number) => {
  const msg = messages.value[index]
  if (!msg) return
  msg.parts.forEach((part) => {
    if (part.kind === 'action' && part.state === 'pending') {
      part.state = 'failed'
    }
  })
}

const failMessage = (index: number, text: string) => {
  const msg = messages.value[index]
  if (!msg) return
  activeTyping?.stop()
  activeTyping?.seal()
  activeTyping = null
  liveStreamIds.clear()
  previewPanel.value?.abortFileStreams()
  previewPanel.value?.reloadTree()
  markPendingFailed(index)
  if (text) {
    msg.parts.push({ kind: 'text', text })
  }
  msg.loading = false
  msg.streaming = false
  notifyChatTypingIdle()
}

const toTimestampOrNull = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

const registerSwitchIntent = () => {
  if (isMobile.value) return
  if (!(isOwner.value || isAdmin.value)) return
  if (userPickedTab) return
  if (previewPanel.value?.getActiveTab() !== 'code') return
  pendingSwitch = { round: currentRound, used: false }
  buildReady = false
  baselineUpdatedTime = toTimestampOrNull(buildStatus.value?.updatedTime)
  sawBuildingForSwitch = false
  if (!isVueProject.value || !roundCodeChanged) {
    buildReady = true
  } else {
    clearBuildFallback()
    buildFallbackTimer = window.setTimeout(() => {
      buildFallbackTimer = null
      if (!pendingSwitch || pendingSwitch.used || pendingSwitch.round !== currentRound) return
      console.warn('本轮未观察到构建状态，按未触发构建处理')
      buildReady = true
      void maybeSwitchToPreview()
    }, 15000)
  }
}

const maybeSwitchToPreview = async () => {
  const intent = pendingSwitch
  if (!intent || intent.used) return
  if (intent.round !== currentRound || isGenerating.value || userPickedTab) return
  previewPanel.value?.flushPlayback()
  const idleOk = await withTimeout(
    Promise.all([whenChatTypingIdle(), previewPanel.value?.whenIdle() ?? Promise.resolve()]),
    6000,
  )
  if (!idleOk) return
  if (!pendingSwitch || pendingSwitch.used || !buildReady) return
  if (pendingSwitch.round !== currentRound || isGenerating.value || userPickedTab) return
  pendingSwitch.used = true
  clearBuildFallback()
  previewPanel.value?.setTab('preview')
}

const isAutoFollowEnabled = () => !userPickedTab && previewPanel.value?.getActiveTab() === 'code'

interface StreamChunkPayload {
  type?: string
  data?: string
  id?: string
  name?: string
  action?: string
  state?: 'pending' | 'done' | 'failed'
  path?: string
  size?: number
  summary?: string
  turnId?: string
  inputTokens?: number | null
  outputTokens?: number | null
  totalTokens?: number | null
  cachedInputTokens?: number | null
  modelCallCount?: number
  toolCallCount?: number
  modelName?: string
  durationMs?: number
  status?: 'success' | 'cancelled' | 'failed' | 'incomplete'
}

const onTabChanged = (tab: string) => {
  userPickedTab = true
  if (tab === 'preview') {
    previewPanel.value?.haltViewerPlayback()
  }
}

const onFilePicked = () => {
  userPickedTab = true
}

const onOpenFile = (path: string) => {
  userPickedTab = true
  if (isMobile.value) openMobileWorkspace('code')
  void previewPanel.value?.openFile(path)
}

const onOpenDir = (path: string) => {
  userPickedTab = true
  if (isMobile.value) openMobileWorkspace('code')
  void previewPanel.value?.openDir(path)
}

const handleToolAction = (aiMessageIndex: number, payload: StreamChunkPayload) => {
  const msg = messages.value[aiMessageIndex]
  if (!msg) return
  activeTyping?.seal()
  msg.loading = false
  const existing = msg.parts.find(
    (part) => part.kind === 'action' && part.id && part.id === payload.id,
  ) as ChatActionPart | undefined
  if (existing) {
    if (payload.state) existing.state = payload.state
    existing.summary = payload.summary || existing.summary
    if (payload.path !== undefined) existing.path = payload.path
    if (payload.size !== undefined) existing.size = payload.size
  } else {
    msg.parts.push({
      kind: 'action',
      id: payload.id,
      name: payload.name,
      action: payload.action || 'other',
      state: payload.state ?? 'pending',
      path: payload.path,
      size: payload.size,
      summary: payload.summary || '',
    })
  }
  if (payload.state === 'done') {
    if (['write', 'modify', 'delete'].includes(payload.action || '')) {
      roundCodeChanged = true
    }
    if (payload.action === 'delete' && payload.path) {
      previewPanel.value?.clearViewerIfPath(payload.path)
      previewPanel.value?.removeTreePath(payload.path)
    } else if (payload.path && (payload.action === 'write' || payload.action === 'modify')) {
      previewPanel.value?.insertTreePath(payload.path)
      if (payload.action === 'write' && payload.id && liveStreamIds.delete(payload.id)) {
        if (previewPanel.value?.hasLiveStream(payload.id)) {
          // 已实时流式展示过，用落盘后的文件内容校准，不再走 2 秒回放
          void previewPanel.value?.settleFileStream(payload.id)
        } else if (!previewPanel.value?.hasLiveStream() && isAutoFollowEnabled()) {
          // 流式缓冲已被清理（如同一轮先删后写同路径），回退到落盘后回放
          previewPanel.value?.queuePlay(payload.path)
        }
      } else if (isAutoFollowEnabled()) {
        previewPanel.value?.queuePlay(payload.path)
      }
    }
  }
}

// 写文件参数增量：聊天区先展示生成进度，代码预览仍按用户当前是否跟随决定
const handleFileStream = (aiMessageIndex: number, payload: StreamChunkPayload) => {
  const id = payload.id || ''
  const path = payload.path || ''
  if (!id || !path) return
  const msg = messages.value[aiMessageIndex]
  if (!msg) return
  const existing = msg.parts.some((part) => part.kind === 'action' && part.id === id)
  if (!existing) {
    handleToolAction(aiMessageIndex, {
      id,
      name: 'writeFile',
      action: 'write',
      state: 'pending',
      path,
      summary: `正在生成文件 ${path}`,
    })
  }
  liveStreamIds.add(id)
  previewPanel.value?.insertTreePath(path)
  if (isAutoFollowEnabled()) {
    previewPanel.value?.applyFileStream(id, path, payload.data || '')
  }
}

// 连续思考分片合并；新的模型轮次重新建立思考块，保持与文字、工具的时间顺序
const appendThinking = (aiMessageIndex: number, chunk: string) => {
  if (!chunk) return
  const msg = messages.value[aiMessageIndex]
  if (!msg) return
  const tail = msg.parts[msg.parts.length - 1]
  if (tail?.kind === 'thinking') {
    tail.text += chunk
    return
  }
  msg.parts.push({ kind: 'thinking', text: chunk } as ChatThinkingPart)
}

const createTyping = (aiMessageIndex: number): TypingController => {
  let tailPart: ChatTextPart | null = null
  let fullText = ''
  let revealed = 0
  let rafId: number | null = null
  let lastTick = 0
  let streamEnded = false
  let afterStream: (() => void) | null = null

  const runAfterStream = () => {
    const cb = afterStream
    afterStream = null
    cb?.()
  }

  const stop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  const finish = () => {
    const msg = messages.value[aiMessageIndex]
    if (msg) {
      if (tailPart) tailPart.text = fullText
      msg.loading = false
      msg.streaming = false
    }
    notifyChatTypingIdle()
    runAfterStream()
  }

  const tick = (now: number) => {
    rafId = null
    const msg = messages.value[aiMessageIndex]
    if (!msg || !msg.streaming || !tailPart) return
    if (now - lastTick < 60) {
      rafId = requestAnimationFrame(tick)
      return
    }
    lastTick = now
    const backlog = fullText.length - revealed
    if (backlog > 0) {
      // 与 Markdown 渲染共用同一节拍（约 16fps）；只有积压过多/流已结束时才加速
      const step = streamEnded
        ? backlog > 200
          ? 30
          : 15
        : backlog > 240
          ? 8
          : backlog > 60
            ? 5
            : 3
      revealed = Math.min(fullText.length, revealed + step)
      tailPart.text = fullText.slice(0, revealed)
      msg.loading = false
    }
    if (revealed < fullText.length) {
      rafId = requestAnimationFrame(tick)
    } else if (streamEnded) {
      finish()
    }
  }

  const start = () => {
    if (rafId === null) rafId = requestAnimationFrame(tick)
  }

  const append = (chunk: string) => {
    const msg = messages.value[aiMessageIndex]
    if (!msg) return
    if (!tailPart) {
      msg.parts.push({ kind: 'text', text: '' })
      // 取回数组中的响应式代理，直接改本地原始对象不会触发视图更新
      tailPart = msg.parts[msg.parts.length - 1] as ChatTextPart
      fullText = ''
      revealed = 0
    }
    fullText += chunk
    msg.loading = false
    start()
  }

  const seal = () => {
    if (tailPart) {
      tailPart.text = fullText
    }
    stop()
    tailPart = null
    fullText = ''
    revealed = 0
  }

  const end = (after: () => void) => {
    streamEnded = true
    afterStream = after
    const msg = messages.value[aiMessageIndex]
    if (!msg) {
      notifyChatTypingIdle()
      runAfterStream()
      return
    }
    if (!tailPart || revealed >= fullText.length) {
      finish()
    } else {
      start()
    }
  }

  return { append, seal, end, stop }
}

const generateCode = async (
  userMessage: string,
  aiMessageIndex: number,
  imageUrls: string[] = [],
) => {
  let eventSource: ChatStreamSource | null = null
  let streamCompleted = false
  const typing = createTyping(aiMessageIndex)
  activeTyping = typing
  activeRoundAiIndex = aiMessageIndex
  const roundAtStart = currentRound

  try {
    eventSource = openChatStream({
      appId: appId.value ?? '',
      message: userMessage,
      imageUrls,
    })
    currentChatSource = eventSource

    // 生成完成后刷新数据并订阅构建状态；若用户已开始新一轮生成则跳过，避免历史重载打断新回复
    const refreshAfterGeneration = () => {
      setTimeout(async () => {
        if (isGenerating.value || roundAtStart !== roundSeq) return
        // 非 Vue 正常完成经 fetchAppInfo 刷新预览：仅在已有旧预览且本轮有代码变更时提示
        if (!isVueProject.value && roundCodeChanged && previewUrl.value !== '') {
          pendingPreviewRefresh = true
        }
        await fetchAppInfo(false)
        subscribeBuildStatus()
        previewPanel.value?.reloadTree()
        void maybeSwitchToPreview()
      }, 300)
    }

    eventSource.onmessage = function (event) {
      if (streamCompleted) return

      try {
        const parsed = JSON.parse(event.data)
        const content = parsed.d
        if (content === undefined || content === null) return

        let payload: StreamChunkPayload | null = null
        try {
          payload = JSON.parse(content)
        } catch {
          payload = null
        }
        if (payload && payload.type === 'tool_action') {
          handleToolAction(aiMessageIndex, payload)
          return
        }
        if (payload && payload.type === 'thinking') {
          appendThinking(aiMessageIndex, payload.data || '')
          return
        }
        if (payload && payload.type === 'file_stream') {
          handleFileStream(aiMessageIndex, payload)
          return
        }
        if (payload && payload.type === 'turn_usage') {
          const msg = messages.value[aiMessageIndex]
          if (msg) {
            msg.usage = {
              turnId: payload.turnId,
              inputTokens: payload.inputTokens,
              outputTokens: payload.outputTokens,
              totalTokens: payload.totalTokens,
              cachedInputTokens: payload.cachedInputTokens,
              modelCallCount: payload.modelCallCount,
              toolCallCount: payload.toolCallCount,
              modelName: payload.modelName,
              durationMs: payload.durationMs,
              status: payload.status,
            }
          }
          return
        }
        typing.append(content)
      } catch (error) {
        console.error('解析消息失败:', error)
        streamCompleted = true
        typing.stop()
        handleError(error, aiMessageIndex)
      }
    }

    eventSource.addEventListener('done', function () {
      if (streamCompleted) return

      streamCompleted = true
      if (currentChatSource === eventSource) currentChatSource = null
      eventSource?.close()
      // 停止路径只做停止收尾，不切预览、不重拉应用信息
      if (stopRequested && roundAtStart === roundSeq) {
        stopFinally()
        return
      }
      isGenerating.value = false
      markPendingFailed(aiMessageIndex)
      registerSwitchIntent()
      liveStreamIds.clear()
      void previewPanel.value?.settleActiveFileStream()
      typing.end(refreshAfterGeneration)
    })

    // 处理业务错误（后端限流、业务异常等，随后还会补发 done 事件，已被 streamCompleted 拦下）
    eventSource.addEventListener('business-error', (event) => {
      if (streamCompleted) return

      streamCompleted = true
      isGenerating.value = false
      if (currentChatSource === eventSource) currentChatSource = null
      try {
        const errorData = JSON.parse((event as MessageEvent).data)
        console.error('SSE业务错误事件:', errorData)
        const errorMessage = errorData.message || '生成过程中出现错误'
        failMessage(aiMessageIndex, `❌ ${errorMessage}`)
        message.error(errorMessage)
        eventSource?.close()
      } catch (parseError) {
        console.error('解析错误事件失败:', parseError, '原始数据:', (event as MessageEvent).data)
        failMessage(aiMessageIndex, '❌ 服务器返回错误')
        eventSource?.close()
      }
    })

    eventSource.onerror = function () {
      if (streamCompleted || !isGenerating.value) return
      if (eventSource?.readyState === EventSource.CONNECTING) {
        streamCompleted = true
        if (currentChatSource === eventSource) currentChatSource = null
        eventSource?.close()
        if (stopRequested && roundAtStart === roundSeq) {
          stopFinally()
          return
        }
        isGenerating.value = false
        markPendingFailed(aiMessageIndex)
        registerSwitchIntent()
        liveStreamIds.clear()
        previewPanel.value?.abortFileStreams()
        typing.end(refreshAfterGeneration)
      } else {
        streamCompleted = true
        handleError(new Error('SSE连接错误'), aiMessageIndex)
      }
    }
  } catch (error) {
    console.error('创建 EventSource 失败：', error)
    handleError(error, aiMessageIndex)
  }
}

const handleError = (error: unknown, aiMessageIndex: number) => {
  console.error('生成代码失败：', error)
  currentChatSource?.close()
  currentChatSource = null
  failMessage(aiMessageIndex, '❌ 抱歉，生成过程中出现了错误，请重试。')
  message.error('生成失败，请重试')
  isGenerating.value = false
}

// 停止当前轮：通知后端，等待 done（3 秒兜底）；最终收尾统一走 stopFinally
const stopGeneration = async () => {
  if (!isGenerating.value || stopRequested) return
  stopRequested = true
  const roundAtStart = roundSeq
  const sourceAtStart = currentChatSource
  if (stopFallbackTimer !== null) {
    clearTimeout(stopFallbackTimer)
  }
  // 兜底只守轮次：此时 isGenerating 必为 true，不能带它做守卫
  stopFallbackTimer = window.setTimeout(() => {
    stopFallbackTimer = null
    if (roundAtStart !== roundSeq) return
    if (currentChatSource === sourceAtStart) {
      currentChatSource?.close()
      currentChatSource = null
    }
    stopFinally()
  }, 3000)
  try {
    await cancelChatToGenCode({ appId: appId.value as unknown as number })
  } catch (error) {
    console.error('停止生成失败：', error)
  }
}

// 停止收尾：每轮只执行一次（关闭/尾注/清状态）
const stopFinally = () => {
  if (stopFinalizedRound === roundSeq) return
  stopFinalizedRound = roundSeq
  if (stopFallbackTimer !== null) {
    clearTimeout(stopFallbackTimer)
    stopFallbackTimer = null
  }
  activeTyping?.seal()
  activeTyping = null
  const index = activeRoundAiIndex
  liveStreamIds.clear()
  previewPanel.value?.abortFileStreams()
  if (index !== null) {
    markPendingFailed(index)
    const msg = messages.value[index]
    if (msg) {
      msg.loading = false
      msg.streaming = false
      const noted = msg.parts.some(
        (part) => part.kind === 'text' && part.text.includes('（已停止生成）'),
      )
      if (!noted) {
        msg.parts.push({ kind: 'text', text: '（已停止生成）' })
      }
      if (msg.usage) {
        msg.usage.status = 'cancelled'
      }
    }
  }
  notifyChatTypingIdle()
  pendingSwitch = null
  clearBuildFallback()
  previewPanel.value?.reloadTree()
  // 非 Vue 项目跳过 fetchAppInfo 后预览不会自动刷新，这里手动重建 iframe
  if (!isVueProject.value) {
    if (previewUrl.value !== '') {
      pendingPreviewRefresh = true
    }
    updatePreview()
  }
  isGenerating.value = false
  // 冷却 2.5 秒：旧轮工具批次可能还在写目录/记忆
  coolingDown.value = true
  if (coolingTimer !== null) {
    clearTimeout(coolingTimer)
  }
  coolingTimer = window.setTimeout(() => {
    coolingDown.value = false
    coolingTimer = null
  }, 2500)
  if (isVueProject.value && roundCodeChanged) {
    message.info('已停止生成，代码有变更，部署前请重新构建')
  }
}

const closeBuildStatusStream = () => {
  if (buildWatchdog !== null) {
    clearTimeout(buildWatchdog)
    buildWatchdog = null
  }
  if (buildEventSource) {
    buildEventSource.close()
    buildEventSource = null
  }
}

// 处理构建状态变化（切换意图有效时按回合归属过滤陈旧事件）
const handleBuildStatus = (status: API.BuildStatusVO) => {
  const intent = pendingSwitch
  if (intent && !intent.used) {
    if (status.status === 'building') {
      sawBuildingForSwitch = true
    }
    const sameRound = intent.round === currentRound
    const hasBaseline = baselineUpdatedTime !== null
    const updatedTime = toTimestampOrNull(status.updatedTime)
    const newerThanBaseline =
      hasBaseline && updatedTime !== null && updatedTime > (baselineUpdatedTime as number)
    const belongsToRound = sameRound && (sawBuildingForSwitch || newerThanBaseline)
    if (!belongsToRound) {
      // 陈旧构建事件整条忽略：不置 buildReady、不刷新预览、不关流、不弹错
      return
    }
  }
  buildStatus.value = status
  if (buildWatchdog !== null) {
    clearTimeout(buildWatchdog)
    buildWatchdog = null
  }
  if (status.status === 'success') {
    if (previewUrl.value !== '') {
      pendingPreviewRefresh = true
    }
    updatePreview()
    closeBuildStatusStream()
    if (pendingSwitch && !pendingSwitch.used && pendingSwitch.round === currentRound) {
      buildReady = true
      clearBuildFallback()
      void maybeSwitchToPreview()
    }
  } else if (status.status === 'failed') {
    if (pendingSwitch && pendingSwitch.round === currentRound) {
      pendingSwitch.used = true
    }
    clearBuildFallback()
    message.error(status.message || '构建失败')
    closeBuildStatusStream()
  }
}

// 订阅构建状态 SSE，连接建立时会立刻收到当前状态快照
const subscribeBuildStatus = () => {
  if (!appId.value || !isVueProject.value) return
  closeBuildStatusStream()
  const eventSource = openBuildStatusStream(appId.value)
  buildEventSource = eventSource
  eventSource.addEventListener('status', (event) => {
    try {
      handleBuildStatus(JSON.parse((event as MessageEvent).data))
    } catch (error) {
      console.error('解析构建状态失败：', error)
    }
  })
  eventSource.onerror = () => {
    // 正常断线时 EventSource 会自动重连并重放快照；只有彻底关闭才回退到快照接口
    if (buildEventSource === eventSource && eventSource.readyState === EventSource.CLOSED) {
      closeBuildStatusStream()
      loadBuildStatus()
    }
  }
  // 后端校验失败会以普通 JSON 返回，不会触发 status 事件，用 watchdog 兜底
  buildWatchdog = window.setTimeout(async () => {
    closeBuildStatusStream()
    await loadBuildStatus()
  }, 10000)
}

const loadBuildStatus = async () => {
  if (!appId.value || !isVueProject.value) return
  try {
    const res = await getBuildStatus({ appId: appId.value as unknown as number })
    if (res.data.code === 0 && res.data.data) {
      handleBuildStatus(res.data.data)
      if (res.data.data.status === 'building') {
        subscribeBuildStatus()
      }
    }
  } catch (error) {
    console.error('获取构建状态失败：', error)
  }
}

const rebuildApp = async () => {
  if (!appId.value) return
  // 手动构建视为用户操作：失效本轮自动切预览意图
  if (pendingSwitch) {
    pendingSwitch.used = true
  }
  clearBuildFallback()
  try {
    const res = await rebuildAppApi({ appId: appId.value as unknown as number })
    if (res.data.code === 0 && res.data.data) {
      handleBuildStatus(res.data.data)
      subscribeBuildStatus()
    } else {
      message.error(res.data.message || '重新构建失败')
    }
  } catch (error) {
    console.error('重新构建失败：', error)
    message.error('重新构建失败，请重试')
  }
}

const updatePreview = () => {
  if (!appId.value) return
  const codeGenType = appInfo.value?.codeGenType || CodeGenTypeEnum.HTML
  // Vue 项目生成后自动构建，只有构建成功才展示预览
  if (codeGenType === CodeGenTypeEnum.VUE_PROJECT && buildStatus.value?.status !== 'success') {
    // 已有预览时保留旧 iframe（避免构建期卸载重载），首次生成前由空态占位
    return
  }
  const url = getStaticPreviewUrl(codeGenType, String(appId.value))
  // 三类应用生成或修改后都重新加载 iframe，避免同 URL 继续使用旧页面
  previewUrl.value = `${url}?t=${Date.now()}`
  previewReady.value = true
}

// 只在进入页面/发送消息时瞬时定位到底部，流式输出期间不自动滚动
const scrollToBottom = () => {
  const el = messagesContainer.value
  if (!el) return
  el.scrollTop = el.scrollHeight
}

// 软键盘弹起时用 visualViewport 高度撑住工作台，避免输入框被顶出屏幕
const setupViewportSync = () => {
  const vv = window.visualViewport
  if (!vv) return
  const root = document.documentElement
  const sync = () => {
    root.style.setProperty('--cl-vv-height', `${vv.height}px`)
    if (atMessagesBottom.value) {
      void nextTick().then(scrollToBottom)
    }
  }
  vv.addEventListener('resize', sync)
  sync()
  viewportCleanup = () => {
    vv.removeEventListener('resize', sync)
    root.style.removeProperty('--cl-vv-height')
  }
}

const downloadCode = async () => {
  if (!appId.value) return
  downloading.value = true
  try {
    const blob = await downloadAppZip(appId.value)
    // 后端出错时返回 HTTP 200 的 JSON，成功才是 zip
    if (blob.type === 'application/json') {
      const json = JSON.parse(await blob.text())
      message.error('下载失败：' + json.message)
      return
    }
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${appId.value}.zip`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (error) {
    console.error('下载代码失败：', error)
    message.error('下载失败，请重试')
  } finally {
    downloading.value = false
  }
}

const deployApp = async () => {
  if (!appId.value) {
    message.error('应用ID不存在')
    return
  }
  // Vue 项目必须构建成功后才能部署，后端也会兜底校验
  if (isVueProject.value && buildStatus.value?.status !== 'success') {
    message.warning('项目尚未构建成功，请先重新构建')
    return
  }

  deploying.value = true
  try {
    const res = await deployAppApi({
      appId: appId.value as unknown as number,
    })

    if (res.data.code === 0 && res.data.data) {
      deployUrl.value = res.data.data
      deployModalVisible.value = true
      message.success('部署成功')
      // 刷新应用信息以更新 deployedTime
      const appRes = await getAppVoById({ id: appId.value as unknown as number })
      if (appRes.data.code === 0 && appRes.data.data) {
        appInfo.value = appRes.data.data
        updatePreview()
      }
    } else {
      message.error('部署失败：' + res.data.message)
    }
  } catch (error) {
    console.error('部署失败：', error)
    message.error('部署失败，请重试')
  } finally {
    deploying.value = false
  }
}

const openInNewTab = () => {
  if (previewUrl.value) {
    window.open(previewUrl.value, '_blank', 'noopener,noreferrer')
  }
}

const openDeployedSite = () => {
  if (deployUrl.value) {
    window.open(deployUrl.value, '_blank', 'noopener,noreferrer')
  }
}

const onIframeLoad = () => {
  previewReady.value = true
  if (pendingPreviewRefresh) {
    pendingPreviewRefresh = false
    previewUpdated.value = true
    if (previewUpdatedTimer !== null) {
      clearTimeout(previewUpdatedTimer)
    }
    previewUpdatedTimer = window.setTimeout(() => {
      previewUpdated.value = false
      previewUpdatedTimer = null
    }, 2000)
  }
  const iframe = document.querySelector('.preview-iframe') as HTMLIFrameElement
  if (iframe) {
    visualEditor.init(iframe)
    visualEditor.onIframeLoad()
  }
}

const toggleEditMode = () => {
  const iframe = document.querySelector('.preview-iframe') as HTMLIFrameElement
  if (!iframe || !previewReady.value) {
    message.warning('请等待页面加载完成')
    return
  }
  isEditMode.value = visualEditor.toggleEditMode()
  // 退出编辑时一并清掉选中信息，避免提示还在但页面已无高亮
  if (!isEditMode.value) {
    selectedElementInfo.value = null
  }
}

const clearSelectedElement = () => {
  selectedElementInfo.value = null
  visualEditor.clearSelection()
}

const getInputPlaceholder = () => {
  if (selectedElementInfo.value) {
    return `正在编辑 ${selectedElementInfo.value.tagName.toLowerCase()} 元素，描述您想要的修改...`
  }
  return '请描述你想生成的网站，越详细效果越好哦'
}

const editApp = () => {
  if (appInfo.value?.id) {
    router.push(`/app/edit/${appInfo.value.id}`)
  }
}

const deleteApp = async () => {
  if (!appInfo.value?.id) return

  try {
    const res = await deleteAppApi({ id: appInfo.value.id })
    if (res.data.code === 0) {
      message.success('删除成功')
      appDetailVisible.value = false
      router.push('/')
    } else {
      message.error('删除失败：' + res.data.message)
    }
  } catch (error) {
    console.error('删除失败：', error)
    message.error('删除失败')
  }
}

const handleIframeMessage = (event: MessageEvent) => {
  visualEditor.handleIframeMessage(event)
}

const disconnectMessagesObserver = () => {
  messagesEndObserver?.disconnect()
  messagesEndObserver = null
}

const observeMessagesEnd = () => {
  disconnectMessagesObserver()
  const container = messagesContainer.value
  const end = messagesEnd.value
  if (!container || !end) return
  messagesEndObserver = new IntersectionObserver(
    ([entry]) => {
      atMessagesBottom.value = entry.isIntersecting
    },
    { root: container, rootMargin: '0px 0px 48px 0px' },
  )
  messagesEndObserver.observe(end)
}

watch(isMobile, async () => {
  atMessagesBottom.value = true
  await nextTick()
  observeMessagesEnd()
  if (messages.value.length > 0) scrollToBottom()
})

onMounted(() => {
  fetchAppInfo()
  setupViewportSync()
  window.addEventListener('message', handleIframeMessage)
  window.addEventListener('beforeunload', handleBeforeUnload)
  observeMessagesEnd()
})

// 生成期间禁止离开：切走会断开 SSE，后端随之取消流、AI 回复不落库，故拦截应用内跳转
onBeforeRouteLeave(() => {
  if (isGenerating.value) {
    message.warning('别急着走开，应用马上就好啦～')
    return false
  }
})

const handleBeforeUnload = (event: BeforeUnloadEvent) => {
  if (!isGenerating.value) return
  event.preventDefault()
  event.returnValue = ''
}

onUnmounted(() => {
  closeBuildStatusStream()
  clearBuildFallback()
  if (stopFallbackTimer !== null) {
    clearTimeout(stopFallbackTimer)
    stopFallbackTimer = null
  }
  if (coolingTimer !== null) {
    clearTimeout(coolingTimer)
    coolingTimer = null
  }
  currentChatSource?.close()
  currentChatSource = null
  activeTyping?.stop()
  activeTyping = null
  previewPanel.value?.cancelViewerAutoPlay()
  disconnectMessagesObserver()
  if (previewUpdatedTimer !== null) {
    clearTimeout(previewUpdatedTimer)
    previewUpdatedTimer = null
  }
  window.removeEventListener('message', handleIframeMessage)
  window.removeEventListener('beforeunload', handleBeforeUnload)
  viewportCleanup?.()
  viewportCleanup = null
})
</script>

<style scoped>
#appChatPage {
  display: flex;
  height: 100dvh;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background: var(--cl-bg);
}

.main-content {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(420px, 0.86fr) minmax(480px, 1.35fr);
  overflow: hidden;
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

.pane-heading h2,
.inspector-header h2 {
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

.pane-state {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.pane-state__dot {
  width: 6px;
  height: 6px;
  border: 1px solid var(--cl-ink);
  border-radius: 50%;
  background: transparent;
}

.pane-state--active {
  color: var(--cl-ink);
}

.pane-state--active .pane-state__dot {
  background: var(--cl-ink);
  animation: pane-pulse 1.4s ease-in-out infinite;
}

@keyframes pane-pulse {
  50% {
    opacity: 0.3;
  }
}

.chat-section {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-right: 1px solid var(--cl-border);
  background: var(--cl-surface);
}

.messages-container {
  min-height: 0;
  flex: 1;
  padding: 20px 18px;
  overflow-x: hidden;
  overflow-y: auto;
}

.messages-wrap {
  position: relative;
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.messages-end {
  height: 1px;
}

.scroll-latest-btn {
  position: absolute;
  bottom: 12px;
  left: 50%;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 12px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface);
  box-shadow: var(--cl-shadow-raised);
  color: var(--cl-muted-strong);
  font-size: 12px;
  cursor: pointer;
  transform: translateX(-50%);
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease);
}

.scroll-latest-btn:hover {
  border-color: var(--cl-ink);
  color: var(--cl-ink);
}

.scroll-latest-btn__icon {
  width: 13px;
  height: 13px;
}

.scroll-latest-enter-active,
.scroll-latest-leave-active {
  transition:
    opacity var(--cl-duration-fast) var(--cl-ease),
    transform var(--cl-duration-fast) var(--cl-ease);
}

.scroll-latest-enter-from,
.scroll-latest-leave-to {
  opacity: 0;
  transform: translate(-50%, 4px);
}

.load-more-container {
  margin-bottom: 15px;
  text-align: center;
}

.chat-empty {
  display: flex;
  min-height: 100%;
  align-items: center;
  justify-content: center;
}

.chat-history-loading {
  display: flex;
  min-height: 100%;
  align-items: center;
  justify-content: center;
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.inspector-section {
  position: fixed;
  z-index: 80;
  top: var(--cl-workspace-header-height);
  right: 0;
  bottom: 0;
  display: flex;
  width: min(300px, 90vw);
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  border-left: 1px solid var(--cl-border);
  background: var(--cl-surface-muted);
  box-shadow: var(--cl-shadow-drawer);
  transition:
    transform var(--cl-duration) var(--cl-ease),
    opacity var(--cl-duration) var(--cl-ease),
    visibility 0s;
}

.inspector-section--collapsed {
  transform: translateX(100%);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    transform var(--cl-duration) var(--cl-ease),
    opacity var(--cl-duration) var(--cl-ease),
    visibility 0s var(--cl-duration);
}

.inspector-header {
  display: flex;
  min-height: 57px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 14px 9px 17px;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-surface);
}

.inspector-scroll {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
}

.inspector-group {
  padding: 18px;
  border-bottom: 1px dashed var(--cl-border);
}

.inspector-group__heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.inspector-group__title {
  margin: 0;
  color: var(--cl-ink);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.inspector-meta {
  display: grid;
  gap: 10px;
  margin: 14px 0 0;
}

.inspector-meta > div {
  display: grid;
  grid-template-columns: 58px minmax(0, 1fr);
  align-items: start;
  gap: 8px;
  font-size: 12px;
}

.inspector-meta dt {
  color: var(--cl-muted-strong);
}

.inspector-meta dd {
  margin: 0;
  color: var(--cl-ink);
  overflow-wrap: anywhere;
}

.inspector-code {
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
}

.inspector-build-message {
  margin: 12px 0 0;
  padding: 8px;
  border: 1px dashed var(--cl-border);
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.inspector-clear {
  padding: 3px 0;
  border: 0;
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  text-decoration: underline;
  text-decoration-style: dashed;
  text-underline-offset: 3px;
  cursor: pointer;
}

.inspector-clear:hover {
  color: var(--cl-ink);
}

.element-info {
  display: grid;
  gap: 12px;
  margin-top: 13px;
}

.element-tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.element-tag,
.element-id,
.element-class {
  padding: 2px 5px;
  border: 1px solid var(--cl-border);
  border-radius: 2px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  overflow-wrap: anywhere;
}

.element-tag {
  border-color: var(--cl-ink);
  background: var(--cl-ink);
  color: var(--cl-surface);
}

.element-item > span {
  display: block;
  margin-bottom: 3px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
}

.element-item p {
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.55;
  overflow-wrap: anywhere;
}

.element-selector-code {
  display: block;
  max-height: 84px;
  overflow: auto;
  padding: 7px;
  border: 1px solid var(--cl-border);
  border-radius: 2px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.inspector-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 18px 4px 6px;
  text-align: center;
}

.inspector-empty svg {
  width: 72px;
  margin-bottom: 10px;
  color: var(--cl-border-strong);
}

.inspector-empty p {
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.65;
}

.inspector-hint {
  display: flex;
  gap: 9px;
  margin: 16px;
  padding: 12px;
  border: 1px dashed var(--cl-border-strong);
  border-radius: var(--cl-radius-sm);
}

.inspector-hint svg {
  width: 14px;
  height: 14px;
  flex: none;
  margin-top: 1px;
  color: var(--cl-muted);
  stroke-width: 1.6;
}

.inspector-hint p {
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  line-height: 1.65;
}

.inspector-scrim {
  position: fixed;
  z-index: 75;
  inset: var(--cl-workspace-header-height) 0 0;
  display: block;
  padding: 0;
  border: 0;
  background: rgba(34, 34, 34, 0.28);
  cursor: pointer;
}

.inspector-scrim-enter-active,
.inspector-scrim-leave-active {
  transition: opacity var(--cl-duration) var(--cl-ease);
}

.inspector-scrim-enter-from,
.inspector-scrim-leave-to {
  opacity: 0;
}

@media (max-width: 1180px) {
  .main-content {
    grid-template-columns: minmax(370px, 0.92fr) minmax(0, 1.08fr);
  }
}

@media (max-width: 900px) {
  #appChatPage {
    height: auto;
    min-height: 100dvh;
    overflow: visible;
  }

  .main-content {
    display: block;
    flex: none;
    overflow: visible;
  }

  .chat-section {
    height: min(72dvh, 720px);
    border-right: 0;
    border-bottom: 1px solid var(--cl-border);
  }

  .inspector-section {
    top: 0;
    z-index: 90;
  }

  .inspector-scrim {
    z-index: 85;
    inset: 0;
  }
}

/* 手机端：对话为主屏，预览/代码为全屏层 */
#appChatPage.is-mobile {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--cl-bg);
}

.m-chat-bar,
.m-workspace__bar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 4px;
  padding: calc(6px + var(--cl-safe-top)) 8px 6px 6px;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-bg);
}

.m-chat-bar__back {
  display: inline-flex;
  width: 44px;
  height: 44px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--cl-ink);
  cursor: pointer;
}

.m-chat-bar__back:active {
  background: var(--cl-hover);
}

.m-chat-bar__back svg {
  width: 22px;
  height: 22px;
  stroke-width: 1.8;
}

.m-chat-bar__title {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  padding-left: 2px;
}

.m-chat-bar__name {
  overflow: hidden;
  color: var(--cl-ink);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-chat-bar__state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--cl-muted-strong);
  font-size: 11px;
}

.m-chat-bar__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--cl-ink);
  animation: pane-pulse 1.4s ease-in-out infinite;
}

.m-chat-bar__preview {
  position: relative;
  display: inline-flex;
  height: 40px;
  flex: none;
  align-items: center;
  gap: 5px;
  padding: 0 12px;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-pill);
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}

.m-chat-bar__preview:disabled {
  color: var(--cl-disabled);
  cursor: default;
}

.m-chat-bar__preview svg {
  width: 16px;
  height: 16px;
  stroke-width: 1.7;
}

.m-chat-bar__badge {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 7px;
  height: 7px;
  border: 1.5px solid var(--cl-surface);
  border-radius: 50%;
  background: var(--cl-ink);
  box-sizing: content-box;
}

.m-chat {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.m-chat .messages-container {
  padding: 16px 14px 8px;
  overscroll-behavior: contain;
}

.m-preview-card {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 12px;
  margin: 4px 0 8px;
  padding: 12px 14px;
  border: 1px solid var(--cl-border);
  border-radius: 16px;
  background: var(--cl-surface);
  color: var(--cl-ink);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(34, 34, 34, 0.05);
}

.m-preview-card:active {
  background: var(--cl-subtle);
}

.m-preview-card__icon {
  display: inline-flex;
  width: 38px;
  height: 38px;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--cl-surface-sunken);
}

.m-preview-card__icon svg {
  width: 19px;
  height: 19px;
  stroke-width: 1.7;
}

.m-preview-card__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 1px;
}

.m-preview-card__text strong {
  font-size: 14px;
  font-weight: 600;
}

.m-preview-card__text small {
  color: var(--cl-muted-strong);
  font-size: 12px;
}

.m-preview-card__arrow {
  width: 18px;
  height: 18px;
  flex: none;
  color: var(--cl-muted-strong);
}

.m-workspace {
  position: fixed;
  z-index: 200;
  inset: 0;
  display: flex;
  height: var(--cl-vv-height, 100dvh);
  flex-direction: column;
  background: var(--cl-surface);
}

.m-workspace__bar {
  justify-content: space-between;
  gap: 6px;
}

.m-workspace__actions {
  display: flex;
  min-width: 44px;
  flex: none;
  justify-content: flex-end;
}

.m-segmented {
  display: inline-flex;
  flex: none;
  margin: 0 auto;
  padding: 3px;
  border-radius: var(--cl-radius-pill);
  background: var(--cl-subtle);
}

.m-segmented button {
  min-height: 36px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--cl-radius-pill);
  background: transparent;
  color: var(--cl-muted-strong);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
}

.m-segmented button.is-active {
  background: var(--cl-surface);
  color: var(--cl-ink);
  box-shadow: var(--cl-shadow-soft);
}

.m-workspace__panel {
  min-height: 0;
  flex: 1;
}

.m-workspace__panel :deep(.pane-heading),
.m-workspace__panel :deep(.preview-footer) {
  display: none;
}

.m-layer-enter-active,
.m-layer-leave-active {
  transition:
    transform 280ms var(--cl-ease-out),
    opacity 200ms var(--cl-ease);
}

.m-layer-enter-from,
.m-layer-leave-to {
  transform: translateY(24px);
  opacity: 0;
}

.m-sheet-list {
  display: flex;
  flex-direction: column;
}

.m-sheet-list button {
  display: flex;
  width: 100%;
  min-height: 54px;
  align-items: center;
  gap: 14px;
  padding: 0 8px;
  border: 0;
  background: transparent;
  color: var(--cl-ink);
  font-family: inherit;
  font-size: 15px;
  text-align: left;
  cursor: pointer;
}

.m-sheet-list button + button {
  border-top: 1px solid var(--cl-border);
}

.m-sheet-list button:active {
  background: var(--cl-subtle);
}

.m-sheet-list button:disabled {
  color: var(--cl-disabled);
  cursor: default;
}

.m-sheet-list button > svg:first-child {
  width: 20px;
  height: 20px;
  flex: none;
  stroke-width: 1.7;
}

.m-sheet-list button span {
  flex: 1;
}

.m-sheet-list__chevron {
  width: 16px;
  height: 16px;
  color: var(--cl-muted-strong);
}

@media (prefers-reduced-motion: reduce) {
  .m-chat-bar__dot {
    animation: none;
  }

  .m-layer-enter-active,
  .m-layer-leave-active {
    transition: none;
  }
}
</style>
