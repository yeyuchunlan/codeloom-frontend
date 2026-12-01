<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    src?: string
    name?: string
    alt?: string
    size?: number | 'small' | 'default' | 'large'
  }>(),
  {
    src: '',
    name: '',
    alt: '',
    size: 'default',
  },
)

const failed = ref(false)
const pixels = computed(() => {
  if (typeof props.size === 'number') return props.size
  if (props.size === 'small') return 28
  if (props.size === 'large') return 48
  return 36
})
const label = computed(() => props.alt || (props.name ? `${props.name}的头像` : '用户头像'))
const initial = computed(() => props.name?.trim().charAt(0).toUpperCase() || 'U')

watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
</script>

<template>
  <span
    class="sketch-avatar"
    :class="[`sketch-avatar--${size}`]"
    :style="{ '--avatar-size': `${pixels}px` }"
    role="img"
    :aria-label="label"
  >
    <img v-if="src && !failed" :src="src" :alt="label" @error="failed = true" />
    <span v-else aria-hidden="true">{{ initial }}</span>
  </span>
</template>

<style scoped>
.sketch-avatar {
  display: inline-flex;
  width: var(--avatar-size);
  height: var(--avatar-size);
  flex: none;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid var(--cl-border);
  border-radius: 50%;
  background: var(--cl-subtle);
  color: var(--cl-ink);
  font-size: calc(var(--avatar-size) * 0.36);
  font-weight: 700;
  text-transform: uppercase;
}

.sketch-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
</style>