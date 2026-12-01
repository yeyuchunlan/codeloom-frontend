<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number
  }>(),
  {
    size: 34,
  },
)
</script>

<template>
  <span
    class="ai-avatar"
    :style="{ '--ai-avatar-size': `${size}px` }"
    role="img"
    aria-label="CodeLoom AI 助手"
  >
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path
        d="M12 13.7c5.2-2.6 12.5-2.4 17 .7 1.6 5.4 1.5 11.4-.4 16.3-5.4 1.9-11.7 1.8-16.6-.3-1.7-5.5-1.6-11.4 0-16.7Z"
        stroke="currentColor"
        stroke-width="1.55"
      />
      <path d="M20 8.1v5.2M18.3 8h3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
      <path d="M14.3 21.1c1.5-1.2 3-1.3 4.2-.1M22.2 21c1.3-1.2 2.8-1.2 4.1 0" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      <path d="M16 26.2c2.5 1.9 6.1 1.8 8.3-.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      <path d="M8.2 19.5h3.3M29 19.5h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
      <path d="m31.9 9.2 1.1 2.2 2.3.6-1.9 1.4-.1 2.4-2-1.5-2.4.4 1-2.2-1.3-2 2.4.3Z" fill="currentColor" />
    </svg>
  </span>
</template>

<style scoped>
.ai-avatar {
  display: inline-flex;
  width: var(--ai-avatar-size);
  height: var(--ai-avatar-size);
  flex: none;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--cl-border);
  border-radius: 50%;
  background: var(--cl-surface);
  color: var(--cl-ink);
}

svg {
  width: 82%;
  height: 82%;
  overflow: visible;
}
</style>