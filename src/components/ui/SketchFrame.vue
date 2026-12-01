<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 1 | 2 | 3
    inset?: number
  }>(),
  {
    variant: 1,
    inset: 1,
  },
)

const paths: Record<number, string> = {
  1: 'M8 7C160 4 412 5 592 8C597 98 596 207 591 292C420 296 175 294 7 292C3 204 4 96 8 7Z',
  2: 'M7 9C152 3 432 6 593 7C596 101 592 208 591 291C426 294 158 291 8 293C5 203 3 98 7 9Z',
  3: 'M9 8C168 5 420 3 591 9C595 100 592 211 592 291C421 294 167 296 8 291C4 202 5 97 9 8Z',
}

const path = computed(() => paths[props.variant])
</script>

<template>
  <div class="sketch-frame">
    <svg
      class="sketch-frame__outline"
      viewBox="0 0 600 300"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path :d="path" vector-effect="non-scaling-stroke" />
    </svg>
    <div class="sketch-frame__content" :style="{ inset: `${inset}px` }">
      <slot />
    </div>
  </div>
</template>

<style scoped>
.sketch-frame {
  position: relative;
  color: var(--cl-border-strong);
}

.sketch-frame__outline {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.sketch-frame__outline path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.25;
}

.sketch-frame__content {
  position: relative;
  min-height: 100%;
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
}
</style>