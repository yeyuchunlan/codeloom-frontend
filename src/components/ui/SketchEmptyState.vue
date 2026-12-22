<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    description?: string
    compact?: boolean
  }>(),
  {
    title: '这里还是空的',
    description: '从空白开始，动手做出你的第一个应用。',
    compact: false,
  },
)
</script>

<template>
  <div class="sketch-empty cl-reveal" :class="{ 'sketch-empty--compact': compact }">
    <div class="sketch-empty__art" aria-hidden="true">
      <slot name="illustration">
        <svg viewBox="0 0 180 128" fill="none">
          <path
            d="M31 25.5c29-3.2 88-2.8 117 .7 2.2 22 1.8 50.5 0 72.7-34.7 2.5-84 2.3-117 .4-2-23.2-2.2-51.3 0-73.8Z"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
          />
          <path
            d="M31 38c35-2.3 89-2.1 117-1.1M41 31.5h.1m8 0h.1m8 0h.1"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
          />
          <path
            d="M52 58.5c9-8 19-9.5 28-3 2.7 1.9 5.6 4.8 8 8.2 2.9-6.4 8.2-10 16.4-10.5 8.5-.5 14.8 3.3 18.6 10.5"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M55 82.5c14-1.1 42-1.3 67-.4M55 90c21-.8 36-.5 47-.2"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linecap="round"
            stroke-dasharray="4 5"
          />
          <path
            d="M132 87.2 148.8 70c1.8-1.8 3.8.2 2 2l-16.7 17.2-5.3 2.3 2.2-4.3Z"
            stroke="currentColor"
            stroke-width="1.4"
            stroke-linejoin="round"
          />
          <path
            d="M119 27c-7.8-9.6-19.5-8.4-21.6 1.4-.8 4.1 1.8 7 5 8"
            stroke="currentColor"
            stroke-width="1.2"
            stroke-linecap="round"
            stroke-dasharray="3 4"
          />
          <path d="m156 27 1.8 3.5 3.7 1-3.3 2.1-.3 4-3.2-2.5-3.8 1 1.4-3.8-2.3-3.3 4 .2Z" fill="currentColor" />
        </svg>
      </slot>
    </div>
    <h3 class="sketch-empty__title">{{ title }}</h3>
    <p class="sketch-empty__description">{{ description }}</p>
    <div v-if="$slots.actions" class="sketch-empty__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.sketch-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--cl-space-8) var(--cl-space-5);
  text-align: center;
}

.sketch-empty--compact {
  padding: var(--cl-space-6) var(--cl-space-4);
}

.sketch-empty__art {
  width: min(180px, 52vw);
  margin-bottom: var(--cl-space-4);
  color: var(--cl-border-strong);
}

.sketch-empty__art svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.sketch-empty__title {
  margin: 0 0 var(--cl-space-2);
  font-size: 18px;
  font-weight: 700;
}

.sketch-empty__description {
  max-width: 400px;
  margin: 0;
  color: var(--cl-muted-strong);
  font-size: 14px;
}

.sketch-empty__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--cl-space-3);
  margin-top: var(--cl-space-5);
}

.sketch-empty--compact .sketch-empty__art {
  width: 120px;
}

.sketch-empty--compact .sketch-empty__title {
  font-size: 16px;
}
</style>
