<script setup lang="ts">
import { ArrowUpRight, MessageSquare } from 'lucide-vue-next'
import SketchAvatar from '@/components/ui/SketchAvatar.vue'
import SketchTag from '@/components/ui/SketchTag.vue'

interface Props {
  app: API.AppVO
  featured?: boolean
}

interface Emits {
  (e: 'view-chat', appId: string | number | undefined): void
  (e: 'view-work', app: API.AppVO): void
}

const props = withDefaults(defineProps<Props>(), {
  featured: false,
})

const emit = defineEmits<Emits>()
</script>

<template>
  <article class="app-card">
    <div class="app-card__preview">
      <img
        v-if="app.cover"
        :src="app.cover"
        :alt="`${app.appName || '未命名应用'}的预览封面`"
        loading="lazy"
        decoding="async"
      />
      <div v-else class="app-card__placeholder" aria-hidden="true">
        <svg viewBox="0 0 260 170" fill="none">
          <path
            d="M31 27c64-4 143-3 198 1 3 32 2 77 0 113-67 3-138 2-198 .7-2-36-2-79 0-114.7Z"
            fill="#fff"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path d="M31 48c63-3 143-2 198-1M49 38h.2m10 0h.2m10 0h.2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          <path d="M70 63c43-3 91-3 121-.7" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          <path
            d="M67 112c18-24 37-27 56-8 7 7 12 15 16 23 8-13 22-18 39-14 16 4 26 14 30 29"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
          />
          <path d="M70 139c43-2 89-1 121 0" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-dasharray="4 5" />
          <path d="m194 76 2 5.4 5.5.7-4.3 3.5.4 5.7-4.8-2.9-5.2 1.2 1.6-5.3-3.1-4.6 5.6.6Z" fill="currentColor" />
        </svg>
      </div>
      <SketchTag v-if="featured" class="app-card__badge" variant="solid" size="small">
        精选案例
      </SketchTag>
      <span class="app-card__corner" aria-hidden="true">{{ app.codeGenType || 'APP' }}</span>
    </div>

    <div class="app-card__body">
      <div class="app-card__meta">
        <SketchAvatar
          :src="app.user?.userAvatar"
          :name="app.user?.userName"
          size="small"
        />
        <div class="app-card__meta-text">
          <h3 class="app-card__title">{{ app.appName || '未命名应用' }}</h3>
          <p class="app-card__author">
            {{ app.user?.userName || (featured ? 'CodeLoom 官方' : '未知用户') }}
          </p>
        </div>
      </div>

      <div class="app-card__actions">
        <button
          type="button"
          class="app-card__primary"
          @click="featured ? emit('view-work', props.app) : emit('view-chat', props.app.id)"
        >
          <ArrowUpRight v-if="featured" aria-hidden="true" />
          <MessageSquare v-else aria-hidden="true" />
          {{ featured ? '预览应用' : '查看对话' }}
        </button>
        <button
          v-if="app.deployKey && !featured"
          type="button"
          class="app-card__secondary"
          :aria-label="`打开 ${app.appName || '应用'} 的部署应用`"
          @click="emit('view-work', props.app)"
        >
          <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.app-card {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface);
  box-shadow: var(--cl-shadow-soft);
  transition:
    transform var(--cl-duration) var(--cl-ease),
    border-color var(--cl-duration) var(--cl-ease);
}

.app-card::after {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  box-shadow: var(--cl-shadow-raised);
  content: '';
  opacity: 0;
  pointer-events: none;
  transition: opacity var(--cl-duration) var(--cl-ease);
}

.app-card:hover,
.app-card:focus-within {
  border-color: var(--cl-border-strong);
  transform: translateY(-2px);
}

.app-card:hover::after,
.app-card:focus-within::after {
  opacity: 1;
}

.app-card__preview {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-bottom: 1px solid var(--cl-border);
  border-radius: calc(var(--cl-radius-md) - 1px) calc(var(--cl-radius-md) - 1px) 0 0;
  background:
    linear-gradient(var(--cl-subtle) 1px, transparent 1px),
    linear-gradient(90deg, var(--cl-subtle) 1px, transparent 1px);
  background-color: var(--cl-surface-sunken);
  background-size: 18px 18px;
}

.app-card__preview > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform var(--cl-duration-slow) var(--cl-ease-out);
}

.app-card__placeholder {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 22px;
  color: var(--cl-border-strong);
}

.app-card__placeholder svg {
  width: min(100%, 260px);
  height: auto;
}

.app-card__badge {
  position: absolute;
  top: 12px;
  left: 12px;
}

.app-card__corner {
  position: absolute;
  right: 10px;
  bottom: 8px;
  padding: 2px 5px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.88);
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.app-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
}

.app-card__meta {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 10px;
}

.app-card__meta-text {
  min-width: 0;
  flex: 1;
}

.app-card__title {
  overflow: hidden;
  margin: 0 0 1px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-card__author {
  overflow: hidden;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-card__actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding-top: 13px;
  border-top: 1px dashed var(--cl-border);
}

.app-card__primary,
.app-card__secondary {
  display: inline-flex;
  min-height: 38px;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: var(--cl-ink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    background-color var(--cl-duration-fast) var(--cl-ease);
}

.app-card__primary {
  flex: 1;
  gap: 7px;
}

.app-card__primary:hover {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.app-card__secondary {
  width: 38px;
  flex: none;
}

.app-card__secondary:hover {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.app-card__actions svg {
  width: 14px;
  height: 14px;
  stroke-width: 1.8;
  transition: transform var(--cl-duration-fast) var(--cl-ease-out);
}

@media (hover: hover) {
  .app-card:hover .app-card__preview > img {
    transform: scale(1.025);
  }

  .app-card__primary:hover svg {
    transform: translate(1px, -1px);
  }
}

@media (max-width: 768px) {
  .app-card__primary,
  .app-card__secondary {
    min-height: 44px;
  }

  .app-card__secondary {
    width: 44px;
  }
}
</style>
