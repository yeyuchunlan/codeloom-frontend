<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { Form } from 'ant-design-vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    value?: string | number
    type?: string
    placeholder?: string
    disabled?: boolean
    readonly?: boolean
    maxlength?: number
    showCount?: boolean
    size?: 'small' | 'middle' | 'large'
    id?: string
    name?: string
    autocomplete?: string
    ariaLabel?: string
  }>(),
  {
    value: '',
    type: 'text',
    placeholder: '',
    disabled: false,
    readonly: false,
    showCount: false,
    size: 'middle',
  },
)

const emit = defineEmits<{
  (event: 'update:value', value: string): void
  (event: 'change', value: string): void
  (event: 'focus', value: FocusEvent): void
  (event: 'blur', value: FocusEvent): void
}>()

const attrs = useAttrs()
const formItemContext = Form.useInjectFormItemContext()
const fieldId = computed(() => formItemContext.id?.value || props.id)
const rootClass = computed(() => attrs.class as string | undefined)
const rootStyle = computed(() => attrs.style as Record<string, string> | undefined)
const fieldAttrs = computed(() => {
  const rest = { ...attrs }
  delete rest.class
  delete rest.style
  return rest
})

const handleInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  emit('update:value', value)
  emit('change', value)
}
</script>

<template>
  <span
    class="sketch-input"
    :class="[`sketch-input--${size}`, rootClass, { 'sketch-input--disabled': disabled }]"
    :style="rootStyle"
  >
    <span v-if="$slots.prefix" class="sketch-input__prefix" aria-hidden="true">
      <slot name="prefix" />
    </span>
    <input
      v-bind="fieldAttrs"
      :id="fieldId"
      :name="name"
      :type="type"
      :value="value"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :aria-label="ariaLabel"
      class="sketch-input__control"
      @input="handleInput"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
    <span v-if="$slots.suffix" class="sketch-input__suffix">
      <slot name="suffix" />
    </span>
    <span v-if="showCount && maxlength" class="sketch-input__count" aria-hidden="true">
      {{ String(value ?? '').length }}/{{ maxlength }}
    </span>
  </span>
</template>

<style scoped>
.sketch-input {
  display: inline-flex;
  width: 100%;
  min-height: 40px;
  align-items: center;
  gap: var(--cl-space-2);
  border: var(--cl-line) solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  color: var(--cl-ink);
  transition:
    border-color var(--cl-duration-fast) var(--cl-ease),
    box-shadow var(--cl-duration-fast) var(--cl-ease);
}

.sketch-input:hover {
  border-color: var(--cl-border-strong);
}

.sketch-input:focus-within {
  border-color: var(--cl-ink);
  box-shadow: 0 0 0 3px var(--cl-focus-ring);
}

.sketch-input--disabled {
  background: var(--cl-subtle);
  color: var(--cl-disabled);
}

.sketch-input--small {
  min-height: 34px;
}

.sketch-input--large {
  min-height: 46px;
}

.sketch-input__control {
  width: 100%;
  min-width: 0;
  height: 100%;
  padding: 9px 12px;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
}

.sketch-input__control::placeholder {
  color: var(--cl-placeholder);
}

.sketch-input__control:disabled {
  cursor: not-allowed;
}

.sketch-input__control:focus-visible {
  outline: 0;
}

.sketch-input__prefix,
.sketch-input__suffix {
  display: inline-flex;
  flex: none;
  align-items: center;
  color: var(--cl-muted-strong);
}

.sketch-input__prefix {
  padding-left: 12px;
}

.sketch-input__suffix {
  padding-right: 10px;
}

.sketch-input__prefix :deep(svg),
.sketch-input__suffix :deep(svg) {
  width: 17px;
  height: 17px;
}

.sketch-input__count {
  flex: none;
  padding-right: 11px;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 768px) {
  .sketch-input {
    min-height: 44px;
  }
}
</style>