<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft, PanelsTopLeft } from 'lucide-vue-next'
import SketchButton from '@/components/ui/SketchButton.vue'

const router = useRouter()

const goHome = () => {
  router.push('/')
}

const goMyApps = () => {
  router.push({ path: '/', hash: '#my-apps-title' })
}
</script>

<template>
  <div id="notFoundPage" class="cl-container">
    <div class="not-found">
      <span class="cl-eyebrow">Error / 404</span>

      <div class="not-found__art" aria-hidden="true">
        <svg viewBox="0 0 260 150" fill="none">
          <path
            d="M36 32c56-5 130-4 188 1 3 29 2.6 64 0 92-58 4-136 3.6-188 .8-2.8-30-2.6-66 0-93.8Z"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
          <path
            d="M36 52c58-3.4 132-3 188-1.4M52 42h.1m13 0h.1m13 0h.1"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
          <path
            d="M88 88c6-7 13-7.6 18-1.4M150 87c6-7 13-7.6 18-1.4"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
          <path
            d="M108 110c14-8 30-8 44 0"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-dasharray="5 6"
          />
          <path
            d="M221 96c14 10 24 22 30 36M213 128c9-2 20-2 31 1"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            opacity="0.55"
          />
          <path d="m28 22 1.6 3.2 3.4.9-3 1.9-.3 3.7-2.9-2.3-3.5.9 1.3-3.5-2.1-3 3.7.2Z" fill="currentColor" />
        </svg>
      </div>

      <h1 class="not-found__title">这个页面还没有被创建</h1>
      <p class="not-found__description">
        地址可能拼错了，或者这个页面已经被移除了。回到首页重新开始吧。
      </p>

      <div class="not-found__actions">
        <SketchButton variant="primary" @click="goHome">
          <template #icon>
            <ArrowLeft />
          </template>
          返回首页
        </SketchButton>
        <SketchButton variant="secondary" @click="goMyApps">
          <template #icon>
            <PanelsTopLeft />
          </template>
          我的应用
        </SketchButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
#notFoundPage {
  display: flex;
  min-height: 68vh;
  align-items: center;
  justify-content: center;
  padding-block: clamp(56px, 8vw, 104px);
}

.not-found {
  display: flex;
  max-width: 520px;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.not-found__art {
  width: min(260px, 62vw);
  margin-block: 26px 10px;
  color: var(--cl-border-strong);
}

.not-found__art svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.not-found__title {
  margin: 0 0 12px;
  font-size: clamp(24px, 3.4vw, 34px);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.not-found__description {
  max-width: 420px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 14px;
  line-height: 1.75;
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 12px;
  margin-top: 30px;
}
</style>
