<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { Form } from 'ant-design-vue'

defineOptions({ inheritAttrs: false })

withDefaults(
  defineProps<{
    value?: string
    placeholder?: string
    rows?: number
    maxlength?: number
    showCount?: boolean
    disabled?: boolean
    readonly?: boolean
    resize?: 'none' | 'vertical' | 'horizontal' | 'both'
    ariaLabel?: string
  }>(),
  {
    value: '',
    placeholder: '',
    rows: 4,
    showCount: false,
    disabled: false,
    readonly: false,
    resize: 'vertical',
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
const fieldId = computed(
  () => formItemContext.id?.value || (typeof attrs.id === 'string' ? attrs.id : undefined),
)
const rootClass = computed(() => attrs.class as string | undefined)
const rootStyle = computed(() => attrs.style as Record<string, string> | undefined)
const fieldAttrs = computed(() => {
  const rest = { ...attrs }
  delete rest.class
  delete rest.style
  return rest
})

const handleInput = (event: Event) => {
  const value = (event.target as HTMLTextAreaElement).value
  emit('update:value', value)
  emit('change', value)
}
</script>

<template>
  <span
    class="sketch-textarea"
    :class="[rootClass, { 'sketch-textarea--disabled': disabled }]"
    :style="rootStyle"
  >
    <textarea
      v-bind="fieldAttrs"
      :id="fieldId"
      :value="value"
      :rows="rows"
      :maxlength="maxlength"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :aria-label="ariaLabel"
      class="sketch-textarea__control"
      :style="{ resize }"
      @input="handleInput"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />
    <span v-if="showCount && maxlength" class="sketch-textarea__count" aria-hidden="true">
      {{ String(value ?? '').length }}/{{ maxlength }}
    </span>
  </span>
</template>

<style scoped>
.sketch-textarea {
  position: relative;
  display: block;
  width: 100%;
  border: var(--cl-line) solid var(--cl-border);
  border-radius: var(--cl-radius-sm);
  background: var(--cl-surface);
  transition:
    border-color var(--cl-duration) var(--cl-ease),
    box-shadow var(--cl-duration) var(--cl-ease);
}

.sketch-textarea:hover {
  border-color: var(--cl-border-strong);
}

.sketch-textarea:focus-within {
  border-color: var(--cl-ink);
  box-shadow: 0 0 0 3px var(--cl-focus-ring);
}

.sketch-textarea--disabled {
  background: var(--cl-subtle);
  color: var(--cl-disabled);
}

.sketch-textarea__control {
  display: block;
  width: 100%;
  padding: 11px 13px;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  line-height: 1.65;
}

.sketch-textarea__control::placeholder {
  color: var(--cl-placeholder);
}

.sketch-textarea__control:focus-visible {
  outline: 0;
}

.sketch-textarea__count {
  position: absolute;
  right: 10px;
  bottom: 5px;
  padding-left: 6px;
  background: inherit;
  color: var(--cl-muted-strong);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
</style>