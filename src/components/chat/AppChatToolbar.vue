<script setup lang="ts">
import { computed } from 'vue'
import {
  CloudUpload,
  Download,
  Info,
  PanelRight,
  PanelRightClose,
  RefreshCw,
} from 'lucide-vue-next'
import BrandLogo from '@/components/BrandLogo.vue'
import SketchButton from '@/components/ui/SketchButton.vue'
import SketchTag from '@/components/ui/SketchTag.vue'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { shortId } from '@/utils/id'

const props = defineProps<{
  app?: API.AppVO
  appId: string | number
  isOwner: boolean
  isVueProject: boolean
  isGenerating: boolean
  buildStatusStatus?: string
  downloading: boolean
  deploying: boolean
  isBuilding: boolean
  inspectorCollapsed: boolean
}>()

const emit = defineEmits<{
  (event: 'show-detail'): void
  (event: 'download'): void
  (event: 'rebuild'): void
  (event: 'deploy'): void
  (event: 'toggle-inspector'): void
}>()

const canRebuild = computed(
  () =>
    props.isOwner &&
    props.isVueProject &&
    !props.isGenerating &&
    ['failed', 'not_built'].includes(props.buildStatusStatus || ''),
)
</script>

<template>
  <header class="workspace-header">
    <div class="header-left">
      <RouterLink to="/" class="workspace-brand" aria-label="返回 CodeLoom 工作台">
        <BrandLogo compact />
      </RouterLink>
      <span class="workspace-brand-divider" aria-hidden="true">/</span>
      <div class="workspace-app-info">
        <div class="workspace-app-title">
          <h1 class="app-name">{{ app?.appName || '网站生成器' }}</h1>
          <SketchTag v-if="app?.codeGenType" variant="dashed" size="small">
            {{ formatCodeGenType(app.codeGenType) }}
          </SketchTag>
        </div>
        <span class="workspace-app-id" :title="appId ? String(appId) : undefined">
          APP / {{ appId ? shortId(appId) : 'NEW' }}
        </span>
      </div>
    </div>

    <div class="header-right">
      <SketchButton
        variant="secondary"
        size="small"
        class="workspace-action"
        aria-label="查看应用详情"
        @click="emit('show-detail')"
      >
        应用详情
        <template #icon>
          <Info />
        </template>
      </SketchButton>
      <SketchButton
        v-if="isOwner"
        variant="secondary"
        size="small"
        class="workspace-action"
        aria-label="下载应用代码"
        :loading="downloading"
        @click="emit('download')"
      >
        下载代码
        <template #icon>
          <Download />
        </template>
      </SketchButton>
      <SketchButton
        v-if="canRebuild"
        variant="secondary"
        size="small"
        class="workspace-action"
        aria-label="重新构建应用"
        @click="emit('rebuild')"
      >
        重新构建
        <template #icon>
          <RefreshCw />
        </template>
      </SketchButton>
      <SketchButton
        variant="primary"
        size="small"
        class="workspace-action"
        aria-label="部署应用"
        :loading="deploying"
        :disabled="isBuilding"
        @click="emit('deploy')"
      >
        部署
        <template #icon>
          <CloudUpload />
        </template>
      </SketchButton>
      <SketchButton
        variant="ghost"
        size="small"
        icon-only
        class="workspace-action"
        :aria-label="inspectorCollapsed ? '展开检查器' : '收起检查器'"
        :title="inspectorCollapsed ? '展开检查器' : '收起检查器'"
        @click="emit('toggle-inspector')"
      >
        <template #icon>
          <PanelRight v-if="inspectorCollapsed" />
          <PanelRightClose v-else />
        </template>
      </SketchButton>
    </div>
  </header>
</template>

<style scoped>
.workspace-header {
  display: flex;
  min-height: 64px;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  padding: 9px 18px;
  border-bottom: 1px solid var(--cl-border);
  background: rgba(248, 247, 242, 0.98);
}

.header-left,
.header-right {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.header-right {
  justify-content: flex-end;
  overflow-x: auto;
  scrollbar-width: none;
}

.header-right::-webkit-scrollbar {
  display: none;
}

.workspace-brand {
  display: inline-flex;
  min-width: 40px;
  min-height: 40px;
  align-items: center;
  justify-content: center;
  color: var(--cl-ink);
  text-decoration: none;
}

.workspace-brand :deep(.brand-logo__mark) {
  width: 31px;
  height: 31px;
}

.workspace-brand-divider {
  color: var(--cl-border-strong);
  font-size: 18px;
}

.workspace-app-info {
  min-width: 0;
}

.workspace-app-title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.app-name {
  overflow: hidden;
  max-width: min(32vw, 360px);
  margin: 0;
  color: var(--cl-ink);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.workspace-app-id {
  display: block;
  margin-top: -1px;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: 11px;
  letter-spacing: 0.04em;
}

@media (max-width: 900px) {
  .workspace-header {
    position: sticky;
    z-index: 60;
    top: 0;
    flex-wrap: wrap;
    padding: 9px 14px;
  }
}

@media (max-width: 680px) {
  .workspace-header {
    gap: 7px;
  }

  .workspace-brand-divider {
    display: none;
  }

  .workspace-app-title {
    max-width: 56vw;
  }

  .app-name {
    max-width: 44vw;
    font-size: 14px;
  }

  .header-right {
    width: 100%;
    justify-content: flex-start;
    padding-bottom: 1px;
  }

  .workspace-action {
    flex: none;
  }
}
</style>