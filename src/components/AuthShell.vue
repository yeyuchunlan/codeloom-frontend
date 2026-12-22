<script setup lang="ts">
import { useRouter } from 'vue-router'
import MobileTopBar from '@/components/mobile/MobileTopBar.vue'
import { useIsMobile } from '@/composables/useIsMobile'

defineProps<{
  kicker: string
  title: string
  description: string
  mobileTitle: string
}>()

const router = useRouter()
const isMobile = useIsMobile()

const goBack = () => {
  if (window.history.state?.back) {
    router.back()
    return
  }
  void router.push('/')
}
</script>

<template>
  <MobileTopBar v-if="isMobile" :title="mobileTitle" @back="goBack" />
  <div class="auth-page">
    <div class="auth-shell">
      <aside class="auth-story">
        <span class="cl-eyebrow">{{ kicker }}</span>
        <h1 class="auth-title">{{ title }}</h1>
        <p class="auth-description">{{ description }}</p>

        <svg class="auth-doodle" viewBox="0 0 360 230" fill="none" aria-hidden="true">
          <path
            d="M47 57c57-9.7 144-8.8 211-1.3 3.5 44.1 3 98.2-.7 142.8-63.2 4.9-150 4.2-210 .3C43.8 153.2 44.3 99 47 57Z"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
          <path
            d="M47 78c61-4.9 147-4.5 211-2.4M64 68.2h.2m13 0h.2m13 0h.2"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
          <path
            d="M101 119c10.3-17.2 30.3-22.4 46.3-9.1 5 4.1 8.5 9.1 10.3 15.1 4.7-7.7 12.9-11.8 23.2-10.6 14.6 1.6 24.1 13 24.4 29.6"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
          <path
            d="M86 171c44.7-3.4 95.3-3.2 132.3-1M86 186c31.7-1.9 64.6-1.5 91.2-.4"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linecap="round"
            stroke-dasharray="5 6"
          />
          <path
            d="m278 33 3.2 6.1 6.7 1.3-5.2 4.4.3 6.8-6.1-3.8-6.5 1.7 2.2-6.5-4.1-5.5 6.8.4Z"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linejoin="round"
          />
          <path
            d="M268 101c13.3-3.7 22.3 5.9 17.8 16.8-2 4.9-8.8 7.5-11.4 2.2-2.5-5.2 4.3-7.8 8.7-5.6"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linecap="round"
            stroke-dasharray="4 5"
          />
          <path d="m317 84-18 23m3-4 4.2 2.9m-1.5-7.2 5 2.8m-2.2-7 4.5 2.1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
          <path
            d="M108 27c3.2-16.7 19.2-23.2 30.4-11.8 3.9 4 5.2 9 4.3 14.2"
            stroke="currentColor"
            stroke-width="1.3"
            stroke-linecap="round"
            stroke-dasharray="4 6"
          />
        </svg>

        <blockquote class="auth-note">
          <span>把想法说出来，</span>
          <strong>剩下的交给 CodeLoom。</strong>
        </blockquote>
      </aside>

      <section class="auth-panel" aria-label="账号表单">
        <div class="auth-panel__heading">
          <span class="auth-panel__index" aria-hidden="true">01 / 01</span>
          <slot name="panel-title" />
        </div>
        <slot />
      </section>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  min-height: calc(100vh - var(--cl-header-height) - 90px);
  align-items: center;
  padding: 56px 24px 72px;
}

.auth-shell {
  display: grid;
  width: min(100%, 1080px);
  grid-template-columns: minmax(0, 1.08fr) minmax(380px, 0.92fr);
  margin: 0 auto;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: var(--cl-radius-lg);
  background: var(--cl-surface);
}

.auth-story {
  position: relative;
  display: flex;
  min-height: 590px;
  flex-direction: column;
  padding: clamp(36px, 5vw, 64px);
  overflow: hidden;
  border-right: 1px dashed var(--cl-border);
  background:
    linear-gradient(var(--cl-subtle) 1px, transparent 1px),
    linear-gradient(90deg, var(--cl-subtle) 1px, transparent 1px);
  background-color: var(--cl-surface-band);
  background-size: 28px 28px;
}

.auth-title {
  position: relative;
  max-width: 100%;
  margin-bottom: 16px;
  font-size: clamp(38px, 4.5vw, 62px);
  font-weight: 700;
  letter-spacing: -0.055em;
  text-wrap: balance;
}

.auth-description {
  max-width: 380px;
  margin-bottom: 0;
  color: var(--cl-muted-strong);
  font-size: 16px;
}

.auth-doodle {
  width: min(100%, 360px);
  margin: auto auto 16px;
  color: #9e9b91;
  overflow: visible;
}

.auth-note {
  position: relative;
  margin: 0;
  padding-top: 18px;
  border-top: 1px dashed var(--cl-border-strong);
  font-size: 15px;
}

.auth-note span {
  color: var(--cl-muted-strong);
}

.auth-note strong {
  display: block;
  margin-top: 2px;
  font-weight: 700;
}

.auth-panel {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: clamp(34px, 5vw, 64px);
  background: var(--cl-surface);
}

.auth-panel__heading {
  position: relative;
  margin-bottom: 32px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--cl-border);
}

.auth-panel__index {
  position: absolute;
  top: 2px;
  right: 0;
  color: var(--cl-muted-strong);
  font-family: var(--cl-font-mono);
  font-size: var(--cl-text-2xs);
  letter-spacing: 0.08em;
}

@media (max-width: 900px) {
  .auth-shell {
    grid-template-columns: 1fr;
  }

  .auth-story {
    min-height: auto;
    padding: 32px;
    border-right: 0;
    border-bottom: 1px dashed var(--cl-border);
  }

  .auth-title {
    font-size: clamp(34px, 9vw, 48px);
  }

  .auth-doodle {
    display: none;
  }

  .auth-note {
    margin-top: 32px;
  }

  .auth-panel {
    padding: 32px;
  }
}

@media (max-width: 768px) {
  .auth-page {
    min-height: calc(100dvh - 52px - var(--cl-safe-top));
    align-items: flex-start;
    padding: 18px 16px calc(28px + var(--cl-safe-bottom));
  }

  .auth-shell {
    border: 0;
    border-radius: 0;
    background: transparent;
  }

  .auth-story {
    padding: 6px 4px 18px;
    border-bottom: 0;
    background: transparent;
  }

  .auth-note {
    display: none;
  }

  .auth-title {
    margin: 8px 0 0;
    font-size: 28px;
    letter-spacing: -0.035em;
  }

  .auth-description {
    display: none;
  }

  .auth-panel {
    padding: 20px 18px 24px;
    border: 1px solid var(--cl-border);
    border-radius: 18px;
    background: var(--cl-surface);
  }

  .auth-panel__heading {
    margin-bottom: 16px;
    padding-bottom: 12px;
  }

  .auth-panel :deep(input) {
    font-size: 16px;
  }
}
</style>
