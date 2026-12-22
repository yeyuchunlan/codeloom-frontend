<script setup lang="ts">
import { Monitor } from 'lucide-vue-next'
import { onMounted, ref } from 'vue'

const emit = defineEmits<{
  (event: 'go-home'): void
}>()

const homeButton = ref<HTMLButtonElement>()

onMounted(() => {
  homeButton.value?.focus()
})
</script>

<template>
  <div
    class="m-desktop-only"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="desktop-only-title"
    aria-describedby="desktop-only-desc"
  >
    <div class="m-desktop-only__dialog">
      <span class="m-desktop-only__icon" aria-hidden="true">
        <Monitor />
      </span>
      <h1 id="desktop-only-title">请在桌面端访问</h1>
      <p id="desktop-only-desc">
        管理功能需要更大的屏幕来展示表格和表单，请使用电脑浏览器登录 CodeLoom 管理后台。
      </p>
      <button ref="homeButton" type="button" class="m-desktop-only__btn" @click="emit('go-home')">
        返回首页
      </button>
    </div>
  </div>
</template>

<style scoped>
.m-desktop-only {
  position: fixed;
  z-index: 900;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 24px;
  background: var(--cl-bg);
}

.m-desktop-only__dialog {
  width: min(340px, 100%);
  padding: 30px 22px 22px;
  border: 1px solid var(--cl-border);
  border-radius: 18px;
  background: var(--cl-surface);
  box-shadow: var(--cl-shadow-modal);
  text-align: center;
}

.m-desktop-only__icon {
  display: inline-flex;
  width: 56px;
  height: 56px;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  border: 1px solid var(--cl-border);
  border-radius: 50%;
  background: var(--cl-subtle);
  color: var(--cl-ink);
}

.m-desktop-only__icon svg {
  width: 26px;
  height: 26px;
  stroke-width: 1.6;
}

.m-desktop-only__dialog h1 {
  margin: 0 0 8px;
  font-size: 21px;
  letter-spacing: -0.02em;
}

.m-desktop-only__dialog p {
  margin: 0 0 22px;
  color: var(--cl-muted-strong);
  font-size: 14px;
  line-height: 1.7;
}

.m-desktop-only__btn {
  width: 100%;
  min-height: 48px;
  border: 0;
  border-radius: var(--cl-radius-pill);
  background: var(--cl-ink);
  color: var(--cl-surface);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
}

.m-desktop-only__btn:active {
  opacity: 0.85;
}

.m-desktop-only__btn:focus-visible {
  outline: 2px solid var(--cl-ink);
  outline-offset: 3px;
}
</style>
