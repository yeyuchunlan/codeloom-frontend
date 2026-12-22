<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue'
import { Form } from 'ant-design-vue'
import { Eye, EyeOff } from 'lucide-vue-next'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    value?: string
    placeholder?: string
    disabled?: boolean
    readonly?: boolean
    maxlength?: number
    size?: 'small' | 'middle' | 'large'
    id?: string
    name?: string
    autocomplete?: string
    ariaLabel?: string
  }>(),
  {
    value: '',
    placeholder: '',
    disabled: false,
    readonly: false,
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
const visible = ref(false)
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
    <input
      v-bind="fieldAttrs"
      :id="fieldId"
      :name="name"
      :type="visible ? 'text' : 'password'"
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
    <button
      type="button"
      class="sketch-input__toggle"
      :aria-label="visible ? '隐藏密码' : '显示密码'"
      :aria-pressed="visible"
      :disabled="disabled"
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" />
      <Eye v-else />
    </button>
  </span>
</template>

<style scoped>
.sketch-input {
  display: inline-flex;
  width: 100%;
  min-height: 40px;
  align-items: center;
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

.sketch-input__control:focus-visible {
  outline: 0;
}

.sketch-input__toggle {
  display: inline-flex;
  width: 42px;
  min-width: 42px;
  height: 100%;
  align-items: center;
  justify-content: center;
  border: 0;
  border-left: 1px dashed transparent;
  background: transparent;
  color: var(--cl-muted-strong);
  cursor: pointer;
}

.sketch-input__toggle:hover:not(:disabled) {
  color: var(--cl-ink);
}

.sketch-input__toggle svg {
  width: 18px;
  height: 18px;
  stroke-width: 1.7;
}

@media (max-width: 768px) {
  .sketch-input {
    min-height: 44px;
  }

  .sketch-input__toggle {
    width: 44px;
    min-width: 44px;
  }
}
</style>