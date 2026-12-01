<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
    label?: string
  }>(),
  {
    size: 16,
    label: '加载中',
  },
)
</script>

<template>
  <span class="sketch-spinner" role="status" :aria-label="label">
    <svg :width="size" :height="size" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 2.8C6.1 2.6 3.2 5.5 3 9.3c-.2 4.2 2.9 7.5 7 7.7 3.8.2 6.8-2.7 7-6.5" />
    </svg>
  </span>
</template>

<style scoped>
.sketch-spinner {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}

svg {
  animation: sketch-spin 0.85s linear infinite;
  overflow: visible;
}

path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 2;
}

@keyframes sketch-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  svg {
    animation: none;
    stroke-dasharray: 8 4;
  }
}
</style>