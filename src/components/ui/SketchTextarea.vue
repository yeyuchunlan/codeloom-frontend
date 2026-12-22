<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, watch } from 'vue'
import { Form } from 'ant-design-vue'

defineOptions({ inheritAttrs: false })

interface AutoSizeOptions {
  minRows?: number
  maxRows?: number
}

const props = withDefaults(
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
    autoSize?: boolean | AutoSizeOptions
  }>(),
  {
    value: '',
    placeholder: '',
    rows: 4,
    showCount: false,
    disabled: false,
    readonly: false,
    resize: 'vertical',
    autoSize: false,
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

const controlEl = ref<HTMLTextAreaElement>()
let lastWidth = 0
let widthObserver: ResizeObserver | null = null

const autoSizeConfig = computed(() => {
  if (!props.autoSize) return null
  const options = props.autoSize === true ? {} : props.autoSize
  return {
    minRows: options.minRows ?? props.rows,
    maxRows: options.maxRows ?? Number.POSITIVE_INFINITY,
  }
})

const resizeToFit = () => {
  const el = controlEl.value
  const config = autoSizeConfig.value
  if (!el || !config || el.clientWidth === 0) return
  lastWidth = el.clientWidth
  const style = getComputedStyle(el)
  const lineHeight = Number.parseFloat(style.lineHeight) || 20
  const paddingY = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
  el.style.height = 'auto'
  const contentHeight = Math.max(el.scrollHeight, config.minRows * lineHeight + paddingY)
  const maxHeight = Number.isFinite(config.maxRows)
    ? config.maxRows * lineHeight + paddingY
    : Number.POSITIVE_INFINITY
  el.style.height = `${Math.min(contentHeight, maxHeight)}px`
  el.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden'
}

watch(
  () => props.value,
  () => {
    if (autoSizeConfig.value) void nextTick(resizeToFit)
  },
)
watch(
  () => {
    const config = autoSizeConfig.value
    return config ? `${config.minRows}:${config.maxRows}` : ''
  },
  (key) => {
    if (key) void nextTick(resizeToFit)
  },
)

onMounted(() => {
  if (!autoSizeConfig.value) return
  resizeToFit()
  if (controlEl.value && typeof ResizeObserver !== 'undefined') {
    widthObserver = new ResizeObserver(() => {
      const el = controlEl.value
      if (!el || el.clientWidth === lastWidth) return
      resizeToFit()
    })
    widthObserver.observe(controlEl.value)
  }
})

onBeforeUnmount(() => {
  widthObserver?.disconnect()
  widthObserver = null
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
    :class="[
      rootClass,
      {
        'sketch-textarea--disabled': disabled,
        'sketch-textarea--counted': showCount && maxlength,
      },
    ]"
    :style="rootStyle"
  >
    <textarea
      ref="controlEl"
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
      :style="{ resize: autoSize ? 'none' : resize }"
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
    border-color var(--cl-duration-fast) var(--cl-ease),
    box-shadow var(--cl-duration-fast) var(--cl-ease);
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

.sketch-textarea--counted .sketch-textarea__control {
  padding-bottom: 6px;
}

.sketch-textarea__control::placeholder {
  color: var(--cl-placeholder);
}

.sketch-textarea__control:focus-visible {
  outline: 0;
}

.sketch-textarea__count {
  display: block;
  padding: 0 12px 7px;
  color: var(--cl-muted-strong);
  font-size: var(--cl-text-2xs);
  font-variant-numeric: tabular-nums;
  line-height: 1.4;
  text-align: right;
  user-select: none;
  pointer-events: none;
}
</style>