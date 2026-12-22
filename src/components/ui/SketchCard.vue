<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    loading?: boolean
    flush?: boolean
  }>(),
  {
    title: '',
    loading: false,
    flush: false,
  },
)
</script>

<template>
  <section class="sketch-card" :class="{ 'sketch-card--loading': loading }">
    <header v-if="title || $slots.title || $slots.extra" class="sketch-card__header">
      <div class="sketch-card__heading">
        <slot name="title">
          <h2 class="sketch-card__title">{{ title }}</h2>
        </slot>
      </div>
      <div v-if="$slots.extra" class="sketch-card__extra">
        <slot name="extra" />
      </div>
    </header>
    <div v-if="loading" class="sketch-card__skeleton" aria-label="内容加载中" role="status">
      <span v-for="line in 3" :key="line" :style="{ width: `${94 - line * 13}%` }" />
    </div>
    <div v-else class="sketch-card__body" :class="{ 'sketch-card__body--flush': flush }">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.sketch-card {
  overflow: hidden;
  border: var(--cl-line) solid var(--cl-border);
  border-radius: var(--cl-radius-md);
  background: var(--cl-surface);
  box-shadow: var(--cl-shadow-soft);
}

.sketch-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cl-space-4);
  padding: 18px 22px;
  border-bottom: 1px dashed var(--cl-border);
}

.sketch-card__heading {
  min-width: 0;
}

.sketch-card__title {
  margin: 0;
  font-size: var(--cl-text-lg);
  font-weight: 700;
  letter-spacing: -0.015em;
}

.sketch-card__extra {
  display: flex;
  flex: none;
  gap: var(--cl-space-2);
  align-items: center;
}

.sketch-card__body {
  padding: 22px;
}

.sketch-card__body--flush {
  padding: 0;
}

.sketch-card__skeleton {
  display: grid;
  gap: var(--cl-space-3);
  padding: 28px 22px 34px;
}

.sketch-card__skeleton span {
  position: relative;
  display: block;
  overflow: hidden;
  height: 12px;
  border-radius: var(--cl-radius-pill);
  background: var(--cl-subtle);
}

.sketch-card__skeleton span::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--cl-hover) 50%,
    transparent 100%
  );
  transform: translateX(-100%);
  animation: sketch-skeleton 1.2s ease-in-out infinite;
}

@keyframes sketch-skeleton {
  to {
    transform: translateX(100%);
  }
}

@media (max-width: 768px) {
  .sketch-card__header,
  .sketch-card__body {
    padding: 16px;
  }
}
</style>