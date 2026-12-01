<script setup lang="ts">
withDefaults(
  defineProps<{
    compact?: boolean
  }>(),
  {
    compact: false,
  },
)
</script>

<template>
  <span class="brand-logo">
    <svg class="brand-logo__mark" viewBox="0 0 42 42" fill="none" aria-hidden="true">
      <path
        d="M29.5 10.4c-2.7-2.6-7.2-3.4-10.8-1.8-5 2.2-7.3 8.3-5 13.4 2.2 5 8.2 7.2 13.2 4.9 2-.9 3.4-2.2 4.4-3.6"
        stroke="currentColor"
        stroke-width="2.1"
        stroke-linecap="round"
      />
      <path
        d="M26.1 22.3c1.4 2.1 3.1 3.8 5.2 5.2M31.7 17.2c1.8.3 3.5 1.1 4.9 2.3M8.1 14.2c-1.2-2-1.9-4-2.1-6.1"
        stroke="currentColor"
        stroke-width="1.25"
        stroke-linecap="round"
        stroke-dasharray="3 4"
      />
      <path d="m31.9 11.9 1.7 3.3 3.6.8-3 2.1-.1 3.8-3.1-2.3-3.7.7 1.6-3.5-2-3.2 3.8.5Z" fill="currentColor" />
    </svg>
    <span v-if="!compact" class="brand-logo__wordmark">
      Code<span>Loom</span>
    </span>
  </span>
</template>

<style scoped>
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--cl-ink);
}

.brand-logo__mark {
  width: 36px;
  height: 36px;
  flex: none;
  overflow: visible;
}

.brand-logo__wordmark {
  font-family: var(--cl-font-display);
  font-size: 22px;
  font-weight: 750;
  letter-spacing: -0.045em;
}

.brand-logo__wordmark span {
  font-weight: 450;
}
</style>