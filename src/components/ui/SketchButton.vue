<script setup lang="ts">
import { computed, useSlots } from 'vue'
import SketchSpinner from './SketchSpinner.vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'text' | 'link' | 'danger'
    size?: 'small' | 'middle' | 'large'
    htmlType?: 'button' | 'submit' | 'reset'
    loading?: boolean
    disabled?: boolean
    block?: boolean
    iconOnly?: boolean
  }>(),
  {
    variant: 'secondary',
    size: 'middle',
    htmlType: 'button',
    loading: false,
    disabled: false,
    block: false,
    iconOnly: false,
  },
)

const emit = defineEmits<{
  (event: 'click', value: MouseEvent): void
}>()

const slots = useSlots()
const hasIcon = computed(() => Boolean(slots.icon))
const isDisabled = computed(() => props.disabled || props.loading)

const handleClick = (event: MouseEvent) => {
  if (isDisabled.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <button
    :type="htmlType"
    class="sketch-button"
    :class="[
      `sketch-button--${variant}`,
      `sketch-button--${size}`,
      {
        'sketch-button--block': block,
        'sketch-button--icon-only': iconOnly,
        'sketch-button--loading': loading,
      },
    ]"
    :disabled="isDisabled"
    :aria-busy="loading || undefined"
    @click="handleClick"
  >
    <SketchSpinner v-if="loading" :size="size === 'small' ? 14 : 16" />
    <span v-else-if="hasIcon" class="sketch-button__icon" aria-hidden="true">
      <slot name="icon" />
    </span>
    <span v-if="$slots.default" class="sketch-button__label">
      <slot />
    </span>
  </button>
</template>

<style scoped>
.sketch-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--cl-space-2);
  min-width: 44px;
  min-height: 40px;
  border: var(--cl-line) solid transparent;
  border-radius: var(--cl-radius-sm);
  background: transparent;
  color: var(--cl-ink);
  font-family: var(--cl-font-sans);
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--cl-duration-fast) var(--cl-ease),
    border-color var(--cl-duration-fast) var(--cl-ease),
    color var(--cl-duration-fast) var(--cl-ease),
    transform var(--cl-duration-fast) var(--cl-ease);
}

.sketch-button:active:not(:disabled) {
  transform: translateY(1px) scale(0.985);
}

.sketch-button:disabled {
  color: var(--cl-disabled);
  cursor: not-allowed;
}

.sketch-button.sketch-button--loading {
  cursor: progress;
}

.sketch-button--primary {
  border-color: var(--cl-ink);
  background: var(--cl-ink);
  color: var(--cl-surface);
}

.sketch-button--primary:hover:not(:disabled) {
  border-color: #3b3b37;
  background: #3b3b37;
}

.sketch-button--primary:disabled:not(.sketch-button--loading) {
  border-color: var(--cl-border-strong);
  background: var(--cl-subtle);
  color: var(--cl-muted-strong);
}

.sketch-button--secondary {
  border-color: var(--cl-border-strong);
  background: var(--cl-surface);
}

.sketch-button--secondary:hover:not(:disabled) {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.sketch-button--ghost {
  border-color: transparent;
  background: transparent;
}

.sketch-button--ghost:hover:not(:disabled) {
  border-color: var(--cl-border);
  background: rgba(255, 255, 255, 0.55);
}

.sketch-button--text,
.sketch-button--link {
  border-color: transparent;
  background: transparent;
}

.sketch-button--text:hover:not(:disabled) {
  background: var(--cl-subtle);
}

.sketch-button--link {
  padding-inline: 3px;
  text-decoration: underline;
  text-decoration-style: solid;
  text-underline-offset: 4px;
}

.sketch-button--link:hover:not(:disabled) {
  text-decoration-style: dashed;
}

.sketch-button--danger {
  border-color: var(--cl-border-strong);
  background: var(--cl-surface);
}

.sketch-button--danger:hover:not(:disabled) {
  border-color: var(--cl-ink);
  background: var(--cl-subtle);
}

.sketch-button--small {
  min-height: 34px;
  padding: 7px 11px;
  font-size: 13px;
}

.sketch-button--middle {
  padding: 9px 17px;
}

.sketch-button--large {
  min-height: 46px;
  padding: 12px 22px;
  font-size: 15px;
}

.sketch-button--block {
  width: 100%;
}

.sketch-button--icon-only {
  width: 44px;
  min-width: 44px;
  padding: 0;
}

.sketch-button--icon-only.sketch-button--small {
  width: 36px;
  min-width: 36px;
}

.sketch-button--icon-only.sketch-button--large {
  width: 50px;
  min-width: 50px;
}

.sketch-button__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}

.sketch-button__icon :deep(svg) {
  width: 17px;
  height: 17px;
  stroke-width: 1.8;
}

.sketch-button__label {
  display: inline-flex;
  align-items: center;
}

.sketch-button:disabled .sketch-button__icon {
  opacity: 0.65;
}

@media (max-width: 768px) {
  .sketch-button {
    min-width: 44px;
    min-height: 44px;
  }

  .sketch-button--icon-only {
    width: 44px;
  }

  .sketch-button--icon-only.sketch-button--small {
    width: 44px;
  }
}
</style>
