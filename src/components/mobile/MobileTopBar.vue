<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    title: string
    back?: boolean
  }>(),
  {
    back: true,
  },
)

const emit = defineEmits<{
  (event: 'back'): void
}>()
</script>

<template>
  <header class="m-topbar">
    <button
      v-if="back"
      type="button"
      class="m-topbar__back"
      aria-label="返回"
      @click="emit('back')"
    >
      <ArrowLeft aria-hidden="true" />
    </button>
    <h1 class="m-topbar__title">{{ title }}</h1>
    <div class="m-topbar__actions">
      <slot />
    </div>
  </header>
</template>

<style scoped>
.m-topbar {
  position: sticky;
  z-index: 40;
  top: 0;
  display: flex;
  min-height: var(--cl-mobile-header-height);
  flex: none;
  align-items: center;
  gap: 2px;
  padding: calc(8px + var(--cl-safe-top)) 10px 8px 6px;
  border-bottom: 1px solid var(--cl-border);
  background: var(--cl-bg);
}

.m-topbar__back {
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

.m-topbar__back:active {
  background: var(--cl-hover);
}

.m-topbar__back svg {
  width: 22px;
  height: 22px;
  stroke-width: 1.8;
}

.m-topbar__back:focus-visible,
.m-topbar__actions :deep(button:focus-visible),
.m-topbar__actions :deep(a:focus-visible) {
  outline: 2px solid var(--cl-ink);
  outline-offset: 2px;
}

.m-topbar__title {
  min-width: 0;
  flex: 1;
  margin: 0;
  overflow: hidden;
  color: var(--cl-ink);
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.015em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.m-topbar__actions {
  display: flex;
  flex: none;
  align-items: center;
}
</style>
