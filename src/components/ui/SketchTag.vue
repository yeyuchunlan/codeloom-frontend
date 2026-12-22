<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'outline' | 'solid' | 'dashed' | 'muted'
    size?: 'small' | 'middle'
  }>(),
  {
    variant: 'outline',
    size: 'middle',
  },
)
</script>

<template>
  <span class="sketch-tag" :class="[`sketch-tag--${variant}`, `sketch-tag--${size}`]">
    <span v-if="$slots.icon" class="sketch-tag__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <slot />
  </span>
</template>

<style scoped>
.sketch-tag {
  display: inline-flex;
  min-height: 24px;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border: var(--cl-line) solid var(--cl-border);
  border-radius: var(--cl-radius-xs);
  background: transparent;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.sketch-tag--solid {
  border-color: var(--cl-ink);
  background: var(--cl-ink);
  color: var(--cl-surface);
}

.sketch-tag--dashed {
  border-style: dashed;
}

.sketch-tag--muted {
  border-color: transparent;
  background: var(--cl-subtle);
  color: var(--cl-muted-strong);
}

.sketch-tag--small {
  min-height: 20px;
  padding: 1px 6px;
  font-size: var(--cl-text-2xs);
}

.sketch-tag__icon {
  display: inline-flex;
}

.sketch-tag__icon :deep(svg) {
  width: 12px;
  height: 12px;
  stroke-width: 2;
}
</style>